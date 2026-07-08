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
const { buildFramePayload, buildBatchFramePayloads, buildRawBatchPayloads, sendSingleFrame, testConnection } = require('../src/core/hj212')

const isDev = !app.isPackaged
let mainWindow = null
let batchCancelled = false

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
  batchCancelled = false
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
      const result = await sendSingleFrame(payload.frame, config)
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
      await sleep(config.intervalMs)
    }
  }

  return { results, cancelled: batchCancelled }
})

ipcMain.handle('hj212:sendFrame', async (_event, config) => {
  try {
    const payload = buildFramePayload(config)
    emitLog({
      type: 'send',
      time: new Date().toISOString(),
      frame: payload.frame,
      index: 1,
      total: 1
    })
    const result = await sendSingleFrame(payload.frame, config)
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
  batchCancelled = false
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
      const result = await sendSingleFrame(payload.frame, config)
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
      await sleep(config.intervalMs)
    }
  }

  return { results, cancelled: batchCancelled }
})

ipcMain.handle('hj212:cancelSend', () => {
  batchCancelled = true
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

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

app.whenReady().then(createWindow)

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow()
})
