import type { FaceLandmarkPoint, VfxId, VfxMark } from './vfx';

export type DepthPlane = 'background' | 'midground' | 'foreground';

export interface DepthEstimate {
  width: number;
  height: number;
  /** Low-res normalized depth field (0 = far background, 1 = nearest foreground). */
  map: Float32Array;
  subjectMaskPresent: boolean;
  subjectDepth: number;
  subjectBounds: { minX: number; maxX: number; minY: number; maxY: number } | null;
  frameTime: number;
}

export interface DepthEstimatorState {
  sampleCanvas: HTMLCanvasElement;
  sampleCtx: CanvasRenderingContext2D | null;
  width: number;
  height: number;
  depthMap: Float32Array;
  previousFrameTime: number;
  lastEstimate: DepthEstimate | null;
}

const DEFAULT_GRID_WIDTH = 96;
const DEFAULT_GRID_HEIGHT = 54;

export function createDepthEstimatorState(
  gridWidth = DEFAULT_GRID_WIDTH,
  gridHeight = DEFAULT_GRID_HEIGHT,
): DepthEstimatorState {
  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = gridWidth;
  sampleCanvas.height = gridHeight;
  const sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });
  return {
    sampleCanvas,
    sampleCtx,
    width: gridWidth,
    height: gridHeight,
    depthMap: new Float32Array(gridWidth * gridHeight),
    previousFrameTime: Number.NaN,
    lastEstimate: null,
  };
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function computeLandmarkDepthBounds(
  faceLandmarks: FaceLandmarkPoint[][] | undefined,
  canvasWidth: number,
  canvasHeight: number,
): { centerX: number; centerY: number; width: number; zDepth: number } | null {
  if (!faceLandmarks || faceLandmarks.length === 0) return null;
  const face = faceLandmarks[0];
  if (!face || face.length === 0) return null;
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  let zSum = 0;
  let count = 0;
  for (let i = 0; i < face.length; i += 8) {
    const p = face[i];
    if (!p) continue;
    const px = p.x * canvasWidth;
    const py = p.y * canvasHeight;
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
    zSum += p.z ?? 0;
    count += 1;
  }
  if (count === 0) return null;
  const faceSpan = Math.max(1, maxX - minX);
  const relativeScale = clamp01(faceSpan / Math.max(1, Math.min(canvasWidth, canvasHeight) * 0.42));
  const avgZ = zSum / count;
  return {
    centerX: (minX + maxX) * 0.5,
    centerY: (minY + maxY) * 0.5,
    width: faceSpan,
    zDepth: clamp01(0.62 + relativeScale * 0.28 - avgZ * 0.25),
  };
}

/**
 * Step 2 of the 7-step Cinema Compositing Pipeline:
 * Builds a temporally-smoothed low-res depth field combining MediaPipe subject
 * segmentation, face/body scale heuristics, and ground-plane gradient so VFX
 * layers resolve behind/around/in-front of the actor naturally.
 */
export function estimateDepthMap(
  state: DepthEstimatorState,
  canvasWidth: number,
  canvasHeight: number,
  frameTime: number,
  subjectMask?: HTMLCanvasElement | null,
  faceLandmarks?: FaceLandmarkPoint[][],
): DepthEstimate {
  if (state.lastEstimate && Math.abs(frameTime - state.previousFrameTime) < 0.002) {
    return state.lastEstimate;
  }
  const gw = state.width;
  const gh = state.height;
  const map = state.depthMap;
  const hasPrevious = Number.isFinite(state.previousFrameTime);
  const temporalBlend = hasPrevious ? 0.65 : 1;

  const faceInfo = computeLandmarkDepthBounds(faceLandmarks, canvasWidth, canvasHeight);
  const subjectDepth = faceInfo?.zDepth ?? 0.72;

  let maskData: Uint8ClampedArray | null = null;
  let maskPresent = false;
  if (subjectMask && subjectMask.width > 0 && subjectMask.height > 0 && state.sampleCtx) {
    state.sampleCtx.clearRect(0, 0, gw, gh);
    state.sampleCtx.drawImage(subjectMask, 0, 0, gw, gh);
    maskData = state.sampleCtx.getImageData(0, 0, gw, gh).data;
    maskPresent = true;
  }

  let minX = gw;
  let maxX = -1;
  let minY = gh;
  let maxY = -1;

  for (let y = 0; y < gh; y += 1) {
    // Ground-plane perspective prior: lower pixels tend closer to camera.
    const groundPrior = clamp01(0.14 + (y / Math.max(1, gh - 1)) * 0.36);
    for (let x = 0; x < gw; x += 1) {
      const idx = y * gw + x;
      let targetDepth = groundPrior;
      if (maskData) {
        const alpha = (maskData[idx * 4 + 3] ?? 0) / 255;
        if (alpha > 0.25) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
        targetDepth = groundPrior * (1 - alpha) + subjectDepth * alpha;
      } else if (faceInfo) {
        const fx = (x / Math.max(1, gw - 1)) * canvasWidth;
        const fy = (y / Math.max(1, gh - 1)) * canvasHeight;
        const dist = Math.hypot((fx - faceInfo.centerX) / (faceInfo.width * 1.4), (fy - faceInfo.centerY) / (faceInfo.width * 2.2));
        if (dist < 1.35) {
          const weight = clamp01(1 - dist / 1.35);
          targetDepth = Math.max(targetDepth, groundPrior * (1 - weight) + subjectDepth * weight);
        }
      }
      map[idx] = hasPrevious ? map[idx] * (1 - temporalBlend) + targetDepth * temporalBlend : targetDepth;
    }
  }

  const subjectBounds = maxX >= minX && maxY >= minY
    ? {
        minX: (minX / Math.max(1, gw - 1)) * canvasWidth,
        maxX: (maxX / Math.max(1, gw - 1)) * canvasWidth,
        minY: (minY / Math.max(1, gh - 1)) * canvasHeight,
        maxY: (maxY / Math.max(1, gh - 1)) * canvasHeight,
      }
    : null;

  const estimate: DepthEstimate = {
    width: gw,
    height: gh,
    map,
    subjectMaskPresent: maskPresent,
    subjectDepth,
    subjectBounds,
    frameTime,
  };
  state.previousFrameTime = frameTime;
  state.lastEstimate = estimate;
  return estimate;
}

export function sampleDepthAt(estimate: DepthEstimate, x: number, y: number, canvasWidth: number, canvasHeight: number): number {
  const gx = Math.max(0, Math.min(estimate.width - 1, Math.round((x / Math.max(1, canvasWidth)) * (estimate.width - 1))));
  const gy = Math.max(0, Math.min(estimate.height - 1, Math.round((y / Math.max(1, canvasHeight)) * (estimate.height - 1))));
  return estimate.map[gy * estimate.width + gx] ?? 0.35;
}

export function classifyVfxDepthPlane(
  vfx: VfxId,
  mark?: VfxMark,
  depthEstimate?: DepthEstimate | null,
  canvasWidth = 1280,
  canvasHeight = 720,
  livePosition?: { x: number; y: number } | null,
): DepthPlane {
  if (mark?.layerOrder === 'front') return 'foreground';
  if (mark?.layerOrder === 'back') return 'background';
  // Keep body-locked effects reliably on top of the actor cutout unless explicitly sent behind.
  if (mark?.bodyAnchor) return 'foreground';
  const sampleX = livePosition?.x ?? mark?.x ?? canvasWidth * 0.5;
  const sampleY = livePosition?.y ?? mark?.y ?? canvasHeight * 0.5;
  if (vfx === 'bulletHole') {
    if (depthEstimate?.subjectMaskPresent && mark) {
      const localDepth = sampleDepthAt(depthEstimate, sampleX, sampleY, canvasWidth, canvasHeight);
      return localDepth >= depthEstimate.subjectDepth - 0.18 ? 'foreground' : 'background';
    }
    return 'foreground';
  }
  if (vfx === 'aura' || vfx === 'volumetricSmoke' || vfx === 'dustPlume' || vfx === 'cloneScene' || vfx === 'cinemaBokeh' || vfx === 'wallCracks' || vfx === 'ashDisintegration') {
    return 'background';
  }
  if (vfx === 'zombieEyes' || vfx === 'greenVeins' || vfx === 'faceWound' || vfx === 'eyeVfx' || vfx === 'pngOverlay' || vfx === 'blood' || vfx === 'pumpedBlood' || vfx === 'squibHit' || vfx === 'arterialPump' || vfx === 'bodyElectricity' || vfx === 'armFireWrap' || vfx === 'opticalInvisibility' || vfx === 'energyBlade' || vfx === 'title' || vfx === 'lensFlare') {
    return 'foreground';
  }
  if (depthEstimate && mark) {
    const localDepth = sampleDepthAt(depthEstimate, sampleX, sampleY, canvasWidth, canvasHeight);
    if (localDepth >= depthEstimate.subjectDepth - 0.14) return 'foreground';
    return 'midground';
  }
  return 'midground';
}

export function computeDepthAttenuation(
  plane: DepthPlane,
  depthEstimate: DepthEstimate | null,
  x: number,
  y: number,
  canvasWidth: number,
  canvasHeight: number,
): number {
  if (!depthEstimate) return 1;
  const d = sampleDepthAt(depthEstimate, x, y, canvasWidth, canvasHeight);
  if (plane === 'background') {
    return 0.78 + d * 0.22;
  }
  if (plane === 'foreground') {
    return 1;
  }
  return 0.88 + d * 0.12;
}
