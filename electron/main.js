const { app, BrowserWindow, ipcMain, shell } = require('electron')
const path = require('path')
const { buildFramePayload, sendSingleFrame, testConnection } = require('../src/core/hj212')

const isDev = !app.isPackaged
let mainWindow = null
let batchCancelled = false

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 960,
    minHeight: 640,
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
  return buildFramePayload(config)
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
  const count = config.count || 1
  const results = []

  for (let i = 0; i < count; i++) {
    if (batchCancelled) {
      emitLog({ type: 'info', time: new Date().toISOString(), message: '批量发送已取消' })
      break
    }

    const itemConfig = { ...config, index: i }
    try {
      const payload = buildFramePayload(itemConfig)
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
