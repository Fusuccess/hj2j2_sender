const path = require('path')

// Windows 打包后若 cwd 不在 exe 目录，Chromium 会找不到 icudtl.dat 并在 cwd 生成 debug.log
if (process.platform === 'win32') {
  try {
    process.chdir(path.dirname(process.execPath))
  } catch (_) {}
}

const { app, BrowserWindow, ipcMain, shell } = require('electron')
const fs = require('fs')

if (process.platform === 'win32' && app.isPackaged) {
  app.commandLine.appendSwitch('icu-data-dir', path.dirname(process.execPath))
}
app.commandLine.appendSwitch('disable-logging')
const {
  buildFramePayload,
  buildBatchFramePayloads,
  buildRawBatchPayloads,
  sendSingleFrame,
  testConnection,
  getLatencyOptions,
  sleep: sleepMs,
  abortAllActiveSends,
  isCancelledError
} = require('../src/core/hj212')
const {
  buildConcurrentRoundPayloads,
  validateConcurrentConfig
} = require('../src/core/concurrentSend')

const isDev = !app.isPackaged
let mainWindow = null
let batchCancelled = false
let sendAbortController = null
const CONCURRENT_MAX_STORED_RESULTS = 100

function getSendSignal() {
  return sendAbortController?.signal
}

function beginSendTask() {
  batchCancelled = false
  if (sendAbortController) {
    sendAbortController.abort()
  }
  sendAbortController = new AbortController()
}

function cancelActiveSendTask() {
  batchCancelled = true
  if (sendAbortController) {
    sendAbortController.abort()
  }
  abortAllActiveSends()
}

function resolveAppIcon() {
  const iconPath = path.join(__dirname, '../build/icon.png')
  return fs.existsSync(iconPath) ? iconPath : undefined
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    icon: resolveAppIcon(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
    title: 'HJ212 模拟发送程序'
  })

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  mainWindow.on('close', () => {
    cancelActiveSendTask()
  })
}

function emitLog(entry) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('hj212:log', entry)
  }
}

ipcMain.handle('hj212:previewFrame', (_event, config) => {
  const count = Number(config.count) || 1
  if (count > 1) {
    const payloads = buildBatchFramePayloads(config)
    return {
      batch: true,
      payloads: payloads.map((payload, index) => ({
        index,
        dataTime: payload.dataTime,
        frame: payload.frame,
        body: payload.body,
        cp: payload.cp
      }))
    }
  }
  return { batch: false, ...buildFramePayload(config) }
})

ipcMain.handle('hj212:previewRawFrame', (_event, config) => {
  const payloads = buildRawBatchPayloads(config)
  return {
    payloads: payloads.map((payload, index) => ({
      index,
      frame: payload.frame,
      body: payload.body
    }))
  }
})

ipcMain.handle('hj212:sendRawBatch', async (_event, config) => {
  beginSendTask()
  const signal = getSendSignal()
  const payloads = buildRawBatchPayloads(config)
  const count = payloads.length
  const results = []

  for (let i = 0; i < count; i++) {
    if (batchCancelled) {
      emitLog({ type: 'info', time: new Date().toISOString(), message: '批量发送已取消' })
      break
    }

    const payload = payloads[i]
    try {
      emitLog({
        type: 'send',
        time: new Date().toISOString(),
        frame: payload.frame,
        index: i + 1,
        total: count
      })
      const result = await sendFrameWithLatency(
        payload.frame,
        config,
        { index: i + 1, total: count },
        { signal }
      )
      emitLog({
        type: result.success ? 'ack' : 'error',
        time: new Date().toISOString(),
        ack: result.ack,
        error: result.error,
        index: i + 1,
        total: count
      })
      results.push({ ...result, frame: payload.frame })
    } catch (error) {
      emitLog({
        type: 'error',
        time: new Date().toISOString(),
        error: error.message,
        index: i + 1,
        total: count
      })
      results.push({ success: false, error: error.message })
    }

    if (i < count - 1 && config.intervalMs > 0) {
      try {
        await sleepMs(config.intervalMs, signal)
      } catch (error) {
        if (isCancelledError(error)) break
        throw error
      }
    }
  }

  return { results, cancelled: batchCancelled }
})

ipcMain.handle('hj212:previewConcurrent', (_event, config) => {
  validateConcurrentConfig(config)
  const payloads = buildConcurrentRoundPayloads(config, 0)
  return {
    payloads: payloads.map((payload, index) => ({
      index,
      mn: payload.mn,
      period: payload.period,
      dataTime: payload.dataTime,
      frame: payload.frame,
      body: payload.body
    }))
  }
})

ipcMain.handle('hj212:sendConcurrent', async (_event, config) => {
  beginSendTask()
  const signal = getSendSignal()
  validateConcurrentConfig(config)

  const runMode = config.concurrentRunMode === 'duration' ? 'duration' : 'count'
  const intervalMs = Number(config.intervalMs) || 0
  const maxRounds = runMode === 'count' ? Number(config.concurrentRoundCount) || 1 : Infinity
  const durationMs = runMode === 'duration' ? (Number(config.concurrentDurationSec) || 60) * 1000 : 0
  const startTime = Date.now()
  const results = []
  let roundIndex = 0
  let successTotal = 0
  let failTotal = 0
  let lastProgressAt = startTime

  const shouldContinue = () => {
    if (batchCancelled) return false
    if (runMode === 'count') return roundIndex < maxRounds
    return Date.now() - startTime < durationMs
  }

  emitLog({
    type: 'info',
    time: new Date().toISOString(),
    message:
      runMode === 'duration'
        ? `开始并发发送，持续 ${Math.floor(durationMs / 1000)} 秒（日志按轮汇总，不含完整报文）`
        : `开始并发发送，共 ${maxRounds} 轮（日志按轮汇总，不含完整报文）`
  })

  while (shouldContinue()) {
    const roundNum = roundIndex + 1
    const payloads = buildConcurrentRoundPayloads(config, roundIndex)

    const roundResults = await Promise.all(
      payloads.map(async (payload, deviceIndex) => {
        const meta = {
          index: deviceIndex + 1,
          total: payloads.length,
          mn: payload.mn,
          round: roundNum
        }
        try {
          const result = await sendFrameWithLatency(payload.frame, config, meta, {
            compactLog: true,
            signal
          })
          if (result.cancelled) {
            return {
              success: false,
              error: '发送已取消',
              cancelled: true,
              mn: payload.mn,
              period: payload.period,
              round: roundNum
            }
          }
          return {
            success: result.success,
            ack: result.ack,
            error: result.error,
            mn: payload.mn,
            period: payload.period,
            round: roundNum
          }
        } catch (error) {
          return {
            success: false,
            error: error.message,
            mn: payload.mn,
            period: payload.period,
            round: roundNum
          }
        }
      })
    )

    summarizeConcurrentRound(roundNum, roundResults)

    const roundSuccess = roundResults.filter(item => item.success).length
    successTotal += roundSuccess
    failTotal += roundResults.length - roundSuccess
    results.push(...roundResults)
    trimConcurrentResults(results)
    roundIndex++

    const now = Date.now()
    if (now - lastProgressAt >= 10000) {
      emitLog({
        type: 'info',
        time: new Date().toISOString(),
        message: `并发进行中：已运行 ${Math.floor((now - startTime) / 1000)} 秒，完成 ${roundIndex} 轮`
      })
      lastProgressAt = now
    }

    if (!shouldContinue()) break
    if (intervalMs > 0) {
      try {
        await sleepMs(intervalMs, signal)
      } catch (error) {
        if (isCancelledError(error)) break
        throw error
      }
    } else {
      await yieldEventLoop()
    }
  }

  if (batchCancelled) {
    emitLog({ type: 'info', time: new Date().toISOString(), message: '并发发送已取消' })
  }

  return {
    results,
    cancelled: batchCancelled,
    rounds: roundIndex,
    stats: {
      success: successTotal,
      fail: failTotal,
      total: successTotal + failTotal
    }
  }
})

ipcMain.handle('hj212:sendFrame', async (_event, config) => {
  beginSendTask()
  const signal = getSendSignal()
  try {
    const payload = buildFramePayload(config)
    emitLog({
      type: 'send',
      time: new Date().toISOString(),
      frame: payload.frame,
      index: 1,
      total: 1
    })
    const result = await sendFrameWithLatency(
      payload.frame,
      config,
      { index: 1, total: 1 },
      { signal }
    )
    emitLog({
      type: result.success ? 'ack' : 'error',
      time: new Date().toISOString(),
      ack: result.ack,
      error: result.error,
      index: 1,
      total: 1
    })
    return { ...result, frame: payload.frame, body: payload.body, cp: payload.cp }
  } catch (error) {
    emitLog({
      type: 'error',
      time: new Date().toISOString(),
      error: error.message,
      index: 1,
      total: 1
    })
    return { success: false, error: error.message }
  }
})

ipcMain.handle('hj212:sendBatch', async (_event, config) => {
  beginSendTask()
  const signal = getSendSignal()
  const payloads = buildBatchFramePayloads(config)
  const count = payloads.length
  const results = []

  for (let i = 0; i < count; i++) {
    if (batchCancelled) {
      emitLog({ type: 'info', time: new Date().toISOString(), message: '批量发送已取消' })
      break
    }

    const payload = payloads[i]
    try {
      emitLog({
        type: 'send',
        time: new Date().toISOString(),
        frame: payload.frame,
        index: i + 1,
        total: count
      })
      const result = await sendFrameWithLatency(
        payload.frame,
        config,
        { index: i + 1, total: count },
        { signal }
      )
      emitLog({
        type: result.success ? 'ack' : 'error',
        time: new Date().toISOString(),
        ack: result.ack,
        error: result.error,
        index: i + 1,
        total: count
      })
      results.push({ ...result, frame: payload.frame, dataTime: payload.dataTime })
    } catch (error) {
      emitLog({
        type: 'error',
        time: new Date().toISOString(),
        error: error.message,
        index: i + 1,
        total: count
      })
      results.push({ success: false, error: error.message })
    }

    if (i < count - 1 && config.intervalMs > 0) {
      try {
        await sleepMs(config.intervalMs, signal)
      } catch (error) {
        if (isCancelledError(error)) break
        throw error
      }
    }
  }

  return { results, cancelled: batchCancelled }
})

ipcMain.handle('hj212:cancelSend', () => {
  cancelActiveSendTask()
})

ipcMain.handle('hj212:testConnection', async (_event, config) => {
  const target = `${config.host}:${config.port}`
  emitLog({
    type: 'test',
    time: new Date().toISOString(),
    message: `正在测试连接 ${target}...`
  })
  const result = await testConnection(config)
  emitLog({
    type: result.success ? 'test' : 'error',
    time: new Date().toISOString(),
    message: result.success ? result.message : result.error
  })
  return result
})

ipcMain.handle('hj212:openExternal', (_event, url) => {
  if (url && /^https?:\/\//i.test(url)) {
    shell.openExternal(url)
  }
})

function pickSendOptions(config) {
  return {
    host: config.host,
    port: config.port,
    timeoutMs: config.timeoutMs,
    simulateLatency: config.simulateLatency,
    latencyMs: config.latencyMs,
    latencyMode: config.latencyMode
  }
}

function latencyLogMessage(config) {
  const latency = getLatencyOptions(config)
  if (!latency.enabled || latency.ms <= 0) return null
  if (latency.mode === 'slowTransmit') {
    return `模拟弱网慢速传输，预计耗时约 ${latency.ms}ms`
  }
  return `模拟网络延迟，发送前等待 ${latency.ms}ms`
}

async function applyLatencyLog(config, meta, options = {}) {
  if (options.compactLog) return
  const message = latencyLogMessage(config)
  if (!message) return
  emitLog({
    type: 'latency',
    time: new Date().toISOString(),
    message,
    ...meta
  })
}

async function sendFrameWithLatency(frame, config, meta, options = {}) {
  const { compactLog, signal } = options
  if (signal?.aborted || batchCancelled) {
    return { success: false, error: '发送已取消', cancelled: true }
  }
  await applyLatencyLog(config, meta, { compactLog })
  if (signal?.aborted || batchCancelled) {
    return { success: false, error: '发送已取消', cancelled: true }
  }
  return sendSingleFrame(frame, pickSendOptions(config), { signal })
}

function yieldEventLoop() {
  return new Promise(resolve => setImmediate(resolve))
}

function summarizeConcurrentRound(roundNum, roundResults) {
  const successCount = roundResults.filter(item => item.success).length
  const failCount = roundResults.length - successCount
  emitLog({
    type: 'info',
    time: new Date().toISOString(),
    message: `第 ${roundNum} 轮完成：成功 ${successCount}/${roundResults.length}${
      failCount > 0 ? `，失败 ${failCount}` : ''
    }`,
    round: roundNum
  })

  roundResults
    .filter(item => !item.success)
    .forEach(item => {
      emitLog({
        type: 'error',
        time: new Date().toISOString(),
        error: item.error || '发送失败',
        mn: item.mn,
        round: roundNum
      })
    })
}

function trimConcurrentResults(results) {
  if (results.length <= CONCURRENT_MAX_STORED_RESULTS) return
  results.splice(0, results.length - CONCURRENT_MAX_STORED_RESULTS)
}

app.whenReady().then(createWindow)

app.on('before-quit', () => {
  cancelActiveSendTask()
})

app.on('window-all-closed', () => {
  cancelActiveSendTask()
  if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow()
})
