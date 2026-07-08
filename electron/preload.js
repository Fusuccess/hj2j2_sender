const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('hj212', {
  previewFrame: config => ipcRenderer.invoke('hj212:previewFrame', config),
  previewRawFrame: config => ipcRenderer.invoke('hj212:previewRawFrame', config),
  sendFrame: config => ipcRenderer.invoke('hj212:sendFrame', config),
  sendBatch: config => ipcRenderer.invoke('hj212:sendBatch', config),
  sendRawBatch: config => ipcRenderer.invoke('hj212:sendRawBatch', config),
  cancelSend: () => ipcRenderer.invoke('hj212:cancelSend'),
  testConnection: config => ipcRenderer.invoke('hj212:testConnection', config),
  openExternal: url => ipcRenderer.invoke('hj212:openExternal', url),
  onLog: callback => {
    const handler = (_event, entry) => callback(entry)
    ipcRenderer.on('hj212:log', handler)
    return () => ipcRenderer.removeListener('hj212:log', handler)
  }
})
