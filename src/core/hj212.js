const net = require('net')
const { buildCpContent } = require('./cpBuilder')

const CN_MAP = {
  water: {
    minute: '2011',
    hour: '2061',
    day: '2031'
  },
  gas: {
    minute: '2051',
    hour: '2061',
    day: '2031'
  }
}

const ST_MAP = {
  water: '32',
  gas: '31'
}

function resolveCn(monitor, period) {
  const group = CN_MAP[monitor === 'gas' ? 'gas' : 'water']
  const cn = group?.[period]
  if (!cn) {
    throw new Error(`不支持的报文周期: monitor=${monitor}, period=${period}`)
  }
  return cn
}

function buildFramePayload(config) {
  const period = config.period || 'hour'
  const monitor = config.monitor || 'water'

  const index = config.index ?? 0
  const qn = config.qn || buildQn(index)
  const baseDataTime = config.baseDataTime ?? config.dataTime ?? buildDataTime(period)
  const dataTime = offsetDataTime(baseDataTime, period, index)
  const st = config.st || ST_MAP[monitor] || '32'
  const cn = config.cn || resolveCn(monitor, period)
  const pw = config.pw || '123456'
  const mn = (config.mn || '').trim()
  if (!mn) {
    throw new Error('请填写设备 MN')
  }
  const flag = config.flag || '4'

  const cpContent = buildCpContent({
    period,
    dataTime,
    factors: config.factors || [],
    customValues: config.customValues || {},
    factorCodeMode: config.factorCodeMode || 'standard'
  })

  const body = `QN=${qn};ST=${st};CN=${cn};PW=${pw};MN=${mn};Flag=${flag};CP=&&${cpContent}&&`
  const frame = buildFrame(body)

  return { frame, body, cp: cpContent, qn, dataTime, st, cn }
}

function buildFrame(body) {
  const bytes = Buffer.from(body, 'ascii')
  const len = String(bytes.length).padStart(4, '0')
  return `##${len}${body}${crc16Hex(bytes)}\r\n`
}

function crc16Hex(buffer) {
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
  return `${toHex(hi)}${toHex(lo)}`
}

function toHex(value) {
  return value.toString(16).toUpperCase().padStart(2, '0')
}

function buildQn(index) {
  const now = new Date()
  const base = formatDate(now, 'yyyyMMddHHmmssSSS')
  return String(Number(base) + index)
}

function buildDataTime(period) {
  const now = new Date()
  if (period === 'day') {
    now.setHours(0, 0, 0, 0)
  } else if (period === 'hour') {
    now.setMinutes(0, 0, 0)
  } else {
    now.setSeconds(0, 0)
  }
  return formatDate(now, 'yyyyMMddHHmmss')
}

function offsetDataTime(dataTime, period, index) {
  const step = Number(index) || 0
  if (step === 0) return dataTime
  const date = parseDateTime(dataTime)
  if (period === 'day') {
    date.setDate(date.getDate() + step)
  } else if (period === 'hour') {
    date.setHours(date.getHours() + step)
  } else {
    date.setMinutes(date.getMinutes() + step)
  }
  return formatDate(date, 'yyyyMMddHHmmss')
}

function buildBatchFramePayloads(config) {
  const count = Number(config.count) || 1
  const period = config.period || 'hour'
  const baseDataTime = config.dataTime || buildDataTime(period)
  const payloads = []

  for (let i = 0; i < count; i++) {
    payloads.push(
      buildFramePayload({
        ...config,
        index: i,
        baseDataTime
      })
    )
  }

  return payloads
}

function extractBodyFromFrame(frame) {
  const raw = String(frame || '').trim().replace(/\r\n$|\n$/, '')
  if (!raw.startsWith('##')) {
    return raw
  }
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
  return raw.substring(6, bodyEnd)
}

function normalizeRawFrame(raw) {
  const text = String(raw || '').trim().replace(/\r\n$|\n$/, '')
  if (!text) {
    throw new Error('报文不能为空')
  }

  if (text.startsWith('##')) {
    const frame = text.endsWith('\r\n') ? text : `${text}\r\n`
    return { frame, body: extractBodyFromFrame(frame) }
  }

  const body = text
  const frame = buildFrame(body)
  return { frame, body }
}

function splitRawFrames(text) {
  const trimmed = String(text || '').trim()
  if (!trimmed) {
    throw new Error('请填写报文原文')
  }

  if (trimmed.includes('##')) {
    const parts = trimmed.split(/(?=##)/).map(part => part.trim()).filter(Boolean)
    return parts.map(normalizeRawFrame)
  }

  return trimmed
    .split(/\n\s*\n/)
    .map(part => part.trim())
    .filter(Boolean)
    .map(normalizeRawFrame)
}

function buildRawBatchPayloads(config) {
  const payloads = splitRawFrames(config.rawText)
  const count = Number(config.count) || 1

  if (payloads.length === 1 && count > 1) {
    return Array.from({ length: count }, () => ({ ...payloads[0] }))
  }

  return payloads
}

function parseDateTime(value) {
  const text = String(value)
  if (!/^\d{14}$/.test(text)) {
    throw new Error(`data-time 格式必须是 yyyyMMddHHmmss，当前值: ${value}`)
  }
  const year = Number(text.slice(0, 4))
  const month = Number(text.slice(4, 6)) - 1
  const day = Number(text.slice(6, 8))
  const hour = Number(text.slice(8, 10))
  const minute = Number(text.slice(10, 12))
  const second = Number(text.slice(12, 14))
  return new Date(year, month, day, hour, minute, second)
}

function formatDate(date, pattern) {
  const parts = {
    yyyy: String(date.getFullYear()),
    MM: String(date.getMonth() + 1).padStart(2, '0'),
    dd: String(date.getDate()).padStart(2, '0'),
    HH: String(date.getHours()).padStart(2, '0'),
    mm: String(date.getMinutes()).padStart(2, '0'),
    ss: String(date.getSeconds()).padStart(2, '0'),
    SSS: String(date.getMilliseconds()).padStart(3, '0')
  }
  return pattern.replace(/yyyy|MM|dd|HH|mm|ss|SSS/g, token => parts[token])
}

function testConnection(options) {
  return new Promise(resolve => {
    const socket = new net.Socket()
    let settled = false
    const timeoutMs = options.timeoutMs || 5000
    const start = Date.now()
    const target = `${options.host}:${options.port}`

    socket.setTimeout(timeoutMs)
    socket.connect(options.port, options.host, () => {
      if (!settled) {
        settled = true
        const latencyMs = Date.now() - start
        socket.end()
        resolve({
          success: true,
          latencyMs,
          message: `TCP 连接成功 ${target}，耗时 ${latencyMs}ms`
        })
      }
    })

    socket.on('timeout', () => {
      if (!settled) {
        settled = true
        socket.destroy()
        resolve({
          success: false,
          error: `连接超时（${timeoutMs}ms）：${target}`
        })
      }
    })

    socket.on('error', error => {
      if (!settled) {
        settled = true
        resolve({ success: false, error: error.message })
      }
    })
  })
}

function sleep(ms, signal) {
  if (!ms || ms <= 0) return Promise.resolve()
  if (signal?.aborted) return Promise.reject(createCancelledError())
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    if (!signal) return
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        reject(createCancelledError())
      },
      { once: true }
    )
  })
}

const activeSockets = new Set()

function createCancelledError() {
  const error = new Error('CANCELLED')
  error.code = 'CANCELLED'
  return error
}

function isCancelledError(error) {
  return error?.code === 'CANCELLED' || error?.message === 'CANCELLED'
}

function trackSocket(socket) {
  activeSockets.add(socket)
  const untrack = () => activeSockets.delete(socket)
  socket.once('close', untrack)
  socket.once('error', untrack)
  return socket
}

function abortAllActiveSends() {
  for (const socket of activeSockets) {
    try {
      socket.destroy()
    } catch (_) {}
  }
  activeSockets.clear()
}

function getLatencyOptions(options) {
  return {
    enabled: !!options.simulateLatency,
    ms: Math.max(0, Number(options.latencyMs) || 0),
    mode: options.latencyMode === 'slowTransmit' ? 'slowTransmit' : 'beforeSend'
  }
}

function writeBufferSlowly(socket, buffer, totalMs, signal) {
  return new Promise((resolve, reject) => {
    const len = buffer.length
    if (len === 0) {
      resolve()
      return
    }

    const chunkSize = 48
    const chunkCount = Math.ceil(len / chunkSize)
    const delayMs = chunkCount > 1 ? Math.max(1, totalMs / chunkCount) : 0
    let offset = 0
    let delayTimer = null

    const cleanupAbort = signal
      ? (() => {
          const onAbort = () => {
            if (delayTimer) clearTimeout(delayTimer)
            reject(createCancelledError())
          }
          if (signal.aborted) {
            onAbort()
            return () => {}
          }
          signal.addEventListener('abort', onAbort, { once: true })
          return () => signal.removeEventListener('abort', onAbort)
        })()
      : () => {}

    const writeNext = () => {
      if (signal?.aborted) {
        cleanupAbort()
        reject(createCancelledError())
        return
      }
      if (offset >= len) {
        cleanupAbort()
        resolve()
        return
      }
      const end = Math.min(offset + chunkSize, len)
      const chunk = buffer.subarray(offset, end)
      socket.write(chunk, err => {
        if (err) {
          cleanupAbort()
          reject(err)
          return
        }
        offset = end
        if (offset < len && delayMs > 0) {
          delayTimer = setTimeout(writeNext, delayMs)
        } else {
          writeNext()
        }
      })
    }

    writeNext()
  })
}

function sendSingleFrame(frame, options, extra = {}) {
  const { signal } = extra
  const latency = getLatencyOptions(options)

  const run = async () => {
    if (signal?.aborted) throw createCancelledError()
    if (latency.enabled && latency.mode === 'beforeSend' && latency.ms > 0) {
      await sleep(latency.ms, signal)
    }
    if (signal?.aborted) throw createCancelledError()
    return sendSingleFrameCore(frame, options, latency, signal)
  }

  return run()
}

function sendSingleFrameCore(frame, options, latency, signal) {
  return new Promise((resolve, reject) => {
    const socket = trackSocket(new net.Socket())
    let ackBuffer = ''
    let settled = false
    const timeoutMs = options.timeoutMs || 5000

    const settle = result => {
      if (settled) return
      settled = true
      cleanupAbort()
      resolve(result)
    }

    const fail = error => {
      if (settled) return
      settled = true
      cleanupAbort()
      if (isCancelledError(error)) {
        settle({ success: false, error: '发送已取消', cancelled: true })
        return
      }
      reject(error)
    }

    const settleCancelled = () => {
      settle({ success: false, error: '发送已取消', cancelled: true })
    }

    const cleanupAbort = signal
      ? (() => {
          const onAbort = () => {
            try {
              socket.destroy()
            } catch (_) {}
            settleCancelled()
          }
          if (signal.aborted) {
            onAbort()
            return () => {}
          }
          signal.addEventListener('abort', onAbort, { once: true })
          return () => signal.removeEventListener('abort', onAbort)
        })()
      : () => {}

    socket.setTimeout(timeoutMs)
    socket.connect(options.port, options.host, () => {
      if (signal?.aborted) {
        try {
          socket.destroy()
        } catch (_) {}
        settleCancelled()
        return
      }
      if (latency.enabled && latency.mode === 'slowTransmit' && latency.ms > 0) {
        const buffer = Buffer.from(frame, 'ascii')
        writeBufferSlowly(socket, buffer, latency.ms, signal).catch(error => {
          if (!settled) fail(error)
        })
        return
      }
      socket.write(frame, 'ascii')
    })

    socket.on('data', chunk => {
      ackBuffer += chunk.toString('ascii')
      if (ackBuffer.includes('\n') || ackBuffer.includes('&&')) {
        settle({ success: true, ack: ackBuffer.trim() })
        socket.end()
      }
    })

    socket.on('timeout', () => {
      if (!settled) {
        socket.destroy()
        settle({
          success: ackBuffer.length > 0,
          ack: ackBuffer.trim() || null,
          error: ackBuffer.length > 0 ? null : '等待 ACK 超时'
        })
      }
    })

    socket.on('error', error => {
      if (!settled) fail(error)
    })

    socket.on('close', () => {
      if (!settled) {
        if (signal?.aborted) {
          settleCancelled()
          return
        }
        settle({
          success: ackBuffer.length > 0,
          ack: ackBuffer.trim() || null,
          error: ackBuffer.length > 0 ? null : '连接关闭，未收到 ACK'
        })
      }
    })
  })
}

module.exports = {
  buildFramePayload,
  buildBatchFramePayloads,
  buildRawBatchPayloads,
  normalizeRawFrame,
  splitRawFrames,
  buildFrame,
  buildBody: buildFramePayload,
  crc16Hex,
  sendSingleFrame,
  testConnection,
  sleep,
  abortAllActiveSends,
  isCancelledError,
  getLatencyOptions,
  buildQn,
  buildDataTime,
  formatDate,
  resolveCn
}
