/**
 * Persistent project storage for AutoFX.
 * - In Electron: saves each project as `<id>.autofx.json` inside `Documentos/AutoFX Projects/`
 *   with a live `index.json` metadata catalog and real disk `videoPath` (`autofx-media://`),
 *   plus mirrors metadata/state in IndexedDB as a dual backup.
 * - In browser/web mode: saves project JSON and raw video/audio/background `Blob`s separately
 *   in IndexedDB (`autofx-projects-db`), avoiding localStorage's 5 MB limit.
 */

const DB_NAME = 'autofx-projects-db';
const DB_VERSION = 1;
const STORE_PROJECTS = 'projects';
const STORE_VIDEOS = 'videos';
const MAX_INDEXEDDB_PROJECTS = 30;

export interface PersistentProjectSummary {
  id: string;
  name: string;
  thumbnail: string;
  savedAt: number;
  videoPath: string;
  videoName: string;
  duration: number;
  videoMissing: boolean;
  source: 'disk' | 'indexeddb' | 'both';
}

export interface PersistentProjectRecord<TProject = unknown> extends PersistentProjectSummary {
  project: TProject;
  videoBlob: Blob | null;
  videoType: string;
  videoLastModified: number;
  audioBlob: Blob | null;
  audioName: string;
  audioType: string;
  chromaBackgroundBlob: Blob | null;
  chromaBackgroundName: string;
  chromaBackgroundType: string;
  mediaUrl: string;
}

interface StoredProjectEntry<TProject = unknown> {
  id: string;
  name: string;
  thumbnail: string;
  savedAt: number;
  videoPath: string;
  videoName: string;
  videoType: string;
  videoLastModified: number;
  duration: number;
  audioName: string;
  audioType: string;
  chromaBackgroundName: string;
  chromaBackgroundType: string;
  hasVideoBlob: boolean;
  project: TProject;
}

export function isElectronProjectsAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.autoFxProjects?.saveProject === 'function';
}

export function getElectronVideoPath(file: File | null | undefined): string {
  if (!file || typeof window === 'undefined') return '';
  try {
    const viaWebUtils = window.autoFxProjects?.getPathForFile?.(file);
    if (viaWebUtils && typeof viaWebUtils === 'string') return viaWebUtils;
  } catch {
    // Fallback below for non-sandboxed or older runtimes.
  }
  const legacyPath = (file as File & { path?: string }).path;
  return typeof legacyPath === 'string' ? legacyPath : '';
}

export function buildElectronMediaUrl(filePath: string): string {
  if (!filePath || typeof window === 'undefined') return '';
  if (window.autoFxProjects?.buildMediaUrl) {
    return window.autoFxProjects.buildMediaUrl(filePath);
  }
  return `autofx-media://local/?path=${encodeURIComponent(filePath)}`;
}

export async function pickVideoElectron(): Promise<AutoFxOpenVideoResult | null> {
  if (typeof window === 'undefined' || !window.autoFxProjects?.openVideoDialog) {
    return null;
  }
  return window.autoFxProjects.openVideoDialog();
}

export function createProjectId(seedName?: string): string {
  const slug = (seedName || 'project')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28) || 'project';
  const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  return `${slug}-${suffix}`.slice(0, 72);
}

export function captureVideoThumbnail(
  sourceCanvas: HTMLCanvasElement | null,
  fallbackVideo: HTMLVideoElement | null,
): string {
  const maxW = 320;
  try {
    const candidate = sourceCanvas && sourceCanvas.width > 0 && sourceCanvas.height > 0
      ? sourceCanvas
      : fallbackVideo && fallbackVideo.videoWidth > 0 && fallbackVideo.videoHeight > 0
        ? fallbackVideo
        : null;
    if (!candidate) return '';
    const srcW = candidate instanceof HTMLVideoElement ? candidate.videoWidth : candidate.width;
    const srcH = candidate instanceof HTMLVideoElement ? candidate.videoHeight : candidate.height;
    if (srcW <= 0 || srcH <= 0) return '';
    const scale = Math.min(1, maxW / srcW);
    const width = Math.max(1, Math.round(srcW * scale));
    const height = Math.max(1, Math.round(srcH * scale));
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = width;
    thumbCanvas.height = height;
    const ctx = thumbCanvas.getContext('2d');
    if (!ctx) return '';
    ctx.drawImage(candidate, 0, 0, width, height);
    return thumbCanvas.toDataURL('image/jpeg', 0.68);
  } catch {
    return '';
  }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_VIDEOS)) {
        db.createObjectStore(STORE_VIDEOS);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('No se pudo abrir la base de datos local.'));
  });
}

function videoKey(id: string): string {
  return id;
}

function audioKey(id: string): string {
  return `${id}:audio`;
}

function bgKey(id: string): string {
  return `${id}:bg`;
}

export interface SaveProjectInput<TProject = unknown> {
  id: string;
  name: string;
  thumbnail: string;
  savedAt?: number;
  videoPath: string;
  videoName: string;
  videoType?: string;
  videoLastModified?: number;
  duration: number;
  project: TProject;
  videoBlob?: Blob | null;
  audioBlob?: Blob | null;
  audioName?: string;
  audioType?: string;
  chromaBackgroundBlob?: Blob | null;
  chromaBackgroundName?: string;
  chromaBackgroundType?: string;
  /** Skip rewriting the raw video blob when autosaving if it has not changed. */
  skipVideoBlobUpdate?: boolean;
}

export async function saveProjectPersistent<TProject = unknown>(
  input: SaveProjectInput<TProject>,
): Promise<{ id: string; savedAt: number; savedToDisk: boolean; savedToIndexedDb: boolean; filePath: string }> {
  const savedAt = input.savedAt ?? Date.now();
  let savedToDisk = false;
  let savedToIndexedDb = false;
  let filePath = '';

  // 1) Save to IndexedDB (always acts as web primary storage and dual backup in Electron).
  try {
    const db = await openDatabase();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction([STORE_PROJECTS, STORE_VIDEOS], 'readwrite');
        const projectsStore = tx.objectStore(STORE_PROJECTS);
        const videosStore = tx.objectStore(STORE_VIDEOS);

        const existingReq = projectsStore.get(input.id);
        existingReq.onsuccess = () => {
          const existing = existingReq.result as StoredProjectEntry<TProject> | undefined;
          const willStoreBlob = !input.skipVideoBlobUpdate && !!input.videoBlob;
          const hasVideoBlob = willStoreBlob || !!existing?.hasVideoBlob;

          const entry: StoredProjectEntry<TProject> = {
            id: input.id,
            name: input.name,
            thumbnail: input.thumbnail || existing?.thumbnail || '',
            savedAt,
            videoPath: input.videoPath || existing?.videoPath || '',
            videoName: input.videoName || existing?.videoName || '',
            videoType: input.videoType || existing?.videoType || 'video/mp4',
            videoLastModified: input.videoLastModified ?? existing?.videoLastModified ?? savedAt,
            duration: input.duration || existing?.duration || 0,
            audioName: input.audioName ?? existing?.audioName ?? '',
            audioType: input.audioType ?? existing?.audioType ?? '',
            chromaBackgroundName: input.chromaBackgroundName ?? existing?.chromaBackgroundName ?? '',
            chromaBackgroundType: input.chromaBackgroundType ?? existing?.chromaBackgroundType ?? '',
            hasVideoBlob,
            project: input.project,
          };
          projectsStore.put(entry);

          if (!input.skipVideoBlobUpdate && input.videoBlob) {
            videosStore.put(input.videoBlob, videoKey(input.id));
          }
          if (input.audioBlob !== undefined) {
            if (input.audioBlob) videosStore.put(input.audioBlob, audioKey(input.id));
            else videosStore.delete(audioKey(input.id));
          }
          if (input.chromaBackgroundBlob !== undefined) {
            if (input.chromaBackgroundBlob) videosStore.put(input.chromaBackgroundBlob, bgKey(input.id));
            else videosStore.delete(bgKey(input.id));
          }

          // Trim oldest projects only when exceeding generous cap.
          const getAllReq = projectsStore.getAll();
          getAllReq.onsuccess = () => {
            const all = (getAllReq.result as StoredProjectEntry[]).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
            for (const stale of all.slice(MAX_INDEXEDDB_PROJECTS)) {
              projectsStore.delete(stale.id);
              videosStore.delete(videoKey(stale.id));
              videosStore.delete(audioKey(stale.id));
              videosStore.delete(bgKey(stale.id));
            }
          };
        };

        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('No se pudo guardar en IndexedDB.'));
        tx.onabort = () => reject(tx.error ?? new Error('Espacio insuficiente en IndexedDB.'));
      });
      savedToIndexedDb = true;
    } finally {
      db.close();
    }
  } catch {
    savedToIndexedDb = false;
  }

  // 2) Save permanently to disk in Electron (`Documentos/AutoFX Projects/<id>.autofx.json` + `index.json`).
  if (isElectronProjectsAvailable() && window.autoFxProjects) {
    const result = await window.autoFxProjects.saveProject({
      id: input.id,
      name: input.name,
      thumbnail: input.thumbnail,
      savedAt,
      videoPath: input.videoPath,
      videoName: input.videoName,
      duration: input.duration,
      project: input.project,
    });
    if (result?.ok) {
      savedToDisk = true;
      filePath = result.filePath;
    }
  }

  if (!savedToDisk && !savedToIndexedDb) {
    throw new Error('No se pudo guardar el proyecto en disco ni en IndexedDB.');
  }

  return { id: input.id, savedAt, savedToDisk, savedToIndexedDb, filePath };
}

export async function listProjectsPersistent(): Promise<PersistentProjectSummary[]> {
  const merged = new Map<string, PersistentProjectSummary>();

  // 1) Read IndexedDB backup / web catalog.
  try {
    const db = await openDatabase();
    try {
      const entries = await new Promise<StoredProjectEntry[]>((resolve, reject) => {
        const req = db.transaction(STORE_PROJECTS, 'readonly').objectStore(STORE_PROJECTS).getAll();
        req.onsuccess = () => resolve((req.result as StoredProjectEntry[]) || []);
        req.onerror = () => reject(req.error ?? new Error('Error al leer proyectos locales.'));
      });
      for (const entry of entries) {
        if (!entry?.id) continue;
        merged.set(entry.id, {
          id: entry.id,
          name: entry.name || entry.id,
          thumbnail: entry.thumbnail || '',
          savedAt: entry.savedAt || 0,
          videoPath: entry.videoPath || '',
          videoName: entry.videoName || '',
          duration: entry.duration || 0,
          videoMissing: !entry.hasVideoBlob && !entry.videoPath,
          source: 'indexeddb',
        });
      }
    } finally {
      db.close();
    }
  } catch {
    // Continue to Electron disk catalog.
  }

  // 2) Merge Electron disk catalog (authoritative for `videoMissing` on Windows paths).
  if (isElectronProjectsAvailable() && window.autoFxProjects) {
    try {
      const diskEntries = await window.autoFxProjects.listProjects();
      for (const entry of diskEntries || []) {
        const existing = merged.get(entry.id);
        merged.set(entry.id, {
          id: entry.id,
          name: entry.name || existing?.name || entry.id,
          thumbnail: entry.thumbnail || existing?.thumbnail || '',
          savedAt: Math.max(entry.savedAt || 0, existing?.savedAt || 0),
          videoPath: entry.videoPath || existing?.videoPath || '',
          videoName: entry.videoName || existing?.videoName || '',
          duration: entry.duration || existing?.duration || 0,
          // In Electron, disk path missing is true only if we also don't have a stored videoBlob fallback.
          videoMissing: entry.videoMissing && (existing?.videoMissing ?? true),
          source: existing ? 'both' : 'disk',
        });
      }
    } catch {
      // Ignore Electron IPC read failure and keep IndexedDB entries.
    }
  }

  return Array.from(merged.values()).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
}

export async function loadProjectPersistent<TProject = unknown>(
  id: string,
): Promise<PersistentProjectRecord<TProject> | null> {
  let diskRecord: AutoFxDiskProjectRecord | null = null;
  if (isElectronProjectsAvailable() && window.autoFxProjects) {
    try {
      diskRecord = await window.autoFxProjects.loadProject(id);
    } catch {
      diskRecord = null;
    }
  }

  let idbEntry: StoredProjectEntry<TProject> | null = null;
  let videoBlob: Blob | null = null;
  let audioBlob: Blob | null = null;
  let chromaBackgroundBlob: Blob | null = null;

  try {
    const db = await openDatabase();
    try {
      idbEntry = await new Promise<StoredProjectEntry<TProject> | null>((resolve, reject) => {
        const req = db.transaction(STORE_PROJECTS, 'readonly').objectStore(STORE_PROJECTS).get(id);
        req.onsuccess = () => resolve((req.result as StoredProjectEntry<TProject> | undefined) ?? null);
        req.onerror = () => reject(req.error ?? new Error('No se pudo leer el proyecto desde IndexedDB.'));
      });

      const blobs = await new Promise<[Blob | null, Blob | null, Blob | null]>((resolve) => {
        const tx = db.transaction(STORE_VIDEOS, 'readonly');
        const store = tx.objectStore(STORE_VIDEOS);
        let v: Blob | null = null;
        let a: Blob | null = null;
        let b: Blob | null = null;
        const r1 = store.get(videoKey(id));
        r1.onsuccess = () => { v = (r1.result as Blob | undefined) ?? null; };
        const r2 = store.get(audioKey(id));
        r2.onsuccess = () => { a = (r2.result as Blob | undefined) ?? null; };
        const r3 = store.get(bgKey(id));
        r3.onsuccess = () => { b = (r3.result as Blob | undefined) ?? null; };
        tx.oncomplete = () => resolve([v, a, b]);
        tx.onerror = () => resolve([null, null, null]);
      });
      [videoBlob, audioBlob, chromaBackgroundBlob] = blobs;
    } finally {
      db.close();
    }
  } catch {
    idbEntry = null;
  }

  if (!diskRecord && !idbEntry) return null;

  const useDisk = !!diskRecord && (!idbEntry || diskRecord.savedAt >= idbEntry.savedAt);
  const project = (useDisk ? diskRecord!.project : idbEntry!.project) as TProject;
  const videoPath = diskRecord?.videoPath || idbEntry?.videoPath || '';
  const mediaUrl = diskRecord?.mediaUrl || (videoPath && isElectronProjectsAvailable() && !diskRecord?.videoMissing ? buildElectronMediaUrl(videoPath) : '');
  const videoMissing = !mediaUrl && !videoBlob;

  return {
    id,
    name: diskRecord?.name || idbEntry?.name || id,
    thumbnail: diskRecord?.thumbnail || idbEntry?.thumbnail || '',
    savedAt: Math.max(diskRecord?.savedAt || 0, idbEntry?.savedAt || 0),
    videoPath,
    videoName: diskRecord?.videoName || idbEntry?.videoName || '',
    duration: diskRecord?.duration || idbEntry?.duration || 0,
    videoMissing,
    source: diskRecord && idbEntry ? 'both' : diskRecord ? 'disk' : 'indexeddb',
    project,
    videoBlob,
    videoType: idbEntry?.videoType || 'video/mp4',
    videoLastModified: idbEntry?.videoLastModified || Date.now(),
    audioBlob,
    audioName: idbEntry?.audioName || '',
    audioType: idbEntry?.audioType || '',
    chromaBackgroundBlob,
    chromaBackgroundName: idbEntry?.chromaBackgroundName || '',
    chromaBackgroundType: idbEntry?.chromaBackgroundType || '',
    mediaUrl,
  };
}

export async function deleteProjectPersistent(id: string): Promise<void> {
  if (isElectronProjectsAvailable() && window.autoFxProjects) {
    try {
      await window.autoFxProjects.deleteProject(id);
    } catch {
      // Proceed to delete IndexedDB copy too.
    }
  }
  try {
    const db = await openDatabase();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction([STORE_PROJECTS, STORE_VIDEOS], 'readwrite');
        tx.objectStore(STORE_PROJECTS).delete(id);
        const videos = tx.objectStore(STORE_VIDEOS);
        videos.delete(videoKey(id));
        videos.delete(audioKey(id));
        videos.delete(bgKey(id));
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('No se pudo eliminar el proyecto local.'));
      });
    } finally {
      db.close();
    }
  } catch {
    // Non-fatal.
  }
}

export async function relinkProjectVideoPersistent(
  id: string,
  params: {
    videoPath: string;
    videoName: string;
    videoBlob?: Blob | null;
    videoType?: string;
    videoLastModified?: number;
  },
): Promise<PersistentProjectRecord | null> {
  const existing = await loadProjectPersistent(id);
  if (!existing) return null;

  await saveProjectPersistent({
    id: existing.id,
    name: existing.name,
    thumbnail: existing.thumbnail,
    savedAt: Date.now(),
    videoPath: params.videoPath,
    videoName: params.videoName,
    videoType: params.videoType || existing.videoType || 'video/mp4',
    videoLastModified: params.videoLastModified ?? Date.now(),
    duration: existing.duration,
    project: existing.project,
    videoBlob: params.videoBlob ?? null,
    skipVideoBlobUpdate: !params.videoBlob,
  });

  return loadProjectPersistent(id);
}
