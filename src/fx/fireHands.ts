import { getTintedFirePlate } from './realVfxAssets';
import type { ArmPosePoint, FaceLandmarkPoint } from './vfx';

export type FireHandsCoverage = 'hands' | 'forearms' | 'fullArms' | 'chest' | 'head' | 'body';
export type FireHandsTarget = 'both' | 'left' | 'right';
export type FireHandsStyle = 'classic' | 'hellfire' | 'blueGas' | 'spectralGreen' | 'purpleVoid' | 'golden';
export type FireHandsPlacementMode = 'body' | 'pins';

export const DEFAULT_FIRE_HANDS_DURATION = 4.5;

export interface FireHandsBodyClip {
  id: number;
  startTime: number;
  duration: number;
}

export interface FirePin {
  id: number;
  anchorType: 'face' | 'pose' | 'screen';
  landmarkIndex: number;
  secondaryIndex?: number;
  /** Fractional point on the tracked bone segment, for body-locked placement. */
  segmentT?: number;
  /** Signed normal offset from the bone as a fraction of the segment length. */
  segmentNormalOffset?: number;
  /** Bone length in canvas-height units at placement time. */
  baseBoneLength?: number;
  /** Bind to the first valid pose frame when the tracker was still loading on click. */
  pendingBodyAnchor?: boolean;
  offsetX: number;
  offsetY: number;
  fallbackX: number;
  fallbackY: number;
  scale: number;
  /** Video playhead time when this precise flame anchor starts. */
  triggerTime?: number;
  /** Seconds this precise flame anchor remains active. */
  duration?: number;
}

export interface FireHandsSettings {
  enabled: boolean;
  /** Body-wide fire uses a bounded playhead range; pins have per-point timing. */
  startTime: number;
  duration: number;
  /** Optional independently editable body-fire ranges; absent means the legacy startTime/duration range. */
  bodyClips?: FireHandsBodyClip[];
  placementMode: FireHandsPlacementMode;
  style: FireHandsStyle;
  coverage: FireHandsCoverage;
  target: FireHandsTarget;
  intensity: number;
  flameSize: number;
  trailStrength: number;
  embers: boolean;
  glow: boolean;
  smoke: boolean;
  faceLight: boolean;
  faceLightIntensity: number;
  coreColor: string;
  midColor: string;
  outerColor: string;
  pins: FirePin[];
}

export const DEFAULT_FIRE_HANDS: FireHandsSettings = {
  enabled: false,
  startTime: 0,
  duration: DEFAULT_FIRE_HANDS_DURATION,
  placementMode: 'body',
  style: 'classic',
  coverage: 'forearms',
  target: 'both',
  intensity: 0.95,
  flameSize: 1.0,
  trailStrength: 0.85,
  embers: true,
  glow: true,
  smoke: true,
  faceLight: true,
  faceLightIntensity: 0.85,
  coreColor: '#fffbeb',
  midColor: '#f97316',
  outerColor: '#dc2626',
  pins: [],
};

export interface FireHandsPreset {
  id: FireHandsStyle;
  label: string;
  coreColor: string;
  midColor: string;
  outerColor: string;
}

export const FIRE_HANDS_PRESETS: ReadonlyArray<FireHandsPreset> = [
  { id: 'classic', label: 'Candela Real', coreColor: '#fffbeb', midColor: '#f97316', outerColor: '#dc2626' },
  { id: 'hellfire', label: 'Infierno Rojo', coreColor: '#fef08a', midColor: '#ef4444', outerColor: '#7f1d1d' },
  { id: 'blueGas', label: 'Fuego Azul', coreColor: '#f0f9ff', midColor: '#38bdf8', outerColor: '#1d4ed8' },
  { id: 'spectralGreen', label: 'Fuego Verde', coreColor: '#f7fee7', midColor: '#4ade80', outerColor: '#15803d' },
  { id: 'purpleVoid', label: 'Fuego Morado', coreColor: '#fdf4ff', midColor: '#c084fc', outerColor: '#6b21a8' },
  { id: 'golden', label: 'Fuego Solar', coreColor: '#ffffff', midColor: '#facc15', outerColor: '#ea580c' },
];

export const FIRE_HANDS_COVERAGES: ReadonlyArray<{ id: FireHandsCoverage; label: string }> = [
  { id: 'hands', label: 'Manos' },
  { id: 'forearms', label: 'Antebrazos' },
  { id: 'fullArms', label: 'Brazos' },
  { id: 'chest', label: 'Pecho / Torso' },
  { id: 'head', label: 'Rostro / Cabeza' },
  { id: 'body', label: 'Cuerpo + Brazos' },
];

export function normalizeFireHands(input?: Partial<FireHandsSettings> | null): FireHandsSettings {
  const clamp = (v: unknown, min: number, max: number, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
  const isHex = (c: unknown): c is string => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c);
  const style: FireHandsStyle = input?.style && FIRE_HANDS_PRESETS.some((p) => p.id === input.style)
    ? input.style
    : DEFAULT_FIRE_HANDS.style;
  const coverage: FireHandsCoverage = input?.coverage === 'hands'
    || input?.coverage === 'forearms'
    || input?.coverage === 'fullArms'
    || input?.coverage === 'chest'
    || input?.coverage === 'head'
    || input?.coverage === 'body'
    ? input.coverage
    : DEFAULT_FIRE_HANDS.coverage;
  const target: FireHandsTarget = input?.target === 'both' || input?.target === 'left' || input?.target === 'right'
    ? input.target
    : DEFAULT_FIRE_HANDS.target;
  const duration = clamp(input?.duration, 0.2, 36000, DEFAULT_FIRE_HANDS.duration);
  const bodyClips = Array.isArray(input?.bodyClips)
    ? input.bodyClips
      .filter((clip): clip is FireHandsBodyClip => Boolean(clip && Number.isFinite(clip.id) && Number.isFinite(clip.startTime) && Number.isFinite(clip.duration)))
      .map((clip) => ({
        id: Math.max(0, Math.floor(clip.id)),
        startTime: clamp(clip.startTime, 0, 36000, input?.startTime ?? 0),
        duration: clamp(clip.duration, 0.2, 36000, duration),
      }))
    : undefined;
  const pins = Array.isArray(input?.pins)
    ? input.pins.filter((p): p is FirePin => Boolean(p && typeof p.id === 'number' && typeof p.fallbackX === 'number' && typeof p.fallbackY === 'number'))
      .map((pin) => ({
        ...pin,
        triggerTime: clamp(pin.triggerTime, 0, 36000, 0),
        duration: clamp(pin.duration, 0.2, 36000, duration),
        ...(typeof pin.segmentT === 'number' ? { segmentT: clamp(pin.segmentT, 0, 1, 0.5) } : {}),
        ...(typeof pin.segmentNormalOffset === 'number' ? { segmentNormalOffset: clamp(pin.segmentNormalOffset, -0.45, 0.45, 0) } : {}),
        ...(typeof pin.baseBoneLength === 'number' ? { baseBoneLength: clamp(pin.baseBoneLength, 0.001, 3, 0.1) } : {}),
      }))
    : [];
  return {
    enabled: Boolean(input?.enabled),
    startTime: clamp(input?.startTime, 0, 36000, DEFAULT_FIRE_HANDS.startTime),
    duration,
    ...(bodyClips ? { bodyClips } : {}),
    placementMode: input?.placementMode === 'pins' || (!input?.placementMode && pins.length > 0) ? 'pins' : 'body',
    style,
    coverage,
    target,
    intensity: clamp(input?.intensity, 0.2, 1, DEFAULT_FIRE_HANDS.intensity),
    flameSize: clamp(input?.flameSize, 0.25, 3.0, DEFAULT_FIRE_HANDS.flameSize),
    trailStrength: clamp(input?.trailStrength, 0, 1.5, DEFAULT_FIRE_HANDS.trailStrength),
    embers: input?.embers ?? DEFAULT_FIRE_HANDS.embers,
    glow: input?.glow ?? DEFAULT_FIRE_HANDS.glow,
    smoke: input?.smoke ?? DEFAULT_FIRE_HANDS.smoke,
    faceLight: input?.faceLight ?? DEFAULT_FIRE_HANDS.faceLight,
    faceLightIntensity: clamp(input?.faceLightIntensity, 0.1, 1.5, DEFAULT_FIRE_HANDS.faceLightIntensity),
    coreColor: isHex(input?.coreColor) ? input.coreColor : DEFAULT_FIRE_HANDS.coreColor,
    midColor: isHex(input?.midColor) ? input.midColor : DEFAULT_FIRE_HANDS.midColor,
    outerColor: isHex(input?.outerColor) ? input.outerColor : DEFAULT_FIRE_HANDS.outerColor,
    pins,
  };
}

export function isFireHandsBodyActiveAtTime(settings: FireHandsSettings, time: number): boolean {
  return settings.enabled
    && settings.placementMode === 'body'
    && Number.isFinite(time)
    && (settings.bodyClips?.length
      ? settings.bodyClips.some((clip) => time >= clip.startTime && time <= clip.startTime + clip.duration)
      : time >= settings.startTime && time <= settings.startTime + settings.duration);
}

export function isFirePinActiveAtTime(pin: FirePin, time: number): boolean {
  const startTime = Number.isFinite(pin.triggerTime) ? pin.triggerTime! : 0;
  const duration = Number.isFinite(pin.duration) ? Math.max(0.2, pin.duration!) : DEFAULT_FIRE_HANDS_DURATION;
  return Number.isFinite(time) && time >= startTime && time <= startTime + duration;
}

export function isFireHandsActiveAtTime(settings: FireHandsSettings, time: number): boolean {
  return isFireHandsBodyActiveAtTime(settings, time)
    || (settings.enabled && settings.pins.some((pin) => isFirePinActiveAtTime(pin, time)));
}

export function createFirePinAtPoint(
  normX: number,
  normY: number,
  scale: number,
  faceLandmarks: FaceLandmarkPoint[][],
  poseLandmarks: ArmPosePoint[][],
  canvasWidth = 16,
  canvasHeight = 9,
): FirePin {
  const id = Date.now() + Math.floor(Math.random() * 10000);
  const face = faceLandmarks[0];
  if (face && face.length >= 300) {
    let minX = 1;
    let maxX = 0;
    let minY = 1;
    let maxY = 0;
    for (const idx of [10, 152, 234, 454]) {
      const p = face[idx];
      if (!p) continue;
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const faceW = Math.max(0.04, maxX - minX);
    const faceH = Math.max(0.05, maxY - minY);
    if (normX >= minX - faceW * 0.35 && normX <= maxX + faceW * 0.35 && normY >= minY - faceH * 0.45 && normY <= maxY + faceH * 0.25) {
      const candidates = [10, 151, 9, 1, 152, 234, 454, 116, 345, 50, 280, 127, 356];
      let bestIdx = 151;
      let bestDist = Number.POSITIVE_INFINITY;
      for (const idx of candidates) {
        const p = face[idx];
        if (!p) continue;
        const d = Math.hypot(p.x - normX, p.y - normY);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = idx;
        }
      }
      const anchor = face[bestIdx]!;
      return {
        id,
        anchorType: 'face',
        landmarkIndex: bestIdx,
        offsetX: (normX - anchor.x) / faceW,
        offsetY: (normY - anchor.y) / faceW,
        fallbackX: normX,
        fallbackY: normY,
        scale,
      };
    }
  }
  const pose = poseLandmarks[0];
  if (pose && pose.length >= 25) {
    const width = Math.max(1, canvasWidth);
    const height = Math.max(1, canvasHeight);
    const clickX = normX * width;
    const clickY = normY * height;
    let nearestBone: { start: number; end: number; t: number; normalOffset: number; length: number; distance: number } | null = null;
    for (const [start, end] of [[11, 13], [13, 15], [12, 14], [14, 16]] as Array<[number, number]>) {
      const a = pose[start];
      const b = pose[end];
      if (!a || !b || (typeof a.visibility === 'number' && a.visibility < 0.2) || (typeof b.visibility === 'number' && b.visibility < 0.2)) continue;
      const ax = a.x * width;
      const ay = a.y * height;
      const dx = (b.x - a.x) * width;
      const dy = (b.y - a.y) * height;
      const lengthSquared = dx * dx + dy * dy;
      const length = Math.sqrt(lengthSquared);
      if (length < 6) continue;
      const t = Math.max(0, Math.min(1, ((clickX - ax) * dx + (clickY - ay) * dy) / lengthSquared));
      const offsetX = clickX - (ax + dx * t);
      const offsetY = clickY - (ay + dy * t);
      const distance = Math.hypot(offsetX, offsetY);
      if (!nearestBone || distance < nearestBone.distance) {
        const normalOffset = (offsetX * -dy + offsetY * dx) / (length * length);
        nearestBone = { start, end, t, normalOffset, length, distance };
      }
    }
    if (nearestBone && nearestBone.distance <= Math.max(height * 0.035, nearestBone.length * 0.18)) {
      return {
        id,
        anchorType: 'pose',
        landmarkIndex: nearestBone.start,
        secondaryIndex: nearestBone.end,
        segmentT: nearestBone.t,
        segmentNormalOffset: nearestBone.normalOffset,
        baseBoneLength: nearestBone.length / height,
        offsetX: 0,
        offsetY: 0,
        fallbackX: normX,
        fallbackY: normY,
        scale,
      };
    }

    const lSh = pose[11];
    const rSh = pose[12];
    const refScale = lSh && rSh ? Math.max(0.06, Math.hypot(rSh.x - lSh.x, rSh.y - lSh.y)) : 0.22;
    const refScalePx = lSh && rSh
      ? Math.hypot((rSh.x - lSh.x) * width, (rSh.y - lSh.y) * height)
      : Math.min(width, height) * 0.22;
    const options: Array<{ idx: number; sec?: number; x: number; y: number }> = [];
    for (const idx of [0, 11, 12, 13, 14, 15, 16, 23, 24]) {
      const p = pose[idx];
      if (!p || (typeof p.visibility === 'number' && p.visibility < 0.2)) continue;
      options.push({ idx, x: p.x, y: p.y });
    }
    if (lSh && rSh) options.push({ idx: 11, sec: 12, x: (lSh.x + rSh.x) * 0.5, y: (lSh.y + rSh.y) * 0.5 });
    let bestOpt: { idx: number; sec?: number; x: number; y: number } | null = null;
    let bestDist = Number.POSITIVE_INFINITY;
    for (const opt of options) {
      const d = Math.hypot((opt.x - normX) * width, (opt.y - normY) * height);
      if (d < bestDist) {
        bestDist = d;
        bestOpt = opt;
      }
    }
    if (bestOpt && bestDist <= Math.max(height * 0.035, refScalePx * 0.22)) {
      return {
        id,
        anchorType: 'pose',
        landmarkIndex: bestOpt.idx,
        secondaryIndex: bestOpt.sec,
        offsetX: (normX - bestOpt.x) / refScale,
        offsetY: (normY - bestOpt.y) / refScale,
        fallbackX: normX,
        fallbackY: normY,
        scale,
      };
    }
  }
  return {
    id,
    anchorType: 'screen',
    landmarkIndex: -1,
    offsetX: 0,
    offsetY: 0,
    fallbackX: normX,
    fallbackY: normY,
    scale,
    pendingBodyAnchor: poseLandmarks.length === 0,
  };
}

export function bindPendingFirePin(
  pin: FirePin,
  faceLandmarks: FaceLandmarkPoint[][],
  poseLandmarks: ArmPosePoint[][],
  canvasWidth: number,
  canvasHeight: number,
  time: number,
): FirePin {
  if (!pin.pendingBodyAnchor || poseLandmarks.length === 0) return pin;
  const bound = createFirePinAtPoint(pin.fallbackX, pin.fallbackY, pin.scale, faceLandmarks, poseLandmarks, canvasWidth, canvasHeight);
  if (bound.anchorType !== 'screen') {
    return { ...pin, ...bound, id: pin.id, pendingBodyAnchor: false };
  }
  return time <= (pin.triggerTime ?? time) + 0.45 ? pin : { ...pin, pendingBodyAnchor: false };
}

interface FireParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  seed: number;
  kind: 'flame' | 'ember' | 'smoke';
  pinId?: number;
  localX?: number;
  localY?: number;
  localVx?: number;
  localVy?: number;
  pinBaseSize?: number;
}

interface Point2D {
  x: number;
  y: number;
}

interface SmoothJointRecord {
  x: number;
  y: number;
  time: number;
}

interface HandVelocityRecord {
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  time: number;
}

interface FirePinTransformRecord {
  x: number;
  y: number;
  radius: number;
  rotation: number;
  motionScale: number;
  boneStart?: Point2D;
  boneEnd?: Point2D;
  time: number;
}

export interface FireHandsState {
  particles: FireParticle[];
  velocities: Map<string, HandVelocityRecord>;
  smoothJoints: Map<string, SmoothJointRecord>;
  pinTransforms: Map<number, FirePinTransformRecord>;
  lastTime: number;
  rngState: number;
  maskSampleCanvas: HTMLCanvasElement;
  cachedMaskSnapshot: MaskSnapshot | null;
  cachedMaskTime: number;
}

export function createFireHandsState(): FireHandsState {
  return {
    particles: [],
    velocities: new Map(),
    smoothJoints: new Map(),
    pinTransforms: new Map(),
    lastTime: Number.NaN,
    rngState: 918273,
    maskSampleCanvas: document.createElement('canvas'),
    cachedMaskSnapshot: null,
    cachedMaskTime: Number.NaN,
  };
}

function nextRand(state: FireHandsState): number {
  state.rngState = (state.rngState * 1664525 + 1013904223) >>> 0;
  return state.rngState / 4294967296;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = Number.parseInt(clean, 16);
  if (!Number.isFinite(num)) return [249, 115, 22];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function mixRgb(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  const k = Math.max(0, Math.min(1, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ];
}

export interface LiftTransformOverride {
  liftPx: number;
  tiltRad: number;
  pivotX: number;
  pivotY: number;
}

function applyLiftToPoint(pt: Point2D, transform: LiftTransformOverride | null | undefined): Point2D {
  if (!transform || (Math.abs(transform.liftPx) < 0.01 && Math.abs(transform.tiltRad) < 0.0001)) {
    return pt;
  }
  const dx = pt.x - transform.pivotX;
  const dy = pt.y - (transform.pivotY + transform.liftPx);
  const cos = Math.cos(transform.tiltRad);
  const sin = Math.sin(transform.tiltRad);
  return {
    x: transform.pivotX + dx * cos - dy * sin,
    y: transform.pivotY + dx * sin + dy * cos,
  };
}

interface MaskSnapshot {
  data: Uint8ClampedArray;
  mw: number;
  mh: number;
}

function buildMaskSnapshot(
  maskCanvas: HTMLCanvasElement | null | undefined,
  state: FireHandsState,
  time: number,
): MaskSnapshot | null {
  if (!maskCanvas || maskCanvas.width <= 0 || maskCanvas.height <= 0) return null;
  // Reuse the previous mask snapshot within ~45ms to avoid synchronous getImageData readbacks on every rAF tick
  if (state.cachedMaskSnapshot && Number.isFinite(state.cachedMaskTime) && Math.abs(time - state.cachedMaskTime) < 0.045) {
    return state.cachedMaskSnapshot;
  }
  const mw = 96;
  const mh = Math.max(54, Math.round((maskCanvas.height / Math.max(1, maskCanvas.width)) * mw));
  if (state.maskSampleCanvas.width !== mw || state.maskSampleCanvas.height !== mh) {
    state.maskSampleCanvas.width = mw;
    state.maskSampleCanvas.height = mh;
  }
  const mctx = state.maskSampleCanvas.getContext('2d', { willReadFrequently: true });
  if (!mctx) return null;
  try {
    mctx.clearRect(0, 0, mw, mh);
    mctx.drawImage(maskCanvas, 0, 0, mw, mh);
    const data = mctx.getImageData(0, 0, mw, mh).data;
    const snap = { data, mw, mh };
    state.cachedMaskSnapshot = snap;
    state.cachedMaskTime = time;
    return snap;
  } catch {
    return null;
  }
}

/**
 * Verifies a joint/bone point sits ON the real person silhouette.
 * If MediaPipe's bone drifts slightly outside the sleeve/skin, snaps smoothly to the
 * nearest high-confidence person pixel within `searchRadius`. If none exists, returns null
 * so phantom flames NEVER float out in empty background air.
 */
function snapPointToMask(
  pt: Point2D,
  snap: MaskSnapshot | null,
  w: number,
  h: number,
  searchRadiusPx: number,
): Point2D | null {
  if (!snap) return pt;
  const { data, mw, mh } = snap;
  const cx = Math.max(0, Math.min(mw - 1, Math.round((pt.x / Math.max(1, w)) * (mw - 1))));
  const cy = Math.max(0, Math.min(mh - 1, Math.round((pt.y / Math.max(1, h)) * (mh - 1))));
  const alphaAt = (x: number, y: number) => data[(y * mw + x) * 4 + 3] ?? 0;

  if (alphaAt(cx, cy) >= 95) return pt;

  const rx = Math.max(2, Math.min(12, Math.round((searchRadiusPx / Math.max(1, w)) * mw)));
  const ry = Math.max(2, Math.min(12, Math.round((searchRadiusPx / Math.max(1, h)) * mh)));
  let bestDistSq = Number.POSITIVE_INFINITY;
  let bestX = -1;
  let bestY = -1;

  for (let dy = -ry; dy <= ry; dy += 1) {
    const yy = cy + dy;
    if (yy < 0 || yy >= mh) continue;
    for (let dx = -rx; dx <= rx; dx += 1) {
      const xx = cx + dx;
      if (xx < 0 || xx >= mw) continue;
      if (alphaAt(xx, yy) >= 120) {
        const d2 = dx * dx + dy * dy;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestX = xx;
          bestY = yy;
        }
      }
    }
  }

  if (bestX < 0) return null;
  // Blend 75% snapped + 25% bone so transitions feel locked and buttery smooth
  const sx = (bestX / Math.max(1, mw - 1)) * w;
  const sy = (bestY / Math.max(1, mh - 1)) * h;
  return {
    x: pt.x * 0.25 + sx * 0.75,
    y: pt.y * 0.25 + sy * 0.75,
  };
}

function readLandmark(
  pose: ArmPosePoint[],
  index: number,
  w: number,
  h: number,
  minVis: number,
  lift: LiftTransformOverride | null | undefined,
): Point2D | null {
  const lm = pose[index];
  if (!lm) return null;
  if (typeof lm.visibility === 'number' && lm.visibility < minVis) return null;
  if (!Number.isFinite(lm.x) || !Number.isFinite(lm.y)) return null;
  // Reject wildly out-of-frame hallucinated joints
  if (lm.x < -0.15 || lm.x > 1.15 || lm.y < -0.15 || lm.y > 1.15) return null;
  return applyLiftToPoint({ x: lm.x * w, y: lm.y * h }, lift);
}

function smoothJoint(
  state: FireHandsState,
  key: string,
  measured: Point2D | null,
  time: number,
  alpha = 0.72,
): Point2D | null {
  const prev = state.smoothJoints.get(key);
  if (measured) {
    if (!prev || Math.abs(time - prev.time) > 0.35) {
      state.smoothJoints.set(key, { x: measured.x, y: measured.y, time });
      return measured;
    }
    const sx = prev.x * (1 - alpha) + measured.x * alpha;
    const sy = prev.y * (1 - alpha) + measured.y * alpha;
    state.smoothJoints.set(key, { x: sx, y: sy, time });
    return { x: sx, y: sy };
  }
  // Brief hold on transient single-frame detection drops so flames don't flash off
  if (prev && time - prev.time >= 0 && time - prev.time <= 0.22) {
    return { x: prev.x, y: prev.y };
  }
  return null;
}

interface ArmChain {
  key: string;
  shoulder: Point2D | null;
  elbow: Point2D | null;
  wrist: Point2D | null;
  palm: Point2D | null;
  knuckles: Point2D[];
  armThickness: number;
}

function extractArmChain(
  pose: ArmPosePoint[],
  side: 'left' | 'right',
  personIdx: number,
  w: number,
  h: number,
  lift: LiftTransformOverride | null | undefined,
  maskSnap: MaskSnapshot | null,
  state: FireHandsState,
  time: number,
): ArmChain | null {
  const sIdx = side === 'left' ? 11 : 12;
  const eIdx = side === 'left' ? 13 : 14;
  const wIdx = side === 'left' ? 15 : 16;
  const pIdx = side === 'left' ? 17 : 18;
  const iIdx = side === 'left' ? 19 : 20;
  const tIdx = side === 'left' ? 21 : 22;

  // Anatomical shoulder-width reference prevents absurd stretched/ghost detections
  const lSh = readLandmark(pose, 11, w, h, 0.2, lift);
  const rSh = readLandmark(pose, 12, w, h, 0.2, lift);
  const shoulderWidth = lSh && rSh
    ? Math.max(w * 0.08, Math.hypot(rSh.x - lSh.x, rSh.y - lSh.y))
    : w * 0.22;

  let rawShoulder = readLandmark(pose, sIdx, w, h, 0.35, lift);
  let rawElbow = readLandmark(pose, eIdx, w, h, 0.42, lift);
  let rawWrist = readLandmark(pose, wIdx, w, h, 0.42, lift);

  // Sanity-check arm segment lengths against shoulder width
  if (rawShoulder && rawElbow) {
    const upperLen = Math.hypot(rawElbow.x - rawShoulder.x, rawElbow.y - rawShoulder.y);
    if (upperLen > shoulderWidth * 1.75 || upperLen < shoulderWidth * 0.14) rawElbow = null;
  }
  if (rawElbow && rawWrist) {
    const foreLen = Math.hypot(rawWrist.x - rawElbow.x, rawWrist.y - rawElbow.y);
    if (foreLen > shoulderWidth * 1.7 || foreLen < shoulderWidth * 0.14) rawWrist = null;
  }

  let segLen = Math.max(36, shoulderWidth * 0.56);
  if (rawElbow && rawWrist) segLen = Math.max(24, Math.hypot(rawWrist.x - rawElbow.x, rawWrist.y - rawElbow.y));
  else if (rawShoulder && rawElbow) segLen = Math.max(28, Math.hypot(rawElbow.x - rawShoulder.x, rawElbow.y - rawShoulder.y));
  const armThickness = Math.max(10, Math.min(w * 0.056, segLen * 0.22));
  const snapRadius = armThickness * 1.45;

  // Snap to real person mask pixels so flames stay STRICTLY on the actual arm!
  if (rawShoulder) rawShoulder = snapPointToMask(rawShoulder, maskSnap, w, h, snapRadius);
  if (rawElbow) rawElbow = snapPointToMask(rawElbow, maskSnap, w, h, snapRadius);
  if (rawWrist) rawWrist = snapPointToMask(rawWrist, maskSnap, w, h, snapRadius);

  const keyPrefix = `${personIdx}-${side}`;
  const shoulder = smoothJoint(state, `${keyPrefix}-s`, rawShoulder, time, 0.72);
  const elbow = smoothJoint(state, `${keyPrefix}-e`, rawElbow, time, 0.76);
  const wrist = smoothJoint(state, `${keyPrefix}-w`, rawWrist, time, 0.78);

  if (!wrist && !elbow) return null;

  const rawKnuckles = [
    readLandmark(pose, pIdx, w, h, 0.32, lift),
    readLandmark(pose, iIdx, w, h, 0.32, lift),
    readLandmark(pose, tIdx, w, h, 0.32, lift),
  ].filter((p): p is Point2D => {
    if (!p) return false;
    if (wrist && Math.hypot(p.x - wrist.x, p.y - wrist.y) > shoulderWidth * 0.55) return false;
    return true;
  });

  const knuckles = rawKnuckles
    .map((p) => snapPointToMask(p, maskSnap, w, h, snapRadius * 0.9))
    .filter((p): p is Point2D => p !== null);

  let rawPalm: Point2D | null = null;
  if (wrist && knuckles.length > 0) {
    const sx = knuckles.reduce((acc, p) => acc + p.x, 0) / knuckles.length;
    const sy = knuckles.reduce((acc, p) => acc + p.y, 0) / knuckles.length;
    rawPalm = { x: wrist.x * 0.35 + sx * 0.65, y: wrist.y * 0.35 + sy * 0.65 };
  } else if (wrist && elbow) {
    const dx = wrist.x - elbow.x;
    const dy = wrist.y - elbow.y;
    rawPalm = { x: wrist.x + dx * 0.24, y: wrist.y + dy * 0.24 };
  } else if (wrist) {
    rawPalm = { x: wrist.x, y: wrist.y };
  }
  const palm = smoothJoint(state, `${keyPrefix}-p`, rawPalm, time, 0.8);

  return {
    key: keyPrefix,
    shoulder,
    elbow,
    wrist,
    palm,
    knuckles,
    armThickness,
  };
}

/**
 * Renders an irregular, organic ember/flame contact bed along a limb segment instead of a flat straight neon tube.
 * Creates shifting hot pockets that hug rotated, horizontal, or vertical arms naturally.
 */
function drawArmFireSheath(
  ctx: CanvasRenderingContext2D,
  a: Point2D,
  b: Point2D,
  thickness: number,
  coreRgb: [number, number, number],
  midRgb: [number, number, number],
  outerRgb: [number, number, number],
  alpha: number,
  time: number,
): void {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (len < 6) return;
  const nx = -dy / len;
  const ny = dx / len;
  const pockets = Math.max(4, Math.min(10, Math.round(len / Math.max(12, thickness * 0.95))));

  ctx.save();
  // Rich warm-crimson contact base (source-over keeps real fire depth over daylight)
  ctx.globalCompositeOperation = 'source-over';
  for (let i = 0; i <= pockets; i += 1) {
    const t = i / pockets;
    const wave = Math.sin(time * 16 + i * 2.3 + a.x * 0.05);
    const jOff = Math.cos(time * 12 + i * 3.1) * thickness * 0.22;
    const px = a.x + dx * t + nx * jOff;
    const py = a.y + dy * t + ny * jOff;
    const rad = thickness * (0.95 + 0.32 * wave);
    const g = ctx.createRadialGradient(px, py, rad * 0.08, px, py, rad);
    g.addColorStop(0, `rgba(${midRgb[0]}, ${midRgb[1]}, ${midRgb[2]}, ${(alpha * 0.56).toFixed(3)})`);
    g.addColorStop(0.55, `rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, ${(alpha * 0.36).toFixed(3)})`);
    g.addColorStop(1, `rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tight incandescent orange/white ember pockets clinging to the sleeve/skin contour
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i <= pockets; i += 1) {
    const t = i / pockets;
    const ph = time * 21 + i * 2.7 + a.y * 0.04;
    const px = a.x + dx * t + nx * Math.sin(ph) * thickness * 0.16;
    const py = a.y + dy * t + ny * Math.sin(ph) * thickness * 0.16;
    const rad = thickness * (0.48 + 0.2 * Math.sin(ph * 1.4));
    const g = ctx.createRadialGradient(px, py, 0.5, px, py, rad);
    g.addColorStop(0, `rgba(${coreRgb[0]}, ${coreRgb[1]}, ${coreRgb[2]}, ${(alpha * 0.52).toFixed(3)})`);
    g.addColorStop(0.42, `rgba(${midRgb[0]}, ${midRgb[1]}, ${midRgb[2]}, ${(alpha * 0.38).toFixed(3)})`);
    g.addColorStop(1, `rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Draws a photorealistic multi-layered turbulent licking flame using asymmetric cubic S-curves,
 * blackbody color depth (saturated crimson-orange outer body in source-over/screen so daylight never
 * washes it out, curling golden inner sheet, tight white-hot core at base, and detached rising wisp).
 */
function drawVolumetricFlameTongue(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  height: number,
  sway: number,
  coreRgb: [number, number, number],
  midRgb: [number, number, number],
  outerRgb: [number, number, number],
  alpha: number,
  phase = 0,
): void {
  const curl1 = Math.sin(phase * 1.9) * radius * 0.55;
  const curl2 = Math.cos(phase * 2.7 + 1.1) * radius * 0.42;
  const tipX = x + sway + curl1 * 0.65;
  const tipY = y - height;
  const baseDrop = radius * 0.36;

  const traceFlame = (wScale: number, hScale: number, ox: number, extraCurl: number) => {
    const r = radius * wScale;
    const h = height * hScale;
    const tx = x + ox + sway * hScale + extraCurl;
    const ty = y - h;
    ctx.beginPath();
    ctx.moveTo(x + ox - r * 0.88, y + baseDrop * 0.35);
    ctx.bezierCurveTo(
      x + ox - r * 1.28, y - h * 0.24,
      x + ox - r * 0.72 + curl1 * 0.7, y - h * 0.62,
      tx, ty,
    );
    ctx.bezierCurveTo(
      x + ox + r * 0.58 + curl2 * 0.7, y - h * 0.58,
      x + ox + r * 1.22, y - h * 0.2,
      x + ox + r * 0.86, y + baseDrop * 0.35,
    );
    ctx.quadraticCurveTo(x + ox, y + baseDrop * 1.05, x + ox - r * 0.88, y + baseDrop * 0.35);
    ctx.closePath();
  };

  ctx.save();
  // Layer 1: Deep saturated fiery outer body (source-over preserves rich orange-crimson texture!)
  ctx.globalCompositeOperation = 'source-over';
  const outerGrad = ctx.createLinearGradient(x, y + baseDrop, tipX, tipY);
  outerGrad.addColorStop(0, `rgba(${midRgb[0]}, ${midRgb[1]}, ${midRgb[2]}, ${(alpha * 0.88).toFixed(3)})`);
  outerGrad.addColorStop(0.42, `rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, ${(alpha * 0.82).toFixed(3)})`);
  outerGrad.addColorStop(0.78, `rgba(${Math.round(outerRgb[0] * 0.65)}, ${Math.round(outerRgb[1] * 0.28)}, ${Math.round(outerRgb[2] * 0.16)}, ${(alpha * 0.45).toFixed(3)})`);
  outerGrad.addColorStop(1, `rgba(${Math.round(outerRgb[0] * 0.4)}, 10, 6, 0)`);
  ctx.fillStyle = outerGrad;
  traceFlame(1.04, 1.0, 0, curl1 * 0.35);
  ctx.fill();

  // Layer 2: Vivid golden-orange turbulent inner flame sheet
  ctx.globalCompositeOperation = 'screen';
  const innerGrad = ctx.createLinearGradient(x, y + baseDrop * 0.4, tipX - curl2 * 0.3, y - height * 0.74);
  innerGrad.addColorStop(0, `rgba(${coreRgb[0]}, ${coreRgb[1]}, ${coreRgb[2]}, ${(alpha * 0.94).toFixed(3)})`);
  innerGrad.addColorStop(0.32, `rgba(${midRgb[0]}, ${midRgb[1]}, ${midRgb[2]}, ${(alpha * 0.88).toFixed(3)})`);
  innerGrad.addColorStop(0.75, `rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, ${(alpha * 0.42).toFixed(3)})`);
  innerGrad.addColorStop(1, `rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, 0)`);
  ctx.fillStyle = innerGrad;
  traceFlame(0.66, 0.74, curl2 * 0.14, -curl2 * 0.45);
  ctx.fill();

  // Layer 3: Tight incandescent white-hot heart strictly at the contact base
  ctx.globalCompositeOperation = 'lighter';
  const coreGrad = ctx.createLinearGradient(x, y + baseDrop * 0.1, x + sway * 0.28, y - height * 0.4);
  coreGrad.addColorStop(0, `rgba(255, 255, 248, ${(alpha * 0.78).toFixed(3)})`);
  coreGrad.addColorStop(0.35, `rgba(${coreRgb[0]}, ${coreRgb[1]}, ${coreRgb[2]}, ${(alpha * 0.56).toFixed(3)})`);
  coreGrad.addColorStop(1, `rgba(${midRgb[0]}, ${midRgb[1]}, ${midRgb[2]}, 0)`);
  ctx.fillStyle = coreGrad;
  traceFlame(0.36, 0.4, 0, curl1 * 0.12);
  ctx.fill();

  // Detached curling flame lick floating briefly above taller peaks
  const wispPulse = Math.sin(phase * 3.1 + 0.7);
  if (wispPulse > 0.18) {
    const wFrac = (wispPulse - 0.18) / 0.82;
    const wx = tipX + Math.sin(phase * 4.2) * radius * 0.42;
    const wy = tipY - height * (0.08 + wFrac * 0.26);
    const wr = Math.max(2.2, radius * 0.26 * (1 - wFrac * 0.55));
    const wa = alpha * (1 - wFrac) * 0.72;
    ctx.globalCompositeOperation = 'screen';
    const wg = ctx.createRadialGradient(wx, wy, 0.4, wx, wy, wr * 1.4);
    wg.addColorStop(0, `rgba(${midRgb[0]}, ${midRgb[1]}, ${midRgb[2]}, ${wa.toFixed(3)})`);
    wg.addColorStop(0.6, `rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, ${(wa * 0.45).toFixed(3)})`);
    wg.addColorStop(1, `rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, 0)`);
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.ellipse(wx, wy, wr * 0.72, wr * 1.45, Math.sin(phase * 2.1) * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Composites the real photographic vertical roaring flame plume (`firePlumeTall`,
 * base anchored at [0.50, 0.94]) with animated shear/lean, squash-stretch,
 * alternating flip, soft dark soot contrast haze behind tips, and a fast-flickering
 * internal core layer so it reads like live burning cinema footage on any background.
 */
function drawRealFirePlume(
  ctx: CanvasRenderingContext2D,
  plate: HTMLCanvasElement,
  x: number,
  y: number,
  widthPx: number,
  heightPx: number,
  lean: number,
  alpha: number,
  phase: number,
  flip = false,
): void {
  if (alpha <= 0.01 || widthPx < 4 || heightPx < 6) return;
  const aspect = plate.width / Math.max(1, plate.height);
  const breathW = 1 + 0.14 * Math.sin(phase * 1.45);
  const breathH = 1 + 0.16 * Math.cos(phase * 1.85 + 0.8);
  const drawH = Math.max(14, heightPx * breathH);
  const drawW = Math.max(12, Math.max(widthPx * breathW, drawH * aspect * 0.72));
  const clampedLean = Math.max(-0.55, Math.min(0.55, lean));
  const anchorY = 0.94;

  ctx.save();
  ctx.translate(x, y);
  ctx.transform(1, 0, clampedLean, 1, 0, 0);
  if (flip) ctx.scale(-1, 1);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'low';

  // Primary authentic photographic flame sheet (screen keeps every fine wisp & spark)
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = Math.min(1, alpha * 0.95);
  ctx.drawImage(plate, -drawW * 0.5, -drawH * anchorY, drawW, drawH);

  // Fast-flickering counter-flipped inner turbulence pass for alive rolling motion
  const innerFlicker = 0.34 + 0.22 * Math.sin(phase * 2.9 + 1.3);
  const innerW = drawW * (0.76 + 0.1 * Math.cos(phase * 2.3));
  const innerH = drawH * (0.82 + 0.12 * Math.sin(phase * 3.1));
  ctx.save();
  ctx.scale(-1, 1);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.min(0.75, alpha * innerFlicker);
  ctx.drawImage(plate, -innerW * 0.5, -innerH * anchorY, innerW, innerH);
  ctx.restore();

  ctx.restore();
}

/**
 * Wraps an arm segment (`elbow -> wrist`, `shoulder -> elbow`) or horizontal chest row
 * in the real photographic gasoline fire sheet (`fireSheetWide`, baseline y=0.72).
 * Applies gentle buoyancy rotation bias so flames lick upward naturally even when limbs
 * point diagonally or straight sideways.
 */
function drawRealFireSheetAlongSegment(
  ctx: CanvasRenderingContext2D,
  plate: HTMLCanvasElement,
  a: Point2D,
  b: Point2D,
  flameHeightPx: number,
  alpha: number,
  time: number,
  seed: number,
  upwardBias = 0.68,
): void {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (len < 8 || alpha <= 0.01) return;

  // Ensure angle reads left-to-right so flames always rise upward toward -Y
  let rawAng = Math.atan2(dy, dx);
  if (rawAng > Math.PI * 0.5) rawAng -= Math.PI;
  else if (rawAng < -Math.PI * 0.5) rawAng += Math.PI;
  const blendedAng = rawAng * (1 - upwardBias);

  const cx = (a.x + b.x) * 0.5;
  const cy = (a.y + b.y) * 0.5;
  const drawW = Math.max(flameHeightPx * 1.15, len * 1.24);
  const drawH = Math.max(flameHeightPx * 1.85, drawW * 0.72 * 0.75);
  const leanA = Math.sin(time * 8.5 + seed) * 0.22;
  const leanB = Math.cos(time * 10.2 + seed * 1.4) * 0.26;
  const pulseA = 0.58 + 0.34 * Math.sin(time * 12.1 + seed * 0.7);
  const pulseB = 0.52 + 0.36 * Math.cos(time * 13.7 + seed * 1.1);
  const baseLine = 0.72;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(blendedAng);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'low';

  // Layer A: Main wide real fire sheet
  ctx.save();
  ctx.transform(1, 0, leanA, 1, 0, 0);
  if (Math.sin(seed) < 0) ctx.scale(-1, 1);
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = Math.min(1, alpha * pulseA);
  ctx.drawImage(plate, -drawW * 0.5, -drawH * baseLine, drawW, drawH);
  ctx.restore();

  // Layer B: Counter-flipped surging cross-fade sheet for continuous organic motion
  ctx.save();
  const hScaleB = 0.88 + 0.24 * Math.sin(time * 14.5 + seed * 2.1);
  ctx.transform(1, 0, leanB, 1, Math.sin(time * 5.2 + seed) * 4, 0);
  if (Math.sin(seed) >= 0) ctx.scale(-1, 1);
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = Math.min(0.92, alpha * pulseB * 0.85);
  ctx.drawImage(plate, -drawW * 0.46, -drawH * hScaleB * baseLine, drawW * 0.92, drawH * hScaleB);
  ctx.restore();

  ctx.restore();
}

// MediaPipe 478 Face Oval contour indices
const FACE_OVAL_INDICES = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377,
  152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109,
];

function traceSmoothClosedPath(ctx: CanvasRenderingContext2D, pts: Point2D[]): void {
  const n = pts.length;
  if (n < 3) return;
  const last = pts[n - 1]!;
  const first = pts[0]!;
  ctx.beginPath();
  ctx.moveTo((last.x + first.x) * 0.5, (last.y + first.y) * 0.5);
  for (let i = 0; i < n; i += 1) {
    const curr = pts[i]!;
    const next = pts[(i + 1) % n]!;
    ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) * 0.5, (curr.y + next.y) * 0.5);
  }
  ctx.closePath();
}

/**
 * Renders physically plausible directional firelight reflection across the face oval,
 * cheekbones, nose bridge, forehead, chin, and eye catchlights based on live proximity
 * to each burning hand/forearm.
 */
function drawFaceFireReflection(
  ctx: CanvasRenderingContext2D,
  faceLandmarks: FaceLandmarkPoint[][],
  activeArms: ArmChain[],
  w: number,
  h: number,
  settings: FireHandsSettings,
  time: number,
  coreRgb: [number, number, number],
  midRgb: [number, number, number],
  outerRgb: [number, number, number],
  liftTransform: LiftTransformOverride | null | undefined,
  extraLights: Array<{ x: number; y: number; power: number }> = [],
): void {
  if (!settings.faceLight || faceLandmarks.length === 0) return;

  // Gather active fire light sources from hands, forearms, head crown, and user-pinned flames
  const lights: Array<{ x: number; y: number; power: number }> = [...extraLights];
  for (const arm of activeArms) {
    const anchor = arm.palm ?? arm.wrist;
    if (anchor) {
      lights.push({ x: anchor.x, y: anchor.y, power: 1.0 * settings.flameSize });
    }
    if ((settings.coverage === 'forearms' || settings.coverage === 'fullArms' || settings.coverage === 'body') && arm.elbow && arm.wrist) {
      lights.push({
        x: (arm.elbow.x + arm.wrist.x) * 0.5,
        y: (arm.elbow.y + arm.wrist.y) * 0.5,
        power: 0.65 * settings.flameSize,
      });
    }
  }
  if (lights.length === 0) return;

  // Multi-frequency organic fire flicker synchronized with time
  const flicker = 0.86
    + 0.08 * Math.sin(time * 17.3)
    + 0.04 * Math.sin(time * 29.7 + 1.4)
    + 0.03 * Math.sin(time * 43.1 + 2.8);

  const ptOf = (face: FaceLandmarkPoint[], idx: number): Point2D | null => {
    const lm = face[idx];
    if (!lm) return null;
    return applyLiftToPoint({ x: lm.x * w, y: lm.y * h }, liftTransform);
  };

  for (const face of faceLandmarks) {
    if (!face || face.length < 300) continue;
    const oval: Point2D[] = [];
    let minX = w;
    let maxX = 0;
    let minY = h;
    let maxY = 0;
    for (const idx of FACE_OVAL_INDICES) {
      const p = ptOf(face, idx);
      if (p) {
        oval.push(p);
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
    }
    if (oval.length < 12) continue;

    const faceW = Math.max(24, maxX - minX);
    const faceH = Math.max(28, maxY - minY);
    const faceCx = (minX + maxX) * 0.5;
    const faceCy = (minY + maxY) * 0.5;
    const noseTip = ptOf(face, 1);
    const chinPt = ptOf(face, 152);
    const leftEye = ptOf(face, 468) ?? ptOf(face, 33);
    const rightEye = ptOf(face, 473) ?? ptOf(face, 263);

    // Inset oval by 6% toward face center so ZERO colored firelight pixel ever spills past jaw/hairline/ears!
    const insetOval = oval.map((p) => ({
      x: faceCx + (p.x - faceCx) * 0.94,
      y: faceCy + (p.y - faceCy) * 0.94,
    }));

    // Clip ALL firelight, speculars, and eye catchlights strictly INSIDE the inset face oval
    ctx.save();
    traceSmoothClosedPath(ctx, insetOval);
    ctx.clip();

    ctx.globalCompositeOperation = 'screen';

    let strongestPower = 0;
    let strongestLight: { x: number; y: number } | null = null;

    for (const light of lights) {
      const dx = light.x - faceCx;
      const dy = light.y - faceCy;
      const dist = Math.hypot(dx, dy);
      const normDist = dist / Math.max(faceW * 2.1, 80);
      const proximity = 1 / (1 + normDist * normDist * 0.72);
      const alpha = Math.min(0.68, proximity * light.power * settings.intensity * settings.faceLightIntensity * 0.52 * flicker);
      if (alpha < 0.02) continue;

      if (alpha > strongestPower) {
        strongestPower = alpha;
        strongestLight = light;
      }

      const dirX = dist > 1 ? dx / dist : 0;
      const dirY = dist > 1 ? dy / dist : 1;
      const edgeX = faceCx + dirX * faceW * 0.42;
      const edgeY = faceCy + dirY * faceH * 0.4;
      const gradR = Math.max(faceW, faceH) * (0.95 + proximity * 0.25);

      const skinGrad = ctx.createRadialGradient(edgeX, edgeY, faceW * 0.04, edgeX, edgeY, gradR);
      skinGrad.addColorStop(0, `rgba(${coreRgb[0]}, ${coreRgb[1]}, ${coreRgb[2]}, ${(alpha * 0.58).toFixed(3)})`);
      skinGrad.addColorStop(0.32, `rgba(${midRgb[0]}, ${midRgb[1]}, ${midRgb[2]}, ${(alpha * 0.78).toFixed(3)})`);
      skinGrad.addColorStop(0.72, `rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, ${(alpha * 0.3).toFixed(3)})`);
      skinGrad.addColorStop(1, `rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, 0)`);

      ctx.fillStyle = skinGrad;
      ctx.fillRect(minX, minY, faceW, faceH);
    }

    // Specular skin highlights on nose bridge, chin & eye catchlights (ALL strictly clipped inside the face oval!)
    if (strongestLight && strongestPower > 0.04) {
      ctx.globalCompositeOperation = 'lighter';
      if (noseTip) {
        const nr = faceW * 0.13;
        const ng = ctx.createRadialGradient(noseTip.x, noseTip.y, nr * 0.05, noseTip.x, noseTip.y, nr);
        ng.addColorStop(0, `rgba(${coreRgb[0]}, ${coreRgb[1]}, ${coreRgb[2]}, ${(strongestPower * 0.52).toFixed(3)})`);
        ng.addColorStop(0.55, `rgba(${midRgb[0]}, ${midRgb[1]}, ${midRgb[2]}, ${(strongestPower * 0.22).toFixed(3)})`);
        ng.addColorStop(1, `rgba(${midRgb[0]}, ${midRgb[1]}, ${midRgb[2]}, 0)`);
        ctx.fillStyle = ng;
        ctx.beginPath();
        ctx.arc(noseTip.x, noseTip.y, nr, 0, Math.PI * 2);
        ctx.fill();
      }
      if (chinPt) {
        const cr = faceW * 0.18;
        const cg = ctx.createRadialGradient(chinPt.x, chinPt.y - faceH * 0.05, cr * 0.08, chinPt.x, chinPt.y - faceH * 0.05, cr);
        cg.addColorStop(0, `rgba(${midRgb[0]}, ${midRgb[1]}, ${midRgb[2]}, ${(strongestPower * 0.36).toFixed(3)})`);
        cg.addColorStop(1, `rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, 0)`);
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(chinPt.x, chinPt.y - faceH * 0.05, cr, 0, Math.PI * 2);
        ctx.fill();
      }
      const dx = strongestLight.x - faceCx;
      const dy = strongestLight.y - faceCy;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const glintR = Math.max(1.2, faceW * 0.016);
      for (const eye of [leftEye, rightEye]) {
        if (!eye) continue;
        const offX = (dx / dist) * glintR * 0.85;
        const offY = (dy / dist) * glintR * 0.65;
        ctx.fillStyle = `rgba(${coreRgb[0]}, ${coreRgb[1]}, ${coreRgb[2]}, ${(Math.min(0.92, strongestPower * 1.4)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(eye.x + offX, eye.y + offY, glintR * (0.85 + 0.22 * flicker), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }
}

function resolveFirePinPosition(
  pin: FirePin,
  faceLandmarks: FaceLandmarkPoint[][] | undefined,
  poseLandmarks: ArmPosePoint[][],
  w: number,
  h: number,
  liftTransform: LiftTransformOverride | null | undefined,
): { x: number; y: number; radius: number; rotation: number; motionScale: number; boneStart?: Point2D; boneEnd?: Point2D } {
  let x = pin.fallbackX * w;
  let y = pin.fallbackY * h;
  let radius = Math.max(14, Math.min(w, h) * 0.042 * pin.scale);
  let rotation = 0;
  let motionScale = 1;
  let boneStart: Point2D | undefined;
  let boneEnd: Point2D | undefined;

  if (pin.anchorType === 'face' && faceLandmarks && faceLandmarks.length > 0) {
    const face = faceLandmarks[0]!;
    const p = face[pin.landmarkIndex];
    const l = face[234];
    const r = face[454];
    if (p && l && r) {
      const faceW = Math.max(24, Math.hypot((r.x - l.x) * w, (r.y - l.y) * h));
      x = p.x * w + pin.offsetX * faceW;
      y = p.y * h + pin.offsetY * faceW;
      radius = Math.max(12, faceW * 0.16 * pin.scale);
    }
  } else if (pin.anchorType === 'pose' && poseLandmarks.length > 0) {
    const pose = poseLandmarks[0]!;
    const p1 = pose[pin.landmarkIndex];
    const p2 = typeof pin.secondaryIndex === 'number' ? pose[pin.secondaryIndex] : undefined;
    const lSh = pose[11];
    const rSh = pose[12];
    if (p1 && p2 && typeof pin.segmentT === 'number') {
      const a = applyLiftToPoint({ x: p1.x * w, y: p1.y * h }, liftTransform);
      const b = applyLiftToPoint({ x: p2.x * w, y: p2.y * h }, liftTransform);
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const length = Math.max(1, Math.hypot(dx, dy));
      const normalOffset = pin.segmentNormalOffset ?? 0;
      const t = Math.max(0, Math.min(1, pin.segmentT));
      const normalX = -dy / length;
      const normalY = dx / length;
      x = a.x + dx * t + normalX * normalOffset * length;
      y = a.y + dy * t + normalY * normalOffset * length;
      rotation = Math.atan2(dy, dx);
      const baseLengthPx = (pin.baseBoneLength ?? 0) * h;
      motionScale = baseLengthPx > 1 ? Math.max(0.45, Math.min(2.3, length / baseLengthPx)) : 1;
      radius = Math.max(12, (baseLengthPx > 1 ? baseLengthPx : length) * 0.105 * pin.scale);
      boneStart = a;
      boneEnd = b;
      return { x, y, radius, rotation, motionScale, boneStart, boneEnd };
    }
    if (p1 && lSh && rSh) {
      const ax = p2 ? (p1.x + p2.x) * 0.5 : p1.x;
      const ay = p2 ? (p1.y + p2.y) * 0.5 : p1.y;
      const refScale = Math.max(40, Math.hypot((rSh.x - lSh.x) * w, (rSh.y - lSh.y) * h));
      x = ax * w + pin.offsetX * refScale;
      y = ay * h + pin.offsetY * refScale;
      radius = Math.max(14, refScale * 0.19 * pin.scale);
    }
  }

  const lifted = applyLiftToPoint({ x, y }, liftTransform);
  if (pin.anchorType === 'face' && faceLandmarks?.[0]) {
    const face = faceLandmarks[0];
    const left = face[234];
    const right = face[454];
    if (left && right) rotation = Math.atan2((right.y - left.y) * h, (right.x - left.x) * w);
  }
  return { x: lifted.x, y: lifted.y, radius, rotation, motionScale, boneStart, boneEnd };
}

export function getFirePinPosition(
  pin: FirePin,
  faceLandmarks: FaceLandmarkPoint[][] | undefined,
  poseLandmarks: ArmPosePoint[][],
  w: number,
  h: number,
  liftTransform?: LiftTransformOverride | null,
) {
  return resolveFirePinPosition(pin, faceLandmarks, poseLandmarks, w, h, liftTransform);
}

export function reanchorFirePinAtPoint(
  pin: FirePin,
  normX: number,
  normY: number,
  faceLandmarks: FaceLandmarkPoint[][],
  poseLandmarks: ArmPosePoint[][],
  canvasWidth: number,
  canvasHeight: number,
): FirePin {
  const updated = createFirePinAtPoint(normX, normY, pin.scale, faceLandmarks, poseLandmarks, canvasWidth, canvasHeight);
  return {
    ...pin,
    ...updated,
    id: pin.id,
    triggerTime: pin.triggerTime,
    duration: pin.duration,
    pendingBodyAnchor: false,
  };
}

/**
 * Silhouette-locked, velocity-driven blazing fire hands, burning arms, head crown,
 * torso fire & click-pinned flames locked live to MediaPipe PoseLandmarker, FaceLandmarker,
 * and ImageSegmenter silhouette snapping with clipped directional face firelight reflection.
 */
export function drawFireHandsOverlay(
  ctx: CanvasRenderingContext2D,
  poseLandmarks: ArmPosePoint[][],
  w: number,
  h: number,
  settings: FireHandsSettings,
  time: number,
  state: FireHandsState,
  liftTransform?: LiftTransformOverride | null,
  subjectMaskCanvas?: HTMLCanvasElement | null,
  faceLandmarks?: FaceLandmarkPoint[][],
): boolean {
  const bodyActive = isFireHandsBodyActiveAtTime(settings, time);
  const activePins = settings.enabled ? settings.pins.filter((pin) => isFirePinActiveAtTime(pin, time)) : [];
  const hasFaceForHead = Boolean(bodyActive && faceLandmarks && faceLandmarks.length > 0 && settings.coverage === 'head');
  if (!settings.enabled || (!bodyActive && activePins.length === 0)) {
    state.particles.length = 0;
    state.velocities.clear();
    state.smoothJoints.clear();
    state.pinTransforms.clear();
    state.lastTime = Number.NaN;
    return false;
  }
  if (poseLandmarks.length === 0 && !hasFaceForHead && activePins.length === 0) {
    return false;
  }

  let dt = Number.isFinite(state.lastTime) ? time - state.lastTime : 1 / 30;
  // Reset cleanly on backward seeks or large timeline jumps
  if (dt < -0.05 || dt > 0.25) {
    state.particles.length = 0;
    state.velocities.clear();
    state.smoothJoints.clear();
    state.pinTransforms.clear();
    dt = 1 / 30;
  }
  dt = Math.max(1 / 120, Math.min(0.06, dt || 1 / 30));
  state.lastTime = time;

  const coreRgb = hexToRgb(settings.coreColor);
  const midRgb = hexToRgb(settings.midColor);
  const outerRgb = hexToRgb(settings.outerColor);

  const maskSnap = buildMaskSnapshot(subjectMaskCanvas, state, time);
  const includeArms = bodyActive && settings.coverage !== 'head' && settings.coverage !== 'chest';
  const includeFullArms = bodyActive && (settings.coverage === 'fullArms' || settings.coverage === 'body');
  const includeForearms = settings.coverage === 'forearms' || includeFullArms;
  const includeTorso = bodyActive && (settings.coverage === 'chest' || settings.coverage === 'body');

  const activeArms: ArmChain[] = [];
  if (includeArms) {
    for (let p = 0; p < poseLandmarks.length; p += 1) {
      const pose = poseLandmarks[p];
      if (!pose || pose.length < 17) continue;
      if (settings.target === 'both' || settings.target === 'left') {
        const left = extractArmChain(pose, 'left', p, w, h, liftTransform, maskSnap, state, time);
        if (left) activeArms.push(left);
      }
      if (settings.target === 'both' || settings.target === 'right') {
        const right = extractArmChain(pose, 'right', p, w, h, liftTransform, maskSnap, state, time);
        if (right) activeArms.push(right);
      }
    }
  }

  // Head crown/hairline points when coverage is 'head'
  const headAnchors: Array<{ x: number; y: number; radius: number }> = [];
  if (bodyActive && settings.coverage === 'head' && faceLandmarks && faceLandmarks.length > 0) {
    const face = faceLandmarks[0]!;
    const lTemple = face[234];
    const rTemple = face[454];
    const faceW = lTemple && rTemple ? Math.max(30, Math.hypot((rTemple.x - lTemple.x) * w, (rTemple.y - lTemple.y) * h)) : Math.min(w, h) * 0.22;
    const crownIndices = [10, 338, 297, 332, 284, 109, 67, 103, 54, 21, 251];
    for (const idx of crownIndices) {
      const lm = face[idx];
      if (!lm) continue;
      const lifted = applyLiftToPoint({ x: lm.x * w, y: lm.y * h }, liftTransform);
      headAnchors.push({ x: lifted.x, y: lifted.y - faceW * 0.06, radius: faceW * 0.145 * settings.flameSize });
    }
  }

  // Full anatomical torso/chest surface grid (clavicle -> pectorals -> sternum -> ribcage -> waist)
  // Snapped to the real person segmentation mask so flames NEVER float in empty background air!
  const torsoSegments: Array<{ a: Point2D; b: Point2D; radius: number }> = [];
  const torsoSurfacePoints: Array<{ x: number; y: number; radius: number; row: number; col: number }> = [];
  if (includeTorso && poseLandmarks.length > 0) {
    for (let p = 0; p < poseLandmarks.length; p += 1) {
      const pose = poseLandmarks[p];
      if (!pose || pose.length < 13) continue;
      const rawLS = readLandmark(pose, 11, w, h, 0.25, liftTransform);
      const rawRS = readLandmark(pose, 12, w, h, 0.25, liftTransform);
      if (!rawLS || !rawRS) continue;
      const ls = smoothJoint(state, `torso-${p}-ls`, rawLS, time, 0.72) ?? rawLS;
      const rs = smoothJoint(state, `torso-${p}-rs`, rawRS, time, 0.72) ?? rawRS;
      const shW = Math.max(24, Math.hypot(rs.x - ls.x, rs.y - ls.y));
      const downVec = { x: -(rs.y - ls.y) / shW, y: (rs.x - ls.x) / shW };
      // Ensure downVec points downward in canvas space
      if (downVec.y < 0) { downVec.x = -downVec.x; downVec.y = -downVec.y; }
      const estTorsoH = shW * (settings.coverage === 'chest' ? 0.92 : 1.38);

      const rawLH = readLandmark(pose, 23, w, h, 0.2, liftTransform);
      const rawRH = readLandmark(pose, 24, w, h, 0.2, liftTransform);
      const lh = rawLH
        ? (smoothJoint(state, `torso-${p}-lh`, rawLH, time, 0.7) ?? rawLH)
        : { x: ls.x + downVec.x * estTorsoH, y: ls.y + downVec.y * estTorsoH };
      const rh = rawRH
        ? (smoothJoint(state, `torso-${p}-rh`, rawRH, time, 0.7) ?? rawRH)
        : { x: rs.x + downVec.x * estTorsoH, y: rs.y + downVec.y * estTorsoH };

      // For 'chest' mode, focus densely on upper 68% of torso (clavicle -> chest -> solar plexus)
      const maxV = settings.coverage === 'chest' ? 0.68 : 0.98;
      const chestRadius = Math.max(18, shW * 0.145 * settings.flameSize);
      torsoSegments.push({ a: ls, b: rs, radius: chestRadius * 0.92 });
      const midRowL = { x: ls.x + (lh.x - ls.x) * (maxV * 0.55), y: ls.y + (lh.y - ls.y) * (maxV * 0.55) };
      const midRowR = { x: rs.x + (rh.x - rs.x) * (maxV * 0.55), y: rs.y + (rh.y - rs.y) * (maxV * 0.55) };
      torsoSegments.push({ a: midRowL, b: midRowR, radius: chestRadius * 1.05 });

      const rows = settings.coverage === 'chest' ? 4 : 5;
      const cols = 5;
      for (let rIdx = 0; rIdx < rows; rIdx += 1) {
        const v = (rIdx / Math.max(1, rows - 1)) * maxV;
        const rowL = { x: ls.x + (lh.x - ls.x) * v, y: ls.y + (lh.y - ls.y) * v };
        const rowR = { x: rs.x + (rh.x - rs.x) * v, y: rs.y + (rh.y - rs.y) * v };
        for (let cIdx = 0; cIdx < cols; cIdx += 1) {
          const u = 0.08 + (cIdx / Math.max(1, cols - 1)) * 0.84;
          const basePt = { x: rowL.x + (rowR.x - rowL.x) * u, y: rowL.y + (rowR.y - rowL.y) * u };
          const snapped = snapPointToMask(basePt, maskSnap, w, h, shW * 0.18);
          if (!snapped) continue;
          const centerBoost = 1 + (1 - Math.abs(u - 0.5) * 2) * 0.25;
          torsoSurfacePoints.push({
            x: snapped.x,
            y: snapped.y,
            radius: chestRadius * centerBoost * (0.85 + 0.15 * Math.sin(rIdx + cIdx * 1.7)),
            row: rIdx,
            col: cIdx,
          });
        }
      }
    }
  }

  // Stabilize the surface transform independently from the animated fire. A small pixel
  // deadzone removes compression noise while a high alpha keeps the overlay behind fast motion.
  const activePinIds = new Set(activePins.map((pin) => pin.id));
  for (const id of state.pinTransforms.keys()) {
    if (!activePinIds.has(id)) state.pinTransforms.delete(id);
  }
  const resolvedPins = activePins.map((pin) => {
    const previous = state.pinTransforms.get(pin.id);
    const face = faceLandmarks?.[0];
    const pose = poseLandmarks[0];
    const primaryPose = pin.anchorType === 'pose' ? pose?.[pin.landmarkIndex] : undefined;
    const secondaryPose = pin.anchorType === 'pose' && pin.secondaryIndex !== undefined ? pose?.[pin.secondaryIndex] : undefined;
    const primaryFace = pin.anchorType === 'face' ? face?.[pin.landmarkIndex] : undefined;
    const liveAnchor = pin.anchorType === 'screen'
      || (pin.anchorType === 'pose'
        && !!primaryPose
        && (typeof primaryPose.visibility !== 'number' || primaryPose.visibility >= 0.2)
        && (pin.secondaryIndex === undefined || (!!secondaryPose && (typeof secondaryPose.visibility !== 'number' || secondaryPose.visibility >= 0.2))))
      || (pin.anchorType === 'face' && !!primaryFace);
    const recentPrevious = previous && time >= previous.time && time - previous.time <= 0.75 ? previous : undefined;
    const raw = !liveAnchor && recentPrevious
      ? {
          x: recentPrevious.x,
          y: recentPrevious.y,
          radius: recentPrevious.radius,
          rotation: recentPrevious.rotation,
          motionScale: recentPrevious.motionScale,
          boneStart: recentPrevious.boneStart,
          boneEnd: recentPrevious.boneEnd,
        }
      : resolveFirePinPosition(pin, faceLandmarks, poseLandmarks, w, h, liftTransform);
    let resolved = raw;
    if (recentPrevious) {
      const previous = recentPrevious;
      const alpha = 0.9;
      const blend = (from: number, to: number) => from + (to - from) * alpha;
      const blendPoint = (from: Point2D | undefined, to: Point2D | undefined): Point2D | undefined => {
        if (!from || !to) return to;
        if (Math.hypot(to.x - from.x, to.y - from.y) <= 1.2) return from;
        return { x: blend(from.x, to.x), y: blend(from.y, to.y) };
      };
      const dx = raw.x - previous.x;
      const dy = raw.y - previous.y;
      const stablePosition = Math.hypot(dx, dy) <= 1.2;
      const angleDelta = Math.atan2(Math.sin(raw.rotation - previous.rotation), Math.cos(raw.rotation - previous.rotation));
      const boneStart = blendPoint(previous.boneStart, raw.boneStart);
      const boneEnd = blendPoint(previous.boneEnd, raw.boneEnd);
      resolved = {
        ...raw,
        x: stablePosition ? previous.x : blend(previous.x, raw.x),
        y: stablePosition ? previous.y : blend(previous.y, raw.y),
        radius: blend(previous.radius, raw.radius),
        rotation: boneStart && boneEnd
          ? Math.atan2(boneEnd.y - boneStart.y, boneEnd.x - boneStart.x)
          : previous.rotation + angleDelta * alpha,
        motionScale: blend(previous.motionScale, raw.motionScale),
        boneStart,
        boneEnd,
      };
    }
    state.pinTransforms.set(pin.id, { ...resolved, time });
    return { id: pin.id, ...resolved };
  });

  if (activeArms.length === 0 && headAnchors.length === 0 && torsoSegments.length === 0 && torsoSurfacePoints.length === 0 && resolvedPins.length === 0) {
    return false;
  }

  // Measure real motion velocity for each anchor and emit volumetric fire particles
  const maxParticles = 340;
  const updateVel = (key: string, pt: Point2D): { vx: number; vy: number } => {
    const prev = state.velocities.get(key);
    if (!prev || Math.abs(time - prev.time) > 0.25) {
      state.velocities.set(key, { prevX: pt.x, prevY: pt.y, vx: 0, vy: 0, time });
      return { vx: 0, vy: 0 };
    }
    const vdt = Math.max(1 / 120, time - prev.time);
    const rawVx = Math.max(-1800, Math.min(1800, (pt.x - prev.prevX) / vdt));
    const rawVy = Math.max(-1800, Math.min(1800, (pt.y - prev.prevY) / vdt));
    const vx = prev.vx * 0.54 + rawVx * 0.46;
    const vy = prev.vy * 0.54 + rawVy * 0.46;
    state.velocities.set(key, { prevX: pt.x, prevY: pt.y, vx, vy, time });
    return { vx, vy };
  };

  const emitFlame = (
    x: number,
    y: number,
    vx: number,
    vy: number,
    baseRadius: number,
    lifeMin: number,
    lifeMax: number,
  ) => {
    if (state.particles.length >= maxParticles) return;
    const trail = settings.trailStrength;
    state.particles.push({
      x: x + (nextRand(state) - 0.5) * baseRadius * 0.65,
      y: y + (nextRand(state) - 0.5) * baseRadius * 0.5,
      vx: vx * 0.24 * trail + (nextRand(state) - 0.5) * baseRadius * 1.65,
      vy: vy * 0.16 * trail - baseRadius * (3.9 + nextRand(state) * 3.5),
      age: 0,
      life: lifeMin + nextRand(state) * (lifeMax - lifeMin),
      size: baseRadius * (0.68 + nextRand(state) * 0.64),
      seed: nextRand(state) * 100,
      kind: 'flame',
    });
  };

  const emitEmber = (x: number, y: number, vx: number, vy: number, baseRadius: number) => {
    if (!settings.embers || state.particles.length >= maxParticles) return;
    const trail = settings.trailStrength;
    state.particles.push({
      x: x + (nextRand(state) - 0.5) * baseRadius * 0.9,
      y: y + (nextRand(state) - 0.5) * baseRadius * 0.7,
      vx: vx * 0.34 * trail + (nextRand(state) - 0.5) * baseRadius * 6.0,
      vy: vy * 0.22 * trail - baseRadius * (6.2 + nextRand(state) * 8.5),
      age: 0,
      life: 0.35 + nextRand(state) * 0.65,
      size: Math.max(1.5, baseRadius * (0.09 + nextRand(state) * 0.12)),
      seed: nextRand(state) * 100,
      kind: 'ember',
    });
  };

  const emitSmoke = (x: number, y: number, vx: number, vy: number, baseRadius: number) => {
    if (!settings.smoke || state.particles.length >= maxParticles) return;
    state.particles.push({
      x: x + (nextRand(state) - 0.5) * baseRadius * 0.6,
      y: y - baseRadius * 0.4,
      vx: vx * 0.14 + (nextRand(state) - 0.5) * baseRadius * 1.4,
      vy: vy * 0.08 - baseRadius * (4.4 + nextRand(state) * 2.4),
      age: 0,
      life: 0.42 + nextRand(state) * 0.42,
      size: baseRadius * (0.85 + nextRand(state) * 0.55),
      seed: nextRand(state) * 100,
      kind: 'smoke',
    });
  };

  const emitPinnedParticle = (
    pin: (typeof resolvedPins)[number],
    kind: FireParticle['kind'],
    baseRadius: number,
    lifeMin: number,
    lifeMax: number,
  ) => {
    if (state.particles.length >= maxParticles) return;
    const localX = (nextRand(state) - 0.5) * baseRadius * 0.52;
    const localY = (nextRand(state) - 0.5) * baseRadius * 0.42;
    const localVx = (nextRand(state) - 0.5) * baseRadius * (kind === 'ember' ? 3.2 : 1.1);
    const localVy = -baseRadius * (kind === 'flame' ? 4.0 + nextRand(state) * 3.2 : kind === 'smoke' ? 2.2 : 0.5 + nextRand(state) * 1.5);
    const size = baseRadius * (kind === 'flame' ? 0.65 + nextRand(state) * 0.55 : 0.12 + nextRand(state) * 0.22);
    state.particles.push({
      x: pin.x,
      y: pin.y,
      vx: 0,
      vy: 0,
      age: 0,
      life: lifeMin + nextRand(state) * (lifeMax - lifeMin),
      size,
      seed: nextRand(state) * 100,
      kind,
      pinId: pin.id,
      localX,
      localY,
      localVx,
      localVy,
      pinBaseSize: size,
    });
  };

  for (const arm of activeArms) {
    const r = arm.armThickness * settings.flameSize;
    const handAnchor = arm.palm ?? arm.wrist;
    const handVel = handAnchor ? updateVel(`${arm.key}-palm`, handAnchor) : { vx: 0, vy: 0 };
    const elbowVel = arm.elbow ? updateVel(`${arm.key}-elbow`, arm.elbow) : handVel;
    const shoulderVel = arm.shoulder ? updateVel(`${arm.key}-shoulder`, arm.shoulder) : elbowVel;

    const handSpeed = Math.hypot(handVel.vx, handVel.vy);
    const speedBoost = Math.min(2.2, 1 + handSpeed / 650);

    if (handAnchor) {
      const palmCount = Math.round(3 * speedBoost);
      for (let i = 0; i < palmCount; i += 1) {
        emitFlame(handAnchor.x, handAnchor.y, handVel.vx, handVel.vy, r * 1.05, 0.18, 0.34);
      }
      if (nextRand(state) < 0.72 * speedBoost) emitEmber(handAnchor.x, handAnchor.y, handVel.vx, handVel.vy, r);
      if (nextRand(state) < 0.38) emitSmoke(handAnchor.x, handAnchor.y, handVel.vx, handVel.vy, r);
      for (const kn of arm.knuckles) {
        if (nextRand(state) < 0.74) emitFlame(kn.x, kn.y, handVel.vx, handVel.vy, r * 0.62, 0.14, 0.28);
      }
    }

    if (arm.wrist) {
      emitFlame(arm.wrist.x, arm.wrist.y, handVel.vx, handVel.vy, r * 0.88, 0.15, 0.32);
      if (nextRand(state) < 0.45) emitEmber(arm.wrist.x, arm.wrist.y, handVel.vx, handVel.vy, r * 0.8);
    }

    if (includeForearms && arm.elbow && arm.wrist) {
      const steps = 6;
      for (let s = 0; s <= steps; s += 1) {
        const t = s / steps;
        const px = arm.elbow.x + (arm.wrist.x - arm.elbow.x) * t;
        const py = arm.elbow.y + (arm.wrist.y - arm.elbow.y) * t;
        const vx = elbowVel.vx + (handVel.vx - elbowVel.vx) * t;
        const vy = elbowVel.vy + (handVel.vy - elbowVel.vy) * t;
        if (nextRand(state) < 0.66 * speedBoost) {
          emitFlame(px, py, vx, vy, r * (0.65 + t * 0.24), 0.14, 0.3);
        }
        if (s % 2 === 0 && nextRand(state) < 0.32 * speedBoost) {
          emitEmber(px, py, vx, vy, r * 0.74);
        }
      }
    }

    if (includeFullArms && arm.shoulder && arm.elbow) {
      const steps = 5;
      for (let s = 0; s <= steps; s += 1) {
        const t = s / steps;
        const px = arm.shoulder.x + (arm.elbow.x - arm.shoulder.x) * t;
        const py = arm.shoulder.y + (arm.elbow.y - arm.shoulder.y) * t;
        const vx = shoulderVel.vx + (elbowVel.vx - shoulderVel.vx) * t;
        const vy = shoulderVel.vy + (elbowVel.vy - shoulderVel.vy) * t;
        if (nextRand(state) < 0.54) {
          emitFlame(px, py, vx, vy, r * (0.72 + t * 0.12), 0.15, 0.32);
        }
        if (s % 2 === 0 && nextRand(state) < 0.24) {
          emitEmber(px, py, vx, vy, r * 0.72);
        }
      }
    }
  }

  // Emit particles for head crown fire
  for (let i = 0; i < headAnchors.length; i += 1) {
    const ha = headAnchors[i]!;
    const vel = updateVel(`head-${i}`, ha);
    if (nextRand(state) < 0.78) {
      emitFlame(ha.x, ha.y, vel.vx, vel.vy, ha.radius * 0.92, 0.16, 0.34);
    }
    if (nextRand(state) < 0.26) emitEmber(ha.x, ha.y, vel.vx, vel.vy, ha.radius * 0.8);
    if (i % 3 === 0 && nextRand(state) < 0.24) emitSmoke(ha.x, ha.y, vel.vx, vel.vy, ha.radius * 0.85);
  }

  // Emit particles across the FULL anatomical chest/torso surface grid
  for (let tIdx = 0; tIdx < torsoSurfacePoints.length; tIdx += 1) {
    const tp = torsoSurfacePoints[tIdx]!;
    const vel = updateVel(`torso-pt-${tp.row}-${tp.col}`, { x: tp.x, y: tp.y });
    if (nextRand(state) < 0.56) {
      emitFlame(tp.x, tp.y, vel.vx, vel.vy, tp.radius * 0.92, 0.16, 0.36);
    }
    if ((tp.row + tp.col) % 2 === 0 && nextRand(state) < 0.32) {
      emitEmber(tp.x, tp.y, vel.vx, vel.vy, tp.radius * 0.85);
    }
    if (tp.row === 0 && nextRand(state) < 0.24) {
      emitSmoke(tp.x, tp.y - tp.radius * 0.6, vel.vx, vel.vy, tp.radius * 0.95);
    }
  }

  // Emit particles for user-pinned flames that stay glued to face or body
  for (const pin of resolvedPins) {
    const r = pin.radius * settings.flameSize;
    for (let i = 0; i < 3; i += 1) emitPinnedParticle(pin, 'flame', r * 0.92, 0.16, 0.34);
    if (nextRand(state) < 0.45) emitPinnedParticle(pin, 'ember', r * 0.9, 0.3, 0.6);
    if (settings.smoke && nextRand(state) < 0.24) emitPinnedParticle(pin, 'smoke', r * 0.85, 0.38, 0.65);
  }

  const resolvedPinById = new Map(resolvedPins.map((pin) => [pin.id, pin]));
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const pt = state.particles[i]!;
    pt.age += dt;
    if (pt.age >= pt.life) {
      state.particles.splice(i, 1);
      continue;
    }
    if (typeof pt.pinId === 'number') {
      const pin = resolvedPinById.get(pt.pinId);
      if (!pin) {
        state.particles.splice(i, 1);
        continue;
      }
      pt.size = (pt.pinBaseSize ?? pt.size) * pin.motionScale;
      const localX = pt.localX ?? 0;
      const localY = pt.localY ?? 0;
      const localVx = pt.localVx ?? 0;
      let localVy = pt.localVy ?? 0;
      const referenceSize = pt.pinBaseSize ?? pt.size;
      const swirl = Math.sin(time * 8.5 + pt.seed + pt.age * 9) * referenceSize * 1.15;
      if (pt.kind === 'flame') {
        pt.localVx = localVx * Math.pow(0.36, dt) + swirl * dt * 1.6;
        localVy -= referenceSize * 1.9 * dt;
      } else if (pt.kind === 'ember') {
        pt.localVx = localVx * Math.pow(0.62, dt) + Math.sin(time * 11 + pt.seed) * 18 * dt;
        localVy -= 18 * dt;
      } else {
        pt.localVx = localVx * Math.pow(0.48, dt) + swirl * dt * 0.7;
        localVy -= 12 * dt;
      }
      pt.localVy = localVy;
      let nextLocalX = localX + (pt.localVx ?? 0) * dt;
      let nextLocalY = localY + localVy * dt;
      const localLimit = Math.max(8, pin.radius * settings.flameSize * (pt.kind === 'smoke' ? 2.2 : 1.55));
      const localDistance = Math.hypot(nextLocalX, nextLocalY);
      if (localDistance > localLimit) {
        const correction = localLimit / localDistance;
        nextLocalX *= correction;
        nextLocalY *= correction;
        pt.localVx = (pt.localVx ?? 0) * -0.12;
        pt.localVy *= -0.08;
      }
      pt.localX = nextLocalX;
      pt.localY = nextLocalY;
      const cos = Math.cos(pin.rotation);
      const sin = Math.sin(pin.rotation);
      const worldX = nextLocalX * pin.motionScale;
      const worldY = nextLocalY * pin.motionScale;
      pt.x = pin.x + worldX * cos - worldY * sin;
      pt.y = pin.y + worldX * sin + worldY * cos;
      const velocityX = (pt.localVx ?? 0) * pin.motionScale;
      const velocityY = (pt.localVy ?? 0) * pin.motionScale;
      pt.vx = velocityX * cos - velocityY * sin;
      pt.vy = velocityX * sin + velocityY * cos;
      continue;
    }
    const swirl = Math.sin(time * 9.5 + pt.seed + pt.age * 11) * pt.size * 3.0;
    if (pt.kind === 'flame') {
      pt.vx *= Math.pow(0.28, dt);
      pt.vx += swirl * dt * 2.1;
      pt.vy -= pt.size * 6.4 * dt;
    } else if (pt.kind === 'ember') {
      pt.vx += Math.sin(time * 13 + pt.seed) * 90 * dt;
      pt.vy -= 140 * dt;
    } else {
      pt.vx *= Math.pow(0.45, dt);
      pt.vx += swirl * dt * 1.4;
      pt.vy -= 40 * dt;
    }
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
  }

  ctx.save();

  // Gather extra firelight sources from head crown, burning chest/torso & pinned flames
  const extraLights: Array<{ x: number; y: number; power: number }> = [];
  if (headAnchors.length > 0) {
    const midHead = headAnchors[0]!;
    extraLights.push({ x: midHead.x, y: midHead.y, power: 1.05 * settings.flameSize });
  }
  if (torsoSurfacePoints.length > 0) {
    const sumX = torsoSurfacePoints.reduce((acc, p) => acc + p.x, 0);
    const sumY = torsoSurfacePoints.reduce((acc, p) => acc + p.y, 0);
    extraLights.push({ x: sumX / torsoSurfacePoints.length, y: sumY / torsoSurfacePoints.length, power: 1.15 * settings.flameSize });
  }
  for (const pin of resolvedPins) {
    extraLights.push({ x: pin.x, y: pin.y, power: 0.95 * settings.flameSize });
  }

  // Pass 0: REAL directional firelight reflection strictly clipped inside the inset face oval!
  const faceLightActive = bodyActive || activePins.some((pin) => pin.anchorType !== 'screen');
  if (settings.faceLight && faceLightActive && faceLandmarks && faceLandmarks.length > 0) {
    drawFaceFireReflection(ctx, faceLandmarks, activeArms, w, h, settings, time, coreRgb, midRgb, outerRgb, liftTransform, extraLights);
  }

  // Pass 1: Soft warm interactive light cast onto burning limbs & pinned spots
  if (settings.glow) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const arm of activeArms) {
      const r = arm.armThickness * settings.flameSize;
      const anchor = arm.palm ?? arm.wrist;
      if (anchor) {
        const flicker = 0.88 + 0.12 * Math.sin(time * 18 + anchor.x * 0.05);
        const glowR = r * 4.2 * flicker;
        const g = ctx.createRadialGradient(anchor.x, anchor.y, r * 0.2, anchor.x, anchor.y, glowR);
        g.addColorStop(0, `rgba(${midRgb[0]}, ${midRgb[1]}, ${midRgb[2]}, ${(0.4 * settings.intensity * flicker).toFixed(3)})`);
        g.addColorStop(0.5, `rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, ${(0.16 * settings.intensity * flicker).toFixed(3)})`);
        g.addColorStop(1, `rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(anchor.x, anchor.y, glowR, 0, Math.PI * 2);
        ctx.fill();
      }
      if (includeForearms && arm.elbow && arm.wrist) {
        const mx = (arm.elbow.x + arm.wrist.x) * 0.5;
        const my = (arm.elbow.y + arm.wrist.y) * 0.5;
        const glowR = r * 3.4;
        const g = ctx.createRadialGradient(mx, my, r * 0.15, mx, my, glowR);
        g.addColorStop(0, `rgba(${midRgb[0]}, ${midRgb[1]}, ${midRgb[2]}, ${(0.26 * settings.intensity).toFixed(3)})`);
        g.addColorStop(1, `rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(mx, my, glowR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (torsoSurfacePoints.length > 0) {
      const avgX = torsoSurfacePoints.reduce((acc, p) => acc + p.x, 0) / torsoSurfacePoints.length;
      const avgY = torsoSurfacePoints.reduce((acc, p) => acc + p.y, 0) / torsoSurfacePoints.length;
      const avgR = torsoSurfacePoints.reduce((acc, p) => acc + p.radius, 0) / torsoSurfacePoints.length;
      const flicker = 0.86 + 0.14 * Math.sin(time * 16.5 + avgX * 0.04);
      const glowR = avgR * 5.2 * flicker;
      const g = ctx.createRadialGradient(avgX, avgY, avgR * 0.25, avgX, avgY, glowR);
      g.addColorStop(0, `rgba(${midRgb[0]}, ${midRgb[1]}, ${midRgb[2]}, ${(0.34 * settings.intensity * flicker).toFixed(3)})`);
      g.addColorStop(0.55, `rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, ${(0.15 * settings.intensity * flicker).toFixed(3)})`);
      g.addColorStop(1, `rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(avgX, avgY, glowR, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const pin of resolvedPins) {
      const r = pin.radius * pin.motionScale * settings.flameSize;
      const flicker = 0.88 + 0.12 * Math.sin(time * 20 + pin.id);
      const glowR = r * 3.6 * flicker;
      const g = ctx.createRadialGradient(pin.x, pin.y, r * 0.15, pin.x, pin.y, glowR);
      g.addColorStop(0, `rgba(${midRgb[0]}, ${midRgb[1]}, ${midRgb[2]}, ${(0.34 * settings.intensity * flicker).toFixed(3)})`);
      g.addColorStop(1, `rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(pin.x, pin.y, glowR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Pass 2: Subtle dark heat smoke behind flames
  if (settings.smoke) {
    ctx.save();
    for (const pt of state.particles) {
      if (pt.kind !== 'smoke') continue;
      const t = pt.age / pt.life;
      const rad = pt.size * (0.9 + t * 1.45);
      const alpha = Math.sin(t * Math.PI) * 0.2 * settings.intensity;
      const g = ctx.createRadialGradient(pt.x, pt.y, rad * 0.1, pt.x, pt.y, rad);
      g.addColorStop(0, `rgba(28, 22, 20, ${alpha.toFixed(3)})`);
      g.addColorStop(1, 'rgba(18, 14, 12, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Pass 3: Photorealistic roaring fire plates hugging arms, chest/torso, head crown & pins
  // (Falls back seamlessly to procedural multi-layer Bézier tongues while plates decode)
  const firePlumePlate = getTintedFirePlate('firePlumeTall', settings.style, settings.coreColor, settings.midColor, settings.outerColor);
  const fireSheetPlate = getTintedFirePlate('fireSheetWide', settings.style, settings.coreColor, settings.midColor, settings.outerColor);

  ctx.save();
  for (const arm of activeArms) {
    const r = arm.armThickness * settings.flameSize;
    const palm = arm.palm ?? arm.wrist;
    const palmVel = state.velocities.get(`${arm.key}-palm`);
    const vx = palmVel?.vx ?? 0;
    const velLean = -Math.max(-0.42, Math.min(0.42, vx * 0.0018));

    if (arm.elbow && arm.wrist && includeForearms) {
      drawArmFireSheath(ctx, arm.elbow, arm.wrist, r * 0.88, coreRgb, midRgb, outerRgb, 0.56 * settings.intensity, time);
    }
    if (arm.shoulder && arm.elbow && includeFullArms) {
      drawArmFireSheath(ctx, arm.shoulder, arm.elbow, r * 0.92, coreRgb, midRgb, outerRgb, 0.52 * settings.intensity, time + 1.2);
    }
    if (arm.wrist && arm.palm) {
      drawArmFireSheath(ctx, arm.wrist, arm.palm, r * 1.0, coreRgb, midRgb, outerRgb, 0.62 * settings.intensity, time + 2.4);
    }

    if (fireSheetPlate && firePlumePlate) {
      const rightSeed = arm.key.includes('right') ? 4.3 : 1.1;
      if (arm.elbow && arm.wrist && includeForearms) {
        drawRealFireSheetAlongSegment(ctx, fireSheetPlate, arm.elbow, arm.wrist, r * 2.1, 0.92 * settings.intensity, time, rightSeed, 0.55);
        for (let i = 0; i < 4; i += 1) {
          const t = (i + 0.5) / 4;
          const px = arm.elbow.x + (arm.wrist.x - arm.elbow.x) * t;
          const py = arm.elbow.y + (arm.wrist.y - arm.elbow.y) * t;
          const ph = time * 11.5 + i * 2.1 + rightSeed;
          const lean = Math.sin(ph * 0.9) * 0.24 + velLean;
          drawRealFirePlume(ctx, firePlumePlate, px, py + r * 0.25, r * 2.6, r * (3.6 + 0.9 * Math.sin(ph)), lean, 0.82 * settings.intensity, ph, (i % 2) === 1);
        }
      }
      if (arm.shoulder && arm.elbow && includeFullArms) {
        drawRealFireSheetAlongSegment(ctx, fireSheetPlate, arm.shoulder, arm.elbow, r * 2.0, 0.86 * settings.intensity, time, rightSeed + 2.7, 0.58);
        for (let i = 0; i < 3; i += 1) {
          const t = (i + 0.5) / 3;
          const px = arm.shoulder.x + (arm.elbow.x - arm.shoulder.x) * t;
          const py = arm.shoulder.y + (arm.elbow.y - arm.shoulder.y) * t;
          const ph = time * 10.5 + i * 2.5 + rightSeed + 1.8;
          const lean = Math.sin(ph * 0.85) * 0.22 + velLean * 0.6;
          drawRealFirePlume(ctx, firePlumePlate, px, py + r * 0.22, r * 2.5, r * (3.5 + 0.85 * Math.cos(ph)), lean, 0.78 * settings.intensity, ph, (i % 2) === 0);
        }
      }
      if (palm) {
        for (let f = 0; f < 3; f += 1) {
          const ph = time * 13.5 + f * 2.3 + rightSeed;
          const ox = (f - 1) * r * 0.48;
          const lean = Math.sin(ph) * 0.26 + velLean;
          drawRealFirePlume(
            ctx,
            firePlumePlate,
            palm.x + ox,
            palm.y + r * 0.35,
            r * (f === 1 ? 3.1 : 2.3),
            r * (f === 1 ? 4.8 : 3.9) * (0.86 + 0.2 * Math.sin(ph * 1.2)),
            lean,
            0.94 * settings.intensity,
            ph,
            f === 2,
          );
        }
      }
    } else {
      const drawSegmentTongues = (a: Point2D, b: Point2D, count: number, sizeMul: number) => {
        for (let i = 0; i <= count; i += 1) {
          const t = i / Math.max(1, count);
          const px = a.x + (b.x - a.x) * t;
          const py = a.y + (b.y - a.y) * t;
          const ph = time * 13.5 + i * 2.17 + (arm.key.includes('right') ? 3.1 : 0);
          const sway = Math.sin(ph) * r * 0.45 - Math.max(-r * 1.45, Math.min(r * 1.45, vx * 0.045));
          const tongueH = r * sizeMul * (2.15 + 0.72 * Math.sin(ph * 1.35 + i));
          drawVolumetricFlameTongue(ctx, px, py, r * sizeMul * 0.72, tongueH, sway, coreRgb, midRgb, outerRgb, 0.76 * settings.intensity, ph);
        }
      };
      if (arm.elbow && arm.wrist && includeForearms) drawSegmentTongues(arm.elbow, arm.wrist, 6, 0.9);
      if (arm.shoulder && arm.elbow && includeFullArms) drawSegmentTongues(arm.shoulder, arm.elbow, 5, 0.84);
      if (palm) {
        for (let f = 0; f < 3; f += 1) {
          const ph = time * 16.5 + f * 2.4;
          const ox = (f - 1) * r * 0.36;
          const sway = Math.sin(ph) * r * 0.56 - Math.max(-r * 1.7, Math.min(r * 1.7, vx * 0.055));
          const tongueH = r * (2.55 + 0.86 * Math.sin(ph * 1.5));
          drawVolumetricFlameTongue(ctx, palm.x + ox, palm.y, r * 0.88, tongueH, sway, coreRgb, midRgb, outerRgb, 0.84 * settings.intensity, ph);
        }
      }
    }
  }

  // Head crown real photographic fire plumes
  for (let i = 0; i < headAnchors.length; i += 1) {
    const ha = headAnchors[i]!;
    const r = ha.radius;
    const ph = time * 12.5 + i * 1.85;
    if (firePlumePlate) {
      if (i % 2 === 0 || headAnchors.length <= 6) {
        drawRealFirePlume(
          ctx,
          firePlumePlate,
          ha.x,
          ha.y + r * 0.35,
          r * 2.6,
          r * (3.9 + 0.95 * Math.sin(ph)),
          Math.sin(ph * 0.95) * 0.24,
          0.9 * settings.intensity,
          ph,
          (i % 4) >= 2,
        );
      }
    } else {
      const sway = Math.sin(ph) * r * 0.55;
      const tongueH = r * (2.5 + 0.85 * Math.sin(ph * 1.3));
      drawVolumetricFlameTongue(ctx, ha.x, ha.y, r * 0.78, tongueH, sway, coreRgb, midRgb, outerRgb, 0.82 * settings.intensity, ph);
    }
  }

  // Anatomical chest/torso ember bed + wide roaring real fire sheets + licking plumes
  for (let sIdx = 0; sIdx < torsoSegments.length; sIdx += 1) {
    const seg = torsoSegments[sIdx]!;
    drawArmFireSheath(ctx, seg.a, seg.b, seg.radius * 0.92, coreRgb, midRgb, outerRgb, 0.48 * settings.intensity, time + sIdx * 0.9);
    if (fireSheetPlate) {
      drawRealFireSheetAlongSegment(ctx, fireSheetPlate, seg.a, seg.b, seg.radius * 2.2, 0.95 * settings.intensity, time, sIdx * 3.1 + 0.5, 0.76);
    }
  }
  for (let tIdx = 0; tIdx < torsoSurfacePoints.length; tIdx += 1) {
    const tp = torsoSurfacePoints[tIdx]!;
    const ph = time * (11.5 + (tIdx % 3) * 1.6) + tp.row * 1.9 + tp.col * 2.6;
    if (firePlumePlate) {
      // Stagger real plumes evenly across the chest/waist so texture stays rich and unmudded
      if ((tp.row + tp.col) % 2 === 0 || tp.row === 0) {
        drawRealFirePlume(
          ctx,
          firePlumePlate,
          tp.x + Math.sin(ph * 0.65) * tp.radius * 0.22,
          tp.y + tp.radius * 0.42,
          tp.radius * 2.8,
          tp.radius * (3.7 + 0.95 * Math.sin(ph * 1.15)),
          Math.sin(ph * 0.85) * 0.22,
          (tp.row === 0 ? 0.86 : 0.72) * settings.intensity,
          ph,
          (tIdx % 2) === 1,
        );
      }
    } else {
      const jitterX = Math.sin(ph * 0.7) * tp.radius * 0.25;
      const sway = Math.sin(ph) * tp.radius * 0.48;
      const tongueH = tp.radius * (2.25 + 0.82 * Math.sin(ph * 1.32));
      drawVolumetricFlameTongue(ctx, tp.x + jitterX, tp.y, tp.radius * 0.82, tongueH, sway, coreRgb, midRgb, outerRgb, (0.72 + (tp.row === 0 ? 0.1 : 0)) * settings.intensity, ph);
    }
  }

  // User-pinned flames (glued to clicked face/chest/arm location)
  for (const pin of resolvedPins) {
    const r = pin.radius * pin.motionScale * settings.flameSize;
    const vel = state.velocities.get(`pin-${pin.id}`);
    const vx = vel?.vx ?? 0;
    const velLean = -Math.max(-0.38, Math.min(0.38, vx * 0.0016));
    if (pin.boneStart && pin.boneEnd) {
      const dx = pin.boneEnd.x - pin.boneStart.x;
      const dy = pin.boneEnd.y - pin.boneStart.y;
      const length = Math.max(1, Math.hypot(dx, dy));
      const t = Math.max(0, Math.min(1, ((pin.x - pin.boneStart.x) * dx + (pin.y - pin.boneStart.y) * dy) / (length * length)));
      const centerX = pin.boneStart.x + dx * t;
      const centerY = pin.boneStart.y + dy * t;
      const halfSpan = Math.min(length * 0.2, r * 2.25);
      const tangentX = dx / length;
      const tangentY = dy / length;
      const segA = { x: centerX - tangentX * halfSpan, y: centerY - tangentY * halfSpan };
      const segB = { x: centerX + tangentX * halfSpan, y: centerY + tangentY * halfSpan };
      drawArmFireSheath(ctx, segA, segB, r * 0.54, coreRgb, midRgb, outerRgb, 0.62 * settings.intensity, time + pin.id * 0.013);
      if (fireSheetPlate) {
        drawRealFireSheetAlongSegment(ctx, fireSheetPlate, segA, segB, r * 1.9, 0.9 * settings.intensity, time, pin.id * 0.17, 0.62);
      }
    }
    if (firePlumePlate) {
      for (let f = 0; f < 2; f += 1) {
        const ph = time * 12.8 + f * 2.6 + pin.id * 0.13;
        const ox = (f - 0.5) * r * 0.55;
        drawRealFirePlume(
          ctx,
          firePlumePlate,
          pin.x + ox,
          pin.y + r * 0.4,
          r * (f === 0 ? 3.2 : 2.5),
          r * (f === 0 ? 4.4 : 3.5) * (0.88 + 0.18 * Math.sin(ph)),
          Math.sin(ph) * 0.24 + velLean,
          0.95 * settings.intensity,
          ph,
          f === 1,
        );
      }
    } else {
      for (let f = 0; f < 3; f += 1) {
        const ph = time * 16 + f * 2.2 + pin.id * 0.13;
        const ox = (f - 1) * r * 0.34;
        const sway = Math.sin(ph) * r * 0.52 - Math.max(-r * 1.4, Math.min(r * 1.4, vx * 0.04));
        const tongueH = r * (2.45 + 0.88 * Math.sin(ph * 1.45));
        drawVolumetricFlameTongue(ctx, pin.x + ox, pin.y, r * 0.86, tongueH, sway, coreRgb, midRgb, outerRgb, 0.86 * settings.intensity, ph);
      }
    }
  }
  ctx.restore();

  // Pass 4: Dynamic additive velocity-trailed fire particles
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const pt of state.particles) {
    if (pt.kind !== 'flame') continue;
    const t = pt.age / pt.life;
    const rgb = t < 0.3
      ? mixRgb(coreRgb, midRgb, t / 0.3)
      : mixRgb(midRgb, outerRgb, (t - 0.3) / 0.7);
    const rad = pt.size * (t < 0.35 ? 1 + t * 0.32 : Math.max(0.18, 1.1 - (t - 0.35) * 1.35));
    const alpha = Math.pow(1 - t, 1.25) * 0.66 * settings.intensity;

    const g = ctx.createRadialGradient(pt.x, pt.y, rad * 0.08, pt.x, pt.y, rad);
    g.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`);
    g.addColorStop(0.55, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(alpha * 0.45).toFixed(3)})`);
    g.addColorStop(1, `rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Pass 5: Crisp flying glowing embers / sparks
  if (settings.embers) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const pt of state.particles) {
      if (pt.kind !== 'ember') continue;
      const t = pt.age / pt.life;
      const alpha = Math.sin(t * Math.PI) * 0.95 * settings.intensity;
      const rgb = t < 0.5 ? coreRgb : midRgb;
      ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`;
      ctx.lineWidth = Math.max(1.1, pt.size);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x - pt.vx * 0.028, pt.y - pt.vy * 0.028);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
  return true;
}
