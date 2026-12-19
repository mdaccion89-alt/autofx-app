const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('autoFxUpdater', {
  onUpdateReady(callback) {
    const listener = (_event, update) => callback(update);
    ipcRenderer.on('autofx:update-ready', listener);
    return () => ipcRenderer.removeListener('autofx:update-ready', listener);
  },
  onUpdateState(callback) {
    const listener = (_event, update) => callback(update);
    ipcRenderer.on('autofx:update-state', listener);
    return () => ipcRenderer.removeListener('autofx:update-state', listener);
  },
  restartAndInstall() {
    return ipcRenderer.invoke('autofx:restart-and-install');
  },
  getUpdateStatus() {
    return ipcRenderer.invoke('autofx:get-update-status');
  },
});

contextBridge.exposeInMainWorld('autoFxWindow', {
  minimize() {
    return ipcRenderer.invoke('autofx:window-minimize');
  },
  toggleMaximize() {
    return ipcRenderer.invoke('autofx:window-toggle-maximize');
  },
  close() {
    return ipcRenderer.invoke('autofx:window-close');
  },
});
