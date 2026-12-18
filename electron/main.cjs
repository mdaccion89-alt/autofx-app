const { app, BrowserWindow, Menu, net, protocol } = require('electron');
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

function createMainWindow() {
  const window = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: '#09090b',
    title: 'AutoFX — Editor de Video Automático',
    autoHideMenuBar: true,
    webPreferences: {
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
  protocol.handle('autofx', (request) => {
    const pathname = decodeURIComponent(new URL(request.url).pathname).replace(/^\/+/, '');
    const filePath = path.resolve(appRoot, pathname || 'index.html');
    if (filePath !== appRoot && !filePath.startsWith(`${appRoot}${path.sep}`)) {
      return new Response('Not found', { status: 404 });
    }
    return net.fetch(pathToFileURL(filePath).href);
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
