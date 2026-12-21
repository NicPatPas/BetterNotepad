const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('host', {
  call: (...args) => ipcRenderer.invoke('betternotepad', ...args),
  listen: (key, fn) => ipcRenderer.on(key, (_, ...args) => fn(...args)),
})
