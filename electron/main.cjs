const { app, BrowserWindow, Menu, net, protocol, ipcMain, session, dialog } = require('electron');
const fs = require('node:fs');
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
  {
    scheme: 'autofx-media',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      stream: true,
      corsEnabled: true,
    },
  },
]);

const devServerUrl = process.env.VITE_DEV_SERVER_URL || 'http://127.0.0.1:5173';
const liveAppUrl = 'https://mdaccion89-alt.github.io/autofx-app/';
const liveAppFilterPattern = 'https://mdaccion89-alt.github.io/autofx-app/*';
const localDistIndexPath = path.join(__dirname, '..', 'dist', 'index.html');
const updateStatus = { state: 'idle', progress: 0 };

const ALLOWED_VIDEO_EXTENSIONS = new Set(['.mp4', '.webm', '.mov', '.mkv', '.avi', '.m4v']);
const SAFE_PROJECT_ID_RE = /^[a-zA-Z0-9_-]{1,80}$/;
const VIDEO_CONTENT_TYPES = {
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.mkv': 'video/x-matroska',
  '.avi': 'video/x-msvideo',
};

function getProjectsDir() {
  const dir = path.join(app.getPath('documents'), 'AutoFX Projects');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function getIndexFilePath() {
  return path.join(getProjectsDir(), 'index.json');
}

function sanitizeProjectId(rawId) {
  const id = String(rawId || '').trim();
  if (!SAFE_PROJECT_ID_RE.test(id)) {
    throw new Error('ID de proyecto inválido.');
  }
  return id;
}

function getProjectFilePath(rawId) {
  const id = sanitizeProjectId(rawId);
  const dir = getProjectsDir();
  const resolved = path.resolve(dir, `${id}.autofx.json`);
  if (!resolved.startsWith(`${dir}${path.sep}`)) {
    throw new Error('Ruta de proyecto no permitida.');
  }
  return resolved;
}

function atomicWriteFileSync(targetPath, content) {
  const tempPath = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tempPath, content, 'utf8');
  fs.renameSync(tempPath, targetPath);
}

function isReadableVideoFile(filePath) {
  if (!filePath || typeof filePath !== 'string' || !path.isAbsolute(filePath)) return false;
  const ext = path.extname(filePath).toLowerCase();
  if (!ALLOWED_VIDEO_EXTENSIONS.has(ext)) return false;
  try {
    return fs.existsSync(filePath) && fs.statSync(filePath).isFile();
  } catch {
    return false;
  }
}

function buildMediaUrl(filePath) {
  return `autofx-media://local/?path=${encodeURIComponent(filePath)}`;
}

function readProjectsIndex() {
  const indexPath = getIndexFilePath();
  if (fs.existsSync(indexPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
      if (Array.isArray(parsed)) return parsed;
    } catch {
      // Rebuild index below if corrupted.
    }
  }
  const dir = getProjectsDir();
  const rebuilt = [];
  for (const entry of fs.readdirSync(dir)) {
    if (!entry.endsWith('.autofx.json')) continue;
    const id = entry.slice(0, -'.autofx.json'.length);
    if (!SAFE_PROJECT_ID_RE.test(id)) continue;
    try {
      const raw = JSON.parse(fs.readFileSync(path.join(dir, entry), 'utf8'));
      rebuilt.push({
        id,
        name: typeof raw.name === 'string' && raw.name ? raw.name : id,
        thumbnail: typeof raw.thumbnail === 'string' ? raw.thumbnail : '',
        savedAt: typeof raw.savedAt === 'number' ? raw.savedAt : fs.statSync(path.join(dir, entry)).mtimeMs,
        videoPath: typeof raw.videoPath === 'string' ? raw.videoPath : '',
        videoName: typeof raw.videoName === 'string' ? raw.videoName : (raw.project?.video?.name || ''),
        duration: typeof raw.duration === 'number' ? raw.duration : (raw.project?.video?.duration || 0),
      });
    } catch {
      // Skip unreadable project file.
    }
  }
  rebuilt.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
  try {
    atomicWriteFileSync(indexPath, JSON.stringify(rebuilt, null, 2));
  } catch {
    // Ignore write failure during read fallback.
  }
  return rebuilt;
}

function writeProjectsIndex(entries) {
  const sorted = [...entries].sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
  atomicWriteFileSync(getIndexFilePath(), JSON.stringify(sorted, null, 2));
  return sorted;
}

function isTrustedAppUrl(rawUrl) {
  try {
    const url = new URL(rawUrl);
    if (url.protocol === 'autofx:' && url.hostname === 'app') return true;
    if (url.protocol === 'file:' && path.resolve(decodeURIComponent(url.pathname)) === path.resolve(localDistIndexPath)) return true;
    if (url.protocol === 'file:' && rawUrl === pathToFileURL(localDistIndexPath).href) return true;
    if (url.origin === new URL(liveAppUrl).origin && url.pathname.startsWith('/autofx-app/')) return true;
    return url.origin === new URL(devServerUrl).origin;
  } catch {
    return false;
  }
}

function disableGitHubPagesCaching() {
  session.defaultSession.webRequest.onHeadersReceived(
    { urls: [liveAppFilterPattern] },
    (details, callback) => {
      const responseHeaders = { ...(details.responseHeaders || {}) };
      for (const headerName of Object.keys(responseHeaders)) {
        const lower = headerName.toLowerCase();
        if (lower === 'cache-control' || lower === 'pragma' || lower === 'expires') {
          delete responseHeaders[headerName];
        }
      }
      responseHeaders['Cache-Control'] = ['no-store, no-cache, must-revalidate'];
      responseHeaders['Pragma'] = ['no-cache'];
      responseHeaders['Expires'] = ['0'];
      callback({ responseHeaders });
    },
  );
}

async function clearLiveAppCacheAndWorkers() {
  try {
    await session.defaultSession.clearCache();
  } catch {
    // Non-fatal; continue loading fresh URL.
  }
  try {
    await session.defaultSession.clearStorageData({
      storages: ['serviceworkers', 'cachestorage'],
    });
  } catch {
    // Non-fatal; keep IndexedDB and localStorage untouched for saved projects.
  }
}

async function loadPackagedApp(mainWindow) {
  await clearLiveAppCacheAndWorkers();
  if (mainWindow.isDestroyed()) return;

  let fallbackLoaded = false;
  const loadLocalFallback = () => {
    if (fallbackLoaded || mainWindow.isDestroyed()) return;
    fallbackLoaded = true;
    void mainWindow.loadFile(localDistIndexPath).catch(() => {});
  };

  mainWindow.webContents.on('did-fail-load', (_event, errorCode, _errorDescription, validatedURL, isMainFrame) => {
    if (!isMainFrame || errorCode === -3) return;
    if (typeof validatedURL === 'string' && validatedURL.startsWith(liveAppUrl)) {
      loadLocalFallback();
    }
  });

  if (!net.isOnline()) {
    loadLocalFallback();
    return;
  }

  const freshLiveUrl = `${liveAppUrl}?t=${Date.now()}`;
  try {
    await mainWindow.loadURL(freshLiveUrl, {
      extraHeaders: 'pragma: no-cache\nCache-Control: no-store, no-cache, must-revalidate\n',
    });
  } catch {
    loadLocalFallback();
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

ipcMain.handle('save-project', (_event, payload) => {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Datos de proyecto inválidos.');
  }
  const id = sanitizeProjectId(payload.id);
  const name = typeof payload.name === 'string' && payload.name.trim() ? payload.name.trim() : id;
  const thumbnail = typeof payload.thumbnail === 'string' ? payload.thumbnail : '';
  const savedAt = typeof payload.savedAt === 'number' && Number.isFinite(payload.savedAt) ? payload.savedAt : Date.now();
  const videoPath = typeof payload.videoPath === 'string' ? payload.videoPath : '';
  const videoName = typeof payload.videoName === 'string' ? payload.videoName : (payload.project?.video?.name || '');
  const duration = typeof payload.duration === 'number' && Number.isFinite(payload.duration)
    ? payload.duration
    : (Number.isFinite(payload.project?.video?.duration) ? payload.project.video.duration : 0);

  const filePath = getProjectFilePath(id);
  const diskRecord = {
    format: 'autofx-project-disk',
    version: 1,
    id,
    name,
    thumbnail,
    savedAt,
    videoPath,
    videoName,
    duration,
    project: payload.project,
  };
  atomicWriteFileSync(filePath, JSON.stringify(diskRecord));

  const indexEntries = readProjectsIndex().filter((entry) => entry && entry.id !== id);
  indexEntries.unshift({
    id,
    name,
    thumbnail,
    savedAt,
    videoPath,
    videoName,
    duration,
    videoMissing: videoPath ? !isReadableVideoFile(videoPath) : false,
  });
  writeProjectsIndex(indexEntries);

  return {
    ok: true,
    id,
    savedAt,
    filePath,
    projectsDir: getProjectsDir(),
  };
});

ipcMain.handle('list-projects', () => {
  const entries = readProjectsIndex();
  const enriched = entries
    .filter((entry) => entry && typeof entry.id === 'string' && SAFE_PROJECT_ID_RE.test(entry.id))
    .map((entry) => {
      const filePath = getProjectFilePath(entry.id);
      if (!fs.existsSync(filePath)) return null;
      const videoPath = typeof entry.videoPath === 'string' ? entry.videoPath : '';
      return {
        id: entry.id,
        name: typeof entry.name === 'string' ? entry.name : entry.id,
        thumbnail: typeof entry.thumbnail === 'string' ? entry.thumbnail : '',
        savedAt: typeof entry.savedAt === 'number' ? entry.savedAt : 0,
        videoPath,
        videoName: typeof entry.videoName === 'string' ? entry.videoName : '',
        duration: typeof entry.duration === 'number' ? entry.duration : 0,
        videoMissing: videoPath ? !isReadableVideoFile(videoPath) : false,
      };
    })
    .filter(Boolean)
    .sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));

  try {
    writeProjectsIndex(enriched);
  } catch {
    // Non-fatal if index cannot be refreshed during read.
  }
  return enriched;
});

ipcMain.handle('load-project', (_event, rawId) => {
  const filePath = getProjectFilePath(rawId);
  if (!fs.existsSync(filePath)) {
    return null;
  }
  const diskRecord = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const videoPath = typeof diskRecord.videoPath === 'string' ? diskRecord.videoPath : '';
  const hasVideoOnDisk = videoPath ? isReadableVideoFile(videoPath) : false;
  return {
    id: diskRecord.id || rawId,
    name: diskRecord.name || rawId,
    thumbnail: diskRecord.thumbnail || '',
    savedAt: diskRecord.savedAt || 0,
    videoPath,
    videoName: diskRecord.videoName || diskRecord.project?.video?.name || '',
    duration: typeof diskRecord.duration === 'number' ? diskRecord.duration : (diskRecord.project?.video?.duration || 0),
    videoMissing: videoPath ? !hasVideoOnDisk : true,
    mediaUrl: hasVideoOnDisk ? buildMediaUrl(videoPath) : '',
    project: diskRecord.project,
  };
});

ipcMain.handle('delete-project', (_event, rawId) => {
  const id = sanitizeProjectId(rawId);
  const filePath = getProjectFilePath(id);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
  const remaining = readProjectsIndex().filter((entry) => entry && entry.id !== id);
  writeProjectsIndex(remaining);
  return { ok: true, id };
});

ipcMain.handle('open-video-dialog', async (event) => {
  const owner = BrowserWindow.fromWebContents(event.sender) || undefined;
  const result = await dialog.showOpenDialog(owner, {
    title: 'Seleccionar video',
    properties: ['openFile'],
    filters: [
      { name: 'Videos', extensions: ['mp4', 'webm', 'mov', 'mkv', 'avi', 'm4v'] },
    ],
  });
  if (result.canceled || !result.filePaths.length) {
    return { canceled: true, filePath: '', name: '', size: 0, mediaUrl: '' };
  }
  const filePath = result.filePaths[0];
  let size = 0;
  try {
    size = fs.statSync(filePath).size;
  } catch {
    size = 0;
  }
  return {
    canceled: false,
    filePath,
    name: path.basename(filePath),
    size,
    mediaUrl: buildMediaUrl(filePath),
  };
});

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

function registerMediaProtocol() {
  protocol.handle('autofx-media', async (request) => {
    try {
      const parsed = new URL(request.url);
      const rawPath = parsed.searchParams.get('path') || '';
      const filePath = decodeURIComponent(rawPath);
      if (!isReadableVideoFile(filePath)) {
        return new Response('Video file not found', { status: 404 });
      }
      const ext = path.extname(filePath).toLowerCase();
      const response = await net.fetch(pathToFileURL(filePath).href, {
        headers: request.headers,
      });
      const headers = new Headers(response.headers);
      if (VIDEO_CONTENT_TYPES[ext]) {
        headers.set('Content-Type', VIDEO_CONTENT_TYPES[ext]);
      }
      headers.set('Access-Control-Allow-Origin', '*');
      headers.set('Accept-Ranges', 'bytes');
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    } catch {
      return new Response('Invalid media request', { status: 400 });
    }
  });
}

Menu.setApplicationMenu(null);

app.whenReady().then(() => {
  try {
    getProjectsDir();
  } catch {
    // Non-fatal if Documents folder is temporarily unavailable.
  }
  disableGitHubPagesCaching();
  registerMediaProtocol();
  if (app.isPackaged) registerAppProtocol();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('window-all-closed', () => {
  app.quit();
});
