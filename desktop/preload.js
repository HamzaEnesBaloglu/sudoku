// Exposes a small, safe window API to the game page: window.desk
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desk', {
  get: () => ipcRenderer.invoke('desk:get'),
  set: (o) => ipcRenderer.invoke('desk:set', o),
  onChange: (cb) => ipcRenderer.on('desk:state', (_e, st) => cb(st)),
  media: {
    available: ['win32', 'darwin', 'linux'].includes(process.platform),
    get: () => ipcRenderer.invoke('media:get'),
    cmd: (c) => ipcRenderer.invoke('media:cmd', c)
  }
});
