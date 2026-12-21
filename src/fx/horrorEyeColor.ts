import type { FaceLandmarkPoint } from './vfx';
import { DEFAULT_TIMED_EFFECT_DURATION } from './effectTiming';

export type HorrorEyeStyle = 'solid' | 'glow' | 'cat' | 'blackout' | 'whiteout' | 'demon';
export type HorrorEyeTarget = 'both' | 'left' | 'right';
export type HorrorLensPattern = 'none' | 'spiral' | 'pentagram' | 'crosshair' | 'cracked' | 'ring' | 'bloodring' | 'web' | 'sharingan';

export interface HorrorEyeColorSettings {
  enabled: boolean;
  /** Video playhead time when this effect starts. */
  startTime: number;
  /** Seconds this effect remains active on the timeline. */
  duration: number;
  color: string;
  secondaryColor: string;
  style: HorrorEyeStyle;
  lensPattern: HorrorLensPattern;
  lensRotationSpeed: number;
  lensOpacity: number;
  target: HorrorEyeTarget;
  intensity: number;
  irisScale: number;
  glow: number;
  feather: number;
  veins: boolean;
  veinIntensity: number;
  pupilSize: number;
  preserveCatchlight: boolean;
  /** -1 = apply to all detected faces, 0..3 = specific face index */
  faceIndex: number;
}

export const DEFAULT_HORROR_EYE_COLOR: HorrorEyeColorSettings = {
  enabled: false,
  startTime: 0,
  duration: DEFAULT_TIMED_EFFECT_DURATION,
  color: '#dc2626',
  secondaryColor: '#fca5a5',
  style: 'demon',
  lensPattern: 'none',
  lensRotationSpeed: 0.65,
  lensOpacity: 0.94,
  target: 'both',
  intensity: 0.92,
  irisScale: 1.08,
  glow: 0.48,
  feather: 0.35,
  veins: true,
  veinIntensity: 0.65,
  pupilSize: 0.36,
  preserveCatchlight: true,
  faceIndex: -1,
};

export interface HorrorEyePreset {
  id: string;
  label: string;
  color: string;
  secondaryColor: string;
  style: HorrorEyeStyle;
  glow: number;
  veins: boolean;
  intensity: number;
  pupilSize: number;
}

export const HORROR_EYE_PRESETS: ReadonlyArray<HorrorEyePreset> = [
  { id: 'demonRed', label: 'Demonio Rojo', color: '#dc2626', secondaryColor: '#fde047', style: 'demon', glow: 0.58, veins: true, intensity: 0.94, pupilSize: 0.34 },
  { id: 'abyssBlack', label: 'Negro Abismo', color: '#09090b', secondaryColor: '#3f3f46', style: 'blackout', glow: 0.12, veins: true, intensity: 0.96, pupilSize: 0.55 },
  { id: 'ghostWhite', label: 'Blanco Muerto', color: '#f1f5f9', secondaryColor: '#cbd5e1', style: 'whiteout', glow: 0.34, veins: true, intensity: 0.92, pupilSize: 0.2 },
  { id: 'zombieGreen', label: 'Zombi Tóxico', color: '#22c55e', secondaryColor: '#bef264', style: 'glow', glow: 0.55, veins: true, intensity: 0.9, pupilSize: 0.38 },
  { id: 'wolfYellow', label: 'Lobo Amarillo', color: '#eab308', secondaryColor: '#fef08a', style: 'cat', glow: 0.46, veins: false, intensity: 0.92, pupilSize: 0.34 },
  { id: 'walkerBlue', label: 'Azul Hielo', color: '#38bdf8', secondaryColor: '#e0f2fe', style: 'glow', glow: 0.72, veins: false, intensity: 0.94, pupilSize: 0.36 },
  { id: 'witchPurple', label: 'Morado Maldito', color: '#a855f7', secondaryColor: '#f0abfc', style: 'demon', glow: 0.62, veins: true, intensity: 0.9, pupilSize: 0.35 },
  { id: 'hellFire', label: 'Fuego Infierno', color: '#f97316', secondaryColor: '#fef08a', style: 'cat', glow: 0.74, veins: true, intensity: 0.95, pupilSize: 0.32 },
  { id: 'psychoPink', label: 'Rosa Terror', color: '#ec4899', secondaryColor: '#fbcfe8', style: 'glow', glow: 0.62, veins: false, intensity: 0.9, pupilSize: 0.36 },
  { id: 'spectralCyan', label: 'Cian Fantasma', color: '#06b6d4', secondaryColor: '#cffafe', style: 'glow', glow: 0.58, veins: false, intensity: 0.9, pupilSize: 0.34 },
  { id: 'darkBlood', label: 'Sangre Oscura', color: '#7f1d1d', secondaryColor: '#ef4444', style: 'solid', glow: 0.25, veins: true, intensity: 0.94, pupilSize: 0.4 },
  { id: 'goldCursed', label: 'Oro Poseído', color: '#f59e0b', secondaryColor: '#fef3c7', style: 'solid', glow: 0.42, veins: false, intensity: 0.9, pupilSize: 0.36 },
];

export const HORROR_EYE_STYLES: ReadonlyArray<{ id: HorrorEyeStyle; label: string }> = [
  { id: 'solid', label: 'Natural' },
  { id: 'glow', label: 'Brillo' },
  { id: 'demon', label: 'Demonio' },
  { id: 'cat', label: 'Gato / Reptil' },
  { id: 'blackout', label: 'Todo Negro' },
  { id: 'whiteout', label: 'Todo Blanco' },
];

export const HORROR_LENS_PATTERNS: ReadonlyArray<{ id: HorrorLensPattern; label: string }> = [
  { id: 'none', label: 'Solo color' },
  { id: 'spiral', label: 'Espiral' },
  { id: 'pentagram', label: 'Pentagrama' },
  { id: 'crosshair', label: 'Cruz Invert.' },
  { id: 'cracked', label: 'Agrietado' },
  { id: 'ring', label: 'Anillo Ciego' },
  { id: 'bloodring', label: 'Aro Sangre' },
  { id: 'web', label: 'Telaraña' },
  { id: 'sharingan', label: 'Ojo Maldito' },
];

export interface HorrorContactLensPreset {
  id: string;
  label: string;
  pattern: HorrorLensPattern;
  color: string;
  secondaryColor: string;
  style: HorrorEyeStyle;
  glow: number;
  veins: boolean;
  pupilSize: number;
  lensRotationSpeed: number;
}

export const HORROR_CONTACT_LENS_PRESETS: ReadonlyArray<HorrorContactLensPreset> = [
  { id: 'hypnoSpiral', label: 'Espiral Maldita', pattern: 'spiral', color: '#f8fafc', secondaryColor: '#a855f7', style: 'demon', glow: 0.45, veins: true, pupilSize: 0.24, lensRotationSpeed: 1.6 },
  { id: 'ritualPentagram', label: 'Pentagrama', pattern: 'pentagram', color: '#dc2626', secondaryColor: '#fde047', style: 'demon', glow: 0.72, veins: true, pupilSize: 0.2, lensRotationSpeed: 0.35 },
  { id: 'cursedSharingan', label: 'Ojo Maldito', pattern: 'sharingan', color: '#dc2626', secondaryColor: '#fecaca', style: 'demon', glow: 0.56, veins: false, pupilSize: 0.28, lensRotationSpeed: 1.25 },
  { id: 'mansonBlind', label: 'Manson Blanco', pattern: 'ring', color: '#f1f5f9', secondaryColor: '#94a3b8', style: 'whiteout', glow: 0.38, veins: true, pupilSize: 0.22, lensRotationSpeed: 0 },
  { id: 'crackedDoll', label: 'Muñeca Rota', pattern: 'cracked', color: '#e2e8f0', secondaryColor: '#38bdf8', style: 'solid', glow: 0.4, veins: true, pupilSize: 0.26, lensRotationSpeed: 0 },
  { id: 'bloodHalo', label: 'Aro Sangre', pattern: 'bloodring', color: '#b91c1c', secondaryColor: '#fca5a5', style: 'blackout', glow: 0.42, veins: true, pupilSize: 0.32, lensRotationSpeed: 0.2 },
  { id: 'satanCross', label: 'Cruz Oscura', pattern: 'crosshair', color: '#dc2626', secondaryColor: '#fef08a', style: 'glow', glow: 0.68, veins: true, pupilSize: 0.18, lensRotationSpeed: 0 },
  { id: 'gothicWeb', label: 'Telaraña', pattern: 'web', color: '#94a3b8', secondaryColor: '#f8fafc', style: 'demon', glow: 0.28, veins: true, pupilSize: 0.28, lensRotationSpeed: 0.15 },
];

export function normalizeHorrorEyeColor(input?: Partial<HorrorEyeColorSettings> | null): HorrorEyeColorSettings {
  const clamp = (v: unknown, min: number, max: number, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
  const style = input?.style && HORROR_EYE_STYLES.some((s) => s.id === input.style)
    ? input.style
    : DEFAULT_HORROR_EYE_COLOR.style;
  const lensPattern: HorrorLensPattern = input?.lensPattern && HORROR_LENS_PATTERNS.some((p) => p.id === input.lensPattern)
    ? input.lensPattern
    : DEFAULT_HORROR_EYE_COLOR.lensPattern;
  const target: HorrorEyeTarget = input?.target === 'left' || input?.target === 'right' || input?.target === 'both'
    ? input.target
    : DEFAULT_HORROR_EYE_COLOR.target;
  const isHex = (c: unknown): c is string => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c);
  return {
    enabled: Boolean(input?.enabled),
    startTime: clamp(input?.startTime, 0, 36000, DEFAULT_HORROR_EYE_COLOR.startTime),
    duration: clamp(input?.duration, 0.2, 36000, DEFAULT_HORROR_EYE_COLOR.duration),
    color: isHex(input?.color) ? input.color : DEFAULT_HORROR_EYE_COLOR.color,
    secondaryColor: isHex(input?.secondaryColor) ? input.secondaryColor : DEFAULT_HORROR_EYE_COLOR.secondaryColor,
    style,
    lensPattern,
    lensRotationSpeed: clamp(input?.lensRotationSpeed, -3, 3, DEFAULT_HORROR_EYE_COLOR.lensRotationSpeed),
    lensOpacity: clamp(input?.lensOpacity, 0.2, 1, DEFAULT_HORROR_EYE_COLOR.lensOpacity),
    target,
    intensity: clamp(input?.intensity, 0, 1, DEFAULT_HORROR_EYE_COLOR.intensity),
    irisScale: clamp(input?.irisScale, 0.65, 1.65, DEFAULT_HORROR_EYE_COLOR.irisScale),
    glow: clamp(input?.glow, 0, 1, DEFAULT_HORROR_EYE_COLOR.glow),
    feather: clamp(input?.feather, 0, 1, DEFAULT_HORROR_EYE_COLOR.feather),
    veins: input?.veins ?? DEFAULT_HORROR_EYE_COLOR.veins,
    veinIntensity: clamp(input?.veinIntensity, 0, 1, DEFAULT_HORROR_EYE_COLOR.veinIntensity),
    pupilSize: clamp(input?.pupilSize, 0.15, 0.75, DEFAULT_HORROR_EYE_COLOR.pupilSize),
    preserveCatchlight: input?.preserveCatchlight ?? DEFAULT_HORROR_EYE_COLOR.preserveCatchlight,
    faceIndex: typeof input?.faceIndex === 'number' && Number.isInteger(input.faceIndex) ? Math.max(-1, Math.min(3, input.faceIndex)) : -1,
  };
}

// MediaPipe FaceLandmarker 478-point eye contours & iris landmarks
const LEFT_EYE_CONTOUR = [33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7];
const RIGHT_EYE_CONTOUR = [362, 398, 384, 385, 386, 387, 388, 466, 263, 249, 390, 373, 374, 380, 381, 382];

const LEFT_EYE_SPEC = {
  contour: LEFT_EYE_CONTOUR,
  outerCorner: 33,
  innerCorner: 133,
  upperLid: 159,
  lowerLid: 145,
  irisCenter: 468,
  irisRim: [469, 470, 471, 472],
};

const RIGHT_EYE_SPEC = {
  contour: RIGHT_EYE_CONTOUR,
  outerCorner: 263,
  innerCorner: 362,
  upperLid: 386,
  lowerLid: 374,
  irisCenter: 473,
  irisRim: [474, 475, 476, 477],
};

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = Number.parseInt(full, 16);
  if (!Number.isFinite(num)) return [220, 38, 38];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

function seededRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

interface EyeGeometry {
  contour: Array<{ x: number; y: number }>;
  outer: { x: number; y: number };
  inner: { x: number; y: number };
  center: { x: number; y: number };
  irisCenter: { x: number; y: number };
  eyeWidth: number;
  eyeHeight: number;
  irisRadius: number;
  angle: number;
  openRatio: number;
}

function extractEyeGeometry(
  face: FaceLandmarkPoint[],
  spec: typeof LEFT_EYE_SPEC,
  w: number,
  h: number,
): EyeGeometry | null {
  const p = (idx: number) => {
    const pt = face[idx];
    return pt ? { x: pt.x * w, y: pt.y * h } : null;
  };
  const outer = p(spec.outerCorner);
  const inner = p(spec.innerCorner);
  const upper = p(spec.upperLid);
  const lower = p(spec.lowerLid);
  if (!outer || !inner || !upper || !lower) return null;

  const contour: Array<{ x: number; y: number }> = [];
  for (const idx of spec.contour) {
    const pt = p(idx);
    if (pt) contour.push(pt);
  }
  if (contour.length < 6) return null;

  const eyeWidth = Math.hypot(inner.x - outer.x, inner.y - outer.y);
  const eyeHeight = Math.hypot(lower.x - upper.x, lower.y - upper.y);
  if (eyeWidth < 4) return null;

  const openRatio = eyeHeight / Math.max(1, eyeWidth);
  const center = {
    x: (outer.x + inner.x + upper.x + lower.x) * 0.25,
    y: (outer.y + inner.y + upper.y + lower.y) * 0.25,
  };
  const angle = Math.atan2(inner.y - outer.y, inner.x - outer.x);

  const irisPt = p(spec.irisCenter);
  let irisCenter = irisPt ?? center;
  // Sanity-check iris center so noisy detections stay strictly anchored near the eye socket
  if (Math.hypot(irisCenter.x - center.x, irisCenter.y - center.y) > eyeWidth * 0.45) {
    irisCenter = center;
  }

  let irisRadius = 0;
  let rimCount = 0;
  for (const rIdx of spec.irisRim) {
    const rp = p(rIdx);
    if (rp) {
      irisRadius += Math.hypot(rp.x - irisCenter.x, rp.y - irisCenter.y);
      rimCount += 1;
    }
  }
  irisRadius = rimCount > 0 ? irisRadius / rimCount : eyeWidth * 0.215;
  irisRadius = Math.max(eyeWidth * 0.14, Math.min(eyeWidth * 0.34, irisRadius));

  return { contour, outer, inner, center, irisCenter, eyeWidth, eyeHeight, irisRadius, angle, openRatio };
}

function traceSmoothEyePath(ctx: CanvasRenderingContext2D, contour: Array<{ x: number; y: number }>): void {
  const n = contour.length;
  if (n < 3) return;
  ctx.beginPath();
  const last = contour[n - 1]!;
  const first = contour[0]!;
  ctx.moveTo((last.x + first.x) * 0.5, (last.y + first.y) * 0.5);
  for (let i = 0; i < n; i += 1) {
    const curr = contour[i]!;
    const next = contour[(i + 1) % n]!;
    ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) * 0.5, (curr.y + next.y) * 0.5);
  }
  ctx.closePath();
}

function drawHorrorVeins(
  ctx: CanvasRenderingContext2D,
  eye: EyeGeometry,
  intensity: number,
  seed: number,
): void {
  const drawBranchCluster = (origin: { x: number; y: number }, toward: { x: number; y: number }, baseSeed: number) => {
    const baseAngle = Math.atan2(toward.y - origin.y, toward.x - origin.x);
    const branchCount = 5;
    for (let i = 0; i < branchCount; i += 1) {
      const spread = (seededRand(baseSeed + i * 7) - 0.5) * 1.15;
      const len = eye.eyeWidth * (0.28 + seededRand(baseSeed + i * 13) * 0.24);
      const a = baseAngle + spread;
      const mx = origin.x + Math.cos(a + (seededRand(baseSeed + i * 19) - 0.5) * 0.3) * len * 0.52;
      const my = origin.y + Math.sin(a + (seededRand(baseSeed + i * 19) - 0.5) * 0.3) * len * 0.52;
      const ex = origin.x + Math.cos(a) * len;
      const ey = origin.y + Math.sin(a) * len;
      ctx.strokeStyle = `rgba(165, 16, 26, ${(intensity * (0.5 + seededRand(baseSeed + i * 29) * 0.4)).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.6, eye.eyeWidth * 0.022 * (0.65 + seededRand(baseSeed + i * 31) * 0.55));
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.quadraticCurveTo(mx, my, ex, ey);
      ctx.stroke();

      // Secondary capillary fork
      const forkAngle = a + (i % 2 === 0 ? 0.38 : -0.38);
      const forkLen = len * 0.38;
      ctx.lineWidth = Math.max(0.45, ctx.lineWidth * 0.6);
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(mx + Math.cos(forkAngle) * forkLen, my + Math.sin(forkAngle) * forkLen);
      ctx.stroke();
    }
  };
  drawBranchCluster(eye.outer, eye.irisCenter, seed + 11);
  drawBranchCluster(eye.inner, eye.irisCenter, seed + 53);
}

function drawSingleHorrorEye(
  ctx: CanvasRenderingContext2D,
  eye: EyeGeometry,
  settings: HorrorEyeColorSettings,
  seed: number,
  time: number,
): void {
  // Fade smoothly when blinking / eye nearly closed so we never paint over closed skin
  const blinkAlpha = Math.max(0, Math.min(1, (eye.openRatio - 0.075) / 0.14));
  if (blinkAlpha <= 0.02 || settings.intensity <= 0.01) return;

  const r = eye.irisRadius * settings.irisScale;
  const masterAlpha = settings.intensity * blinkAlpha;
  const feather = settings.feather;
  const { color, secondaryColor, style } = settings;
  const pulse = 0.92 + 0.08 * Math.sin(time * 5.2 + seed);

  // Subtle ambient glow around the eye socket when glow > 0
  if (settings.glow > 0.02 && style !== 'blackout') {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const glowR = eye.eyeWidth * (0.62 + settings.glow * 0.55) * pulse;
    const glowGrad = ctx.createRadialGradient(eye.irisCenter.x, eye.irisCenter.y, r * 0.25, eye.irisCenter.x, eye.irisCenter.y, glowR);
    glowGrad.addColorStop(0, rgba(color, settings.glow * masterAlpha * 0.42));
    glowGrad.addColorStop(0.55, rgba(secondaryColor, settings.glow * masterAlpha * 0.18));
    glowGrad.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.arc(eye.irisCenter.x, eye.irisCenter.y, glowR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  traceSmoothEyePath(ctx, eye.contour);
  ctx.clip();

  // Optional bloodshot sclera base for infected/demon/blackout/whiteout modes
  if (style === 'blackout') {
    const blackGrad = ctx.createRadialGradient(eye.irisCenter.x, eye.irisCenter.y, r * 0.2, eye.center.x, eye.center.y, eye.eyeWidth * 0.65);
    blackGrad.addColorStop(0, `rgba(2, 2, 4, ${(0.98 * masterAlpha).toFixed(3)})`);
    blackGrad.addColorStop(0.75, rgba(color, 0.94 * masterAlpha));
    blackGrad.addColorStop(1, `rgba(18, 4, 8, ${(0.88 * masterAlpha).toFixed(3)})`);
    ctx.fillStyle = blackGrad;
    ctx.fillRect(eye.center.x - eye.eyeWidth, eye.center.y - eye.eyeWidth, eye.eyeWidth * 2, eye.eyeWidth * 2);
  } else if (style === 'whiteout') {
    const whiteGrad = ctx.createRadialGradient(eye.irisCenter.x, eye.irisCenter.y, r * 0.1, eye.center.x, eye.center.y, eye.eyeWidth * 0.65);
    whiteGrad.addColorStop(0, rgba(color, 0.95 * masterAlpha));
    whiteGrad.addColorStop(0.68, rgba(secondaryColor, 0.88 * masterAlpha));
    whiteGrad.addColorStop(1, `rgba(120, 118, 128, ${(0.72 * masterAlpha).toFixed(3)})`);
    ctx.fillStyle = whiteGrad;
    ctx.fillRect(eye.center.x - eye.eyeWidth, eye.center.y - eye.eyeWidth, eye.eyeWidth * 2, eye.eyeWidth * 2);
  } else if (settings.veins) {
    // Slightly pale/reddened sclera tint when horror veins are active
    ctx.fillStyle = `rgba(160, 25, 30, ${(0.18 * settings.veinIntensity * masterAlpha).toFixed(3)})`;
    ctx.fillRect(eye.center.x - eye.eyeWidth, eye.center.y - eye.eyeWidth, eye.eyeWidth * 2, eye.eyeWidth * 2);
  }

  if (settings.veins && settings.veinIntensity > 0.02) {
    drawHorrorVeins(ctx, eye, settings.veinIntensity * masterAlpha, seed);
  }

  // Paint the live colored iris
  const cx = eye.irisCenter.x;
  const cy = eye.irisCenter.y;
  const innerStop = Math.max(0.18, 0.62 - feather * 0.42);

  if (style === 'whiteout') {
    // Faint milky blind ring so the eye still looks anatomical and eerie
    const ringGrad = ctx.createRadialGradient(cx, cy, r * 0.45, cx, cy, r * 1.12);
    ringGrad.addColorStop(0, `rgba(255,255,255,${(0.4 * masterAlpha).toFixed(3)})`);
    ringGrad.addColorStop(0.75, rgba(secondaryColor, 0.35 * masterAlpha));
    ringGrad.addColorStop(1, rgba(secondaryColor, 0));
    ctx.fillStyle = ringGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.12, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'blackout') {
    // Subtle wet oil-black depth sheen inside the void eye
    const sheenGrad = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.2, r * 0.05, cx, cy, r * 1.2);
    sheenGrad.addColorStop(0, `rgba(70, 70, 82, ${(0.35 * masterAlpha).toFixed(3)})`);
    sheenGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = sheenGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Layered horror iris color
    ctx.save();
    const irisGrad = ctx.createRadialGradient(cx, cy, r * 0.16, cx, cy, r);
    if (style === 'demon') {
      irisGrad.addColorStop(0, rgba(secondaryColor, 0.96 * masterAlpha));
      irisGrad.addColorStop(0.45, rgba(color, 0.95 * masterAlpha));
      irisGrad.addColorStop(0.84, rgba('#09090b', 0.92 * masterAlpha));
      irisGrad.addColorStop(1, rgba(color, 0));
    } else if (style === 'glow') {
      irisGrad.addColorStop(0, rgba('#ffffff', 0.85 * masterAlpha));
      irisGrad.addColorStop(0.28, rgba(secondaryColor, 0.95 * masterAlpha));
      irisGrad.addColorStop(innerStop, rgba(color, 0.92 * masterAlpha));
      irisGrad.addColorStop(1, rgba(color, 0));
    } else if (style === 'cat') {
      irisGrad.addColorStop(0, rgba(secondaryColor, 0.96 * masterAlpha));
      irisGrad.addColorStop(0.55, rgba(color, 0.94 * masterAlpha));
      irisGrad.addColorStop(0.9, rgba('#18181b', 0.88 * masterAlpha));
      irisGrad.addColorStop(1, rgba(color, 0));
    } else {
      irisGrad.addColorStop(0, rgba(secondaryColor, 0.85 * masterAlpha));
      irisGrad.addColorStop(innerStop, rgba(color, 0.9 * masterAlpha));
      irisGrad.addColorStop(0.92, rgba('#0b0b0f', 0.65 * masterAlpha));
      irisGrad.addColorStop(1, rgba(color, 0));
    }
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Fine radial iris fibers for realistic macro detail when zoomed in
    const fiberCount = 24;
    ctx.lineWidth = Math.max(0.5, r * 0.045);
    for (let i = 0; i < fiberCount; i += 1) {
      const a = (i / fiberCount) * Math.PI * 2 + seededRand(seed + i * 5) * 0.14;
      const r0 = r * (0.28 + seededRand(seed + i * 11) * 0.12);
      const r1 = r * (0.76 + seededRand(seed + i * 17) * 0.16);
      ctx.strokeStyle = i % 2 === 0
        ? rgba(secondaryColor, 0.32 * masterAlpha)
        : `rgba(10, 10, 14, ${(0.28 * masterAlpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }

    // Dark limbal ring frames the iris crisply
    ctx.strokeStyle = `rgba(8, 8, 12, ${(0.68 * masterAlpha).toFixed(3)})`;
    ctx.lineWidth = Math.max(0.9, r * 0.11);
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.9, 0, Math.PI * 2);
    ctx.stroke();

    // Pupil rendering (round or vertical demon/cat slit)
    ctx.fillStyle = `rgba(4, 4, 6, ${(0.96 * masterAlpha).toFixed(3)})`;
    if (style === 'cat') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(eye.angle);
      const slitW = r * Math.max(0.09, settings.pupilSize * 0.42);
      const slitH = r * 0.84;
      ctx.beginPath();
      ctx.ellipse(0, 0, slitW, slitH, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      const pR = r * settings.pupilSize;
      ctx.beginPath();
      ctx.arc(cx, cy, pR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Inner glow ring when glow is elevated
    if (settings.glow > 0.2 && (style === 'glow' || style === 'demon')) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = rgba(secondaryColor, settings.glow * 0.45 * masterAlpha * pulse);
      ctx.lineWidth = Math.max(0.8, r * 0.12);
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.56, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Procedural horror contact lens pattern (spiral, pentagram, inverted cross, cracks, blind ring, blood ring, web, sharingan)
  if (settings.lensPattern && settings.lensPattern !== 'none') {
    const lensAlpha = masterAlpha * settings.lensOpacity;
    const rot = eye.angle + time * settings.lensRotationSpeed * 1.4;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    // Clip strictly to iris circle
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.98, 0, Math.PI * 2);
    ctx.clip();

    if (settings.lensPattern === 'spiral') {
      const turns = 2.6;
      const steps = 48;
      for (const offset of [0, Math.PI]) {
        ctx.strokeStyle = offset === 0 ? `rgba(6, 6, 10, ${(0.95 * lensAlpha).toFixed(3)})` : rgba(secondaryColor, 0.85 * lensAlpha);
        ctx.lineWidth = Math.max(1.1, r * 0.14);
        ctx.beginPath();
        for (let i = 0; i <= steps; i += 1) {
          const t = i / steps;
          const a = t * turns * Math.PI * 2 + offset;
          const rr = r * (0.12 + t * 0.86);
          const x = Math.cos(a) * rr;
          const y = Math.sin(a) * rr;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.fillStyle = `rgba(4, 4, 6, ${(0.95 * lensAlpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(0, 0, r * Math.max(0.16, settings.pupilSize * 0.72), 0, Math.PI * 2);
      ctx.fill();
    } else if (settings.lensPattern === 'pentagram') {
      // Crisp occult outer ring + 5-point star
      ctx.strokeStyle = rgba(secondaryColor, 0.95 * lensAlpha);
      ctx.lineWidth = Math.max(1, r * 0.09);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(8, 2, 4, ${(0.92 * lensAlpha).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.4, r * 0.14);
      const starPts: Array<{ x: number; y: number }> = [];
      for (let i = 0; i < 5; i += 1) {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
        starPts.push({ x: Math.cos(a) * r * 0.8, y: Math.sin(a) * r * 0.8 });
      }
      const order = [0, 2, 4, 1, 3, 0];
      ctx.beginPath();
      order.forEach((idx, pos) => {
        const pt = starPts[idx]!;
        if (pos === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();

      ctx.strokeStyle = rgba(secondaryColor, 0.92 * lensAlpha);
      ctx.lineWidth = Math.max(0.7, r * 0.055);
      ctx.stroke();
    } else if (settings.lensPattern === 'crosshair') {
      ctx.strokeStyle = `rgba(6, 6, 8, ${(0.94 * lensAlpha).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.8, r * 0.16);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.84);
      ctx.lineTo(0, r * 0.84);
      ctx.moveTo(-r * 0.56, r * 0.24);
      ctx.lineTo(r * 0.56, r * 0.24);
      ctx.stroke();
      ctx.strokeStyle = rgba(secondaryColor, 0.85 * lensAlpha);
      ctx.lineWidth = Math.max(0.7, r * 0.055);
      ctx.stroke();
    } else if (settings.lensPattern === 'cracked') {
      const cracks = 8;
      for (let i = 0; i < cracks; i += 1) {
        const a = (i / cracks) * Math.PI * 2 + seededRand(seed + i * 7) * 0.35;
        ctx.strokeStyle = i % 2 === 0 ? `rgba(5, 5, 8, ${(0.92 * lensAlpha).toFixed(3)})` : rgba(secondaryColor, 0.78 * lensAlpha);
        ctx.lineWidth = Math.max(0.8, r * (i % 2 === 0 ? 0.07 : 0.045));
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.18, Math.sin(a) * r * 0.18);
        const mx = Math.cos(a + (seededRand(seed + i * 19) - 0.5) * 0.35) * r * 0.54;
        const my = Math.sin(a + (seededRand(seed + i * 19) - 0.5) * 0.35) * r * 0.54;
        ctx.lineTo(mx, my);
        ctx.lineTo(Math.cos(a + 0.12) * r * 0.94, Math.sin(a + 0.12) * r * 0.94);
        ctx.stroke();
      }
      ctx.strokeStyle = `rgba(6, 6, 8, ${(0.9 * lensAlpha).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.9, r * 0.09);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.89, 0, Math.PI * 2);
      ctx.stroke();
    } else if (settings.lensPattern === 'ring') {
      ctx.strokeStyle = `rgba(4, 4, 6, ${(0.96 * lensAlpha).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.8, r * 0.2);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = rgba(color, 0.92 * lensAlpha);
      ctx.lineWidth = Math.max(1.2, r * 0.14);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.64, 0, Math.PI * 2);
      ctx.stroke();
    } else if (settings.lensPattern === 'bloodring') {
      ctx.strokeStyle = rgba(color, 0.96 * lensAlpha);
      ctx.lineWidth = Math.max(1.5, r * 0.18);
      ctx.beginPath();
      for (let i = 0; i <= 24; i += 1) {
        const a = (i / 24) * Math.PI * 2;
        const jagged = r * (0.7 + seededRand(seed + i * 13) * 0.16);
        const x = Math.cos(a) * jagged;
        const y = Math.sin(a) * jagged;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
      // Subtle blood drips radiating slightly inward
      ctx.strokeStyle = rgba(secondaryColor, 0.72 * lensAlpha);
      ctx.lineWidth = Math.max(0.7, r * 0.06);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2);
      ctx.stroke();
    } else if (settings.lensPattern === 'web') {
      ctx.strokeStyle = `rgba(6, 6, 8, ${(0.88 * lensAlpha).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.7, r * 0.055);
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.22, Math.sin(a) * r * 0.22);
        ctx.lineTo(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95);
        ctx.stroke();
      }
      for (const ringR of [0.46, 0.68, 0.88]) {
        ctx.beginPath();
        ctx.arc(0, 0, r * ringR, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (settings.lensPattern === 'sharingan') {
      // Classic crimson occult 3-comma rune ring
      ctx.strokeStyle = `rgba(8, 2, 4, ${(0.95 * lensAlpha).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.2, r * 0.11);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(10, 4, 6, ${(0.88 * lensAlpha).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.8, r * 0.065);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 3; i += 1) {
        const a = (i * 2 * Math.PI) / 3;
        const tx = Math.cos(a) * r * 0.56;
        const ty = Math.sin(a) * r * 0.56;
        ctx.fillStyle = `rgba(6, 4, 6, ${(0.96 * lensAlpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(tx, ty, r * 0.16, 0, Math.PI * 2);
        ctx.fill();
        // Curved tail
        ctx.strokeStyle = `rgba(6, 4, 6, ${(0.95 * lensAlpha).toFixed(3)})`;
        ctx.lineWidth = Math.max(0.9, r * 0.09);
        ctx.beginPath();
        ctx.arc(tx + Math.cos(a + 1.2) * r * 0.09, ty + Math.sin(a + 1.2) * r * 0.09, r * 0.12, a - 0.6, a + 1.3);
        ctx.stroke();
      }
      ctx.fillStyle = `rgba(4, 4, 6, ${(0.98 * lensAlpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(0, 0, r * Math.max(0.18, settings.pupilSize * 0.7), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // Subtle upper eyelid contact shadow so the color sits naturally under the eyelashes
  const lidShadow = ctx.createLinearGradient(eye.center.x, eye.center.y - eye.eyeHeight * 0.72, eye.center.x, eye.center.y + eye.eyeHeight * 0.15);
  lidShadow.addColorStop(0, `rgba(0, 0, 0, ${(0.42 * masterAlpha).toFixed(3)})`);
  lidShadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = lidShadow;
  ctx.fillRect(eye.center.x - eye.eyeWidth, eye.center.y - eye.eyeWidth, eye.eyeWidth * 2, eye.eyeWidth * 2);

  // Natural cornea catchlight keeps the eye alive and wet even in full horror blackout/whiteout
  if (settings.preserveCatchlight) {
    ctx.fillStyle = `rgba(255, 255, 255, ${(0.72 * blinkAlpha).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(cx - r * 0.34, cy - r * 0.3, Math.max(1.1, r * 0.16), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 255, 255, ${(0.34 * blinkAlpha).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(cx + r * 0.26, cy + r * 0.28, Math.max(0.7, r * 0.08), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draws horror eye-color replacement locked live to MediaPipe FaceLandmarker 478 iris & eyelid landmarks.
 * Runs inside the main canvas so it appears identically in both zoomed preview and final exported video.
 */
export function drawHorrorEyeColorOverlay(
  ctx: CanvasRenderingContext2D,
  faceLandmarks: FaceLandmarkPoint[][],
  width: number,
  height: number,
  settings: HorrorEyeColorSettings,
  time: number,
): void {
  if (!settings.enabled || faceLandmarks.length === 0) return;

  for (let i = 0; i < faceLandmarks.length; i += 1) {
    if (settings.faceIndex >= 0 && i !== settings.faceIndex) continue;
    const face = faceLandmarks[i];
    if (!face || face.length < 400) continue;

    if (settings.target === 'both' || settings.target === 'left') {
      const leftEye = extractEyeGeometry(face, LEFT_EYE_SPEC, width, height);
      if (leftEye) drawSingleHorrorEye(ctx, leftEye, settings, i * 97 + 1, time);
    }
    if (settings.target === 'both' || settings.target === 'right') {
      const rightEye = extractEyeGeometry(face, RIGHT_EYE_SPEC, width, height);
      if (rightEye) drawSingleHorrorEye(ctx, rightEye, settings, i * 97 + 43, time);
    }
  }
}
