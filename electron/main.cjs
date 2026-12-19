const { app, BrowserWindow, Menu, net, protocol, ipcMain } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { autoUpdater } = require('electron-updater');

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'autofx',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      stream: true,
      corsEnabled: true,
      codeCache: true,
    },
  },
]);

const devServerUrl = process.env.VITE_DEV_SERVER_URL || 'http://127.0.0.1:5173';
const updateCheckInterval = 5 * 60 * 1000;
let downloadedUpdateInfo = null;
let updateStatus = { state: 'idle', progress: 0 };

function publishUpdateStatus(nextStatus) {
  updateStatus = { ...updateStatus, ...nextStatus };
  for (const window of BrowserWindow.getAllWindows()) {
    window.webContents.send('autofx:update-state', updateStatus);
  }
}

autoUpdater.autoDownload = true;
autoUpdater.autoInstallOnAppQuit = true;
autoUpdater.on('checking-for-update', () => {
  publishUpdateStatus({ state: 'checking', progress: 0, version: undefined, transferred: undefined, total: undefined });
});
autoUpdater.on('update-available', (info) => {
  publishUpdateStatus({ state: 'downloading', progress: 0, version: info.version });
});
autoUpdater.on('download-progress', (progress) => {
  publishUpdateStatus({
    state: 'downloading',
    progress: Math.max(0, Math.min(100, progress.percent ?? 0)),
    transferred: progress.transferred,
    total: progress.total,
  });
});
autoUpdater.on('update-not-available', () => {
  publishUpdateStatus({ state: 'idle', progress: 0, version: undefined, transferred: undefined, total: undefined });
});
autoUpdater.on('update-downloaded', (info) => {
  downloadedUpdateInfo = { version: info.version };
  publishUpdateStatus({ state: 'ready', progress: 100, version: info.version });
  for (const window of BrowserWindow.getAllWindows()) {
    window.webContents.send('autofx:update-ready', downloadedUpdateInfo);
  }
});
autoUpdater.on('error', () => {
  publishUpdateStatus({ state: 'idle', progress: 0, version: undefined, transferred: undefined, total: undefined });
  // Update checks are best-effort; keep startup quiet when offline or a release is unavailable.
});

function checkForUpdatesWhenOnline() {
  if (!app.isPackaged || !net.isOnline()) return;
  void autoUpdater.checkForUpdates().catch(() => {});
}

ipcMain.handle('autofx:restart-and-install', () => {
  if (!app.isPackaged) return false;
  autoUpdater.quitAndInstall(false, true);
  return true;
});
ipcMain.handle('autofx:get-update-status', () => updateStatus);

function createMainWindow() {
  const window = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: '#07070c',
    icon: path.join(__dirname, '..', app.isPackaged ? 'dist' : 'public', 'logo.png'),
    title: 'AutoFX — Editor de Video Automático',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  window.removeMenu();
  window.setMenuBarVisibility(false);

  if (app.isPackaged) {
    void window.loadURL('autofx://app/index.html');
  } else {
    void window.loadURL(devServerUrl);
  }
}

function registerAppProtocol() {
  const appRoot = path.resolve(__dirname, '..', 'dist');
  const contentTypes = {
    '.css': 'text/css; charset=utf-8',
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.task': 'application/octet-stream',
    '.wasm': 'application/wasm',
  };

  protocol.handle('autofx', async (request) => {
    const pathname = decodeURIComponent(new URL(request.url).pathname).replace(/^\/+/, '');
    const filePath = path.resolve(appRoot, pathname || 'index.html');
    if (filePath !== appRoot && !filePath.startsWith(`${appRoot}${path.sep}`)) {
      return new Response('Not found', { status: 404 });
    }
    const response = await net.fetch(pathToFileURL(filePath).href);
    const contentType = contentTypes[path.extname(filePath).toLowerCase()];
    if (!response.ok || !contentType) return response;

    const headers = new Headers(response.headers);
    headers.set('Content-Type', contentType);
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  });
}

Menu.setApplicationMenu(null);

app.whenReady().then(() => {
  if (app.isPackaged) registerAppProtocol();
  createMainWindow();
  checkForUpdatesWhenOnline();
  const updateCheckTimer = setInterval(checkForUpdatesWhenOnline, updateCheckInterval);
  updateCheckTimer.unref();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('window-all-closed', () => {
  app.quit();
});
