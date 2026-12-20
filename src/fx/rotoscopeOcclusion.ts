export interface RotoscopeOcclusionState {
  matteCanvas: HTMLCanvasElement;
  matteCtx: CanvasRenderingContext2D | null;
  foregroundCanvas: HTMLCanvasElement;
  foregroundCtx: CanvasRenderingContext2D | null;
  width: number;
  height: number;
}

export function createRotoscopeOcclusionState(width = 1280, height = 720): RotoscopeOcclusionState {
  const matteCanvas = document.createElement('canvas');
  matteCanvas.width = width;
  matteCanvas.height = height;
  const foregroundCanvas = document.createElement('canvas');
  foregroundCanvas.width = width;
  foregroundCanvas.height = height;
  return {
    matteCanvas,
    matteCtx: matteCanvas.getContext('2d'),
    foregroundCanvas,
    foregroundCtx: foregroundCanvas.getContext('2d'),
    width,
    height,
  };
}

function ensureSize(state: RotoscopeOcclusionState, width: number, height: number): void {
  if (state.width === width && state.height === height) return;
  state.width = width;
  state.height = height;
  state.matteCanvas.width = width;
  state.matteCanvas.height = height;
  state.foregroundCanvas.width = width;
  state.foregroundCanvas.height = height;
}

/**
 * Step 3 of the 7-step Cinema Compositing Pipeline:
 * Prepares a feathered alpha matte from MediaPipe ImageSegmenter's subjectMask
 * and optionally extracts the foreground actor cutout so background-plane VFX
 * (aura, dense smoke, distant fire/explosions) sit convincingly behind the actor.
 */
export function buildFeatheredSubjectMatte(
  state: RotoscopeOcclusionState,
  subjectMask: HTMLCanvasElement | null | undefined,
  width: number,
  height: number,
  featherPx = 3,
): HTMLCanvasElement | null {
  if (!subjectMask || subjectMask.width <= 0 || subjectMask.height <= 0) return null;
  ensureSize(state, width, height);
  const mctx = state.matteCtx;
  if (!mctx) return null;
  mctx.save();
  mctx.setTransform(1, 0, 0, 1, 0, 0);
  mctx.clearRect(0, 0, width, height);
  if (featherPx > 0) {
    mctx.filter = `blur(${featherPx}px)`;
  }
  mctx.drawImage(subjectMask, 0, 0, width, height);
  mctx.filter = 'none';
  mctx.restore();
  return state.matteCanvas;
}

export function extractForegroundSubject(
  state: RotoscopeOcclusionState,
  sourceFrame: HTMLCanvasElement,
  featheredMatte: HTMLCanvasElement,
  width: number,
  height: number,
): HTMLCanvasElement | null {
  ensureSize(state, width, height);
  const fctx = state.foregroundCtx;
  if (!fctx) return null;
  fctx.save();
  fctx.setTransform(1, 0, 0, 1, 0, 0);
  fctx.clearRect(0, 0, width, height);
  fctx.globalCompositeOperation = 'source-over';
  fctx.drawImage(sourceFrame, 0, 0, width, height);
  fctx.globalCompositeOperation = 'destination-in';
  fctx.drawImage(featheredMatte, 0, 0, width, height);
  fctx.restore();
  return state.foregroundCanvas;
}

/**
 * Composites an active emissive or background VFX buffer back behind the actor
 * while letting subtle light wrap bleed across the feathered silhouette boundary.
 */
export function applyRotoscopeForegroundWrap(
  targetCtx: CanvasRenderingContext2D,
  foregroundCanvas: HTMLCanvasElement,
  wrapStrength = 0.92,
): void {
  targetCtx.save();
  targetCtx.setTransform(1, 0, 0, 1, 0, 0);
  targetCtx.globalCompositeOperation = 'source-over';
  targetCtx.globalAlpha = Math.max(0, Math.min(1, wrapStrength));
  targetCtx.drawImage(foregroundCanvas, 0, 0);
  targetCtx.restore();
}
