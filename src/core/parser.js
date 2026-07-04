import factorData from '../data/factors.json'
import {
  resolveStLabel,
  resolveCnLabel,
  resolveFlagLabel,
  resolveQnRtnLabel,
  resolveExeRtnLabel,
  STAT_LABELS
} from '../data/protocolLabels.js'

const FACTOR_META = buildFactorMetaMap()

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

function buildFactorMetaMap() {
  const map = new Map()
  for (const item of factorData.water) {
    map.set(item.code.toLowerCase(), { ...item, monitorType: '废水' })
  }
  for (const item of factorData.gas) {
    map.set(item.code.toLowerCase(), { ...item, monitorType: '废气' })
  }
  return map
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
    return {
      body: raw.substring(6, bodyEnd),
      declaredLen: len,
      frameCrc: raw.substring(bodyEnd, bodyEnd + 4).toUpperCase()
    }
  }
  return { body: raw, declaredLen: null, frameCrc: null }
}

function verifyCrc(frame, bodyInfo) {
  if (!frame.trim().startsWith('##') || !bodyInfo.frameCrc) {
    return { checked: false, valid: null, expected: null, actual: null }
  }
  const expected = crc16Hex(bodyInfo.body)
  return {
    checked: true,
    valid: expected === bodyInfo.frameCrc.toUpperCase(),
    expected,
    actual: bodyInfo.frameCrc.toUpperCase()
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
  return FACTOR_META.get((code || '').toLowerCase()) || null
}

function parseFactors(cp) {
  const factorMap = new Map()

  let match
  FACTOR_STAT.lastIndex = 0
  while ((match = FACTOR_STAT.exec(cp)) !== null) {
    const code = match[1].toLowerCase()
    const stat = match[2]
    const value = match[3]

    if (code === 'datatime') continue

    if (!factorMap.has(code)) {
      const meta = getFactorMeta(code)
      factorMap.set(code, {
        code,
        name: meta?.name || '(未知因子)',
        aliasCode: meta?.aliasCode || null,
        monitorType: meta?.monitorType || guessMonitorType(code),
        unit: meta?.concentrationUnit || '-',
        emissionUnit: meta?.emissionUnit || null,
        known: !!meta,
        stats: {}
      })
    }

    const record = factorMap.get(code)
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

export { getFactorMeta }
