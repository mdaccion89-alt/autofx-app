const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('autoFxUpdater', {
  onUpdateReady(callback) {
    const listener = (_event, update) => callback(update);
    ipcRenderer.on('autofx:update-ready', listener);
    return () => ipcRenderer.removeListener('autofx:update-ready', listener);
  },
  restartAndInstall() {
    return ipcRenderer.invoke('autofx:restart-and-install');
  },
  getUpdateStatus() {
    return ipcRenderer.invoke('autofx:get-update-status');
  },
});
