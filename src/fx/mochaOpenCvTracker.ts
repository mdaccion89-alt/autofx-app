export interface MochaPoint {
  x: number;
  y: number;
}

/** 4 corners ordered TL, TR, BR, BL in full video canvas coordinates. */
export type MochaQuad = [MochaPoint, MochaPoint, MochaPoint, MochaPoint];

export interface MochaQuadKeyframe {
  time: number;
  quad: MochaQuad;
  trackedPoints: number;
}

export interface MochaTrackRecord {
  initialQuad: MochaQuad;
  keyframes: MochaQuadKeyframe[];
  anchorTime: number;
  status: 'ready' | 'tracking' | 'paused' | 'lost';
  trackedPoints: number;
  lostReason?: string;
  engine?: 'opencv' | 'js';
  lastPoints?: MochaPoint[];
}

/** Minimal OpenCV.js runtime surface used by the Mocha Pro planar tracker. */
export interface OpenCvMat {
  rows: number;
  cols: number;
  data: Uint8Array;
  data32F: Float32Array;
  data64F: Float64Array;
  empty(): boolean;
  delete(): void;
  copyTo(dst: OpenCvMat): void;
  clone(): OpenCvMat;
}

export interface OpenCvModule {
  Mat: {
    new (): OpenCvMat;
    new (rows: number, cols: number, type: number): OpenCvMat;
    zeros(rows: number, cols: number, type: number): OpenCvMat;
  };
  MatVector: new () => { push_back(mat: OpenCvMat): void; delete(): void };
  Size: new (width: number, height: number) => unknown;
  Scalar: new (v0: number, v1?: number, v2?: number, v3?: number) => unknown;
  TermCriteria: new (type: number, maxCount: number, epsilon: number) => unknown;
  COLOR_RGBA2GRAY: number;
  CV_8UC1: number;
  CV_32FC2: number;
  CV_64F: number;
  RANSAC: number;
  INTER_LINEAR: number;
  BORDER_CONSTANT: number;
  TERM_CRITERIA_EPS: number;
  TERM_CRITERIA_COUNT: number;
  matFromArray(rows: number, cols: number, type: number, data: number[]): OpenCvMat;
  imread(canvas: HTMLCanvasElement): OpenCvMat;
  imshow(canvas: HTMLCanvasElement, mat: OpenCvMat): void;
  cvtColor(src: OpenCvMat, dst: OpenCvMat, code: number): void;
  goodFeaturesToTrack(
    image: OpenCvMat,
    corners: OpenCvMat,
    maxCorners: number,
    qualityLevel: number,
    minDistance: number,
    mask?: OpenCvMat,
  ): void;
  calcOpticalFlowPyrLK(
    prevImg: OpenCvMat,
    nextImg: OpenCvMat,
    prevPts: OpenCvMat,
    nextPts: OpenCvMat,
    status: OpenCvMat,
    err: OpenCvMat,
    winSize?: unknown,
    maxLevel?: number,
    criteria?: unknown,
  ): void;
  findHomography(
    srcPoints: OpenCvMat,
    dstPoints: OpenCvMat,
    method?: number,
    ransacReprojThreshold?: number,
    mask?: OpenCvMat,
  ): OpenCvMat;
  getPerspectiveTransform(src: OpenCvMat, dst: OpenCvMat): OpenCvMat;
  warpPerspective(
    src: OpenCvMat,
    dst: OpenCvMat,
    m: OpenCvMat,
    dsize: unknown,
    flags?: number,
    borderMode?: number,
    borderValue?: unknown,
  ): void;
  onRuntimeInitialized?: () => void;
}

declare global {
  interface Window {
    cv?: OpenCvModule | (() => Promise<OpenCvModule>);
  }
}

/**
 * Primary CDN sends `access-control-allow-origin: *` and immutable caching.
 * Secondary fallback (`docs.opencv.org`) omits ACAO so it MUST be loaded without `crossOrigin="anonymous"`.
 */
export const OPENCV_CDN_URLS: ReadonlyArray<{ url: string; crossOrigin?: string }> = [
  { url: 'https://cdn.jsdelivr.net/npm/@techstark/opencv-js@4.10.0-release.1/dist/opencv.js', crossOrigin: 'anonymous' },
  { url: 'https://docs.opencv.org/4.10.0/opencv.js' },
];

export const OPENCV_CDN_URL = OPENCV_CDN_URLS[0]!.url;

const TRACK_MAX_WIDTH = 640;

let cachedCv: OpenCvModule | null = null;
let loadPromise: Promise<OpenCvModule> | null = null;
let workCanvas: HTMLCanvasElement | null = null;
let workMaskCanvas: HTMLCanvasElement | null = null;

function isOpenCvReady(candidate: unknown): candidate is OpenCvModule {
  return !!candidate
    && typeof candidate === 'object'
    && typeof (candidate as OpenCvModule).Mat === 'function'
    && typeof (candidate as OpenCvModule).goodFeaturesToTrack === 'function'
    && typeof (candidate as OpenCvModule).calcOpticalFlowPyrLK === 'function'
    && typeof (candidate as OpenCvModule).findHomography === 'function'
    && typeof (candidate as OpenCvModule).warpPerspective === 'function'
    && typeof (candidate as OpenCvModule).getPerspectiveTransform === 'function';
}

function loadSingleOpenCvUrl(url: string, crossOrigin?: string, timeoutMs = 24000): Promise<OpenCvModule> {
  return new Promise<OpenCvModule>((resolve, reject) => {
    if (typeof document === 'undefined') {
      reject(new Error('OpenCV.js requiere navegador.'));
      return;
    }

    let settled = false;
    let pollId: number | null = null;
    let timeoutId: number | null = null;

    const cleanup = () => {
      if (pollId !== null) window.clearInterval(pollId);
      if (timeoutId !== null) window.clearTimeout(timeoutId);
    };
    const finish = (cv: OpenCvModule) => {
      if (settled) return;
      settled = true;
      cleanup();
      cachedCv = cv;
      resolve(cv);
    };
    const fail = (message: string) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error(message));
    };

    const checkReady = (): boolean => {
      const candidate = window.cv;
      if (isOpenCvReady(candidate)) {
        finish(candidate);
        return true;
      }
      if (typeof candidate === 'function') {
        try {
          const maybePromise = candidate();
          if (maybePromise && typeof maybePromise.then === 'function') {
            maybePromise.then((resolved) => {
              if (isOpenCvReady(resolved)) finish(resolved);
              else fail('OpenCV.js se cargó pero sin soporte de planar tracking.');
            }).catch((err: unknown) => {
              fail(err instanceof Error ? err.message : 'Error inicializando WASM de OpenCV.js.');
            });
            return true;
          }
        } catch {
          // keep polling until runtime finishes booting
        }
      }
      return false;
    };

    if (checkReady()) return;

    timeoutId = window.setTimeout(() => {
      fail(`Tiempo de espera agotado al cargar OpenCV.js (${url}).`);
    }, timeoutMs);

    const existing = Array.from(document.querySelectorAll<HTMLScriptElement>('script[data-autofx-opencv="1"]'))
      .find((el) => el.src === url);
    const script = existing ?? document.createElement('script');

    const startPolling = () => {
      if (checkReady()) return;
      if (window.cv && typeof window.cv === 'object' && !isOpenCvReady(window.cv)) {
        const prevInit = (window.cv as OpenCvModule).onRuntimeInitialized;
        (window.cv as OpenCvModule).onRuntimeInitialized = () => {
          prevInit?.();
          checkReady();
        };
      }
      pollId = window.setInterval(() => {
        checkReady();
      }, 60);
    };

    script.addEventListener('load', startPolling, { once: true });
    script.addEventListener('error', () => {
      fail(`No se pudo descargar OpenCV.js desde ${url}.`);
    }, { once: true });

    if (existing) {
      startPolling();
      return;
    }

    script.async = true;
    script.defer = true;
    if (crossOrigin) {
      script.crossOrigin = crossOrigin;
    }
    script.src = url;
    script.setAttribute('data-autofx-opencv', '1');
    document.head.appendChild(script);
  });
}

/** Lazy-loads OpenCV.js from CORS-enabled CDN first, then falls back cleanly to docs.opencv.org. */
export function loadOpenCvFromCdn(): Promise<OpenCvModule> {
  if (cachedCv) return Promise.resolve(cachedCv);
  if (typeof window !== 'undefined' && isOpenCvReady(window.cv)) {
    cachedCv = window.cv;
    return Promise.resolve(cachedCv);
  }
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    let lastError: Error | null = null;
    for (const source of OPENCV_CDN_URLS) {
      try {
        return await loadSingleOpenCvUrl(source.url, source.crossOrigin);
      } catch (err) {
        lastError = err instanceof Error ? err : new Error('Error cargando OpenCV.js.');
      }
    }
    loadPromise = null;
    throw lastError ?? new Error('No se pudo cargar OpenCV.js desde CDN.');
  })();

  return loadPromise;
}

export function getLoadedOpenCv(): OpenCvModule | null {
  if (cachedCv) return cachedCv;
  if (typeof window !== 'undefined' && isOpenCvReady(window.cv)) {
    cachedCv = window.cv;
    return cachedCv;
  }
  return null;
}

/** Ensures 4 clicked corners are ordered clockwise TL -> TR -> BR -> BL so the warp never twists. */
export function orderQuadCorners(points: MochaPoint[]): MochaQuad {
  const cx = points.reduce((s, p) => s + p.x, 0) / points.length;
  const cy = points.reduce((s, p) => s + p.y, 0) / points.length;
  const sorted = points
    .slice(0, 4)
    .sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
  let tlIdx = 0;
  let bestSum = Number.POSITIVE_INFINITY;
  sorted.forEach((p, idx) => {
    const sum = p.x + p.y;
    if (sum < bestSum) {
      bestSum = sum;
      tlIdx = idx;
    }
  });
  return [
    { ...sorted[tlIdx % 4]! },
    { ...sorted[(tlIdx + 1) % 4]! },
    { ...sorted[(tlIdx + 2) % 4]! },
    { ...sorted[(tlIdx + 3) % 4]! },
  ];
}

export function quadArea(quad: MochaQuad): number {
  let sum = 0;
  for (let i = 0; i < 4; i += 1) {
    const a = quad[i]!;
    const b = quad[(i + 1) % 4]!;
    sum += a.x * b.y - b.x * a.y;
  }
  return sum * 0.5;
}

/** Checks convexity so tracked homography never twists into a bowtie or self-intersects. */
function isQuadConvex(quad: MochaQuad): boolean {
  let sign = 0;
  for (let i = 0; i < 4; i += 1) {
    const a = quad[i]!;
    const b = quad[(i + 1) % 4]!;
    const c = quad[(i + 2) % 4]!;
    const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    if (Math.abs(cross) < 1e-3) continue;
    const s = Math.sign(cross);
    if (sign === 0) sign = s;
    else if (sign !== s) return false;
  }
  return sign !== 0;
}

export function isQuadValid(quad: MochaQuad, initialArea: number, width: number, height: number): boolean {
  if (!isQuadConvex(quad)) return false;
  const area = quadArea(quad);
  if (!Number.isFinite(area)) return false;
  if (Math.sign(area) !== Math.sign(initialArea)) return false;
  const ratio = Math.abs(area) / Math.max(1, Math.abs(initialArea));
  if (ratio < 0.06 || ratio > 14) return false;
  for (const p of quad) {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return false;
    if (p.x < -width * 0.75 || p.x > width * 1.75 || p.y < -height * 0.75 || p.y > height * 1.75) return false;
  }
  return true;
}

export function quadBounds(quad: MochaQuad): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  cx: number;
  cy: number;
  width: number;
  height: number;
} {
  const minX = Math.min(quad[0].x, quad[1].x, quad[2].x, quad[3].x);
  const maxX = Math.max(quad[0].x, quad[1].x, quad[2].x, quad[3].x);
  const minY = Math.min(quad[0].y, quad[1].y, quad[2].y, quad[3].y);
  const maxY = Math.max(quad[0].y, quad[1].y, quad[2].y, quad[3].y);
  return {
    minX,
    minY,
    maxX,
    maxY,
    cx: (minX + maxX) * 0.5,
    cy: (minY + maxY) * 0.5,
    width: Math.max(4, maxX - minX),
    height: Math.max(4, maxY - minY),
  };
}

export function interpolateMochaQuad(record: MochaTrackRecord, time: number): MochaQuad {
  const kfs = record.keyframes;
  if (kfs.length === 0) return record.initialQuad;
  if (time <= kfs[0]!.time) return kfs[0]!.quad;
  if (time >= kfs[kfs.length - 1]!.time) return kfs[kfs.length - 1]!.quad;
  for (let i = 0; i < kfs.length - 1; i += 1) {
    const a = kfs[i]!;
    const b = kfs[i + 1]!;
    if (time >= a.time && time <= b.time) {
      const span = Math.max(1e-6, b.time - a.time);
      const t = Math.max(0, Math.min(1, (time - a.time) / span));
      return [
        { x: a.quad[0].x + (b.quad[0].x - a.quad[0].x) * t, y: a.quad[0].y + (b.quad[0].y - a.quad[0].y) * t },
        { x: a.quad[1].x + (b.quad[1].x - a.quad[1].x) * t, y: a.quad[1].y + (b.quad[1].y - a.quad[1].y) * t },
        { x: a.quad[2].x + (b.quad[2].x - a.quad[2].x) * t, y: a.quad[2].y + (b.quad[2].y - a.quad[2].y) * t },
        { x: a.quad[3].x + (b.quad[3].x - a.quad[3].x) * t, y: a.quad[3].y + (b.quad[3].y - a.quad[3].y) * t },
      ];
    }
  }
  return kfs[kfs.length - 1]!.quad;
}

function getWorkCanvas(source: HTMLCanvasElement, maxWidth = TRACK_MAX_WIDTH): {
  canvas: HTMLCanvasElement;
  scaleX: number;
  scaleY: number;
  width: number;
  height: number;
} {
  const ratio = source.width > maxWidth ? maxWidth / source.width : 1;
  const width = Math.max(32, Math.round(source.width * ratio));
  const height = Math.max(32, Math.round(source.height * ratio));
  if (!workCanvas) workCanvas = document.createElement('canvas');
  if (workCanvas.width !== width || workCanvas.height !== height) {
    workCanvas.width = width;
    workCanvas.height = height;
  }
  const wctx = workCanvas.getContext('2d');
  if (wctx) {
    wctx.imageSmoothingEnabled = true;
    wctx.imageSmoothingQuality = 'low';
    wctx.clearRect(0, 0, width, height);
    wctx.drawImage(source, 0, 0, width, height);
  }
  return {
    canvas: workCanvas,
    width,
    height,
    scaleX: width / source.width,
    scaleY: height / source.height,
  };
}

function scaleQuad(quad: MochaQuad, sx: number, sy: number): MochaQuad {
  return [
    { x: quad[0].x * sx, y: quad[0].y * sy },
    { x: quad[1].x * sx, y: quad[1].y * sy },
    { x: quad[2].x * sx, y: quad[2].y * sy },
    { x: quad[3].x * sx, y: quad[3].y * sy },
  ];
}

function applyHomography3x3(h: ArrayLike<number>, p: MochaPoint): MochaPoint | null {
  const h0 = h[0] ?? 1;
  const h1 = h[1] ?? 0;
  const h2 = h[2] ?? 0;
  const h3 = h[3] ?? 0;
  const h4 = h[4] ?? 1;
  const h5 = h[5] ?? 0;
  const h6 = h[6] ?? 0;
  const h7 = h[7] ?? 0;
  const h8 = h[8] ?? 1;
  const denom = h6 * p.x + h7 * p.y + h8;
  if (!Number.isFinite(denom) || Math.abs(denom) < 1e-6) return null;
  const x = (h0 * p.x + h1 * p.y + h2) / denom;
  const y = (h3 * p.x + h4 * p.y + h5) / denom;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return { x, y };
}

function buildQuadMaskCanvas(width: number, height: number, quad: MochaQuad): HTMLCanvasElement {
  if (!workMaskCanvas) workMaskCanvas = document.createElement('canvas');
  if (workMaskCanvas.width !== width || workMaskCanvas.height !== height) {
    workMaskCanvas.width = width;
    workMaskCanvas.height = height;
  }
  const mctx = workMaskCanvas.getContext('2d')!;
  mctx.fillStyle = '#000000';
  mctx.fillRect(0, 0, width, height);
  mctx.fillStyle = '#ffffff';
  mctx.beginPath();
  mctx.moveTo(quad[0].x, quad[0].y);
  mctx.lineTo(quad[1].x, quad[1].y);
  mctx.lineTo(quad[2].x, quad[2].y);
  mctx.lineTo(quad[3].x, quad[3].y);
  mctx.closePath();
  mctx.fill();
  return workMaskCanvas;
}

function detectOpenCvFeaturesInQuad(
  cv: OpenCvModule,
  gray: OpenCvMat,
  quad: MochaQuad,
  width: number,
  height: number,
): MochaPoint[] {
  const maskCanvas = buildQuadMaskCanvas(width, height, quad);
  const maskRgba = cv.imread(maskCanvas);
  const mask = new cv.Mat();
  const corners = new cv.Mat();
  try {
    cv.cvtColor(maskRgba, mask, cv.COLOR_RGBA2GRAY);
    // First pass: crisp high-contrast Shi-Tomasi features
    cv.goodFeaturesToTrack(gray, corners, 180, 0.01, 4, mask);
    let pts: MochaPoint[] = [];
    for (let i = 0; i < corners.rows; i += 1) {
      const px = corners.data32F[i * 2];
      const py = corners.data32F[i * 2 + 1];
      if (Number.isFinite(px) && Number.isFinite(py)) pts.push({ x: px, y: py });
    }
    // Second pass with relaxed threshold for smoother clothing/skin surfaces
    if (pts.length < 16) {
      cv.goodFeaturesToTrack(gray, corners, 180, 0.0025, 3, mask);
      pts = [];
      for (let i = 0; i < corners.rows; i += 1) {
        const px = corners.data32F[i * 2];
        const py = corners.data32F[i * 2 + 1];
        if (Number.isFinite(px) && Number.isFinite(py)) pts.push({ x: px, y: py });
      }
    }
    return pts;
  } finally {
    maskRgba.delete();
    mask.delete();
    corners.delete();
  }
}

export interface MochaOpenCvSession {
  engine: 'opencv' | 'js';
  prevGray: OpenCvMat | null;
  prevLuma: Float32Array | null;
  prevPts: MochaPoint[];
  initialQuad: MochaQuad;
  currentQuad: MochaQuad;
  initialArea: number;
  workWidth: number;
  workHeight: number;
  fullWidth: number;
  fullHeight: number;
  scaleX: number;
  scaleY: number;
  lastTime: number;
}

export function disposeMochaSession(session: MochaOpenCvSession | null): void {
  if (!session) return;
  try {
    session.prevGray?.delete();
  } catch {
    // ignore already-freed mat
  }
  session.prevGray = null;
}

export interface MochaStepResult {
  lost: boolean;
  quad: MochaQuad;
  trackedPoints: number;
  points: MochaPoint[];
  reason?: string;
  engine: 'opencv' | 'js';
}

/* ---------- Pure-JS Offline Planar Fallback (Shi-Tomasi + Pyramidal LK + RANSAC Homography) ---------- */

function canvasToGrayLuma(canvas: HTMLCanvasElement): Float32Array {
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  const out = new Float32Array(width * height);
  if (!ctx) return out;
  const data = ctx.getImageData(0, 0, width, height).data;
  for (let i = 0, p = 0; i < out.length; i += 1, p += 4) {
    out[i] = 0.299 * data[p]! + 0.587 * data[p + 1]! + 0.114 * data[p + 2]!;
  }
  return out;
}

function pointInQuad(pt: MochaPoint, quad: MochaQuad): boolean {
  let sign = 0;
  for (let i = 0; i < 4; i += 1) {
    const a = quad[i]!;
    const b = quad[(i + 1) % 4]!;
    const cross = (b.x - a.x) * (pt.y - a.y) - (b.y - a.y) * (pt.x - a.x);
    if (Math.abs(cross) < 1e-4) continue;
    const s = Math.sign(cross);
    if (sign === 0) sign = s;
    else if (sign !== s) return false;
  }
  return sign !== 0;
}

function detectJsCornersInQuad(luma: Float32Array, width: number, height: number, quad: MochaQuad, maxCount = 96): MochaPoint[] {
  const b = quadBounds(quad);
  const minX = Math.max(4, Math.floor(b.minX));
  const maxX = Math.min(width - 5, Math.ceil(b.maxX));
  const minY = Math.max(4, Math.floor(b.minY));
  const maxY = Math.min(height - 5, Math.ceil(b.maxY));
  const step = Math.max(2, Math.floor(Math.min(b.width, b.height) / 26));
  const candidates: Array<{ x: number; y: number; score: number }> = [];

  for (let y = minY; y <= maxY; y += step) {
    for (let x = minX; x <= maxX; x += step) {
      if (!pointInQuad({ x, y }, quad)) continue;
      let gxx = 0;
      let gyy = 0;
      let gxy = 0;
      for (let dy = -2; dy <= 2; dy += 1) {
        const row = (y + dy) * width;
        for (let dx = -2; dx <= 2; dx += 1) {
          const idx = row + x + dx;
          const ix = luma[idx + 1]! - luma[idx - 1]!;
          const iy = luma[idx + width]! - luma[idx - width]!;
          gxx += ix * ix;
          gyy += iy * iy;
          gxy += ix * iy;
        }
      }
      const trace = gxx + gyy;
      const disc = Math.sqrt(Math.max(0, (gxx - gyy) * (gxx - gyy) + 4 * gxy * gxy));
      const minEig = 0.5 * (trace - disc);
      if (minEig > 18) candidates.push({ x, y, score: minEig });
    }
  }
  candidates.sort((a, b2) => b2.score - a.score);
  const chosen: MochaPoint[] = [];
  const minDistSq = 16;
  for (const cand of candidates) {
    let ok = true;
    for (const prev of chosen) {
      const dx = cand.x - prev.x;
      const dy = cand.y - prev.y;
      if (dx * dx + dy * dy < minDistSq) {
        ok = false;
        break;
      }
    }
    if (ok) chosen.push({ x: cand.x, y: cand.y });
    if (chosen.length >= maxCount) break;
  }
  // Ensure grid fallback on very flat solid shirts/walls
  if (chosen.length < 16) {
    for (let gy = 0; gy < 5; gy += 1) {
      for (let gx = 0; gx < 5; gx += 1) {
        const u = (gx + 0.5) / 5;
        const v = (gy + 0.5) / 5;
        chosen.push({
          x: (1 - u) * (1 - v) * quad[0].x + u * (1 - v) * quad[1].x + u * v * quad[2].x + (1 - u) * v * quad[3].x,
          y: (1 - u) * (1 - v) * quad[0].y + u * (1 - v) * quad[1].y + u * v * quad[2].y + (1 - u) * v * quad[3].y,
        });
      }
    }
  }
  return chosen;
}

function sampleBilinear(img: Float32Array, w: number, h: number, x: number, y: number): number {
  const cx = Math.max(0, Math.min(w - 1.001, x));
  const cy = Math.max(0, Math.min(h - 1.001, y));
  const x0 = Math.floor(cx);
  const y0 = Math.floor(cy);
  const fx = cx - x0;
  const fy = cy - y0;
  const i00 = y0 * w + x0;
  const v00 = img[i00]!;
  const v10 = img[i00 + 1]!;
  const v01 = img[i00 + w]!;
  const v11 = img[i00 + w + 1]!;
  return (v00 * (1 - fx) + v10 * fx) * (1 - fy) + (v01 * (1 - fx) + v11 * fx) * fy;
}

function downsample2x(src: Float32Array, w: number, h: number): { data: Float32Array; w: number; h: number } {
  const nw = Math.max(8, Math.floor(w / 2));
  const nh = Math.max(8, Math.floor(h / 2));
  const out = new Float32Array(nw * nh);
  for (let y = 0; y < nh; y += 1) {
    for (let x = 0; x < nw; x += 1) {
      const sx = x * 2;
      const sy = y * 2;
      out[y * nw + x] = 0.25 * (
        src[sy * w + sx]! + src[sy * w + sx + 1]! + src[(sy + 1) * w + sx]! + src[(sy + 1) * w + sx + 1]!
      );
    }
  }
  return { data: out, w: nw, h: nh };
}

function buildPyramid(luma: Float32Array, w: number, h: number, levels = 3) {
  const pyr = [{ data: luma, w, h }];
  for (let i = 1; i < levels; i += 1) {
    const prev = pyr[i - 1]!;
    if (prev.w < 40 || prev.h < 40) break;
    pyr.push(downsample2x(prev.data, prev.w, prev.h));
  }
  return pyr;
}

function trackSinglePointLk(
  prevPyr: Array<{ data: Float32Array; w: number; h: number }>,
  nextPyr: Array<{ data: Float32Array; w: number; h: number }>,
  pt: MochaPoint,
): MochaPoint | null {
  let gx = pt.x;
  let gy = pt.y;
  const r = 6;
  const top = Math.min(prevPyr.length, nextPyr.length) - 1;
  for (let lvl = top; lvl >= 0; lvl -= 1) {
    const scale = 1 / Math.pow(2, lvl);
    const pImg = prevPyr[lvl]!;
    const nImg = nextPyr[lvl]!;
    const px = pt.x * scale;
    const py = pt.y * scale;
    let dxEst = gx * scale - px;
    let dyEst = gy * scale - py;
    if (px < r + 1 || py < r + 1 || px >= pImg.w - r - 2 || py >= pImg.h - r - 2) continue;

    let gxx = 0;
    let gyy = 0;
    let gxy = 0;
    const patch = new Float32Array((2 * r + 1) * (2 * r + 1));
    const ixArr = new Float32Array(patch.length);
    const iyArr = new Float32Array(patch.length);
    let k = 0;
    for (let dy = -r; dy <= r; dy += 1) {
      for (let dx = -r; dx <= r; dx += 1) {
        const val = sampleBilinear(pImg.data, pImg.w, pImg.h, px + dx, py + dy);
        const ix = 0.5 * (sampleBilinear(pImg.data, pImg.w, pImg.h, px + dx + 1, py + dy) - sampleBilinear(pImg.data, pImg.w, pImg.h, px + dx - 1, py + dy));
        const iy = 0.5 * (sampleBilinear(pImg.data, pImg.w, pImg.h, px + dx, py + dy + 1) - sampleBilinear(pImg.data, pImg.w, pImg.h, px + dx, py + dy - 1));
        patch[k] = val;
        ixArr[k] = ix;
        iyArr[k] = iy;
        gxx += ix * ix;
        gyy += iy * iy;
        gxy += ix * iy;
        k += 1;
      }
    }
    const det = gxx * gyy - gxy * gxy;
    if (det < 25) return null;
    for (let iter = 0; iter < 8; iter += 1) {
      let bx = 0;
      let by = 0;
      let idx = 0;
      for (let dy = -r; dy <= r; dy += 1) {
        for (let dx = -r; dx <= r; dx += 1) {
          const nx = px + dx + dxEst;
          const ny = py + dy + dyEst;
          const err = patch[idx]! - sampleBilinear(nImg.data, nImg.w, nImg.h, nx, ny);
          bx += err * ixArr[idx]!;
          by += err * iyArr[idx]!;
          idx += 1;
        }
      }
      const stepX = (gyy * bx - gxy * by) / det;
      const stepY = (-gxy * bx + gxx * by) / det;
      dxEst += stepX;
      dyEst += stepY;
      if (Math.abs(stepX) < 0.04 && Math.abs(stepY) < 0.04) break;
      if (Math.abs(dxEst) > 40 || Math.abs(dyEst) > 40) return null;
    }
    gx = (px + dxEst) / scale;
    gy = (py + dyEst) / scale;
  }
  return Number.isFinite(gx) && Number.isFinite(gy) ? { x: gx, y: gy } : null;
}

function solveLinearSystem(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]!]);
  for (let col = 0; col < n; col += 1) {
    let pivot = col;
    for (let r = col + 1; r < n; r += 1) {
      if (Math.abs(M[r]![col]!) > Math.abs(M[pivot]![col]!)) pivot = r;
    }
    if (Math.abs(M[pivot]![col]!) < 1e-10) return null;
    [M[col], M[pivot]] = [M[pivot]!, M[col]!];
    const div = M[col]![col]!;
    for (let c = col; c <= n; c += 1) M[col]![c]! /= div;
    for (let r = 0; r < n; r += 1) {
      if (r === col) continue;
      const factor = M[r]![col]!;
      for (let c = col; c <= n; c += 1) M[r]![c]! -= factor * M[col]![c]!;
    }
  }
  return M.map((row) => row[n]!);
}

/** Normalized DLT 3×3 homography solver for exact 4-point or least-squares sets. */
function computeHomographyFromPairs(src: MochaPoint[], dst: MochaPoint[]): number[] | null {
  const n = src.length;
  if (n < 4) return null;
  const mean = (pts: MochaPoint[]) => ({
    x: pts.reduce((s, p) => s + p.x, 0) / pts.length,
    y: pts.reduce((s, p) => s + p.y, 0) / pts.length,
  });
  const ms = mean(src);
  const md = mean(dst);
  const sDist = Math.max(1e-5, src.reduce((s, p) => s + Math.hypot(p.x - ms.x, p.y - ms.y), 0) / n);
  const dDist = Math.max(1e-5, dst.reduce((s, p) => s + Math.hypot(p.x - md.x, p.y - md.y), 0) / n);
  const ss = Math.SQRT2 / sDist;
  const sd = Math.SQRT2 / dDist;

  // Normal equations A^T A h = A^T b (8 unknowns, h8 = 1)
  const AtA = Array.from({ length: 8 }, () => new Array<number>(8).fill(0));
  const Atb = new Array<number>(8).fill(0);
  const addRow = (row: number[], rhs: number) => {
    for (let i = 0; i < 8; i += 1) {
      Atb[i]! += row[i]! * rhs;
      for (let j = 0; j < 8; j += 1) AtA[i]![j]! += row[i]! * row[j]!;
    }
  };
  for (let i = 0; i < n; i += 1) {
    const x = (src[i]!.x - ms.x) * ss;
    const y = (src[i]!.y - ms.y) * ss;
    const u = (dst[i]!.x - md.x) * sd;
    const v = (dst[i]!.y - md.y) * sd;
    addRow([x, y, 1, 0, 0, 0, -u * x, -u * y], u);
    addRow([0, 0, 0, x, y, 1, -v * x, -v * y], v);
  }
  const h = solveLinearSystem(AtA, Atb);
  if (!h) return null;
  // Denormalize: H = Td^-1 * Hnorm * Ts
  const mul3 = (A: number[], B: number[]) => {
    const C = new Array<number>(9).fill(0);
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < 3; c += 1) {
        C[r * 3 + c] = A[r * 3]! * B[c]! + A[r * 3 + 1]! * B[3 + c]! + A[r * 3 + 2]! * B[6 + c]!;
      }
    }
    return C;
  };
  const Ts = [ss, 0, -ss * ms.x, 0, ss, -ss * ms.y, 0, 0, 1];
  const TdInv = [1 / sd, 0, md.x, 0, 1 / sd, md.y, 0, 0, 1];
  const Hn = [h[0]!, h[1]!, h[2]!, h[3]!, h[4]!, h[5]!, h[6]!, h[7]!, 1];
  const H = mul3(TdInv, mul3(Hn, Ts));
  const norm = Math.abs(H[8]!) > 1e-8 ? H[8]! : 1;
  return H.map((v) => v / norm);
}

function ransacHomographyJs(src: MochaPoint[], dst: MochaPoint[], threshold = 3.2): { H: number[]; inliers: number[] } | null {
  if (src.length < 4) return null;
  let bestInliers: number[] = [];
  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const iters = Math.min(80, Math.max(24, src.length * 2));
  for (let it = 0; it < iters; it += 1) {
    const picked = new Set<number>();
    while (picked.size < 4) picked.add(Math.floor(rand() * src.length));
    const idx = Array.from(picked);
    const H = computeHomographyFromPairs(
      idx.map((i) => src[i]!),
      idx.map((i) => dst[i]!),
    );
    if (!H) continue;
    const inliers: number[] = [];
    for (let i = 0; i < src.length; i += 1) {
      const p = applyHomography3x3(H, src[i]!);
      if (!p) continue;
      if (Math.hypot(p.x - dst[i]!.x, p.y - dst[i]!.y) <= threshold) inliers.push(i);
    }
    if (inliers.length > bestInliers.length) bestInliers = inliers;
  }
  if (bestInliers.length < 4) return null;
  const refined = computeHomographyFromPairs(
    bestInliers.map((i) => src[i]!),
    bestInliers.map((i) => dst[i]!),
  );
  if (!refined) return null;
  return { H: refined, inliers: bestInliers };
}

/* ---------- Unified Session API (OpenCV.js primary + Pure-JS fallback) ---------- */

/**
 * Step 1 (Mocha Pro):
 * Masks the 4-corner quad drawn by the user on a fast normalized frame (`<= 640px` wide)
 * and extracts strong tracking features with `cv.goodFeaturesToTrack` (or pure-JS Shi-Tomasi fallback).
 */
export function initMochaOpenCvSession(
  cv: OpenCvModule | null,
  cleanVideoCanvas: HTMLCanvasElement,
  rawQuad: MochaQuad,
  videoTime: number,
): { session: MochaOpenCvSession | null; pointCount: number; engine: 'opencv' | 'js'; error?: string } {
  const fullWidth = cleanVideoCanvas.width;
  const fullHeight = cleanVideoCanvas.height;
  const orderedFull = orderQuadCorners(rawQuad);
  const fullArea = quadArea(orderedFull);
  if (Math.abs(fullArea) < 40) {
    return {
      session: null,
      pointCount: 0,
      engine: cv ? 'opencv' : 'js',
      error: 'El cuadro es muy pequeño. Dibuja un área más grande sobre la superficie.',
    };
  }

  const work = getWorkCanvas(cleanVideoCanvas);
  const workQuad = scaleQuad(orderedFull, work.scaleX, work.scaleY);
  const workArea = quadArea(workQuad);

  if (cv) {
    const rgba = cv.imread(work.canvas);
    const gray = new cv.Mat();
    try {
      cv.cvtColor(rgba, gray, cv.COLOR_RGBA2GRAY);
      const pts = detectOpenCvFeaturesInQuad(cv, gray, workQuad, work.width, work.height);
      if (pts.length >= 6) {
        return {
          session: {
            engine: 'opencv',
            prevGray: gray,
            prevLuma: null,
            prevPts: pts,
            initialQuad: workQuad,
            currentQuad: workQuad.map((p) => ({ ...p })) as MochaQuad,
            initialArea: workArea,
            workWidth: work.width,
            workHeight: work.height,
            fullWidth,
            fullHeight,
            scaleX: work.scaleX,
            scaleY: work.scaleY,
            lastTime: videoTime,
          },
          pointCount: pts.length,
          engine: 'opencv',
        };
      }
      gray.delete();
      return {
        session: null,
        pointCount: pts.length,
        engine: 'opencv',
        error: `Solo se encontraron ${pts.length} puntos con textura dentro del cuadro. Dibuja el cuadro sobre una zona con más contraste (costuras, pliegues o bordes).`,
      };
    } catch {
      gray.delete();
      // Fall through cleanly to JS fallback if OpenCV WASM throws unexpectedly
    } finally {
      rgba.delete();
    }
  }

  // Pure-JS offline planar fallback
  const luma = canvasToGrayLuma(work.canvas);
  const pts = detectJsCornersInQuad(luma, work.width, work.height, workQuad);
  if (pts.length < 6) {
    return {
      session: null,
      pointCount: pts.length,
      engine: 'js',
      error: `Solo se encontraron ${pts.length} puntos. Dibuja un cuadro más amplio sobre la superficie.`,
    };
  }
  return {
    session: {
      engine: 'js',
      prevGray: null,
      prevLuma: luma,
      prevPts: pts,
      initialQuad: workQuad,
      currentQuad: workQuad.map((p) => ({ ...p })) as MochaQuad,
      initialArea: workArea,
      workWidth: work.width,
      workHeight: work.height,
      fullWidth,
      fullHeight,
      scaleX: work.scaleX,
      scaleY: work.scaleY,
      lastTime: videoTime,
    },
    pointCount: pts.length,
    engine: 'js',
  };
}

/**
 * Step 2 (Mocha Pro):
 * Tracks points with forward-backward `calcOpticalFlowPyrLK`, solves the 3×3 perspective
 * homography with `findHomography(..., cv.RANSAC)` using verified inliers, projects all
 * 4 quad corners safely in JS, checks convexity/area, and replenishes points automatically.
 */
export function stepMochaOpenCvSession(
  cv: OpenCvModule | null,
  cleanVideoCanvas: HTMLCanvasElement,
  session: MochaOpenCvSession,
  videoTime: number,
): MochaStepResult {
  const work = getWorkCanvas(cleanVideoCanvas);
  const toFull = (q: MochaQuad): MochaQuad => scaleQuad(q, 1 / session.scaleX, 1 / session.scaleY);
  const ptsToFull = (pts: MochaPoint[]): MochaPoint[] => pts.map((p) => ({ x: p.x / session.scaleX, y: p.y / session.scaleY }));

  if (session.engine === 'opencv' && cv && session.prevGray) {
    const rgba = cv.imread(work.canvas);
    const nextGray = new cv.Mat();
    const prevData: number[] = [];
    for (const p of session.prevPts) prevData.push(p.x, p.y);
    const prevPtsMat = cv.matFromArray(session.prevPts.length, 1, cv.CV_32FC2, prevData);
    const nextPtsMat = new cv.Mat();
    const backPtsMat = new cv.Mat();
    const statusFwd = new cv.Mat();
    const errFwd = new cv.Mat();
    const statusBwd = new cv.Mat();
    const errBwd = new cv.Mat();
    const winSize = new cv.Size(31, 31);
    const criteria = new cv.TermCriteria(cv.TERM_CRITERIA_EPS | cv.TERM_CRITERIA_COUNT, 30, 0.01);

    try {
      cv.cvtColor(rgba, nextGray, cv.COLOR_RGBA2GRAY);
      // Forward + backward LK consistency check prevents creeping drift on fast motion
      cv.calcOpticalFlowPyrLK(session.prevGray, nextGray, prevPtsMat, nextPtsMat, statusFwd, errFwd, winSize, 4, criteria);
      cv.calcOpticalFlowPyrLK(nextGray, session.prevGray, nextPtsMat, backPtsMat, statusBwd, errBwd, winSize, 4, criteria);

      const goodPrev: MochaPoint[] = [];
      const goodNext: MochaPoint[] = [];
      for (let i = 0; i < session.prevPts.length; i += 1) {
        if (statusFwd.data[i] !== 1 || statusBwd.data[i] !== 1) continue;
        const err = errFwd.data32F[i] ?? 999;
        if (err > 35) continue;
        const px = session.prevPts[i]!.x;
        const py = session.prevPts[i]!.y;
        const nx = nextPtsMat.data32F[i * 2];
        const ny = nextPtsMat.data32F[i * 2 + 1];
        const bx = backPtsMat.data32F[i * 2];
        const by = backPtsMat.data32F[i * 2 + 1];
        if (!Number.isFinite(nx) || !Number.isFinite(ny) || !Number.isFinite(bx) || !Number.isFinite(by)) continue;
        if (Math.hypot(px - bx, py - by) > 2.8) continue;
        if (nx < -16 || ny < -16 || nx > session.workWidth + 16 || ny > session.workHeight + 16) continue;
        goodPrev.push({ x: px, y: py });
        goodNext.push({ x: nx, y: ny });
      }

      if (goodNext.length < 6) {
        return {
          lost: true,
          quad: toFull(session.currentQuad),
          trackedPoints: goodNext.length,
          points: ptsToFull(goodNext),
          reason: 'Se perdieron demasiados puntos de seguimiento. Vuelve a dibujar el cuadro.',
          engine: 'opencv',
        };
      }

      const srcArr: number[] = [];
      const dstArr: number[] = [];
      for (let i = 0; i < goodPrev.length; i += 1) {
        srcArr.push(goodPrev[i]!.x, goodPrev[i]!.y);
        dstArr.push(goodNext[i]!.x, goodNext[i]!.y);
      }
      const srcMat = cv.matFromArray(goodPrev.length, 1, cv.CV_32FC2, srcArr);
      const dstMat = cv.matFromArray(goodNext.length, 1, cv.CV_32FC2, dstArr);
      const inlierMask = new cv.Mat();
      let H: OpenCvMat | null = null;
      try {
        H = cv.findHomography(srcMat, dstMat, cv.RANSAC, 3.0, inlierMask);
        if (!H || H.empty() || H.data64F.length < 9) {
          return {
            lost: true,
            quad: toFull(session.currentQuad),
            trackedPoints: goodNext.length,
            points: ptsToFull(goodNext),
            reason: 'No se pudo resolver la homografía RANSAC.',
            engine: 'opencv',
          };
        }

        const projected = session.currentQuad.map((p) => applyHomography3x3(H!.data64F, p));
        if (projected.some((p) => p === null)) {
          return {
            lost: true,
            quad: toFull(session.currentQuad),
            trackedPoints: goodNext.length,
            points: ptsToFull(goodNext),
            reason: 'La homografía se volvió inestable.',
            engine: 'opencv',
          };
        }
        const nextQuad = projected as MochaQuad;
        if (!isQuadValid(nextQuad, session.initialArea, session.workWidth, session.workHeight)) {
          return {
            lost: true,
            quad: toFull(session.currentQuad),
            trackedPoints: goodNext.length,
            points: ptsToFull(goodNext),
            reason: 'La superficie se deformó, giró o salió de plano.',
            engine: 'opencv',
          };
        }

        // Keep strictly RANSAC-verified inliers
        let inlierPts: MochaPoint[] = [];
        for (let i = 0; i < goodNext.length; i += 1) {
          if (inlierMask.data[i] === 1) inlierPts.push(goodNext[i]!);
        }
        if (inlierPts.length < 6) inlierPts = goodNext;

        // Automatic feature replenishment keeps long shots locked tight
        if (inlierPts.length < 36) {
          const fresh = detectOpenCvFeaturesInQuad(cv, nextGray, nextQuad, session.workWidth, session.workHeight);
          for (const f of fresh) {
            if (inlierPts.length >= 140) break;
            const tooClose = inlierPts.some((existing) => Math.hypot(existing.x - f.x, existing.y - f.y) < 6);
            if (!tooClose) inlierPts.push(f);
          }
        }

        session.prevGray.delete();
        session.prevGray = nextGray.clone();
        session.prevPts = inlierPts;
        session.currentQuad = nextQuad;
        session.lastTime = videoTime;

        return {
          lost: false,
          quad: toFull(nextQuad),
          trackedPoints: inlierPts.length,
          points: ptsToFull(inlierPts),
          engine: 'opencv',
        };
      } finally {
        srcMat.delete();
        dstMat.delete();
        inlierMask.delete();
        H?.delete();
      }
    } finally {
      rgba.delete();
      nextGray.delete();
      prevPtsMat.delete();
      nextPtsMat.delete();
      backPtsMat.delete();
      statusFwd.delete();
      errFwd.delete();
      statusBwd.delete();
      errBwd.delete();
    }
  }

  // Pure-JS offline planar fallback tracking step
  const prevLuma = session.prevLuma ?? canvasToGrayLuma(work.canvas);
  const nextLuma = canvasToGrayLuma(work.canvas);
  const prevPyr = buildPyramid(prevLuma, session.workWidth, session.workHeight, 3);
  const nextPyr = buildPyramid(nextLuma, session.workWidth, session.workHeight, 3);

  const goodPrev: MochaPoint[] = [];
  const goodNext: MochaPoint[] = [];
  for (const pt of session.prevPts) {
    const fwd = trackSinglePointLk(prevPyr, nextPyr, pt);
    if (!fwd) continue;
    const bwd = trackSinglePointLk(nextPyr, prevPyr, fwd);
    if (!bwd || Math.hypot(pt.x - bwd.x, pt.y - bwd.y) > 2.6) continue;
    if (fwd.x < -12 || fwd.y < -12 || fwd.x > session.workWidth + 12 || fwd.y > session.workHeight + 12) continue;
    goodPrev.push(pt);
    goodNext.push(fwd);
  }
  if (goodNext.length < 5) {
    return {
      lost: true,
      quad: toFull(session.currentQuad),
      trackedPoints: goodNext.length,
      points: ptsToFull(goodNext),
      reason: 'Se perdieron demasiados puntos de seguimiento. Vuelve a dibujar el cuadro.',
      engine: 'js',
    };
  }
  const solved = ransacHomographyJs(goodPrev, goodNext, 3.2);
  if (!solved) {
    return {
      lost: true,
      quad: toFull(session.currentQuad),
      trackedPoints: goodNext.length,
      points: ptsToFull(goodNext),
      reason: 'No se pudo resolver la homografía RANSAC.',
      engine: 'js',
    };
  }
  const projected = session.currentQuad.map((p) => applyHomography3x3(solved.H, p));
  if (projected.some((p) => p === null)) {
    return {
      lost: true,
      quad: toFull(session.currentQuad),
      trackedPoints: goodNext.length,
      points: ptsToFull(goodNext),
      reason: 'La superficie salió de plano.',
      engine: 'js',
    };
  }
  const nextQuad = projected as MochaQuad;
  if (!isQuadValid(nextQuad, session.initialArea, session.workWidth, session.workHeight)) {
    return {
      lost: true,
      quad: toFull(session.currentQuad),
      trackedPoints: goodNext.length,
      points: ptsToFull(goodNext),
      reason: 'La superficie se deformó o salió de plano.',
      engine: 'js',
    };
  }
  const inlierPts = solved.inliers.map((i) => goodNext[i]!);
  if (inlierPts.length < 24) {
    const fresh = detectJsCornersInQuad(nextLuma, session.workWidth, session.workHeight, nextQuad, 64);
    for (const f of fresh) {
      if (inlierPts.length >= 96) break;
      if (!inlierPts.some((e) => Math.hypot(e.x - f.x, e.y - f.y) < 6)) inlierPts.push(f);
    }
  }
  session.prevLuma = nextLuma;
  session.prevPts = inlierPts;
  session.currentQuad = nextQuad;
  session.lastTime = videoTime;
  return {
    lost: false,
    quad: toFull(nextQuad),
    trackedPoints: inlierPts.length,
    points: ptsToFull(inlierPts),
    engine: 'js',
  };
}

/**
 * Step 3 (Mocha Pro / OpenCV.js):
 * Warps the effect canvas strictly onto the 4 tracked corners using
 * `cv.getPerspectiveTransform` + `cv.warpPerspective`.
 * Supports optional `maxWarpWidth` for fast 60 FPS live preview while keeping full res for export.
 */
export function warpEffectCanvasByQuad(
  cv: OpenCvModule,
  srcEffectCanvas: HTMLCanvasElement,
  dstWarpCanvas: HTMLCanvasElement,
  srcQuad: MochaQuad,
  dstQuad: MochaQuad,
  maxWarpWidth = 0,
): boolean {
  const fullW = srcEffectCanvas.width;
  const fullH = srcEffectCanvas.height;
  if (fullW <= 0 || fullH <= 0) return false;

  const scale = maxWarpWidth > 0 && fullW > maxWarpWidth ? maxWarpWidth / fullW : 1;
  const width = Math.max(16, Math.round(fullW * scale));
  const height = Math.max(16, Math.round(fullH * scale));

  let inputCanvas = srcEffectCanvas;
  if (scale < 0.999) {
    if (!workCanvas) workCanvas = document.createElement('canvas');
    if (workCanvas.width !== width || workCanvas.height !== height) {
      workCanvas.width = width;
      workCanvas.height = height;
    }
    const wctx = workCanvas.getContext('2d');
    if (!wctx) return false;
    wctx.clearRect(0, 0, width, height);
    wctx.drawImage(srcEffectCanvas, 0, 0, width, height);
    inputCanvas = workCanvas;
  }

  if (dstWarpCanvas.width !== width || dstWarpCanvas.height !== height) {
    dstWarpCanvas.width = width;
    dstWarpCanvas.height = height;
  }

  const sQ = scale < 0.999 ? scaleQuad(srcQuad, scale, scale) : srcQuad;
  const dQ = scale < 0.999 ? scaleQuad(dstQuad, scale, scale) : dstQuad;

  const src = cv.imread(inputCanvas);
  const dst = new cv.Mat();
  const srcTri = cv.matFromArray(4, 1, cv.CV_32FC2, [
    sQ[0].x, sQ[0].y,
    sQ[1].x, sQ[1].y,
    sQ[2].x, sQ[2].y,
    sQ[3].x, sQ[3].y,
  ]);
  const dstTri = cv.matFromArray(4, 1, cv.CV_32FC2, [
    dQ[0].x, dQ[0].y,
    dQ[1].x, dQ[1].y,
    dQ[2].x, dQ[2].y,
    dQ[3].x, dQ[3].y,
  ]);
  const M = cv.getPerspectiveTransform(srcTri, dstTri);
  try {
    cv.warpPerspective(
      src,
      dst,
      M,
      new cv.Size(width, height),
      cv.INTER_LINEAR,
      cv.BORDER_CONSTANT,
      new cv.Scalar(0, 0, 0, 0),
    );
    cv.imshow(dstWarpCanvas, dst);
    return true;
  } catch {
    return false;
  } finally {
    src.delete();
    dst.delete();
    srcTri.delete();
    dstTri.delete();
    M.delete();
  }
}

/** True 3×3 homography-projected triangle-mesh fallback if OpenCV.js is still loading or offline. */
export function warpEffectFallbackQuad(
  dstCtx: CanvasRenderingContext2D,
  srcEffectCanvas: HTMLCanvasElement,
  srcQuad: MochaQuad,
  dstQuad: MochaQuad,
): void {
  const bSrc = quadBounds(srcQuad);
  const bDst = quadBounds(dstQuad);
  if (bSrc.width < 2 || bSrc.height < 2 || bDst.width < 2 || bDst.height < 2) return;

  const H = computeHomographyFromPairs(srcQuad, dstQuad);
  const mapPoint = (pt: MochaPoint, u: number, v: number): MochaPoint => {
    if (H) {
      const p = applyHomography3x3(H, pt);
      if (p) return p;
    }
    return {
      x: (1 - u) * (1 - v) * dstQuad[0].x + u * (1 - v) * dstQuad[1].x + u * v * dstQuad[2].x + (1 - u) * v * dstQuad[3].x,
      y: (1 - u) * (1 - v) * dstQuad[0].y + u * (1 - v) * dstQuad[1].y + u * v * dstQuad[2].y + (1 - u) * v * dstQuad[3].y,
    };
  };

  // Expand source quad slightly so soft glow/blood spray around the surface also warps in perspective
  const pad = 1.65;
  const expandQuad = (q: MochaQuad): MochaQuad => {
    const cx = (q[0].x + q[1].x + q[2].x + q[3].x) * 0.25;
    const cy = (q[0].y + q[1].y + q[2].y + q[3].y) * 0.25;
    return q.map((p) => ({ x: cx + (p.x - cx) * pad, y: cy + (p.y - cy) * pad })) as MochaQuad;
  };
  const sExp = expandQuad(srcQuad);
  const subdivisions = 8;
  const bilinear = (q: MochaQuad, u: number, v: number): MochaPoint => ({
    x: (1 - u) * (1 - v) * q[0].x + u * (1 - v) * q[1].x + u * v * q[2].x + (1 - u) * v * q[3].x,
    y: (1 - u) * (1 - v) * q[0].y + u * (1 - v) * q[1].y + u * v * q[2].y + (1 - u) * v * q[3].y,
  });

  const drawTri = (
    sx0: number, sy0: number, sx1: number, sy1: number, sx2: number, sy2: number,
    dx0: number, dy0: number, dx1: number, dy1: number, dx2: number, dy2: number,
  ) => {
    const denom = (sx1 - sx0) * (sy2 - sy0) - (sx2 - sx0) * (sy1 - sy0);
    if (Math.abs(denom) < 1e-4) return;
    dstCtx.save();
    dstCtx.beginPath();
    dstCtx.moveTo(dx0, dy0);
    dstCtx.lineTo(dx1, dy1);
    dstCtx.lineTo(dx2, dy2);
    dstCtx.closePath();
    dstCtx.clip();
    const a = ((dx1 - dx0) * (sy2 - sy0) - (dx2 - dx0) * (sy1 - sy0)) / denom;
    const b = ((dy1 - dy0) * (sy2 - sy0) - (dy2 - dy0) * (sy1 - sy0)) / denom;
    const c = ((dx2 - dx0) * (sx1 - sx0) - (dx1 - dx0) * (sx2 - sx0)) / denom;
    const d = ((dy2 - dy0) * (sx1 - sx0) - (dy1 - dy0) * (sx2 - sx0)) / denom;
    const e = dx0 - a * sx0 - c * sy0;
    const f = dy0 - b * sx0 - d * sy0;
    dstCtx.transform(a, b, c, d, e, f);
    dstCtx.drawImage(srcEffectCanvas, 0, 0);
    dstCtx.restore();
  };

  for (let row = 0; row < subdivisions; row += 1) {
    const v0 = row / subdivisions;
    const v1 = (row + 1) / subdivisions;
    for (let col = 0; col < subdivisions; col += 1) {
      const u0 = col / subdivisions;
      const u1 = (col + 1) / subdivisions;
      const s00 = bilinear(sExp, u0, v0);
      const s10 = bilinear(sExp, u1, v0);
      const s11 = bilinear(sExp, u1, v1);
      const s01 = bilinear(sExp, u0, v1);
      const d00 = mapPoint(s00, u0, v0);
      const d10 = mapPoint(s10, u1, v0);
      const d11 = mapPoint(s11, u1, v1);
      const d01 = mapPoint(s01, u0, v1);
      drawTri(s00.x, s00.y, s10.x, s10.y, s11.x, s11.y, d00.x, d00.y, d10.x, d10.y, d11.x, d11.y);
      drawTri(s00.x, s00.y, s11.x, s11.y, s01.x, s01.y, d00.x, d00.y, d11.x, d11.y, d01.x, d01.y);
    }
  }
}
