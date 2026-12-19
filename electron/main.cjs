const { app, BrowserWindow, Menu, net, protocol, ipcMain, session } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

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
const liveAppUrl = 'https://mdaccion89-alt.github.io/autofx-app/';
const localAppUrl = 'autofx://app/index.html';
const liveProbeTimeoutMs = 2500;
const updateStatus = { state: 'idle', progress: 0 };

function withCacheBuster(url) {
  const cacheBusted = new URL(url);
  cacheBusted.searchParams.set('autofx_boot', Date.now().toString());
  return cacheBusted.href;
}

function isTrustedAppUrl(rawUrl) {
  try {
    const url = new URL(rawUrl);
    if (url.protocol === 'autofx:' && url.hostname === 'app') return true;
    if (url.origin === new URL(liveAppUrl).origin && url.pathname.startsWith('/autofx-app/')) return true;
    return url.origin === new URL(devServerUrl).origin;
  } catch {
    return false;
  }
}

async function findReachableLiveApp() {
  if (!net.isOnline()) return null;
  const candidateUrl = withCacheBuster(liveAppUrl);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), liveProbeTimeoutMs);
  try {
    const response = await net.fetch(candidateUrl, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    const reachable = response.ok && (response.headers.get('content-type') || '').toLowerCase().includes('text/html');
    await response.body?.cancel();
    return reachable ? candidateUrl : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function loadPackagedApp(window) {
  // Render the bundled editor immediately while checking whether Pages is reachable.
  const localLoad = window.loadURL(localAppUrl).catch(() => {});
  const liveUrl = await findReachableLiveApp();
  await localLoad;
  if (!liveUrl || window.isDestroyed()) return;

  try {
    await session.defaultSession.clearCache();
    if (window.isDestroyed()) return;
    await window.loadURL(liveUrl);
  } catch {
    if (!window.isDestroyed()) await window.loadURL(localAppUrl).catch(() => {});
  }
}

ipcMain.handle('autofx:restart-and-install', () => {
  // App updates are delivered from Pages; do not download or launch an installer.
  return false;
});
ipcMain.handle('autofx:get-update-status', () => updateStatus);
ipcMain.handle('autofx:window-minimize', (event) => BrowserWindow.fromWebContents(event.sender)?.minimize());
ipcMain.handle('autofx:window-toggle-maximize', (event) => {
  const window = BrowserWindow.fromWebContents(event.sender);
  if (!window) return false;
  if (window.isMaximized()) window.unmaximize();
  else window.maximize();
  return window.isMaximized();
});
ipcMain.handle('autofx:window-close', (event) => BrowserWindow.fromWebContents(event.sender)?.close());

function createMainWindow() {
  const window = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: '#07070c',
    frame: false,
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
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event, url) => {
    if (!isTrustedAppUrl(url)) event.preventDefault();
  });

  if (app.isPackaged) {
    void loadPackagedApp(window);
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
    '.tflite': 'application/octet-stream',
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

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('window-all-closed', () => {
  app.quit();
});
