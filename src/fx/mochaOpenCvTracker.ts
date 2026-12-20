export interface MochaPoint {
  x: number;
  y: number;
}

/** 4 corners ordered TL, TR, BR, BL in video canvas coordinates. */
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
  fillPoly(img: OpenCvMat, pts: unknown, color: unknown): void;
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
  findHomography(srcPoints: OpenCvMat, dstPoints: OpenCvMat, method?: number, ransacReprojThreshold?: number): OpenCvMat;
  perspectiveTransform(src: OpenCvMat, dst: OpenCvMat, m: OpenCvMat): void;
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

export const OPENCV_CDN_URL = 'https://docs.opencv.org/4.10.0/opencv.js';

let cachedCv: OpenCvModule | null = null;
let loadPromise: Promise<OpenCvModule> | null = null;

function isOpenCvReady(candidate: unknown): candidate is OpenCvModule {
  return !!candidate
    && typeof candidate === 'object'
    && typeof (candidate as OpenCvModule).Mat === 'function'
    && typeof (candidate as OpenCvModule).goodFeaturesToTrack === 'function'
    && typeof (candidate as OpenCvModule).calcOpticalFlowPyrLK === 'function'
    && typeof (candidate as OpenCvModule).findHomography === 'function'
    && typeof (candidate as OpenCvModule).warpPerspective === 'function';
}

/** Lazy-loads OpenCV.js from official CDN without blocking startup. */
export function loadOpenCvFromCdn(): Promise<OpenCvModule> {
  if (cachedCv) return Promise.resolve(cachedCv);
  if (typeof window !== 'undefined' && isOpenCvReady(window.cv)) {
    cachedCv = window.cv;
    return Promise.resolve(cachedCv);
  }
  if (loadPromise) return loadPromise;

  loadPromise = new Promise<OpenCvModule>((resolve, reject) => {
    if (typeof document === 'undefined') {
      reject(new Error('OpenCV.js requiere navegador.'));
      return;
    }

    let settled = false;
    const finish = (cv: OpenCvModule) => {
      if (settled) return;
      settled = true;
      cachedCv = cv;
      resolve(cv);
    };
    const fail = (message: string) => {
      if (settled) return;
      settled = true;
      loadPromise = null;
      reject(new Error(message));
    };

    const timeoutId = window.setTimeout(() => {
      fail('Tiempo de espera agotado al cargar OpenCV.js desde CDN.');
    }, 22000);

    const checkReady = () => {
      const candidate = window.cv;
      if (isOpenCvReady(candidate)) {
        window.clearTimeout(timeoutId);
        finish(candidate);
        return true;
      }
      if (typeof candidate === 'function') {
        candidate().then((resolved) => {
          window.clearTimeout(timeoutId);
          if (isOpenCvReady(resolved)) finish(resolved);
          else fail('OpenCV.js cargado sin soporte de planar tracking.');
        }).catch((err: unknown) => {
          window.clearTimeout(timeoutId);
          fail(err instanceof Error ? err.message : 'Error inicializando OpenCV.js.');
        });
        return true;
      }
      return false;
    };

    if (checkReady()) return;

    const existing = document.querySelector<HTMLScriptElement>(`script[data-autofx-opencv="1"]`);
    const script = existing ?? document.createElement('script');
    const onLoad = () => {
      if (checkReady()) return;
      const poll = window.setInterval(() => {
        if (checkReady()) window.clearInterval(poll);
      }, 60);
      window.setTimeout(() => window.clearInterval(poll), 12000);
    };
    const onError = () => {
      window.clearTimeout(timeoutId);
      fail('No se pudo cargar OpenCV.js desde CDN (verifica tu conexión).');
    };
    script.addEventListener('load', onLoad, { once: true });
    script.addEventListener('error', onError, { once: true });

    if (!existing) {
      script.async = true;
      script.defer = true;
      script.src = OPENCV_CDN_URL;
      script.crossOrigin = 'anonymous';
      script.setAttribute('data-autofx-opencv', '1');
      document.head.appendChild(script);
    }
  });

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
  // Find TL corner (smallest x + y) and rotate list so it comes first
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

export function isQuadValid(quad: MochaQuad, initialArea: number, width: number, height: number): boolean {
  const area = quadArea(quad);
  if (!Number.isFinite(area)) return false;
  // Detect flipped orientation or collapse/explosion relative to initial surface area
  if (Math.sign(area) !== Math.sign(initialArea)) return false;
  const ratio = Math.abs(area) / Math.max(1, Math.abs(initialArea));
  if (ratio < 0.08 || ratio > 12) return false;
  for (const p of quad) {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return false;
    if (p.x < -width || p.x > width * 2 || p.y < -height || p.y > height * 2) return false;
  }
  return true;
}

export function quadBounds(quad: MochaQuad): { minX: number; minY: number; maxX: number; maxY: number; cx: number; cy: number; width: number; height: number } {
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

export interface MochaOpenCvSession {
  prevGray: OpenCvMat;
  initialPts: MochaPoint[];
  prevPts: MochaPoint[];
  initialQuad: MochaQuad;
  currentQuad: MochaQuad;
  initialArea: number;
  width: number;
  height: number;
  lastTime: number;
}

export function disposeMochaSession(session: MochaOpenCvSession | null): void {
  if (!session) return;
  try {
    session.prevGray.delete();
  } catch {
    // ignore already-freed mat
  }
}

/**
 * Step 1 (Mocha Pro / OpenCV.js):
 * Masks the 4-corner quad drawn by the user on the clean video frame and extracts
 * strong Shi-Tomasi features using `cv.goodFeaturesToTrack`.
 */
export function initMochaOpenCvSession(
  cv: OpenCvModule,
  cleanVideoCanvas: HTMLCanvasElement,
  rawQuad: MochaQuad,
  videoTime: number,
): { session: MochaOpenCvSession | null; pointCount: number; error?: string } {
  const width = cleanVideoCanvas.width;
  const height = cleanVideoCanvas.height;
  const ordered = orderQuadCorners(rawQuad);
  const initialArea = quadArea(ordered);
  if (Math.abs(initialArea) < 40) {
    return { session: null, pointCount: 0, error: 'El cuadro es muy pequeño. Dibuja un área más grande sobre la superficie.' };
  }

  const rgba = cv.imread(cleanVideoCanvas);
  const gray = new cv.Mat();
  const mask = cv.Mat.zeros(height, width, cv.CV_8UC1);
  const polyPts = cv.matFromArray(4, 1, cv.CV_32FC2, [
    ordered[0].x, ordered[0].y,
    ordered[1].x, ordered[1].y,
    ordered[2].x, ordered[2].y,
    ordered[3].x, ordered[3].y,
  ]);
  const polyVec = new cv.MatVector();
  const corners = new cv.Mat();

  try {
    cv.cvtColor(rgba, gray, cv.COLOR_RGBA2GRAY);
    // Build polygon mask with integer-rounded coordinates via offscreen canvas for broad OpenCV.js compatibility
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = width;
    maskCanvas.height = height;
    const mctx = maskCanvas.getContext('2d');
    if (mctx) {
      mctx.fillStyle = '#000000';
      mctx.fillRect(0, 0, width, height);
      mctx.fillStyle = '#ffffff';
      mctx.beginPath();
      mctx.moveTo(ordered[0].x, ordered[0].y);
      mctx.lineTo(ordered[1].x, ordered[1].y);
      mctx.lineTo(ordered[2].x, ordered[2].y);
      mctx.lineTo(ordered[3].x, ordered[3].y);
      mctx.closePath();
      mctx.fill();
      const mRgba = cv.imread(maskCanvas);
      cv.cvtColor(mRgba, mask, cv.COLOR_RGBA2GRAY);
      mRgba.delete();
    } else {
      polyVec.push_back(polyPts);
      cv.fillPoly(mask, polyVec, new cv.Scalar(255));
    }

    cv.goodFeaturesToTrack(gray, corners, 140, 0.01, 5, mask);
    const pts: MochaPoint[] = [];
    for (let i = 0; i < corners.rows; i += 1) {
      const px = corners.data32F[i * 2];
      const py = corners.data32F[i * 2 + 1];
      if (Number.isFinite(px) && Number.isFinite(py)) {
        pts.push({ x: px, y: py });
      }
    }

    if (pts.length < 6) {
      gray.delete();
      return {
        session: null,
        pointCount: pts.length,
        error: `Solo se encontraron ${pts.length} puntos con textura dentro del cuadro. Dibuja el cuadro sobre una zona con más contraste (costuras, pliegues o bordes).`,
      };
    }

    return {
      session: {
        prevGray: gray,
        initialPts: pts.map((p) => ({ ...p })),
        prevPts: pts.map((p) => ({ ...p })),
        initialQuad: ordered,
        currentQuad: [
          { ...ordered[0] },
          { ...ordered[1] },
          { ...ordered[2] },
          { ...ordered[3] },
        ],
        initialArea,
        width,
        height,
        lastTime: videoTime,
      },
      pointCount: pts.length,
    };
  } finally {
    rgba.delete();
    mask.delete();
    polyPts.delete();
    polyVec.delete();
    corners.delete();
  }
}

export interface MochaStepResult {
  lost: boolean;
  quad: MochaQuad;
  trackedPoints: number;
  reason?: string;
}

/**
 * Step 2 (Mocha Pro / OpenCV.js):
 * Tracks points with `cv.calcOpticalFlowPyrLK`, solves the 3×3 perspective
 * homography with `cv.findHomography(..., cv.RANSAC)`, and transforms all
 * 4 quad corners with `cv.perspectiveTransform`.
 */
export function stepMochaOpenCvSession(
  cv: OpenCvModule,
  cleanVideoCanvas: HTMLCanvasElement,
  session: MochaOpenCvSession,
  videoTime: number,
): MochaStepResult {
  const rgba = cv.imread(cleanVideoCanvas);
  const nextGray = new cv.Mat();
  const prevData: number[] = [];
  for (const p of session.prevPts) {
    prevData.push(p.x, p.y);
  }
  const prevPtsMat = cv.matFromArray(session.prevPts.length, 1, cv.CV_32FC2, prevData);
  const nextPtsMat = new cv.Mat();
  const statusMat = new cv.Mat();
  const errMat = new cv.Mat();
  const winSize = new cv.Size(21, 21);
  const criteria = new cv.TermCriteria(cv.TERM_CRITERIA_EPS | cv.TERM_CRITERIA_COUNT, 30, 0.01);

  try {
    cv.cvtColor(rgba, nextGray, cv.COLOR_RGBA2GRAY);
    cv.calcOpticalFlowPyrLK(session.prevGray, nextGray, prevPtsMat, nextPtsMat, statusMat, errMat, winSize, 3, criteria);

    const goodPrev: MochaPoint[] = [];
    const goodNext: MochaPoint[] = [];
    for (let i = 0; i < session.prevPts.length; i += 1) {
      const ok = statusMat.data[i] === 1;
      const err = errMat.data32F[i] ?? 999;
      if (!ok || err > 28) continue;
      const nx = nextPtsMat.data32F[i * 2];
      const ny = nextPtsMat.data32F[i * 2 + 1];
      if (!Number.isFinite(nx) || !Number.isFinite(ny)) continue;
      if (nx < -20 || ny < -20 || nx > session.width + 20 || ny > session.height + 20) continue;
      goodPrev.push(session.prevPts[i]!);
      goodNext.push({ x: nx, y: ny });
    }

    if (goodNext.length < 6) {
      return {
        lost: true,
        quad: session.currentQuad,
        trackedPoints: goodNext.length,
        reason: 'Se perdieron demasiados puntos de seguimiento.',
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
    const H = cv.findHomography(srcMat, dstMat, cv.RANSAC, 4.0);
    try {
      if (!H || H.empty()) {
        return {
          lost: true,
          quad: session.currentQuad,
          trackedPoints: goodNext.length,
          reason: 'No se pudo resolver la homografía RANSAC.',
        };
      }

      const curQuadMat = cv.matFromArray(4, 1, cv.CV_32FC2, [
        session.currentQuad[0].x, session.currentQuad[0].y,
        session.currentQuad[1].x, session.currentQuad[1].y,
        session.currentQuad[2].x, session.currentQuad[2].y,
        session.currentQuad[3].x, session.currentQuad[3].y,
      ]);
      const nextQuadMat = new cv.Mat();
      try {
        cv.perspectiveTransform(curQuadMat, nextQuadMat, H);
        const nextQuad: MochaQuad = [
          { x: nextQuadMat.data32F[0]!, y: nextQuadMat.data32F[1]! },
          { x: nextQuadMat.data32F[2]!, y: nextQuadMat.data32F[3]! },
          { x: nextQuadMat.data32F[4]!, y: nextQuadMat.data32F[5]! },
          { x: nextQuadMat.data32F[6]!, y: nextQuadMat.data32F[7]! },
        ];
        if (!isQuadValid(nextQuad, session.initialArea, session.width, session.height)) {
          return {
            lost: true,
            quad: session.currentQuad,
            trackedPoints: goodNext.length,
            reason: 'La superficie se deformó o salió de plano.',
          };
        }

        // Advance session state cleanly
        session.prevGray.delete();
        session.prevGray = nextGray.clone();
        session.prevPts = goodNext;
        session.currentQuad = nextQuad;
        session.lastTime = videoTime;

        return {
          lost: false,
          quad: nextQuad,
          trackedPoints: goodNext.length,
        };
      } finally {
        curQuadMat.delete();
        nextQuadMat.delete();
      }
    } finally {
      srcMat.delete();
      dstMat.delete();
      H.delete();
    }
  } finally {
    rgba.delete();
    nextGray.delete();
    prevPtsMat.delete();
    nextPtsMat.delete();
    statusMat.delete();
    errMat.delete();
  }
}

/**
 * Step 3 (Mocha Pro / OpenCV.js):
 * Warps the effect canvas strictly onto the 4 tracked corners using
 * `cv.getPerspectiveTransform` + `cv.warpPerspective`, so the effect stretches,
 * tilts, rotates, and flips in real perspective matching the tracked surface.
 */
export function warpEffectCanvasByQuad(
  cv: OpenCvModule,
  srcEffectCanvas: HTMLCanvasElement,
  dstWarpCanvas: HTMLCanvasElement,
  srcQuad: MochaQuad,
  dstQuad: MochaQuad,
): boolean {
  const width = srcEffectCanvas.width;
  const height = srcEffectCanvas.height;
  if (width <= 0 || height <= 0) return false;
  if (dstWarpCanvas.width !== width || dstWarpCanvas.height !== height) {
    dstWarpCanvas.width = width;
    dstWarpCanvas.height = height;
  }

  const src = cv.imread(srcEffectCanvas);
  const dst = new cv.Mat();
  const srcTri = cv.matFromArray(4, 1, cv.CV_32FC2, [
    srcQuad[0].x, srcQuad[0].y,
    srcQuad[1].x, srcQuad[1].y,
    srcQuad[2].x, srcQuad[2].y,
    srcQuad[3].x, srcQuad[3].y,
  ]);
  const dstTri = cv.matFromArray(4, 1, cv.CV_32FC2, [
    dstQuad[0].x, dstQuad[0].y,
    dstQuad[1].x, dstQuad[1].y,
    dstQuad[2].x, dstQuad[2].y,
    dstQuad[3].x, dstQuad[3].y,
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

/** Smooth high-quality canvas fallback perspective warp if OpenCV CDN is offline during export. */
export function warpEffectFallbackQuad(
  dstCtx: CanvasRenderingContext2D,
  srcEffectCanvas: HTMLCanvasElement,
  srcQuad: MochaQuad,
  dstQuad: MochaQuad,
): void {
  const bSrc = quadBounds(srcQuad);
  const bDst = quadBounds(dstQuad);
  const subdivisions = 6;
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
  if (bSrc.width < 2 || bSrc.height < 2 || bDst.width < 2 || bDst.height < 2) return;
  for (let row = 0; row < subdivisions; row += 1) {
    const v0 = row / subdivisions;
    const v1 = (row + 1) / subdivisions;
    for (let col = 0; col < subdivisions; col += 1) {
      const u0 = col / subdivisions;
      const u1 = (col + 1) / subdivisions;
      const s00 = bilinear(srcQuad, u0, v0);
      const s10 = bilinear(srcQuad, u1, v0);
      const s11 = bilinear(srcQuad, u1, v1);
      const s01 = bilinear(srcQuad, u0, v1);
      const d00 = bilinear(dstQuad, u0, v0);
      const d10 = bilinear(dstQuad, u1, v0);
      const d11 = bilinear(dstQuad, u1, v1);
      const d01 = bilinear(dstQuad, u0, v1);
      drawTri(s00.x, s00.y, s10.x, s10.y, s11.x, s11.y, d00.x, d00.y, d10.x, d10.y, d11.x, d11.y);
      drawTri(s00.x, s00.y, s11.x, s11.y, s01.x, s01.y, d00.x, d00.y, d11.x, d11.y, d01.x, d01.y);
    }
  }
}
