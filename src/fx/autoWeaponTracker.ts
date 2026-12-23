import { getRealVfxPlate, type RealVfxPlateId } from './realVfxAssets';
import { playGunshot, type WeaponId } from './sound';
import { DEFAULT_TIMED_EFFECT_DURATION, isTimedEffectActiveAtTime } from './effectTiming';
import type { ArmPosePoint } from './vfx';

export type AutoWeaponFireMode = 'auto' | 'burst' | 'single' | 'manual';
export type AutoWeaponSelection = 'auto' | WeaponId;
export type ShellCasingType =
  | 'auto'
  | '9mm'
  | '45acp'
  | '357'
  | '556'
  | '762'
  | '308'
  | '50bmg'
  | 'shotgunRed'
  | 'shotgunGreen'
  | 'shotgunBlack';
export type ShellEjectSide = 'auto' | 'right' | 'left';
export type MuzzleFlashStyle = 'cinema' | 'intense' | 'dragon' | 'starburst' | 'dualVent' | 'plasma';

export interface AutoWeaponClipRange {
  id: number;
  startTime: number;
  duration: number;
}

export interface AutoWeaponSettings {
  enabled: boolean;
  startTime: number;
  duration: number;
  /** Optional independent timeline clip ranges for split/duplicate/paste. */
  clips?: AutoWeaponClipRange[];
  weaponSelection: AutoWeaponSelection;
  fireMode: AutoWeaponFireMode;
  /** Shots per minute when firing continuously in auto/burst mode. */
  fireRateRpm: number;
  /** Muzzle flash visual scale (0.35..4.5). */
  muzzleScale: number;
  /** Muzzle flash visual preset style. */
  muzzleFlashStyle?: MuzzleFlashStyle;
  /** Extra muzzle flash fire/brightness/spark power multiplier (0.5..2.5). */
  muzzlePower?: number;
  /** Enable real physics tumbling brass/shotgun shell casings. */
  shellCasings: boolean;
  /** Caliber / hull type for ejected shell casings. */
  shellCasingType?: ShellCasingType;
  /** Shell casing visual size multiplier (0.5..2.8). */
  shellCasingScale?: number;
  /** Ejection direction preference. */
  shellEjectSide?: ShellEjectSide;
  /** Ejection impulse force multiplier (0.5..2.0). */
  shellEjectForce?: number;
  /** Number of casings ejected per shot/trigger (1..4). */
  shellCountPerShot?: number;
  /** Enable floor bounce physics for shell casings. */
  shellBounce?: boolean;
  /** Enable directional orange/white muzzle light illuminating hands/face/chest. */
  relighting: boolean;
  /** Fire glow & face reflection intensity multiplier (0..2.0). */
  relightingIntensity?: number;
  /** Enable lingering hot gun-barrel smoke wisps. */
  smoke: boolean;
  /** Enable fast bullet tracer streak & sparks. */
  tracers: boolean;
  /** Enable synthesized Web Audio gunshots synced to each shot. */
  soundEnabled: boolean;
  /** Enable subtle camera recoil kick on every shot. */
  recoilKick: boolean;
  /** Draw glowing cyan lock reticle on detected weapon muzzle tip. */
  showLockReticle: boolean;
  /** Prefer detecting left, right, or auto dominant extended arm. */
  handPreference: 'auto' | 'right' | 'left';
  /** Tracking sensitivity for dark/metallic barrel scanning (0.2..1). */
  detectionSensitivity: number;
  /** Manual horizontal offset relative to detected muzzle tip (-0.5..0.5 of frame width). */
  offsetX?: number;
  /** Manual vertical offset relative to detected muzzle tip (-0.5..0.5 of frame height). */
  offsetY?: number;
  /** Manual barrel angle adjustment in degrees (-180..180). */
  rotationOffsetDeg?: number;
}

const VALID_SHELL_TYPES: readonly ShellCasingType[] = [
  'auto',
  '9mm',
  '45acp',
  '357',
  '556',
  '762',
  '308',
  '50bmg',
  'shotgunRed',
  'shotgunGreen',
  'shotgunBlack',
];

const VALID_MUZZLE_STYLES: readonly MuzzleFlashStyle[] = [
  'cinema',
  'intense',
  'dragon',
  'starburst',
  'dualVent',
  'plasma',
];

export const DEFAULT_AUTO_WEAPON: AutoWeaponSettings = {
  enabled: false,
  startTime: 0,
  duration: DEFAULT_TIMED_EFFECT_DURATION,
  weaponSelection: 'auto',
  fireMode: 'auto',
  fireRateRpm: 360,
  muzzleScale: 1.25,
  muzzleFlashStyle: 'intense',
  muzzlePower: 1.35,
  shellCasings: true,
  shellCasingType: 'auto',
  shellCasingScale: 1.25,
  shellEjectSide: 'auto',
  shellEjectForce: 1.0,
  shellCountPerShot: 1,
  shellBounce: true,
  relighting: true,
  relightingIntensity: 1.3,
  smoke: true,
  tracers: true,
  soundEnabled: true,
  recoilKick: true,
  showLockReticle: false,
  handPreference: 'auto',
  detectionSensitivity: 0.65,
  offsetX: 0,
  offsetY: 0,
  rotationOffsetDeg: 0,
};

export function normalizeAutoWeapon(partial?: Partial<AutoWeaponSettings> | null): AutoWeaponSettings {
  if (!partial) return { ...DEFAULT_AUTO_WEAPON };
  const normalizedClips = Array.isArray(partial.clips)
    ? partial.clips
        .filter((clip): clip is AutoWeaponClipRange => !!clip && Number.isFinite(clip.id) && Number.isFinite(clip.startTime) && Number.isFinite(clip.duration))
        .map((clip) => ({
          id: clip.id,
          startTime: Math.max(0, clip.startTime),
          duration: Math.max(0.2, clip.duration),
        }))
    : undefined;
  const shellCasingType: ShellCasingType = partial.shellCasingType && VALID_SHELL_TYPES.includes(partial.shellCasingType)
    ? partial.shellCasingType
    : 'auto';
  const muzzleFlashStyle: MuzzleFlashStyle = partial.muzzleFlashStyle && VALID_MUZZLE_STYLES.includes(partial.muzzleFlashStyle)
    ? partial.muzzleFlashStyle
    : 'intense';
  const shellEjectSide: ShellEjectSide =
    partial.shellEjectSide === 'left' || partial.shellEjectSide === 'right' || partial.shellEjectSide === 'auto'
      ? partial.shellEjectSide
      : 'auto';
  return {
    ...DEFAULT_AUTO_WEAPON,
    ...partial,
    ...(normalizedClips ? { clips: normalizedClips } : {}),
    fireRateRpm: Math.max(60, Math.min(900, Number(partial.fireRateRpm ?? DEFAULT_AUTO_WEAPON.fireRateRpm) || 360)),
    muzzleScale: Math.max(0.35, Math.min(4.5, Number(partial.muzzleScale ?? DEFAULT_AUTO_WEAPON.muzzleScale) || 1.25)),
    muzzleFlashStyle,
    muzzlePower: Math.max(0.5, Math.min(2.5, Number(partial.muzzlePower ?? DEFAULT_AUTO_WEAPON.muzzlePower) || 1.35)),
    showLockReticle: typeof partial.showLockReticle === 'boolean' ? partial.showLockReticle : false,
    shellCasingType,
    shellCasingScale: Math.max(0.5, Math.min(2.8, Number(partial.shellCasingScale ?? DEFAULT_AUTO_WEAPON.shellCasingScale) || 1.25)),
    shellEjectSide,
    shellEjectForce: Math.max(0.5, Math.min(2.0, Number(partial.shellEjectForce ?? DEFAULT_AUTO_WEAPON.shellEjectForce) || 1.0)),
    shellCountPerShot: Math.max(1, Math.min(4, Math.round(Number(partial.shellCountPerShot ?? 1) || 1))),
    shellBounce: typeof partial.shellBounce === 'boolean' ? partial.shellBounce : true,
    relightingIntensity: Math.max(0, Math.min(2.0, Number(partial.relightingIntensity ?? DEFAULT_AUTO_WEAPON.relightingIntensity ?? 1.3))),
    detectionSensitivity: Math.max(0.2, Math.min(1, Number(partial.detectionSensitivity ?? DEFAULT_AUTO_WEAPON.detectionSensitivity) || 0.65)),
    offsetX: Math.max(-0.5, Math.min(0.5, Number(partial.offsetX ?? 0) || 0)),
    offsetY: Math.max(-0.5, Math.min(0.5, Number(partial.offsetY ?? 0) || 0)),
    rotationOffsetDeg: Math.max(-180, Math.min(180, Number(partial.rotationOffsetDeg ?? 0) || 0)),
  };
}

export function getAutoWeaponClips(settings: AutoWeaponSettings): AutoWeaponClipRange[] {
  if (settings.clips && settings.clips.length > 0) return settings.clips;
  return [{ id: 0, startTime: settings.startTime, duration: Math.max(0.2, settings.duration) }];
}

export function isAutoWeaponActiveAtTime(settings: AutoWeaponSettings, time: number): boolean {
  if (!settings.enabled) return false;
  if (settings.clips && settings.clips.length > 0) {
    return settings.clips.some((clip) => time >= clip.startTime && time <= clip.startTime + Math.max(0.2, clip.duration));
  }
  return isTimedEffectActiveAtTime(settings, time);
}

export interface DetectedWeaponTrack {
  detected: boolean;
  confidence: number; // 0..1
  /** Muzzle tip in full canvas pixel coordinates */
  tipX: number;
  tipY: number;
  /** Grip / hand anchor in full canvas pixel coordinates */
  gripX: number;
  gripY: number;
  /** Ejection port / breech position slightly behind muzzle tip */
  ejectX: number;
  ejectY: number;
  /** Aim unit direction vector pointing outward from the barrel */
  dirX: number;
  dirY: number;
  /** Aim angle in radians */
  angle: number;
  /** True when gun barrel is foreshortened pointing toward the camera */
  isFrontAim: boolean;
  /** Estimated barrel length normalized to frame diagonal */
  barrelLengthNorm: number;
  /** Classified weapon type based on barrel length */
  inferredWeapon: WeaponId;
  /** Which hand(s) hold the gun */
  gripMode: 'twoHanded' | 'right' | 'left';
  /** Video timestamp when this detection was last refreshed */
  lastSeenTime: number;
}

interface ActiveShotEvent {
  id: number;
  startTime: number;
  tipX: number;
  tipY: number;
  ejectX: number;
  ejectY: number;
  angle: number;
  dirX: number;
  dirY: number;
  isFrontAim: boolean;
  weapon: WeaponId;
  seed: number;
  soundPlayed: boolean;
}

type ConcreteShellCaliber = Exclude<ShellCasingType, 'auto'>;

interface ActiveShellCasing {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  tumblePhase: number;
  tumbleSpeed: number;
  birthTime: number;
  life: number;
  bounces: number;
  weapon: WeaponId;
  caliber: ConcreteShellCaliber;
  scale: number;
  allowBounce: boolean;
  seed: number;
  isFrontAim: boolean;
}

interface ActiveSmokePuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  birthTime: number;
  life: number;
  radius: number;
  seed: number;
}

export interface AutoWeaponRuntimeState {
  scanCanvas: HTMLCanvasElement;
  scanCtx: CanvasRenderingContext2D | null;
  track: DetectedWeaponTrack | null;
  /** Hysteresis state so weapon classification doesn't flicker frame-to-frame in auto mode. */
  pendingWeaponClass: WeaponId | null;
  pendingWeaponFrames: number;
  shots: ActiveShotEvent[];
  casings: ActiveShellCasing[];
  smokePuffs: ActiveSmokePuff[];
  lastAutoShotTime: number;
  lastFrameTime: number;
  nextId: number;
  burstShotsLeft: number;
  burstCooldownUntil: number;
  manualFireQueue: number;
  manualEjectQueue: number;
  recoilOffsetX: number;
  recoilOffsetY: number;
  /** Last rendered anchor (AI tracked or manual fallback) so canvas hit-testing & gizmos always match. */
  lastRenderedAnchor: {
    x: number;
    y: number;
    radius: number;
    angle: number;
    detected: boolean;
    baseTipX: number;
    baseTipY: number;
  } | null;
}

export function createAutoWeaponRuntimeState(): AutoWeaponRuntimeState {
  const scanCanvas = document.createElement('canvas');
  scanCanvas.width = 192;
  scanCanvas.height = 108;
  return {
    scanCanvas,
    scanCtx: scanCanvas.getContext('2d', { willReadFrequently: true }),
    track: null,
    pendingWeaponClass: null,
    pendingWeaponFrames: 0,
    shots: [],
    casings: [],
    smokePuffs: [],
    lastAutoShotTime: -999,
    lastFrameTime: -1,
    nextId: 1,
    burstShotsLeft: 0,
    burstCooldownUntil: 0,
    manualFireQueue: 0,
    manualEjectQueue: 0,
    recoilOffsetX: 0,
    recoilOffsetY: 0,
    lastRenderedAnchor: null,
  };
}

export function queueManualWeaponFire(state: AutoWeaponRuntimeState, shots = 1): void {
  state.manualFireQueue = Math.min(6, state.manualFireQueue + Math.max(1, shots));
}

export function queueManualShellEject(state: AutoWeaponRuntimeState, count = 2): void {
  state.manualEjectQueue = Math.min(12, state.manualEjectQueue + Math.max(1, Math.round(count)));
}

function rnd(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

function normalizeVec(dx: number, dy: number): [number, number] {
  const len = Math.hypot(dx, dy);
  if (len < 1e-4) return [1, 0];
  return [dx / len, dy / len];
}

function wrapAngleDelta(delta: number): number {
  let d = delta;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function classifyWeaponFromBarrelLength(normLen: number, isFrontAim: boolean): WeaponId {
  if (isFrontAim) return 'pistol9mm';
  if (normLen < 0.115) return 'pistol9mm';
  if (normLen < 0.155) return 'smg';
  if (normLen < 0.215) return 'assaultRifle';
  if (normLen < 0.265) return 'shotgun';
  return 'sniper';
}

function resolveConcreteShellCaliber(weapon: WeaponId, requested?: ShellCasingType): ConcreteShellCaliber {
  if (requested && requested !== 'auto') return requested;
  switch (weapon) {
    case 'shotgun':
      return 'shotgunRed';
    case 'acp45':
      return '45acp';
    case 'revolver':
      return '357';
    case 'ar15':
    case 'assaultRifle':
      return '556';
    case 'ak47':
      return '762';
    case 'sniper':
    case 'minigun':
      return '308';
    case 'sniper50':
      return '50bmg';
    case 'pistol9mm':
    case 'smg':
    case 'silenced':
    default:
      return '9mm';
  }
}

function selectRealMuzzlePlateId(weapon: WeaponId, isFrontAim: boolean): RealVfxPlateId {
  if (isFrontAim) return 'muzzleFront';
  switch (weapon) {
    case 'shotgun':
    case 'flintlock':
      return 'muzzleShotgun';
    case 'sniper':
    case 'sniper50':
    case 'ar15':
    case 'ak47':
    case 'assaultRifle':
    case 'minigun':
      return 'muzzleSniper';
    case 'pistol9mm':
    case 'acp45':
    case 'revolver':
    case 'smg':
    case 'silenced':
      return 'muzzlePistol';
    default:
      return 'muzzleFlash';
  }
}

interface WeaponFlashProfile {
  core: string;
  mid: string;
  spill: string;
  smokeBoost: number;
  scale: number;
  sideVents: boolean;
  lengthMult: number;
}

function resolveWeaponFlashColors(weapon: WeaponId): WeaponFlashProfile {
  if (weapon === 'sciFiLaser' || weapon === 'sciFiPlasma') {
    return { core: '#ecfeff', mid: '#67e8f9', spill: '34, 211, 238', smokeBoost: 0.45, scale: 1.0, sideVents: false, lengthMult: 1.45 };
  }
  if (weapon === 'silenced') {
    return { core: '#fffbeb', mid: '#fde68a', spill: '251, 191, 36', smokeBoost: 0.72, scale: 0.62, sideVents: false, lengthMult: 0.9 };
  }
  if (weapon === 'shotgun') {
    return { core: '#ffffff', mid: '#fdba74', spill: '249, 115, 22', smokeBoost: 1.75, scale: 1.45, sideVents: false, lengthMult: 1.35 };
  }
  if (weapon === 'sniper' || weapon === 'sniper50') {
    return { core: '#ffffff', mid: '#fed7aa', spill: '251, 146, 60', smokeBoost: 1.55, scale: 1.42, sideVents: true, lengthMult: 1.85 };
  }
  if (weapon === 'minigun') {
    return { core: '#ffffff', mid: '#fcd34d', spill: '249, 115, 22', smokeBoost: 1.35, scale: 1.32, sideVents: true, lengthMult: 1.55 };
  }
  if (weapon === 'ak47' || weapon === 'ar15' || weapon === 'assaultRifle') {
    return { core: '#ffffff', mid: '#fde68a', spill: '251, 146, 60', smokeBoost: 1.15, scale: 1.18, sideVents: true, lengthMult: 1.52 };
  }
  return { core: '#ffffff', mid: '#fef08a', spill: '251, 146, 60', smokeBoost: 0.9, scale: 1.02, sideVents: false, lengthMult: 1.18 };
}

/**
 * Tiny 192×108 offline computer-vision scanner:
 * Marches narrow rays forward from the shooter's extended grip anchor along the forearm vector
 * with strict silhouette contrast & alignment bias so background shadows never hijack the muzzle.
 */
function scanBarrelTipFromFrame(
  scanCtx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  gripNormX: number,
  gripNormY: number,
  armDirX: number,
  armDirY: number,
  sensitivity: number,
): { tipNormX: number; tipNormY: number; dirX: number; dirY: number; barrelLenNorm: number; barrelConf: number } | null {
  const sw = scanCtx.canvas.width;
  const sh = scanCtx.canvas.height;
  if (video.readyState < 2 || sw <= 0 || sh <= 0) return null;

  const vw = video.videoWidth || sw;
  const vh = video.videoHeight || sh;
  const sRatio = vw / Math.max(1, vh);
  const dRatio = sw / Math.max(1, sh);
  let sx = 0;
  let sy = 0;
  let cw = vw;
  let ch = vh;
  if (sRatio > dRatio) {
    cw = vh * dRatio;
    sx = (vw - cw) * 0.5;
  } else {
    ch = vw / dRatio;
    sy = (vh - ch) * 0.5;
  }
  scanCtx.drawImage(video, sx, sy, cw, ch, 0, 0, sw, sh);
  const data = scanCtx.getImageData(0, 0, sw, sh).data;

  const sampleLumaSat = (nx: number, ny: number): [number, number] | null => {
    const px = Math.round(nx * (sw - 1));
    const py = Math.round(ny * (sh - 1));
    if (px < 1 || px >= sw - 1 || py < 1 || py >= sh - 1) return null;
    const idx = (py * sw + px) * 4;
    const r = data[idx]!;
    const g = data[idx + 1]!;
    const b = data[idx + 2]!;
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
    return [luma, sat];
  };

  const baseAngle = Math.atan2(armDirY, armDirX);
  const maxReach = 0.24;
  const stepSize = 0.008;
  const darkThreshold = 0.27 + sensitivity * 0.13;
  const perpOffset = 0.03;

  let bestScore = -1;
  let bestAngle = baseAngle;
  let bestLen = 0.075;

  // Tight ±16° cone around the forearm vector prevents locking onto dark jackets/walls
  for (let rayIdx = -4; rayIdx <= 4; rayIdx += 1) {
    const angle = baseAngle + rayIdx * 0.07;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const px = -dy;
    const py = dx;

    let consecutiveMiss = 0;
    let lastBarrelDist = 0;
    let rayScore = 0;
    let strongHits = 0;

    for (let d = 0.018; d <= maxReach; d += stepSize) {
      const cx = gripNormX + dx * d;
      const cy = gripNormY + dy * d;
      const center = sampleLumaSat(cx, cy);
      if (!center) break;
      const above = sampleLumaSat(cx + px * perpOffset, cy + py * perpOffset);
      const below = sampleLumaSat(cx - px * perpOffset, cy - py * perpOffset);

      const bgLuma = ((above?.[0] ?? 0.5) + (below?.[0] ?? 0.5)) * 0.5;
      const contrast = bgLuma - center[0];
      const isDarkLowSat = center[0] < darkThreshold && center[1] < 0.36 && contrast > 0.03;
      const isStrongSilhouette = contrast > 0.17 - sensitivity * 0.05 && center[1] < 0.42;

      if (isStrongSilhouette || isDarkLowSat) {
        const hitStrength = (isStrongSilhouette ? 1.5 : 0.75) + Math.max(0, contrast) * 2.5 + (1 - center[1]) * 0.35;
        rayScore += hitStrength;
        if (isStrongSilhouette) strongHits += 1;
        lastBarrelDist = d;
        consecutiveMiss = 0;
      } else {
        consecutiveMiss += 1;
        if (consecutiveMiss >= 2 && lastBarrelDist > 0.032) break;
      }
    }

    // Stronger preference for staying closely aligned with the arm vector
    const angleBias = 1 - Math.abs(rayIdx) * 0.085;
    const weighted = rayScore * angleBias;
    if (weighted > bestScore && lastBarrelDist >= 0.036 && strongHits >= 2) {
      bestScore = weighted;
      bestAngle = angle;
      bestLen = lastBarrelDist;
    }
  }

  if (bestScore < 3.4) return null;

  const dx = Math.cos(bestAngle);
  const dy = Math.sin(bestAngle);
  const tipDist = Math.min(0.245, bestLen + 0.01);
  return {
    tipNormX: Math.max(0.02, Math.min(0.98, gripNormX + dx * tipDist)),
    tipNormY: Math.max(0.02, Math.min(0.98, gripNormY + dy * tipDist)),
    dirX: dx,
    dirY: dy,
    barrelLenNorm: bestLen,
    barrelConf: Math.min(1, bestScore / 15),
  };
}

/**
 * Computes the stabilized weapon track using MediaPipe 33-point pose landmarks +
 * constrained barrel ray scanner + hand-lock hysteresis + angular velocity clamping.
 */
export function updateAutoWeaponTrack(
  state: AutoWeaponRuntimeState,
  video: HTMLVideoElement,
  poseLandmarks: ArmPosePoint[][],
  w: number,
  h: number,
  time: number,
  settings: AutoWeaponSettings,
): DetectedWeaponTrack | null {
  const prev = state.track;

  interface ArmCandidate {
    gripX: number;
    gripY: number;
    dirX: number;
    dirY: number;
    gripMode: 'twoHanded' | 'right' | 'left';
    isFrontAim: boolean;
    poseConfidence: number;
  }

  let bestCandidate: ArmCandidate | null = null;
  let bestArmScore = -1;

  for (const body of poseLandmarks) {
    if (!body || body.length < 17) continue;
    const lShoulder = body[11];
    const rShoulder = body[12];
    const lElbow = body[13];
    const rElbow = body[14];
    const lWrist = body[15];
    const rWrist = body[16];
    const lIndex = body[19];
    const rIndex = body[20];
    if (!lShoulder || !rShoulder || !lElbow || !rElbow || !lWrist || !rWrist) continue;

    const shoulderSpan = Math.max(0.06, dist(lShoulder.x, lShoulder.y, rShoulder.x, rShoulder.y));
    const wristGap = dist(lWrist.x, lWrist.y, rWrist.x, rWrist.y);
    const twoHanded = wristGap < shoulderSpan * 0.62 && ((lWrist.visibility ?? 0.5) > 0.3) && ((rWrist.visibility ?? 0.5) > 0.3);

    const evaluateArm = (
      side: 'right' | 'left',
      sh: ArmPosePoint,
      el: ArmPosePoint,
      wr: ArmPosePoint,
      ix?: ArmPosePoint,
    ) => {
      if (settings.handPreference !== 'auto' && settings.handPreference !== side) return;
      const vis = Math.min(sh.visibility ?? 0.6, el.visibility ?? 0.6, wr.visibility ?? 0.6);
      if (vis < 0.2) return;

      const upperLen = dist(sh.x, sh.y, el.x, el.y);
      const foreLen = dist(el.x, el.y, wr.x, wr.y);
      const totalReach = dist(sh.x, sh.y, wr.x, wr.y);
      const extensionRatio = totalReach / Math.max(0.04, upperLen + foreLen);

      const heightScore = Math.max(0, 1 - Math.abs(wr.y - sh.y) / (shoulderSpan * 1.4));
      const foreVectorX = (ix && (ix.visibility ?? 0.5) > 0.25 ? ix.x : wr.x) - el.x;
      const foreVectorY = (ix && (ix.visibility ?? 0.5) > 0.25 ? ix.y : wr.y) - el.y;
      const armReachRatio = totalReach / shoulderSpan;

      const isFrontAim =
        armReachRatio < 0.9 &&
        Math.abs(wr.y - sh.y) < shoulderSpan * 0.65 &&
        Math.abs(wr.x - (lShoulder.x + rShoulder.x) * 0.5) < shoulderSpan * 0.85;

      const candidateGripMode: 'twoHanded' | 'right' | 'left' = twoHanded ? 'twoHanded' : side;
      // Hand-lock hysteresis keeps tracking locked onto the active arm unless the other arm wins clearly
      const hysteresisBonus = prev && Math.abs(time - prev.lastSeenTime) < 0.55 && prev.gripMode === candidateGripMode ? 0.35 : 0;

      const score = vis * 0.45 + extensionRatio * 0.75 + heightScore * 0.85 + (twoHanded ? 0.55 : 0) + hysteresisBonus;
      if (score > bestArmScore) {
        bestArmScore = score;
        const gripX = twoHanded ? (lWrist.x + rWrist.x) * 0.5 : (ix ? wr.x * 0.6 + ix.x * 0.4 : wr.x);
        const gripY = twoHanded ? (lWrist.y + rWrist.y) * 0.5 : (ix ? wr.y * 0.6 + ix.y * 0.4 : wr.y);
        const [dirX, dirY] = isFrontAim
          ? [0, -0.08]
          : normalizeVec(
              twoHanded ? gripX - (lShoulder.x + rShoulder.x) * 0.5 : foreVectorX,
              twoHanded ? gripY - (lShoulder.y + rShoulder.y) * 0.5 : foreVectorY,
            );
        bestCandidate = {
          gripX,
          gripY,
          dirX,
          dirY,
          gripMode: candidateGripMode,
          isFrontAim,
          poseConfidence: Math.min(1, vis * 0.6 + extensionRatio * 0.4),
        };
      }
    };

    evaluateArm('right', rShoulder, rElbow, rWrist, rIndex);
    evaluateArm('left', lShoulder, lElbow, lWrist, lIndex);
  }

  const chosen = bestCandidate as ArmCandidate | null;
  if (!chosen) {
    if (prev && Math.abs(time - prev.lastSeenTime) < 0.55) {
      return { ...prev, confidence: Math.max(0.2, prev.confidence * 0.94) };
    }
    state.track = null;
    return null;
  }

  let tipNormX: number;
  let tipNormY: number;
  let dirX = chosen.dirX;
  let dirY = chosen.dirY;
  let barrelLenNorm = 0.095;
  let confidence = chosen.poseConfidence * 0.72;

  if (chosen.isFrontAim) {
    tipNormX = chosen.gripX;
    tipNormY = chosen.gripY - 0.02;
    confidence = Math.min(1, chosen.poseConfidence * 0.92);
  } else {
    const scanned = state.scanCtx
      ? scanBarrelTipFromFrame(
          state.scanCtx,
          video,
          chosen.gripX,
          chosen.gripY,
          dirX,
          dirY,
          settings.detectionSensitivity,
        )
      : null;

    const isLongGun =
      settings.weaponSelection === 'shotgun' ||
      settings.weaponSelection === 'sniper' ||
      settings.weaponSelection === 'sniper50' ||
      settings.weaponSelection === 'ak47' ||
      settings.weaponSelection === 'ar15' ||
      settings.weaponSelection === 'assaultRifle';
    const twoHandBonus = chosen.gripMode === 'twoHanded' ? (isLongGun ? 0.055 : 0.032) : 0;

    if (scanned) {
      // Blend scanned vector with forearm vector so stray dark edges can't yank the aim angle
      const armAng = Math.atan2(dirY, dirX);
      const scanAng = Math.atan2(scanned.dirY, scanned.dirX);
      const angDelta = wrapAngleDelta(scanAng - armAng);
      const clampedAng = armAng + Math.max(-0.24, Math.min(0.24, angDelta * 0.65));
      dirX = Math.cos(clampedAng);
      dirY = Math.sin(clampedAng);

      // Stabilize barrel length relative to previous frame when locked
      const rawLen = scanned.barrelLenNorm + twoHandBonus;
      barrelLenNorm = prev && Math.abs(time - prev.lastSeenTime) < 0.45
        ? prev.barrelLengthNorm * 0.65 + rawLen * 0.35
        : rawLen;
      const tipDist = Math.min(0.28, barrelLenNorm + 0.012);
      tipNormX = Math.max(0.02, Math.min(0.98, chosen.gripX + dirX * tipDist));
      tipNormY = Math.max(0.02, Math.min(0.98, chosen.gripY + dirY * tipDist));
      confidence = Math.min(1, chosen.poseConfidence * 0.45 + scanned.barrelConf * 0.62);
    } else {
      const defaultReach = (
        settings.weaponSelection === 'shotgun' || settings.weaponSelection === 'sniper' || settings.weaponSelection === 'sniper50'
          ? 0.17
          : settings.weaponSelection === 'ak47' || settings.weaponSelection === 'ar15' || settings.weaponSelection === 'assaultRifle'
            ? 0.14
            : 0.09
      ) + twoHandBonus;
      barrelLenNorm = prev && Math.abs(time - prev.lastSeenTime) < 0.45
        ? prev.barrelLengthNorm * 0.8 + defaultReach * 0.2
        : defaultReach;
      tipNormX = Math.max(0.02, Math.min(0.98, chosen.gripX + dirX * barrelLenNorm));
      tipNormY = Math.max(0.02, Math.min(0.98, chosen.gripY + dirY * barrelLenNorm));
    }
  }

  const rawTipX = tipNormX * w;
  const rawTipY = tipNormY * h;
  const rawGripX = chosen.gripX * w;
  const rawGripY = chosen.gripY * h;
  const rawAngle = Math.atan2(dirY, dirX);

  const rawEjectX = chosen.isFrontAim ? rawGripX + w * 0.018 : rawTipX * 0.45 + rawGripX * 0.55;
  const rawEjectY = chosen.isFrontAim ? rawGripY - h * 0.01 : rawTipY * 0.45 + rawGripY * 0.55;

  // Weapon classification hysteresis prevents rapid auto-switching between gun sizes
  let inferredWeapon: WeaponId = settings.weaponSelection === 'auto'
    ? classifyWeaponFromBarrelLength(barrelLenNorm, chosen.isFrontAim)
    : settings.weaponSelection;
  if (settings.weaponSelection === 'auto' && prev) {
    if (inferredWeapon === prev.inferredWeapon) {
      state.pendingWeaponClass = null;
      state.pendingWeaponFrames = 0;
    } else if (state.pendingWeaponClass === inferredWeapon) {
      state.pendingWeaponFrames += 1;
      if (state.pendingWeaponFrames < 12) {
        inferredWeapon = prev.inferredWeapon;
      } else {
        state.pendingWeaponClass = null;
        state.pendingWeaponFrames = 0;
      }
    } else {
      state.pendingWeaponClass = inferredWeapon;
      state.pendingWeaponFrames = 1;
      inferredWeapon = prev.inferredWeapon;
    }
  }

  // Outlier-rejected velocity-damped smoothing + max angular turn rate cap (~16°/frame)
  let smoothTipX = rawTipX;
  let smoothTipY = rawTipY;
  let smoothGripX = rawGripX;
  let smoothGripY = rawGripY;
  let smoothEjectX = rawEjectX;
  let smoothEjectY = rawEjectY;
  let smoothAngle = rawAngle;

  if (prev && Math.abs(time - prev.lastSeenTime) < 0.45) {
    const moveDist = Math.hypot(rawTipX - prev.tipX, rawTipY - prev.tipY);
    const maxStepPx = Math.max(24, w * 0.075);
    const clampedTipX = moveDist > maxStepPx ? prev.tipX + ((rawTipX - prev.tipX) / moveDist) * maxStepPx : rawTipX;
    const clampedTipY = moveDist > maxStepPx ? prev.tipY + ((rawTipY - prev.tipY) / moveDist) * maxStepPx : rawTipY;

    // Lower alpha for giant sudden jumps (likely outliers/glitches), moderate alpha for steady motion
    const alpha = moveDist > w * 0.09 ? 0.22 : moveDist > w * 0.025 ? 0.36 : 0.24;
    smoothTipX = prev.tipX + (clampedTipX - prev.tipX) * alpha;
    smoothTipY = prev.tipY + (clampedTipY - prev.tipY) * alpha;
    smoothGripX = prev.gripX + (rawGripX - prev.gripX) * 0.32;
    smoothGripY = prev.gripY + (rawGripY - prev.gripY) * 0.32;
    smoothEjectX = prev.ejectX + (rawEjectX - prev.ejectX) * 0.3;
    smoothEjectY = prev.ejectY + (rawEjectY - prev.ejectY) * 0.3;

    const deltaAng = wrapAngleDelta(rawAngle - prev.angle);
    const maxAngStep = 0.28;
    const stepAng = Math.max(-maxAngStep, Math.min(maxAngStep, deltaAng * 0.32));
    smoothAngle = prev.angle + stepAng;
  }

  const smoothDirX = Math.cos(smoothAngle);
  const smoothDirY = Math.sin(smoothAngle);

  const nextTrack: DetectedWeaponTrack = {
    detected: true,
    confidence,
    tipX: smoothTipX,
    tipY: smoothTipY,
    gripX: smoothGripX,
    gripY: smoothGripY,
    ejectX: smoothEjectX,
    ejectY: smoothEjectY,
    dirX: smoothDirX,
    dirY: smoothDirY,
    angle: Number.isFinite(smoothAngle) ? smoothAngle : 0,
    isFrontAim: chosen.isFrontAim,
    barrelLengthNorm: barrelLenNorm,
    inferredWeapon,
    gripMode: chosen.gripMode,
    lastSeenTime: time,
  };
  state.track = nextTrack;
  return nextTrack;
}

function spawnShellCasingsBatch(
  state: AutoWeaponRuntimeState,
  track: DetectedWeaponTrack,
  weapon: WeaponId,
  time: number,
  settings: AutoWeaponSettings,
  count: number,
  seedBase: number,
): void {
  const caliber = resolveConcreteShellCaliber(weapon, settings.shellCasingType);
  const casingScale = settings.shellCasingScale ?? 1.25;
  const force = settings.shellEjectForce ?? 1.0;
  const allowBounce = settings.shellBounce !== false;
  const facingLeft = track.dirX < -0.15;
  const ejectSign =
    settings.shellEjectSide === 'right'
      ? 1
      : settings.shellEjectSide === 'left'
        ? -1
        : track.isFrontAim
          ? (rnd(seedBase + 3) > 0.5 ? 1 : -1)
          : facingLeft
            ? 1
            : -1;

  for (let i = 0; i < count; i += 1) {
    const seed = seedBase + i * 37;
    state.nextId += 1;
    const spread = count > 1 ? (i / Math.max(1, count - 1) - 0.5) * 90 : 0;
    const backSpeed = (track.isFrontAim ? 105 + rnd(seed + 5) * 145 : 135 + rnd(seed + 5) * 185) * force;
    const upSpeed = (255 + rnd(seed + 7) * 175) * Math.sqrt(force);

    state.casings.push({
      id: state.nextId,
      x: track.ejectX + (rnd(seed + 2) - 0.5) * 5,
      y: track.ejectY + (rnd(seed + 4) - 0.5) * 4,
      vx: ejectSign * backSpeed + spread + (rnd(seed + 11) - 0.5) * 55,
      vy: -upSpeed - rnd(seed + 19) * 35,
      angle: rnd(seed + 13) * Math.PI * 2,
      spin: ejectSign * (13 + rnd(seed + 17) * 18),
      tumblePhase: rnd(seed + 23) * Math.PI * 2,
      tumbleSpeed: 10 + rnd(seed + 29) * 14,
      birthTime: time,
      life: 2.8,
      bounces: 0,
      weapon,
      caliber,
      scale: casingScale,
      allowBounce,
      seed,
      isFrontAim: track.isFrontAim,
    });
  }
  if (state.casings.length > 72) {
    state.casings.splice(0, state.casings.length - 72);
  }
}

function spawnWeaponShot(
  state: AutoWeaponRuntimeState,
  track: DetectedWeaponTrack,
  weapon: WeaponId,
  time: number,
  settings: AutoWeaponSettings,
  isPlaying: boolean,
): void {
  const seed = state.nextId * 97 + Math.round(time * 100);
  state.nextId += 1;

  state.shots.push({
    id: state.nextId,
    startTime: time,
    tipX: track.tipX,
    tipY: track.tipY,
    ejectX: track.ejectX,
    ejectY: track.ejectY,
    angle: track.angle,
    dirX: track.dirX,
    dirY: track.dirY,
    isFrontAim: track.isFrontAim,
    weapon,
    seed,
    soundPlayed: false,
  });

  if (state.shots.length > 18) state.shots.shift();

  if (settings.shellCasings && weapon !== 'sciFiLaser' && weapon !== 'sciFiPlasma' && weapon !== 'flintlock') {
    const count = Math.max(1, Math.min(4, Math.round(settings.shellCountPerShot ?? 1)));
    spawnShellCasingsBatch(state, track, weapon, time, settings, count, seed);
  }

  if (settings.smoke) {
    const profile = resolveWeaponFlashColors(weapon);
    const puffCount = Math.round(3 * profile.smokeBoost);
    for (let i = 0; i < puffCount; i += 1) {
      state.smokePuffs.push({
        x: track.tipX + track.dirX * (4 + i * 7),
        y: track.tipY + track.dirY * (4 + i * 7),
        vx: track.dirX * (28 + rnd(seed + i * 19) * 55) + (rnd(seed + i * 7) - 0.5) * 20,
        vy: track.dirY * (18 + rnd(seed + i * 23) * 35) - (32 + rnd(seed + i * 13) * 42),
        birthTime: time,
        life: 1.15 + rnd(seed + i * 29) * 0.65,
        radius: (10 + rnd(seed + i * 31) * 10) * Math.min(2.6, settings.muzzleScale),
        seed: seed + i * 41,
      });
    }
    if (state.smokePuffs.length > 64) {
      state.smokePuffs.splice(0, state.smokePuffs.length - 64);
    }
  }

  if (settings.recoilKick) {
    const kickPower = weapon === 'shotgun' ? 11 : weapon === 'sniper' || weapon === 'sniper50' ? 10 : weapon === 'minigun' ? 4.5 : 6.5;
    state.recoilOffsetX = -track.dirX * kickPower;
    state.recoilOffsetY = -track.dirY * kickPower - 2.5;
  }

  if (settings.soundEnabled && isPlaying) {
    try {
      playGunshot(weapon, seed, 'single');
    } catch {
      // Ignore audio autoplay restrictions
    }
  }
}

function drawRealisticShellCasing(
  ctx: CanvasRenderingContext2D,
  c: ActiveShellCasing,
  h: number,
): void {
  const resScale = Math.max(0.9, Math.min(1.8, h / 720));
  const frontBoost = c.isFrontAim ? 1.15 : 1.0;
  const userScale = c.scale * resScale * frontBoost;

  // Dimensions & visual style by caliber
  let baseLen = 11.5;
  let baseThick = 4.6;
  let hullColor: string | null = null;
  let isBottleneck = false;
  let hasRim = false;
  let metalTheme: 'brass' | 'nickel' | 'copper' = 'brass';

  switch (c.caliber) {
    case 'shotgunRed':
      baseLen = 18; baseThick = 7.4; hullColor = '#b91c1c'; hasRim = true; break;
    case 'shotgunGreen':
      baseLen = 18; baseThick = 7.4; hullColor = '#15803d'; hasRim = true; break;
    case 'shotgunBlack':
      baseLen = 18; baseThick = 7.4; hullColor = '#18181b'; hasRim = true; break;
    case '50bmg':
      baseLen = 28; baseThick = 7.2; isBottleneck = true; metalTheme = 'brass'; break;
    case '308':
      baseLen = 19; baseThick = 5.4; isBottleneck = true; metalTheme = 'brass'; break;
    case '762':
      baseLen = 16.5; baseThick = 5.2; isBottleneck = true; metalTheme = 'copper'; break;
    case '556':
      baseLen = 16; baseThick = 4.6; isBottleneck = true; metalTheme = 'brass'; break;
    case '357':
      baseLen = 14; baseThick = 4.8; hasRim = true; metalTheme = 'nickel'; break;
    case '45acp':
      baseLen = 12; baseThick = 5.4; metalTheme = 'brass'; break;
    case '9mm':
    default:
      baseLen = 10.8; baseThick = 4.6; metalTheme = 'brass'; break;
  }

  const len = baseLen * userScale;
  const thick = baseThick * userScale;
  // Subtle 3D tumbling foreshortening so casings feel physically volumetric in air
  const tumble = Math.max(0.42, 0.72 + Math.cos(c.tumblePhase) * 0.28);
  const drawLen = len * tumble;

  // Motion blur smear when ejected at high velocity
  const speed = Math.hypot(c.vx, c.vy);
  if (speed > 260) {
    ctx.fillStyle = hullColor
      ? (c.caliber === 'shotgunRed' ? 'rgba(220, 38, 38, 0.24)' : c.caliber === 'shotgunGreen' ? 'rgba(34, 197, 94, 0.22)' : 'rgba(113, 113, 122, 0.26)')
      : 'rgba(251, 191, 36, 0.26)';
    ctx.fillRect(-drawLen * 1.05, -thick * 0.42, drawLen * 2.1, thick * 0.84);
  }

  if (hullColor) {
    // Ribbed 12ga shotgun hull (red/green/black) + brass head & rim
    const hullW = drawLen * 0.68;
    const brassW = drawLen * 0.32;
    const hg = ctx.createLinearGradient(0, -thick * 0.5, 0, thick * 0.5);
    hg.addColorStop(0, c.caliber === 'shotgunRed' ? '#ef4444' : c.caliber === 'shotgunGreen' ? '#22c55e' : '#52525b');
    hg.addColorStop(0.5, hullColor);
    hg.addColorStop(1, c.caliber === 'shotgunRed' ? '#450a0a' : c.caliber === 'shotgunGreen' ? '#052e16' : '#09090b');
    ctx.fillStyle = hg;
    ctx.fillRect(-drawLen * 0.5, -thick * 0.5, hullW, thick);

    // Subtle plastic hull ribs
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let r = 0; r < 3; r += 1) {
      ctx.fillRect(-drawLen * 0.46, -thick * 0.34 + r * thick * 0.28, hullW * 0.9, thick * 0.08);
    }

    // Brass base head
    const bg = ctx.createLinearGradient(0, -thick * 0.5, 0, thick * 0.5);
    bg.addColorStop(0, '#fef08a');
    bg.addColorStop(0.45, '#d97706');
    bg.addColorStop(1, '#78350f');
    ctx.fillStyle = bg;
    ctx.fillRect(-drawLen * 0.5 + hullW, -thick * 0.5, brassW, thick);

    // Extractor rim flange
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(drawLen * 0.46, -thick * 0.58, Math.max(1.5, drawLen * 0.07), thick * 1.16);

    // Open crimped mouth
    ctx.fillStyle = '#0c0a09';
    ctx.fillRect(-drawLen * 0.53, -thick * 0.38, Math.max(1.5, drawLen * 0.1), thick * 0.76);
  } else {
    // Metallic cartridge casing gradient (brass / nickel / copper-washed steel)
    const bg = ctx.createLinearGradient(0, -thick * 0.5, 0, thick * 0.5);
    if (metalTheme === 'nickel') {
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(0.35, '#cbd5e1');
      bg.addColorStop(0.75, '#475569');
      bg.addColorStop(1, '#e2e8f0');
    } else if (metalTheme === 'copper') {
      bg.addColorStop(0, '#fed7aa');
      bg.addColorStop(0.38, '#b45309');
      bg.addColorStop(0.78, '#451a03');
      bg.addColorStop(1, '#d97706');
    } else {
      bg.addColorStop(0, '#fef08a');
      bg.addColorStop(0.35, '#d97706');
      bg.addColorStop(0.75, '#78350f');
      bg.addColorStop(1, '#fbbf24');
    }
    ctx.fillStyle = bg;

    if (isBottleneck) {
      // Realistic rifle/sniper bottleneck profile (body -> shoulder -> narrow neck)
      const neckH = thick * 0.62;
      const bodyEnd = -drawLen * 0.08;
      const neckStart = -drawLen * 0.28;
      ctx.beginPath();
      ctx.moveTo(drawLen * 0.5, -thick * 0.5);
      ctx.lineTo(bodyEnd, -thick * 0.5);
      ctx.lineTo(neckStart, -neckH * 0.5);
      ctx.lineTo(-drawLen * 0.5, -neckH * 0.5);
      ctx.lineTo(-drawLen * 0.5, neckH * 0.5);
      ctx.lineTo(neckStart, neckH * 0.5);
      ctx.lineTo(bodyEnd, thick * 0.5);
      ctx.lineTo(drawLen * 0.5, thick * 0.5);
      ctx.closePath();
      ctx.fill();

      // Dark hollow neck mouth
      ctx.fillStyle = '#0c0a09';
      ctx.fillRect(-drawLen * 0.52, -neckH * 0.36, Math.max(1.2, drawLen * 0.09), neckH * 0.72);
    } else {
      ctx.fillRect(-drawLen * 0.5, -thick * 0.5, drawLen, thick);
      ctx.fillStyle = '#0c0a09';
      ctx.fillRect(-drawLen * 0.52, -thick * 0.36, Math.max(1.2, drawLen * 0.11), thick * 0.72);
    }

    // Extractor groove & rim
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.fillRect(drawLen * 0.36, -thick * 0.48, Math.max(1, drawLen * 0.06), thick * 0.96);
    if (hasRim) {
      ctx.fillStyle = metalTheme === 'nickel' ? '#f1f5f9' : '#fde68a';
      ctx.fillRect(drawLen * 0.44, -thick * 0.6, Math.max(1.4, drawLen * 0.08), thick * 1.2);
    }
  }

  // Rotating specular glint
  const glint = Math.abs(Math.cos(c.angle * 2 + c.tumblePhase));
  if (glint > 0.62) {
    ctx.fillStyle = `rgba(255, 255, 255, ${((glint - 0.62) * 2.2).toFixed(2)})`;
    ctx.fillRect(-drawLen * 0.25, -thick * 0.46, drawLen * 0.6, thick * 0.22);
  }
}

/**
 * Draws realistic directional inverse-square fire reflection onto the shooter's face/cheek,
 * chest/shoulder rim, and weapon-holding forearm/hand using MediaPipe pose landmarks.
 */
function drawFireFaceAndBodyRelighting(
  ctx: CanvasRenderingContext2D,
  poseLandmarks: ArmPosePoint[][],
  fx: number,
  fy: number,
  w: number,
  h: number,
  fade: number,
  intensity: number,
  muzzleScale: number,
  profile: WeaponFlashProfile,
): void {
  const power = Math.max(0, Math.min(2.0, intensity)) * fade;
  if (power <= 0.01) return;

  ctx.save();
  ctx.globalCompositeOperation = 'screen';

  // Local muzzle blast bounce sphere (compact, hot, inverse-square falloff)
  const localReach = Math.max(w, h) * 0.22 * Math.min(2.4, Math.max(0.7, muzzleScale * 0.72)) * profile.scale;
  const muzzleBounce = ctx.createRadialGradient(fx, fy, localReach * 0.04, fx, fy, localReach);
  muzzleBounce.addColorStop(0, `rgba(255, 246, 214, ${Math.min(0.85, power * 0.46).toFixed(3)})`);
  muzzleBounce.addColorStop(0.32, `rgba(${profile.spill}, ${Math.min(0.7, power * 0.28).toFixed(3)})`);
  muzzleBounce.addColorStop(1, `rgba(${profile.spill}, 0)`);
  ctx.fillStyle = muzzleBounce;
  ctx.beginPath();
  ctx.arc(fx, fy, localReach, 0, Math.PI * 2);
  ctx.fill();

  let litPose = false;
  const maxLightDist = Math.max(w, h) * 0.68;

  for (const body of poseLandmarks) {
    if (!body || body.length < 13) continue;
    const nose = body[0];
    const lEar = body[7];
    const rEar = body[8];
    const lShoulder = body[11];
    const rShoulder = body[12];
    const lWrist = body[15];
    const rWrist = body[16];

    // 1. Directional face/cheek reflection facing the muzzle flash
    if (nose && (nose.visibility ?? 0.5) > 0.2) {
      const nx = nose.x * w;
      const ny = nose.y * h;
      const d = Math.hypot(nx - fx, ny - fy);
      if (d < maxLightDist) {
        const falloff = Math.pow(1 - d / maxLightDist, 1.45);
        const span = lEar && rEar ? Math.max(24, Math.hypot((rEar.x - lEar.x) * w, (rEar.y - lEar.y) * h)) : Math.min(w, h) * 0.1;
        const [toFlashX, toFlashY] = normalizeVec(fx - nx, fy - ny);
        // Bias glow onto the cheek/side of the face oriented toward the muzzle fire!
        const cx = nx + toFlashX * span * 0.26;
        const cy = ny + toFlashY * span * 0.22;
        const faceR = span * 1.15;

        const fg = ctx.createRadialGradient(cx, cy, faceR * 0.06, nx, ny, faceR);
        fg.addColorStop(0, `rgba(255, 224, 165, ${Math.min(0.88, power * falloff * 0.72).toFixed(3)})`);
        fg.addColorStop(0.45, `rgba(${profile.spill}, ${Math.min(0.75, power * falloff * 0.42).toFixed(3)})`);
        fg.addColorStop(1, `rgba(${profile.spill}, 0)`);
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(nx, ny, faceR, 0, Math.PI * 2);
        ctx.fill();
        litPose = true;
      }
    }

    // 2. Shoulder & upper chest rim glow facing the fire
    if (lShoulder && rShoulder) {
      for (const sh of [lShoulder, rShoulder]) {
        if ((sh.visibility ?? 0.5) < 0.2) continue;
        const sx = sh.x * w;
        const sy = sh.y * h;
        const d = Math.hypot(sx - fx, sy - fy);
        if (d < maxLightDist * 0.9) {
          const falloff = Math.pow(1 - d / (maxLightDist * 0.9), 1.5);
          const [toFlashX, toFlashY] = normalizeVec(fx - sx, fy - sy);
          const r = Math.min(w, h) * 0.14;
          const sg = ctx.createRadialGradient(sx + toFlashX * r * 0.24, sy + toFlashY * r * 0.24, r * 0.05, sx, sy, r);
          sg.addColorStop(0, `rgba(${profile.spill}, ${Math.min(0.68, power * falloff * 0.45).toFixed(3)})`);
          sg.addColorStop(1, `rgba(${profile.spill}, 0)`);
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 3. Hot rim bounce onto weapon-holding hand/wrist
    for (const wr of [lWrist, rWrist]) {
      if (!wr || (wr.visibility ?? 0.5) < 0.2) continue;
      const wx = wr.x * w;
      const wy = wr.y * h;
      const d = Math.hypot(wx - fx, wy - fy);
      if (d < Math.max(w, h) * 0.36) {
        const falloff = Math.pow(1 - d / (Math.max(w, h) * 0.36), 1.3);
        const r = Math.min(w, h) * 0.095;
        const wg = ctx.createRadialGradient(wx, wy, r * 0.06, wx, wy, r);
        wg.addColorStop(0, `rgba(255, 240, 198, ${Math.min(0.85, power * falloff * 0.62).toFixed(3)})`);
        wg.addColorStop(0.55, `rgba(${profile.spill}, ${Math.min(0.6, power * falloff * 0.3).toFixed(3)})`);
        wg.addColorStop(1, `rgba(${profile.spill}, 0)`);
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.arc(wx, wy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Graceful directional fallback if no pose skeleton is visible on this frame
  if (!litPose) {
    const reach = Math.max(w, h) * 0.34 * Math.min(2.2, Math.max(0.75, muzzleScale * 0.72));
    const spill = ctx.createRadialGradient(fx, fy, reach * 0.04, fx, fy, reach);
    spill.addColorStop(0, `rgba(255, 232, 180, ${Math.min(0.65, power * 0.34).toFixed(3)})`);
    spill.addColorStop(0.45, `rgba(${profile.spill}, ${Math.min(0.48, power * 0.2).toFixed(3)})`);
    spill.addColorStop(1, `rgba(${profile.spill}, 0)`);
    ctx.fillStyle = spill;
    ctx.beginPath();
    ctx.arc(fx, fy, reach, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Full real-time auto-weapon render pipeline:
 * 1. Tracks moving weapon barrel & exact muzzle tip with strong stabilization.
 * 2. Fires automatically (single / burst / auto) or on manual trigger right on top of the weapon.
 * 3. Composites directional cinema muzzle flashes, compensator side-vents, pose-aware face/body
 *    fire reflection, lingering smoke & realistic 11-caliber tumbling shell casings.
 */
export function drawAutoWeaponOverlay(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  poseLandmarks: ArmPosePoint[][],
  w: number,
  h: number,
  time: number,
  settings: AutoWeaponSettings,
  state: AutoWeaponRuntimeState,
  isPlaying: boolean,
  isExporting = false,
): { recoilX: number; recoilY: number } {
  if (!isAutoWeaponActiveAtTime(settings, time)) {
    return { recoilX: 0, recoilY: 0 };
  }

  if (state.lastFrameTime >= 0 && (time < state.lastFrameTime - 0.12 || time - state.lastFrameTime > 1.2)) {
    state.shots = [];
    state.casings = [];
    state.smokePuffs = [];
    state.lastAutoShotTime = -999;
    state.burstShotsLeft = 0;
  }
  const dt = state.lastFrameTime >= 0 ? Math.max(0, Math.min(0.08, time - state.lastFrameTime)) : 1 / 60;
  state.lastFrameTime = time;

  state.recoilOffsetX *= Math.pow(0.06, dt);
  state.recoilOffsetY *= Math.pow(0.06, dt);

  const rawTracked = updateAutoWeaponTrack(state, video, poseLandmarks, w, h, time, settings);
  const offX = (settings.offsetX ?? 0) * w;
  const offY = (settings.offsetY ?? 0) * h;
  const rotOffsetRad = ((settings.rotationOffsetDeg ?? 0) * Math.PI) / 180;
  const weapon: WeaponId = rawTracked
    ? (settings.weaponSelection === 'auto' ? rawTracked.inferredWeapon : settings.weaponSelection)
    : (settings.weaponSelection === 'auto' ? 'pistol9mm' : settings.weaponSelection);

  const rotateVec = (vx: number, vy: number, rad: number): [number, number] => {
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    return [vx * c - vy * s, vx * s + vy * c];
  };

  const track: DetectedWeaponTrack | null = rawTracked
    ? (() => {
        const [rdx, rdy] = rotateVec(rawTracked.dirX, rawTracked.dirY, rotOffsetRad);
        const ejectDx = rawTracked.ejectX - rawTracked.tipX;
        const ejectDy = rawTracked.ejectY - rawTracked.tipY;
        const [redx, redy] = rotateVec(ejectDx, ejectDy, rotOffsetRad);
        return {
          ...rawTracked,
          tipX: rawTracked.tipX + offX,
          tipY: rawTracked.tipY + offY,
          gripX: rawTracked.gripX + offX,
          gripY: rawTracked.gripY + offY,
          ejectX: rawTracked.tipX + offX + redx,
          ejectY: rawTracked.tipY + offY + redy,
          dirX: rdx,
          dirY: rdy,
          angle: rawTracked.angle + rotOffsetRad,
        };
      })()
    : null;

  const baseFallbackX = w * 0.5;
  const baseFallbackY = h * 0.5;
  const fallbackDirX = Math.cos(rotOffsetRad);
  const fallbackDirY = Math.sin(rotOffsetRad);
  const activeTrack: DetectedWeaponTrack = track ?? {
    detected: false,
    confidence: 0,
    tipX: baseFallbackX + offX,
    tipY: baseFallbackY + offY,
    gripX: baseFallbackX + offX - fallbackDirX * Math.min(w, h) * 0.09,
    gripY: baseFallbackY + offY - fallbackDirY * Math.min(w, h) * 0.09,
    ejectX: baseFallbackX + offX - fallbackDirX * Math.min(w, h) * 0.05,
    ejectY: baseFallbackY + offY - fallbackDirY * Math.min(w, h) * 0.05,
    dirX: fallbackDirX,
    dirY: fallbackDirY,
    angle: rotOffsetRad,
    isFrontAim: false,
    barrelLengthNorm: 0.09,
    inferredWeapon: weapon,
    gripMode: 'right',
    lastSeenTime: time,
  };

  const anchorProfile = resolveWeaponFlashColors(weapon);
  state.lastRenderedAnchor = {
    x: activeTrack.tipX,
    y: activeTrack.tipY,
    radius: Math.max(28, Math.min(w, h) * 0.1 * settings.muzzleScale * anchorProfile.scale),
    angle: activeTrack.angle,
    detected: Boolean(track),
    baseTipX: rawTracked ? rawTracked.tipX : baseFallbackX,
    baseTipY: rawTracked ? rawTracked.tipY : baseFallbackY,
  };

  // Manual shell casing test / burst trigger
  if (state.manualEjectQueue > 0) {
    const count = state.manualEjectQueue;
    state.manualEjectQueue = 0;
    spawnShellCasingsBatch(state, activeTrack, weapon, time, settings, count, state.nextId * 71 + Math.round(time * 100));
  }

  // Manual fire immediately
  if (state.manualFireQueue > 0) {
    state.manualFireQueue -= 1;
    spawnWeaponShot(state, activeTrack, weapon, time, settings, true);
    state.lastAutoShotTime = time;
  } else if (track && isPlaying && settings.fireMode !== 'manual') {
    const interval = 60 / Math.max(60, settings.fireRateRpm);
    if (settings.fireMode === 'auto') {
      if (time - state.lastAutoShotTime >= interval) {
        spawnWeaponShot(state, activeTrack, weapon, time, settings, true);
        state.lastAutoShotTime = time;
      }
    } else if (settings.fireMode === 'burst') {
      if (state.burstShotsLeft > 0) {
        if (time - state.lastAutoShotTime >= Math.min(0.11, interval)) {
          spawnWeaponShot(state, activeTrack, weapon, time, settings, true);
          state.lastAutoShotTime = time;
          state.burstShotsLeft -= 1;
          if (state.burstShotsLeft === 0) state.burstCooldownUntil = time + 0.9;
        }
      } else if (time >= state.burstCooldownUntil) {
        state.burstShotsLeft = 3;
      }
    } else if (settings.fireMode === 'single') {
      if (time - state.lastAutoShotTime >= 1.25) {
        spawnWeaponShot(state, activeTrack, weapon, time, settings, true);
        state.lastAutoShotTime = time;
      }
    }
  }

  state.shots = state.shots.filter((s) => time - s.startTime >= 0 && time - s.startTime <= 0.22);
  state.casings = state.casings.filter((c) => time - c.birthTime >= 0 && time - c.birthTime <= c.life);
  state.smokePuffs = state.smokePuffs.filter((p) => time - p.birthTime >= 0 && time - p.birthTime <= p.life);

  // 1. Render lingering hot barrel smoke behind muzzle flash
  if (settings.smoke && state.smokePuffs.length > 0) {
    ctx.save();
    for (const p of state.smokePuffs) {
      const age = time - p.birthTime;
      const t = age / p.life;
      const px = p.x + p.vx * age * (1 - t * 0.42) + Math.sin(age * 4 + p.seed) * 6;
      const py = p.y + p.vy * age;
      const r = p.radius * (1 + t * 2.5);
      const alpha = (1 - t) * (1 - t) * 0.24;
      if (alpha <= 0.005) continue;
      const grad = ctx.createRadialGradient(px, py, 0, px, py, r);
      grad.addColorStop(0, `rgba(218, 212, 204, ${alpha.toFixed(3)})`);
      grad.addColorStop(0.5, `rgba(148, 142, 136, ${(alpha * 0.55).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(60, 58, 56, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Render active shots (pose-aware face/fire relighting, tracers, directional plasma muzzle flash & sparks)
  for (const shot of state.shots) {
    const elapsed = time - shot.startTime;
    const life = 0.2;
    const fade = Math.max(0, 1 - elapsed / life);
    const snapFade = Math.pow(fade, 1.35);
    const profile = resolveWeaponFlashColors(shot.weapon);
    const fx = track ? track.tipX : shot.tipX;
    const fy = track ? track.tipY : shot.tipY;
    const ang = track ? track.angle : shot.angle;
    const dx = track ? track.dirX : shot.dirX;
    const dy = track ? track.dirY : shot.dirY;
    const front = track ? track.isFrontAim : shot.isFrontAim;

    // 2a. Directional fire reflection on face/cheek, shoulders & weapon hand
    if (settings.relighting) {
      drawFireFaceAndBodyRelighting(
        ctx,
        poseLandmarks,
        fx,
        fy,
        w,
        h,
        snapFade,
        settings.relightingIntensity ?? 1.25,
        settings.muzzleScale,
        profile,
      );
    }

    // 2b. Fast glowing tracer streak flying out of barrel
    if (settings.tracers && !front && elapsed < 0.14) {
      const tProg = elapsed / 0.14;
      const headDist = w * 0.1 + tProg * w * 0.92;
      const tailDist = Math.max(0, headDist - w * 0.2);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(255, 232, 163, ${(fade * 0.85).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.5, 2.8 * Math.min(2.2, settings.muzzleScale));
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(fx + dx * tailDist, fy + dy * tailDist);
      ctx.lineTo(fx + dx * headDist, fy + dy * headDist);
      ctx.stroke();
      ctx.restore();
    }

    // 2c. Crisp multi-layer directional cinema muzzle flash anchored inside barrel crown
    const plateId = selectRealMuzzlePlateId(shot.weapon, front);
    const plate = getRealVfxPlate(plateId);
    const flashStyle: MuzzleFlashStyle = settings.muzzleFlashStyle ?? 'intense';
    const power = Math.max(0.5, Math.min(2.5, settings.muzzlePower ?? 1.35));
    const isPlasma = flashStyle === 'plasma';
    const midColor = isPlasma ? '#67e8f9' : profile.mid;
    const spillRgb = isPlasma ? '34, 211, 238' : profile.spill;
    const styleScale =
      flashStyle === 'dragon' ? 1.28
        : flashStyle === 'intense' ? 1.15
          : flashStyle === 'starburst' ? 1.1
            : flashStyle === 'dualVent' ? 1.08
              : flashStyle === 'plasma' ? 1.12
                : 1.0;
    const sizeBase =
      Math.min(w, h) *
      0.26 *
      settings.muzzleScale *
      profile.scale *
      styleScale *
      (0.88 + power * 0.16) *
      (0.94 + Math.cos(elapsed * 26) * 0.06);

    ctx.save();
    ctx.translate(fx, fy);
    if (!front) ctx.rotate(ang);

    // Expanding supersonic shockwave heat ring on peak frames
    if (elapsed < 0.11 && power >= 0.8) {
      const shockT = elapsed / 0.11;
      const shockR = sizeBase * (0.28 + shockT * 0.82);
      ctx.globalCompositeOperation = 'screen';
      ctx.strokeStyle = `rgba(${spillRgb}, ${((1 - shockT) * 0.34 * Math.min(1.4, power)).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.5, (1 - shockT) * 9 * Math.min(1.6, settings.muzzleScale));
      ctx.beginPath();
      ctx.ellipse(front ? 0 : sizeBase * 0.12, 0, shockR * (front ? 1 : 0.42), shockR, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (plate && !isPlasma) {
      ctx.globalCompositeOperation = 'screen';
      const drawW = front ? sizeBase * 1.18 : sizeBase * 1.62;
      const drawH = front ? sizeBase * 1.18 : sizeBase * 0.96;
      ctx.globalAlpha = Math.min(1, snapFade * (1.1 + power * 0.25));
      ctx.drawImage(plate, front ? -drawW * 0.5 : -drawW * 0.1, -drawH * 0.5, drawW, drawH);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(1, snapFade * (0.72 + power * 0.22));
      ctx.drawImage(plate, front ? -drawW * 0.36 : -drawW * 0.06, -drawH * 0.32, drawW * 0.72, drawH * 0.64);
    }

    // Directional supersonic plasma flame cone + style-specific tongues & compensator side-vents
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.min(1, snapFade * (0.95 + power * 0.22));
    if (front || flashStyle === 'starburst') {
      const spikes = flashStyle === 'starburst' ? 10 : 8;
      for (let i = 0; i < spikes; i += 1) {
        const a = (i / spikes) * Math.PI * 2 + (shot.seed % 10) * 0.22;
        const l = sizeBase * (0.44 + rnd(shot.seed + i * 13) * 0.42) * (front ? 1 : (Math.cos(a) > 0.25 ? 1.38 : 0.78));
        const cone = ctx.createLinearGradient(0, 0, Math.cos(a) * l, Math.sin(a) * l);
        cone.addColorStop(0, '#ffffff');
        cone.addColorStop(0.32, midColor);
        cone.addColorStop(1, `rgba(${spillRgb}, 0)`);
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a - 0.16) * l * 0.42, Math.sin(a - 0.16) * l * 0.42);
        ctx.lineTo(Math.cos(a) * l, Math.sin(a) * l);
        ctx.lineTo(Math.cos(a + 0.16) * l * 0.42, Math.sin(a + 0.16) * l * 0.42);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      const dragonBoost = flashStyle === 'dragon' ? 1.48 : flashStyle === 'intense' ? 1.18 : 1.0;
      const jetLen = sizeBase * 0.9 * profile.lengthMult * dragonBoost;
      const jetSpread = sizeBase * (flashStyle === 'dragon' ? 0.28 : flashStyle === 'intense' ? 0.24 : 0.19);
      const mainJet = ctx.createLinearGradient(0, 0, jetLen, 0);
      mainJet.addColorStop(0, '#ffffff');
      mainJet.addColorStop(0.24, midColor);
      mainJet.addColorStop(0.65, `rgba(${spillRgb}, 0.82)`);
      mainJet.addColorStop(1, `rgba(${spillRgb}, 0)`);
      ctx.fillStyle = mainJet;
      ctx.beginPath();
      ctx.moveTo(-sizeBase * 0.04, -sizeBase * 0.04);
      ctx.quadraticCurveTo(jetLen * 0.36, -jetSpread, jetLen, 0);
      ctx.quadraticCurveTo(jetLen * 0.36, jetSpread, -sizeBase * 0.04, sizeBase * 0.04);
      ctx.closePath();
      ctx.fill();

      // Secondary fiery tongues for intense / dragon / plasma
      if (flashStyle === 'intense' || flashStyle === 'dragon' || flashStyle === 'plasma') {
        const tongueCount = flashStyle === 'dragon' ? 5 : 3;
        for (let t = 0; t < tongueCount; t += 1) {
          const offsetAng = (t - (tongueCount - 1) / 2) * (flashStyle === 'dragon' ? 0.23 : 0.19);
          const tLen = jetLen * (0.52 + rnd(shot.seed + t * 23) * 0.34);
          ctx.save();
          ctx.rotate(offsetAng);
          const tg = ctx.createLinearGradient(0, 0, tLen, 0);
          tg.addColorStop(0, '#ffffff');
          tg.addColorStop(0.35, midColor);
          tg.addColorStop(1, `rgba(${spillRgb}, 0)`);
          ctx.fillStyle = tg;
          ctx.beginPath();
          ctx.moveTo(0, -sizeBase * 0.02);
          ctx.quadraticCurveTo(tLen * 0.4, -sizeBase * 0.09, tLen, 0);
          ctx.quadraticCurveTo(tLen * 0.4, sizeBase * 0.09, 0, sizeBase * 0.02);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      // Side compensator vents for rifles/snipers/minigun or when dualVent/intense selected
      if (profile.sideVents || flashStyle === 'dualVent' || flashStyle === 'intense' || flashStyle === 'dragon') {
        const ventMult = flashStyle === 'dualVent' ? 1.55 : flashStyle === 'dragon' ? 1.3 : 1.05;
        for (const side of [-1, 1]) {
          const ventLen = sizeBase * 0.5 * ventMult;
          const ventGrad = ctx.createLinearGradient(0, 0, ventLen * 0.28, side * ventLen);
          ventGrad.addColorStop(0, '#ffffff');
          ventGrad.addColorStop(0.35, midColor);
          ventGrad.addColorStop(1, `rgba(${spillRgb}, 0)`);
          ctx.fillStyle = ventGrad;
          ctx.beginPath();
          ctx.moveTo(sizeBase * 0.02, 0);
          ctx.lineTo(sizeBase * 0.14, side * ventLen * 0.55);
          ctx.lineTo(sizeBase * 0.08, side * ventLen);
          ctx.lineTo(-sizeBase * 0.05, side * ventLen * 0.45);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // Incandescent white-hot core right at barrel crown
    const coreR = sizeBase * (0.16 + (power - 0.5) * 0.05);
    const coreG = ctx.createRadialGradient(front ? 0 : coreR * 0.28, 0, 0, front ? 0 : coreR * 0.28, 0, coreR * 1.55);
    coreG.addColorStop(0, '#ffffff');
    coreG.addColorStop(0.42, midColor);
    coreG.addColorStop(1, `rgba(${spillRgb}, 0)`);
    ctx.fillStyle = coreG;
    ctx.beginPath();
    ctx.arc(front ? 0 : coreR * 0.28, 0, coreR * 1.55, 0, Math.PI * 2);
    ctx.fill();

    // 2d. Hot shooting gunpowder sparks (more sparks with higher muzzlePower)
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    const sparkCount = Math.min(26, Math.round(14 * (0.75 + power * 0.45)));
    for (let i = 0; i < sparkCount; i += 1) {
      const spAngle = front ? rnd(shot.seed + i * 7) * Math.PI * 2 : (rnd(shot.seed + i * 11) - 0.5) * 0.92;
      const speed = (180 + rnd(shot.seed + i * 13) * 480) * Math.min(2.5, settings.muzzleScale);
      const sx1 = Math.cos(spAngle) * speed * elapsed;
      const sy1 = Math.sin(spAngle) * speed * elapsed;
      const sx0 = sx1 - Math.cos(spAngle) * (14 + rnd(shot.seed + i * 17) * 12);
      const sy0 = sy1 - Math.sin(spAngle) * (14 + rnd(shot.seed + i * 17) * 12);
      ctx.strokeStyle = isPlasma
        ? `rgba(103, 232, 249, ${(fade * 0.95).toFixed(3)})`
        : `rgba(255, ${185 + Math.round(rnd(shot.seed + i) * 65)}, 95, ${(fade * 0.94).toFixed(3)})`;
      ctx.lineWidth = 1.6 + (power > 1.5 ? 0.5 : 0);
      ctx.beginPath();
      ctx.moveTo(sx0, sy0);
      ctx.lineTo(sx1, sy1);
      ctx.stroke();
    }
    ctx.restore();

    // 2e. Subtle bright flash puff right at the receiver ejection port
    if (settings.shellCasings && elapsed < 0.08) {
      const ex = track ? track.ejectX : shot.ejectX;
      const ey = track ? track.ejectY : shot.ejectY;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const eg = ctx.createRadialGradient(ex, ey, 1, ex, ey, 15 * Math.min(2.2, settings.muzzleScale));
      eg.addColorStop(0, `rgba(255, 240, 180, ${((1 - elapsed / 0.08) * 0.85).toFixed(3)})`);
      eg.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(ex, ey, 15 * Math.min(2.2, settings.muzzleScale), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 3. Render realistic tumbling shell casings of all calibers with gravity, air drag & floor bounce
  if (settings.shellCasings && state.casings.length > 0) {
    const gravity = h * 2.05;
    const floorY = h - Math.max(8, h * 0.02);
    for (const c of state.casings) {
      if (isPlaying || dt > 0) {
        c.vy += gravity * dt;
        c.vx *= Math.pow(0.86, dt);
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.angle += c.spin * dt;
        c.tumblePhase += c.tumbleSpeed * dt;
        if (c.allowBounce && c.y >= floorY && c.vy > 0) {
          c.y = floorY;
          c.vy = -c.vy * Math.max(0.12, 0.44 - c.bounces * 0.1);
          c.vx *= 0.66;
          c.spin *= 0.6;
          c.tumbleSpeed *= 0.65;
          c.bounces += 1;
        }
      }
      const age = time - c.birthTime;
      const fadeOut = age > c.life - 0.55 ? Math.max(0, (c.life - age) / 0.55) : 1;
      ctx.save();
      ctx.globalAlpha = fadeOut;
      ctx.translate(c.x, c.y);
      ctx.rotate(c.angle);
      drawRealisticShellCasing(ctx, c, h);
      ctx.restore();
    }
  }

  // 4. Optional clean tracking lock reticle on detected muzzle tip & ejection port (PREVIEW ONLY — never exported!)
  if (!isExporting && settings.showLockReticle && track) {
    ctx.save();
    const r = Math.max(10, Math.min(w, h) * 0.018);
    ctx.strokeStyle = track.confidence > 0.55 ? 'rgba(34, 211, 238, 0.9)' : 'rgba(251, 191, 36, 0.85)';
    ctx.lineWidth = 1.6;
    if (!track.isFrontAim) {
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(track.gripX, track.gripY);
      ctx.lineTo(track.tipX, track.tipY);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.beginPath();
    ctx.arc(track.tipX, track.tipY, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(track.tipX - r * 1.45, track.tipY);
    ctx.lineTo(track.tipX - r * 0.5, track.tipY);
    ctx.moveTo(track.tipX + r * 0.5, track.tipY);
    ctx.lineTo(track.tipX + r * 1.45, track.tipY);
    ctx.moveTo(track.tipX, track.tipY - r * 1.45);
    ctx.lineTo(track.tipX, track.tipY - r * 0.5);
    ctx.moveTo(track.tipX, track.tipY + r * 0.5);
    ctx.lineTo(track.tipX, track.tipY + r * 1.45);
    ctx.stroke();
    ctx.fillStyle = 'rgba(251, 191, 36, 0.95)';
    ctx.beginPath();
    ctx.arc(track.ejectX, track.ejectY, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = 'bold 10px monospace';
    ctx.fillStyle = 'rgba(34, 211, 238, 0.95)';
    ctx.fillText(`LOCK ${Math.round(track.confidence * 100)}% · ${weapon.toUpperCase()}`, track.tipX + r + 5, track.tipY - 4);
    ctx.restore();
  }

  return { recoilX: state.recoilOffsetX, recoilY: state.recoilOffsetY };
}
