import type { ArmPosePoint, FaceLandmarkPoint } from './vfx';

export type TurboMode = 'auto' | 'performance' | 'quality';

export interface TurboStats {
  mode: TurboMode;
  fps: number;
  frameMs: number;
  renderScale: number;
  aiSkip: number;
  cachedFrames: number;
  maxCachedFrames: number;
  cachedAiFrames: number;
  cacheHitRate: number;
  lastWasCacheHit: boolean;
  /** Normalized [start, end] spans (0..1) of timeline cached in RAM for the green bar. */
  cachedRanges: Array<[number, number]>;
}

interface CachedAiEntry {
  key: number;
  time: number;
  faceLandmarks?: FaceLandmarkPoint[][];
  poseLandmarks?: ArmPosePoint[][];
  subjectMask?: Float32Array;
  subjectMaskWidth?: number;
  subjectMaskHeight?: number;
}

interface CachedFrameEntry {
  key: number;
  time: number;
  canvas: HTMLCanvasElement;
  scale: number;
}

const AI_BUCKET_HZ = 24;
const FRAME_BUCKET_HZ = 30;
const MAX_AI_CACHE_ENTRIES = 240; // ~10s of 24fps AI tracking + masks
const MAX_FRAME_CACHE_ENTRIES_AUTO = 120; // ~4s of full composited RAM preview frames
const MAX_FRAME_CACHE_ENTRIES_PERF = 160;
const MAX_FRAME_CACHE_ENTRIES_QUALITY = 90;

export function quantizeBucket(time: number, hz: number): number {
  return Math.max(0, Math.round(Math.max(0, time) * hz));
}

function cloneFaceLandmarks(faces: FaceLandmarkPoint[][]): FaceLandmarkPoint[][] {
  return faces.map((face) => face.map((pt) => ({ x: pt.x, y: pt.y, z: pt.z })));
}

function clonePoseLandmarks(poses: ArmPosePoint[][]): ArmPosePoint[][] {
  return poses.map((pose) => pose.map((pt) => ({ x: pt.x, y: pt.y, z: pt.z, visibility: pt.visibility })));
}

/**
 * Dual-layer real-time VFX acceleration engine:
 * 1. **AI Layer RAM Cache**: Decouples MediaPipe face/pose landmarks & segmentation masks
 *    from composited effects so tweaking fire, blood, muzzle flashes, or filters never
 *    forces re-running neural networks on already-analyzed frames.
 * 2. **Multi-Frame Composite RAM Preview**: Caches finished frames keyed by scene signature
 *    so looping/scrubbing hits RAM in <0.3ms at a locked 60 FPS with a live timeline bar.
 * 3. **Adaptive Resolution & AI Cadence Controller**: Monitors EWMA frame render time and
 *    smoothly adjusts preview scale & AI inference frequency during playback while keeping
 *    exports and paused hero frames at crisp full quality.
 */
export class TurboEngine {
  private mode: TurboMode = 'auto';
  private renderScale = 1.0;
  private aiSkip = 1;
  private ewmaFrameMs = 12;
  private ewmaFps = 60;
  private lastTickMs = 0;
  private cacheHits = 0;
  private cacheLookups = 0;
  private lastWasCacheHit = false;
  private frameSceneSignature = '';
  private mediaSignature = '';

  // Insertion-ordered Maps used as fast O(1) LRU caches
  private aiCache = new Map<number, CachedAiEntry>();
  private frameCache = new Map<number, CachedFrameEntry>();
  private recycledCanvases: HTMLCanvasElement[] = [];

  private lastSnapshotEmitMs = 0;
  private lastRangesSig = '';
  private cachedRanges: Array<[number, number]> = [];
  private listeners = new Set<(stats: TurboStats) => void>();

  constructor(initialMode: TurboMode = 'auto') {
    this.setMode(initialMode);
  }

  public getMode(): TurboMode {
    return this.mode;
  }

  public setMode(mode: TurboMode): void {
    this.mode = mode;
    if (mode === 'quality') {
      this.renderScale = 1.0;
      this.aiSkip = 1;
    } else if (mode === 'performance') {
      this.renderScale = 0.5;
      this.aiSkip = 3;
    } else {
      this.renderScale = Math.min(1.0, Math.max(0.5, this.renderScale || 0.85));
      this.aiSkip = Math.max(1, Math.min(3, this.aiSkip || 2));
    }
    this.emitSnapshot(0, true);
  }

  public getRenderScale(isPlaying: boolean, isExporting: boolean): number {
    if (isExporting) return 1.0;
    if (this.mode === 'quality') return 1.0;
    if (this.mode === 'performance') return isPlaying ? 0.5 : 0.75;
    // In 'auto' mode, snap crisp when paused so inspection looks razor sharp
    return isPlaying ? this.renderScale : Math.max(0.85, this.renderScale);
  }

  public getAiSkip(isPlaying: boolean, isExporting: boolean): number {
    if (isExporting) return 1;
    if (this.mode === 'quality') return 1;
    if (this.mode === 'performance') return isPlaying ? Math.max(3, this.aiSkip) : 1;
    return isPlaying ? this.aiSkip : 1;
  }

  public getMaxFrameCacheEntries(): number {
    if (this.mode === 'performance') return MAX_FRAME_CACHE_ENTRIES_PERF;
    if (this.mode === 'quality') return MAX_FRAME_CACHE_ENTRIES_QUALITY;
    return MAX_FRAME_CACHE_ENTRIES_AUTO;
  }

  /** Clears AI + composite caches whenever a new video/media source loads. */
  public setMediaSignature(signature: string): void {
    if (signature === this.mediaSignature) return;
    this.mediaSignature = signature;
    this.clearAll();
  }

  /** Invalidates only the composite RAM frame cache when effects/filters change; keeps AI tracking warm! */
  public syncSceneSignature(signature: string): void {
    if (signature === this.frameSceneSignature) return;
    this.frameSceneSignature = signature;
    this.clearFrameCache();
  }

  public clearFrameCache(): void {
    for (const entry of this.frameCache.values()) {
      if (this.recycledCanvases.length < 32) {
        this.recycledCanvases.push(entry.canvas);
      }
    }
    this.frameCache.clear();
    this.cacheHits = 0;
    this.cacheLookups = 0;
    this.cachedRanges = [];
    this.lastRangesSig = '';
    this.emitSnapshot(0, true);
  }

  public clearAll(): void {
    this.aiCache.clear();
    this.clearFrameCache();
    this.ewmaFrameMs = 12;
    this.lastTickMs = 0;
    if (this.mode === 'auto') {
      this.renderScale = 1.0;
      this.aiSkip = 1;
    }
    this.emitSnapshot(0, true);
  }

  /* ---------------- AI Tracking & Mask Cache ---------------- */

  public getAiEntry(time: number): CachedAiEntry | null {
    const key = quantizeBucket(time, AI_BUCKET_HZ);
    const entry = this.aiCache.get(key);
    if (!entry) return null;
    // Refresh LRU position
    this.aiCache.delete(key);
    this.aiCache.set(key, entry);
    return entry;
  }

  public storeFaceLandmarks(time: number, faces: FaceLandmarkPoint[][]): void {
    const entry = this.ensureAiEntry(time);
    entry.faceLandmarks = cloneFaceLandmarks(faces);
  }

  public storePoseLandmarks(time: number, poses: ArmPosePoint[][]): void {
    const entry = this.ensureAiEntry(time);
    entry.poseLandmarks = clonePoseLandmarks(poses);
  }

  public storeSubjectMask(time: number, mask: Float32Array, width: number, height: number): void {
    const entry = this.ensureAiEntry(time);
    entry.subjectMask = new Float32Array(mask);
    entry.subjectMaskWidth = width;
    entry.subjectMaskHeight = height;
  }

  private ensureAiEntry(time: number): CachedAiEntry {
    const key = quantizeBucket(time, AI_BUCKET_HZ);
    let entry = this.aiCache.get(key);
    if (entry) {
      this.aiCache.delete(key);
      this.aiCache.set(key, entry);
      return entry;
    }
    entry = { key, time };
    this.aiCache.set(key, entry);
    while (this.aiCache.size > MAX_AI_CACHE_ENTRIES) {
      const oldest = this.aiCache.keys().next().value;
      if (oldest === undefined) break;
      this.aiCache.delete(oldest);
    }
    return entry;
  }

  /* ---------------- Composite RAM Frame Preview Cache ---------------- */

  public getCachedFrame(time: number, minScale = 0.35): HTMLCanvasElement | null {
    const key = quantizeBucket(time, FRAME_BUCKET_HZ);
    this.cacheLookups += 1;
    const entry = this.frameCache.get(key);
    if (!entry || entry.scale + 0.05 < minScale) {
      this.lastWasCacheHit = false;
      return null;
    }
    // Refresh LRU order
    this.frameCache.delete(key);
    this.frameCache.set(key, entry);
    this.cacheHits += 1;
    this.lastWasCacheHit = true;
    return entry.canvas;
  }

  public storeCachedFrame(time: number, sourceCanvas: HTMLCanvasElement, scale: number): void {
    if (typeof document === 'undefined' || sourceCanvas.width <= 0 || sourceCanvas.height <= 0) return;
    const key = quantizeBucket(time, FRAME_BUCKET_HZ);
    // Store at compact preview dimensions (max 960px wide) to fit 120+ frames smoothly in RAM
    const capScale = Math.min(1, 960 / Math.max(1, sourceCanvas.width));
    const targetW = Math.max(2, Math.round(sourceCanvas.width * capScale));
    const targetH = Math.max(2, Math.round(sourceCanvas.height * capScale));

    let existing = this.frameCache.get(key);
    let frameCanvas: HTMLCanvasElement;
    if (existing) {
      frameCanvas = existing.canvas;
      this.frameCache.delete(key);
    } else if (this.frameCache.size >= this.getMaxFrameCacheEntries()) {
      const oldestEntry = this.frameCache.entries().next().value;
      if (oldestEntry) {
        this.frameCache.delete(oldestEntry[0]);
        frameCanvas = oldestEntry[1].canvas;
      } else {
        frameCanvas = this.recycledCanvases.pop() ?? document.createElement('canvas');
      }
    } else {
      frameCanvas = this.recycledCanvases.pop() ?? document.createElement('canvas');
    }

    if (frameCanvas.width !== targetW || frameCanvas.height !== targetH) {
      frameCanvas.width = targetW;
      frameCanvas.height = targetH;
    }
    const fctx = frameCanvas.getContext('2d');
    if (!fctx) return;
    fctx.imageSmoothingEnabled = true;
    fctx.imageSmoothingQuality = 'low';
    fctx.clearRect(0, 0, targetW, targetH);
    fctx.drawImage(sourceCanvas, 0, 0, targetW, targetH);

    existing = { key, time, canvas: frameCanvas, scale };
    this.frameCache.set(key, existing);
  }

  /* ---------------- Adaptive Feedback Loop ---------------- */

  public recordFrameTiming(frameMs: number, duration: number, isPlaying: boolean, wasCacheHit: boolean): void {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (this.lastTickMs > 0) {
      const gapMs = Math.max(4, Math.min(250, now - this.lastTickMs));
      const instantFps = 1000 / gapMs;
      this.ewmaFps = this.ewmaFps * 0.85 + instantFps * 0.15;
    }
    this.lastTickMs = now;
    this.ewmaFrameMs = this.ewmaFrameMs * 0.8 + Math.min(180, frameMs) * 0.2;
    this.lastWasCacheHit = wasCacheHit;

    // Dynamically scale preview resolution & AI cadence ONLY during live playback & non-cached frames
    if (isPlaying && !wasCacheHit) {
      if (this.mode === 'auto') {
        if (this.ewmaFrameMs > 30) {
          this.renderScale = Math.max(0.4, this.renderScale - 0.12);
          this.aiSkip = Math.min(4, this.aiSkip + 1);
        } else if (this.ewmaFrameMs > 20) {
          this.renderScale = Math.max(0.5, this.renderScale - 0.06);
          this.aiSkip = Math.min(3, Math.max(2, this.aiSkip));
        } else if (this.ewmaFrameMs < 11.5) {
          this.renderScale = Math.min(1.0, this.renderScale + 0.05);
          this.aiSkip = Math.max(1, this.aiSkip - 1);
        }
      } else if (this.mode === 'performance') {
        this.renderScale = this.ewmaFrameMs > 24 ? 0.38 : 0.5;
        this.aiSkip = this.ewmaFrameMs > 22 ? 4 : 3;
      } else {
        this.renderScale = 1.0;
        this.aiSkip = 1;
      }
    }

    if (now - this.lastSnapshotEmitMs >= 260) {
      this.emitSnapshot(duration, false, now);
    }
  }

  public getStats(duration = 0): TurboStats {
    this.recomputeCachedRanges(duration);
    return {
      mode: this.mode,
      fps: Math.max(1, Math.min(120, Math.round(this.ewmaFps))),
      frameMs: Math.round(this.ewmaFrameMs * 10) / 10,
      renderScale: Math.round(this.renderScale * 100) / 100,
      aiSkip: this.aiSkip,
      cachedFrames: this.frameCache.size,
      maxCachedFrames: this.getMaxFrameCacheEntries(),
      cachedAiFrames: this.aiCache.size,
      cacheHitRate: this.cacheLookups > 0 ? Math.round((this.cacheHits / this.cacheLookups) * 100) : 0,
      lastWasCacheHit: this.lastWasCacheHit,
      cachedRanges: this.cachedRanges,
    };
  }

  public subscribe(listener: (stats: TurboStats) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private recomputeCachedRanges(duration: number): void {
    if (!Number.isFinite(duration) || duration <= 0.1 || this.frameCache.size === 0) {
      if (this.cachedRanges.length > 0) {
        this.cachedRanges = [];
        this.lastRangesSig = '';
      }
      return;
    }
    const keys = Array.from(this.frameCache.keys()).sort((a, b) => a - b);
    const sig = `${keys.length}:${keys[0]}:${keys[keys.length - 1]}:${Math.round(duration * 10)}`;
    if (sig === this.lastRangesSig) return;
    this.lastRangesSig = sig;

    const ranges: Array<[number, number]> = [];
    let start = keys[0]!;
    let prev = keys[0]!;
    for (let i = 1; i < keys.length; i += 1) {
      const k = keys[i]!;
      // Merge adjacent or 1-frame-gap buckets into clean continuous green segments
      if (k <= prev + 2) {
        prev = k;
      } else {
        ranges.push([
          Math.max(0, Math.min(1, start / FRAME_BUCKET_HZ / duration)),
          Math.max(0, Math.min(1, (prev + 1) / FRAME_BUCKET_HZ / duration)),
        ]);
        start = k;
        prev = k;
      }
    }
    ranges.push([
      Math.max(0, Math.min(1, start / FRAME_BUCKET_HZ / duration)),
      Math.max(0, Math.min(1, (prev + 1) / FRAME_BUCKET_HZ / duration)),
    ]);
    this.cachedRanges = ranges;
  }

  private emitSnapshot(duration: number, force: boolean, nowMs?: number): void {
    if (this.listeners.size === 0 && !force) return;
    const now = nowMs ?? (typeof performance !== 'undefined' ? performance.now() : Date.now());
    this.lastSnapshotEmitMs = now;
    const stats = this.getStats(duration);
    this.listeners.forEach((cb) => cb(stats));
  }
}

export function loadSavedTurboMode(): TurboMode {
  if (typeof window === 'undefined') return 'auto';
  const saved = window.localStorage.getItem('autofx-turbo-mode');
  if (saved === 'performance' || saved === 'quality' || saved === 'auto') return saved;
  return 'auto';
}

export function saveTurboMode(mode: TurboMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem('autofx-turbo-mode', mode);
  } catch {
    // Ignore storage quota errors
  }
}
