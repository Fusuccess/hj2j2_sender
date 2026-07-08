import factorData from '../data/factors.json'
import { LEGACY_FACTOR_CODE_MAP } from '../data/legacyFactorCodeMap.js'
import {
  resolveStLabel,
  resolveCnLabel,
  resolveFlagLabel,
  resolveQnRtnLabel,
  resolveExeRtnLabel,
  STAT_LABELS
} from '../data/protocolLabels.js'

const LEGACY_ALIAS_TO_CODE = buildLegacyAliasIndex()
const FACTOR_INDEX = buildFactorIndex()

const FIELD_PATTERNS = {
  QN: /QN=([^;]*)/,
  ST: /ST=(\d{2})/,
  CN: /CN=(\d{4})/,
  PW: /PW=([^;]*)/,
  MN: /MN=([^;]*)/,
  Flag: /Flag=([^;]*)/,
  PNUM: /PNUM=(\d+)/,
  PNO: /PNO=(\d+)/
}

const FACTOR_STAT = /([\da-zA-Z]+)-(Rtd|Min|Avg|Max|Cou|ZsMin|ZsAvg|ZsMax|Flag|SampleTime)=([^;,]+)/g

function buildLegacyAliasIndex() {
  const aliasToCode = new Map()
  for (const [alias, code] of Object.entries(LEGACY_FACTOR_CODE_MAP)) {
    aliasToCode.set(String(alias).trim().toUpperCase(), code.toLowerCase())
  }
  return aliasToCode
}

function buildFactorIndex() {
  const byCode = new Map()
  const aliasToCode = new Map(LEGACY_ALIAS_TO_CODE)

  const register = (item, monitorType) => {
    const code = item.code.toLowerCase()
    const meta = { ...item, monitorType }
    byCode.set(code, meta)
    if (item.aliasCode) {
      aliasToCode.set(String(item.aliasCode).trim().toUpperCase(), code)
    }
  }

  for (const item of factorData.water) {
    register(item, '废水')
  }
  for (const item of factorData.gas) {
    register(item, '废气')
  }

  return { byCode, aliasToCode }
}

function normalizeFactorCode(originalCode) {
  const raw = String(originalCode || '').trim()
  if (!raw) return ''

  const upper = raw.toUpperCase()
  const legacyMapped = LEGACY_ALIAS_TO_CODE.get(upper)
  if (legacyMapped) {
    return legacyMapped
  }

  const lower = raw.toLowerCase()
  if (FACTOR_INDEX.byCode.has(lower)) {
    return lower
  }

  const mapped = FACTOR_INDEX.aliasToCode.get(upper)
  if (mapped) {
    return mapped
  }

  return lower
}

function resolveFactorMeta(originalCode) {
  const standardCode = normalizeFactorCode(originalCode)
  return FACTOR_INDEX.byCode.get(standardCode) || null
}

function isLegacyFactorCode(originalCode, standardCode) {
  if (!originalCode) return false
  const upper = originalCode.trim().toUpperCase()
  if (LEGACY_ALIAS_TO_CODE.has(upper)) return true
  if (!standardCode) return false
  return upper !== standardCode.toUpperCase()
}

function bodyByteLength(text) {
  return new TextEncoder().encode(text).length
}

function crc16Hex(text) {
  const buffer = typeof text === 'string' ? new TextEncoder().encode(text) : text
  let crc = 0xffff
  for (const byte of buffer) {
    crc ^= byte & 0xff
    for (let i = 0; i < 8; i++) {
      if ((crc & 1) !== 0) {
        crc = (crc >>> 1) ^ 0xa001
      } else {
        crc >>>= 1
      }
    }
  }
  const hi = (crc >>> 8) & 0xff
  const lo = crc & 0xff
  return `${hi.toString(16).toUpperCase().padStart(2, '0')}${lo.toString(16).toUpperCase().padStart(2, '0')}`
}

function stripFrameTail(raw) {
  return raw.trim().replace(/\r\n$/, '').replace(/\n$/, '')
}

function extractBodyByTrailingCrc(raw) {
  const content = stripFrameTail(raw)
  if (!content.startsWith('##') || content.length < 14) return null

  const trailingCrc = content.slice(-4)
  if (!/^[0-9A-Fa-f]{4}$/.test(trailingCrc)) return null

  const body = content.substring(6, content.length - 4)
  const expected = crc16Hex(body)
  if (expected !== trailingCrc.toUpperCase()) return null

  return {
    body,
    bodyBytes: bodyByteLength(body),
    frameCrc: trailingCrc.toUpperCase()
  }
}

function extractBody(frame) {
  const raw = (frame || '').trim()
  if (!raw) {
    throw new Error('报文不能为空')
  }
  if (raw.startsWith('##')) {
    if (raw.length < 10) {
      throw new Error('HJ212 帧格式错误：长度不足')
    }
    const len = Number(raw.substring(2, 6))
    if (Number.isNaN(len)) {
      throw new Error('HJ212 帧格式错误：长度字段无效')
    }
    const bodyEnd = 6 + len
    if (raw.length < bodyEnd) {
      throw new Error('HJ212 帧长度不足')
    }
    const body = raw.substring(6, bodyEnd)
    const frameCrc = raw.substring(bodyEnd, bodyEnd + 4).toUpperCase()
    const tailAfterCrc = raw.substring(bodyEnd + 4).replace(/\r\n$/, '').replace(/\n$/, '')

    return {
      body,
      declaredLen: len,
      bodyBytes: bodyByteLength(body),
      frameCrc,
      tailAfterCrc,
      crcComplete: raw.length >= bodyEnd + 4
    }
  }
  return { body: raw, declaredLen: null, bodyBytes: bodyByteLength(raw), frameCrc: null, tailAfterCrc: '', crcComplete: false }
}

function diagnoseCrcFailure(frame, bodyInfo, expected, actual) {
  const reasons = []
  const declaredLen = bodyInfo.declaredLen
  const bodyBytes = bodyInfo.bodyBytes

  if (!bodyInfo.crcComplete) {
    reasons.push('帧长度不足，CRC 字段不完整（缺少 4 位十六进制校验码）')
  }

  if (!/^[0-9A-F]{4}$/.test(actual)) {
    reasons.push(`帧尾 CRC 格式无效：「${actual || '(空)'}」（应为 4 位十六进制，如 A1B2）`)
  } else if (actual === '0000') {
    reasons.push('帧内 CRC 为占位值 0000，可能未写入校验码或来自日志截断')
  }

  if (declaredLen != null && declaredLen !== bodyBytes) {
    const diff = declaredLen - bodyBytes
    reasons.push(
      diff > 0
        ? `长度字段为 ${declaredLen} 字节，但按该长度截取的 body 实际只有 ${bodyBytes} 字节（声明值偏大 ${diff}）`
        : `长度字段为 ${declaredLen} 字节，但截取的 body 实际为 ${bodyBytes} 字节（声明值偏小 ${Math.abs(diff)}）`
    )
  }

  const alt = extractBodyByTrailingCrc(frame)
  if (alt) {
    if (alt.body !== bodyInfo.body) {
      reasons.push(
        `按帧尾 CRC 反推，body 应为 ${alt.bodyBytes} 字节（长度字段却声明 ${declaredLen}），当前按声明长度截取的 body 不正确`
      )
    }
  } else if (declaredLen === bodyBytes && /^[0-9A-F]{4}$/.test(actual)) {
    reasons.push('body 长度与声明一致，但 CRC 仍不匹配，可能 body 内容被修改、含不可见字符，或 CRC 字段位置错误')
  }

  if (bodyInfo.tailAfterCrc) {
    const preview = bodyInfo.tailAfterCrc.length > 40
      ? `${bodyInfo.tailAfterCrc.slice(0, 40)}…`
      : bodyInfo.tailAfterCrc
    reasons.push(`CRC 后仍有额外内容：「${preview}」，可能影响截取或校验`)
  }

  if (reasons.length === 0) {
    reasons.push(`帧内 CRC 为 ${actual}，按当前 body 计算应为 ${expected}，两者不一致`)
  }

  return reasons
}

function verifyCrc(frame, bodyInfo) {
  if (!frame.trim().startsWith('##') || bodyInfo.frameCrc == null) {
    return {
      checked: false,
      valid: null,
      expected: null,
      actual: null,
      reasons: [],
      declaredLen: bodyInfo.declaredLen,
      bodyBytes: bodyInfo.bodyBytes
    }
  }

  const expected = crc16Hex(bodyInfo.body)
  const actual = bodyInfo.frameCrc.toUpperCase()
  const valid = expected === actual

  return {
    checked: true,
    valid,
    expected,
    actual,
    declaredLen: bodyInfo.declaredLen,
    bodyBytes: bodyInfo.bodyBytes,
    reasons: valid ? [] : diagnoseCrcFailure(frame, bodyInfo, expected, actual)
  }
}

function extractCp(body) {
  const cpStart = body.indexOf('CP=&&')
  if (cpStart < 0) {
    throw new Error('找不到 CP 数据区（CP=&&）')
  }
  const contentStart = cpStart + 'CP=&&'.length
  const cpEnd = body.indexOf('&&', contentStart)
  if (cpEnd < 0) {
    throw new Error('CP 数据区未正常闭合')
  }
  return body.substring(contentStart, cpEnd)
}

function findField(pattern, body) {
  const match = body.match(pattern)
  return match ? match[1] : null
}

export function formatDataTime(value) {
  if (!value || !/^\d{14}$/.test(value)) return value || '-'
  return `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)} ${value.slice(8, 10)}:${value.slice(10, 12)}:${value.slice(12, 14)}`
}

function parseHeader(body) {
  const st = findField(FIELD_PATTERNS.ST, body)
  const cn = findField(FIELD_PATTERNS.CN, body)
  const stInfo = resolveStLabel(st)
  const cnInfo = resolveCnLabel(cn)

  const cp = extractCp(body)
  const dataTimeMatch = cp.match(/DataTime=(\d{14})/)

  return {
    qn: findField(FIELD_PATTERNS.QN, body) || '-',
    st,
    stLabel: stInfo.label,
    stDesc: stInfo.desc,
    monitorType: stInfo.type,
    cn,
    cnPeriod: cnInfo.period,
    cnDesc: cnInfo.desc,
    pw: findField(FIELD_PATTERNS.PW, body) || '-',
    mn: findField(FIELD_PATTERNS.MN, body) || '-',
    flag: findField(FIELD_PATTERNS.Flag, body) || '-',
    pnum: findField(FIELD_PATTERNS.PNUM, body),
    pno: findField(FIELD_PATTERNS.PNO, body),
    dataTime: dataTimeMatch ? dataTimeMatch[1] : null,
    dataTimeFormatted: dataTimeMatch ? formatDataTime(dataTimeMatch[1]) : '-'
  }
}

function parseAck(cp, cn) {
  if (!['9014', '9011', '9012'].includes(cn)) return null
  const qnRtn = cp.match(/QnRtn=(\d+)/)?.[1] ?? null
  const exeRtn = cp.match(/ExeRtn=(\d+)/)?.[1] ?? null
  if (qnRtn == null && exeRtn == null) return { isAck: true, empty: true }
  return {
    isAck: true,
    qnRtn,
    qnRtnLabel: resolveQnRtnLabel(qnRtn),
    exeRtn,
    exeRtnLabel: resolveExeRtnLabel(exeRtn)
  }
}

function getFactorMeta(code) {
  return resolveFactorMeta(code)
}

function parseFactors(cp) {
  const factorMap = new Map()

  let match
  FACTOR_STAT.lastIndex = 0
  while ((match = FACTOR_STAT.exec(cp)) !== null) {
    const originalCode = match[1]
    const codeKey = originalCode.toLowerCase()
    const stat = match[2]
    const value = match[3]

    if (codeKey === 'datatime') continue

    const standardCode = normalizeFactorCode(originalCode)
    const mapKey = standardCode || codeKey

    if (!factorMap.has(mapKey)) {
      const meta = resolveFactorMeta(originalCode)
      factorMap.set(mapKey, {
        code: standardCode || codeKey,
        originalCode,
        name: meta?.name || '(未知因子)',
        aliasCode: meta?.aliasCode || null,
        monitorType: meta?.monitorType || guessMonitorType(standardCode || codeKey),
        unit: meta?.concentrationUnit || '-',
        emissionUnit: meta?.emissionUnit || null,
        known: !!meta,
        legacy: isLegacyFactorCode(originalCode, standardCode),
        stats: {}
      })
    }

    const record = factorMap.get(mapKey)
    if (stat === 'Flag') {
      record.stats.Flag = value
      record.flagLabel = resolveFlagLabel(value)
    } else if (stat === 'SampleTime') {
      record.stats.SampleTime = value
      record.sampleTimeFormatted = formatDataTime(value)
    } else {
      record.stats[stat] = value
    }
  }

  return [...factorMap.values()].map(record => ({
    ...record,
    displayValues: buildDisplayValues(record.stats)
  }))
}

function guessMonitorType(code) {
  if (code.startsWith('w')) return '废水'
  if (code.startsWith('a')) return '废气'
  return '-'
}

function buildDisplayValues(stats) {
  const order = ['Rtd', 'Min', 'Avg', 'Max', 'Cou', 'ZsMin', 'ZsAvg', 'ZsMax', 'SampleTime', 'Flag']
  const rows = []
  for (const key of order) {
    if (stats[key] == null) continue
    if (key === 'Flag') {
      rows.push({
        stat: key,
        statLabel: STAT_LABELS[key],
        value: stats[key],
        valueLabel: resolveFlagLabel(stats[key])
      })
    } else if (key === 'SampleTime') {
      rows.push({
        stat: key,
        statLabel: STAT_LABELS[key],
        value: stats[key],
        valueLabel: formatDataTime(stats[key])
      })
    } else {
      rows.push({
        stat: key,
        statLabel: STAT_LABELS[key] || key,
        value: stats[key],
        valueLabel: stats[key]
      })
    }
  }
  return rows
}

export function parseFrame(raw) {
  const bodyInfo = extractBody(raw)
  const crc = verifyCrc(raw, bodyInfo)
  const header = parseHeader(bodyInfo.body)
  const cp = extractCp(bodyInfo.body)
  const factors = parseFactors(cp)

  return {
    success: true,
    header,
    factors,
    ack: parseAck(cp, header.cn),
    factorCount: factors.length,
    unknownCount: factors.filter(f => !f.known).length,
    crc,
    cp,
    body: bodyInfo.body,
    declaredLen: bodyInfo.declaredLen
  }
}

export { getFactorMeta, normalizeFactorCode, resolveFactorMeta }
