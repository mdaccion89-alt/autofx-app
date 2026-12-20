const { contextBridge, ipcRenderer, webUtils } = require('electron');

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

contextBridge.exposeInMainWorld('autoFxProjects', {
  saveProject(payload) {
    return ipcRenderer.invoke('save-project', payload);
  },
  listProjects() {
    return ipcRenderer.invoke('list-projects');
  },
  loadProject(id) {
    return ipcRenderer.invoke('load-project', id);
  },
  deleteProject(id) {
    return ipcRenderer.invoke('delete-project', id);
  },
  openVideoDialog() {
    return ipcRenderer.invoke('open-video-dialog');
  },
  getPathForFile(file) {
    try {
      return webUtils && typeof webUtils.getPathForFile === 'function' ? webUtils.getPathForFile(file) : '';
    } catch {
      return '';
    }
  },
  buildMediaUrl(filePath) {
    return filePath ? `autofx-media://local/?path=${encodeURIComponent(filePath)}` : '';
  },
});
