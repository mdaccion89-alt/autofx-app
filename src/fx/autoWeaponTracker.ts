import { getRealVfxPlate, type RealVfxPlateId } from './realVfxAssets';
import { playGunshot, type WeaponId } from './sound';
import { DEFAULT_TIMED_EFFECT_DURATION, isTimedEffectActiveAtTime } from './effectTiming';
import type { ArmPosePoint } from './vfx';

export type AutoWeaponFireMode = 'auto' | 'burst' | 'single' | 'manual';
export type AutoWeaponSelection = 'auto' | WeaponId;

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
  /** Muzzle flash visual scale (0.5..2.2). */
  muzzleScale: number;
  /** Enable real physics tumbling brass/shotgun shell casings. */
  shellCasings: boolean;
  /** Enable directional orange/white muzzle light illuminating hands/face/chest. */
  relighting: boolean;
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

export const DEFAULT_AUTO_WEAPON: AutoWeaponSettings = {
  enabled: false,
  startTime: 0,
  duration: DEFAULT_TIMED_EFFECT_DURATION,
  weaponSelection: 'auto',
  fireMode: 'auto',
  fireRateRpm: 360,
  muzzleScale: 1.15,
  shellCasings: true,
  relighting: true,
  smoke: true,
  tracers: true,
  soundEnabled: true,
  recoilKick: true,
  showLockReticle: true,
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
  return {
    ...DEFAULT_AUTO_WEAPON,
    ...partial,
    ...(normalizedClips ? { clips: normalizedClips } : {}),
    fireRateRpm: Math.max(60, Math.min(900, Number(partial.fireRateRpm ?? DEFAULT_AUTO_WEAPON.fireRateRpm) || 360)),
    muzzleScale: Math.max(0.35, Math.min(3.5, Number(partial.muzzleScale ?? DEFAULT_AUTO_WEAPON.muzzleScale) || 1.15)),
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

interface ActiveShellCasing {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  birthTime: number;
  life: number;
  bounces: number;
  weapon: WeaponId;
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
  shots: ActiveShotEvent[];
  casings: ActiveShellCasing[];
  smokePuffs: ActiveSmokePuff[];
  lastAutoShotTime: number;
  lastFrameTime: number;
  nextId: number;
  burstShotsLeft: number;
  burstCooldownUntil: number;
  manualFireQueue: number;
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
    shots: [],
    casings: [],
    smokePuffs: [],
    lastAutoShotTime: -999,
    lastFrameTime: -1,
    nextId: 1,
    burstShotsLeft: 0,
    burstCooldownUntil: 0,
    manualFireQueue: 0,
    recoilOffsetX: 0,
    recoilOffsetY: 0,
    lastRenderedAnchor: null,
  };
}

export function queueManualWeaponFire(state: AutoWeaponRuntimeState, shots = 1): void {
  state.manualFireQueue = Math.min(6, state.manualFireQueue + Math.max(1, shots));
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

function classifyWeaponFromBarrelLength(normLen: number, isFrontAim: boolean): WeaponId {
  if (isFrontAim) return 'pistol9mm';
  if (normLen < 0.115) return 'pistol9mm';
  if (normLen < 0.155) return 'smg';
  if (normLen < 0.215) return 'assaultRifle';
  if (normLen < 0.265) return 'shotgun';
  return 'sniper';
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

function resolveWeaponFlashColors(weapon: WeaponId): { core: string; spill: string; smokeBoost: number; scale: number } {
  if (weapon === 'sciFiLaser' || weapon === 'sciFiPlasma') {
    return { core: '#67e8f9', spill: '34, 211, 238', smokeBoost: 0.45, scale: 1.0 };
  }
  if (weapon === 'silenced') {
    return { core: '#fef08a', spill: '251, 191, 36', smokeBoost: 0.7, scale: 0.56 };
  }
  if (weapon === 'shotgun') {
    return { core: '#fff7ed', spill: '249, 115, 22', smokeBoost: 1.65, scale: 1.48 };
  }
  if (weapon === 'sniper' || weapon === 'sniper50') {
    return { core: '#fffbeb', spill: '251, 146, 60', smokeBoost: 1.5, scale: 1.42 };
  }
  if (weapon === 'minigun') {
    return { core: '#fffbeb', spill: '249, 115, 22', smokeBoost: 1.35, scale: 1.32 };
  }
  if (weapon === 'ak47' || weapon === 'ar15' || weapon === 'assaultRifle') {
    return { core: '#fef3c7', spill: '251, 146, 60', smokeBoost: 1.15, scale: 1.18 };
  }
  return { core: '#fef9c3', spill: '251, 146, 60', smokeBoost: 0.9, scale: 1.0 };
}

/**
 * Tiny 192×108 offline computer-vision scanner:
 * Marches rays forward from the shooter's extended grip anchor along the forearm vector
 * to locate the dark/metallic gun barrel pixels and refine the EXACT muzzle tip & angle.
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

  // Cover-fit video into tiny 192×108 canvas (takes <0.25ms on GPU!)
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
  const maxReach = 0.27;
  const stepSize = 0.008;
  const darkThreshold = 0.34 + sensitivity * 0.14; // dark/metallic polymer & steel barrels
  const perpOffset = 0.032;

  let bestScore = -1;
  let bestAngle = baseAngle;
  let bestLen = 0.065;

  // Scan 9 narrow rays within ±28° around the arm vector
  for (let rayIdx = -4; rayIdx <= 4; rayIdx += 1) {
    const angle = baseAngle + rayIdx * 0.12;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const px = -dy;
    const py = dx;

    let consecutiveMiss = 0;
    let lastBarrelDist = 0;
    let rayScore = 0;

    for (let d = 0.016; d <= maxReach; d += stepSize) {
      const cx = gripNormX + dx * d;
      const cy = gripNormY + dy * d;
      const center = sampleLumaSat(cx, cy);
      if (!center) break;
      const above = sampleLumaSat(cx + px * perpOffset, cy + py * perpOffset);
      const below = sampleLumaSat(cx - px * perpOffset, cy - py * perpOffset);

      const bgLuma = ((above?.[0] ?? 0.5) + (below?.[0] ?? 0.5)) * 0.5;
      const contrast = bgLuma - center[0]; // barrel tends to be darker than surrounding air/background
      const isDarkLowSat = center[0] < darkThreshold && center[1] < 0.42;
      const isStrongSilhouette = contrast > 0.14 - sensitivity * 0.05 && center[1] < 0.48;

      if (isDarkLowSat || isStrongSilhouette) {
        const hitStrength = (isStrongSilhouette ? 1.4 : 0.9) + Math.max(0, contrast) * 2.2 + (1 - center[1]) * 0.4;
        rayScore += hitStrength;
        lastBarrelDist = d;
        consecutiveMiss = 0;
      } else {
        consecutiveMiss += 1;
        if (consecutiveMiss >= 3 && lastBarrelDist > 0.03) break;
      }
    }

    // Gentle bias toward staying aligned with the arm direction
    const angleBias = 1 - Math.abs(rayIdx) * 0.045;
    const weighted = rayScore * angleBias;
    if (weighted > bestScore && lastBarrelDist >= 0.032) {
      bestScore = weighted;
      bestAngle = angle;
      bestLen = lastBarrelDist;
    }
  }

  if (bestScore < 2.2) return null;

  const dx = Math.cos(bestAngle);
  const dy = Math.sin(bestAngle);
  // Nudge muzzle tip slightly past the last dark pixel so flash sits cleanly at the barrel crown
  const tipDist = bestLen + 0.012;
  return {
    tipNormX: Math.max(0.02, Math.min(0.98, gripNormX + dx * tipDist)),
    tipNormY: Math.max(0.02, Math.min(0.98, gripNormY + dy * tipDist)),
    dirX: dx,
    dirY: dy,
    barrelLenNorm: bestLen,
    barrelConf: Math.min(1, bestScore / 14),
  };
}

/**
 * Computes the locked weapon track using MediaPipe 33-point pose landmarks +
 * real local dark/metallic barrel scanning + velocity-aware smoothing.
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

  // Choose the best aiming person/arm from detected poses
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
      if (vis < 0.18) return;

      const upperLen = dist(sh.x, sh.y, el.x, el.y);
      const foreLen = dist(el.x, el.y, wr.x, wr.y);
      const totalReach = dist(sh.x, sh.y, wr.x, wr.y);
      const extensionRatio = totalReach / Math.max(0.04, upperLen + foreLen);

      // Prefer wrists raised near torso/shoulder height aiming outward/forward
      const heightScore = Math.max(0, 1 - Math.abs(wr.y - sh.y) / (shoulderSpan * 1.4));
      const foreVectorX = (ix && (ix.visibility ?? 0.5) > 0.25 ? ix.x : wr.x) - el.x;
      const foreVectorY = (ix && (ix.visibility ?? 0.5) > 0.25 ? ix.y : wr.y) - el.y;
      const armReachRatio = totalReach / shoulderSpan;

      // Detect front-facing aim (gun pointed directly at camera -> arm heavily foreshortened & wrist near shoulder/face center)
      const isFrontAim = armReachRatio < 0.92 && Math.abs(wr.y - sh.y) < shoulderSpan * 0.65 && Math.abs(wr.x - (lShoulder.x + rShoulder.x) * 0.5) < shoulderSpan * 0.85;

      const score = vis * 0.45 + extensionRatio * 0.75 + heightScore * 0.85 + (twoHanded ? 0.55 : 0);
      if (score > bestArmScore) {
        bestArmScore = score;
        const gripX = twoHanded ? (lWrist.x + rWrist.x) * 0.5 : (ix ? wr.x * 0.62 + ix.x * 0.38 : wr.x);
        const gripY = twoHanded ? (lWrist.y + rWrist.y) * 0.5 : (ix ? wr.y * 0.62 + ix.y * 0.38 : wr.y);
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
          gripMode: twoHanded ? 'twoHanded' : side,
          isFrontAim,
          poseConfidence: Math.min(1, vis * 0.6 + extensionRatio * 0.4),
        };
      }
    };

    evaluateArm('right', rShoulder, rElbow, rWrist, rIndex);
    evaluateArm('left', lShoulder, lElbow, lWrist, lIndex);
  }

  const chosen = bestCandidate as ArmCandidate | null;
  // Fallback gracefully if pose is momentarily occluded (< 0.45s grace period)
  if (!chosen) {
    if (prev && Math.abs(time - prev.lastSeenTime) < 0.45) {
      return { ...prev, confidence: Math.max(0.2, prev.confidence * 0.92) };
    }
    state.track = null;
    return null;
  }

  let tipNormX: number;
  let tipNormY: number;
  let dirX = chosen.dirX;
  let dirY = chosen.dirY;
  let barrelLenNorm = 0.09;
  let confidence = chosen.poseConfidence * 0.68;

  if (chosen.isFrontAim) {
    tipNormX = chosen.gripX;
    tipNormY = chosen.gripY - 0.02;
    confidence = Math.min(1, chosen.poseConfidence * 0.92);
  } else {
    // Refine exact barrel tip using fast 192×108 dark/metallic ray scanner!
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

    if (scanned) {
      tipNormX = scanned.tipNormX;
      tipNormY = scanned.tipNormY;
      dirX = scanned.dirX;
      dirY = scanned.dirY;
      barrelLenNorm = scanned.barrelLenNorm;
      confidence = Math.min(1, chosen.poseConfidence * 0.42 + scanned.barrelConf * 0.65);
    } else {
      // Extrapolate cleanly past the hand when background matches barrel color
      const defaultReach = settings.weaponSelection === 'shotgun' || settings.weaponSelection === 'sniper' || settings.weaponSelection === 'sniper50'
        ? 0.165
        : settings.weaponSelection === 'ak47' || settings.weaponSelection === 'ar15' || settings.weaponSelection === 'assaultRifle'
          ? 0.135
          : 0.088;
      barrelLenNorm = defaultReach;
      tipNormX = Math.max(0.02, Math.min(0.98, chosen.gripX + dirX * defaultReach));
      tipNormY = Math.max(0.02, Math.min(0.98, chosen.gripY + dirY * defaultReach));
    }
  }

  const rawTipX = tipNormX * w;
  const rawTipY = tipNormY * h;
  const rawGripX = chosen.gripX * w;
  const rawGripY = chosen.gripY * h;
  const rawAngle = Math.atan2(dirY, dirX);

  // Ejection port sits back ~55% from muzzle tip toward the shooter's grip (real gun breech position)
  const rawEjectX = chosen.isFrontAim ? rawGripX + w * 0.018 : rawTipX * 0.45 + rawGripX * 0.55;
  const rawEjectY = chosen.isFrontAim ? rawGripY - h * 0.01 : rawTipY * 0.45 + rawGripY * 0.55;

  const inferredWeapon = settings.weaponSelection === 'auto'
    ? classifyWeaponFromBarrelLength(barrelLenNorm, chosen.isFrontAim)
    : settings.weaponSelection;

  // Adaptive velocity-aware smoothing (locks tight when steady, snaps fast on quick gun swings!)
  let smoothTipX = rawTipX;
  let smoothTipY = rawTipY;
  let smoothGripX = rawGripX;
  let smoothGripY = rawGripY;
  let smoothEjectX = rawEjectX;
  let smoothEjectY = rawEjectY;
  let smoothDirX = dirX;
  let smoothDirY = dirY;

  if (prev && Math.abs(time - prev.lastSeenTime) < 0.35) {
    const moveDist = Math.hypot(rawTipX - prev.tipX, rawTipY - prev.tipY);
    const alpha = moveDist > w * 0.08 ? 0.72 : moveDist > w * 0.025 ? 0.48 : 0.32;
    smoothTipX = prev.tipX + (rawTipX - prev.tipX) * alpha;
    smoothTipY = prev.tipY + (rawTipY - prev.tipY) * alpha;
    smoothGripX = prev.gripX + (rawGripX - prev.gripX) * alpha;
    smoothGripY = prev.gripY + (rawGripY - prev.gripY) * alpha;
    smoothEjectX = prev.ejectX + (rawEjectX - prev.ejectX) * alpha;
    smoothEjectY = prev.ejectY + (rawEjectY - prev.ejectY) * alpha;
    const nd = normalizeVec(
      prev.dirX + (dirX - prev.dirX) * alpha,
      prev.dirY + (dirY - prev.dirY) * alpha,
    );
    smoothDirX = nd[0];
    smoothDirY = nd[1];
  }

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
    angle: Number.isFinite(rawAngle) ? Math.atan2(smoothDirY, smoothDirX) : 0,
    isFrontAim: chosen.isFrontAim,
    barrelLengthNorm: barrelLenNorm,
    inferredWeapon,
    gripMode: chosen.gripMode,
    lastSeenTime: time,
  };
  state.track = nextTrack;
  return nextTrack;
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

  // Spawn real physics tumbling shell casing ejecting out of the gun receiver!
  if (settings.shellCasings && weapon !== 'sciFiLaser' && weapon !== 'sciFiPlasma' && weapon !== 'flintlock') {
    const facingLeft = track.dirX < -0.15;
    const ejectSign = track.isFrontAim ? (rnd(seed + 3) > 0.5 ? 1 : -1) : facingLeft ? 1 : -1;
    const backSpeed = track.isFrontAim ? 95 + rnd(seed + 5) * 140 : 120 + rnd(seed + 5) * 175;
    const upSpeed = 240 + rnd(seed + 7) * 170;

    state.casings.push({
      id: state.nextId,
      x: track.ejectX,
      y: track.ejectY,
      vx: ejectSign * backSpeed + (rnd(seed + 11) - 0.5) * 65,
      vy: -upSpeed,
      angle: rnd(seed + 13) * Math.PI * 2,
      spin: ejectSign * (14 + rnd(seed + 17) * 18),
      birthTime: time,
      life: 2.35,
      bounces: 0,
      weapon,
      seed,
      isFrontAim: track.isFrontAim,
    });
    if (state.casings.length > 48) state.casings.shift();
  }

  // Spawn lingering hot barrel smoke puffs right at the muzzle tip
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
        life: 1.1 + rnd(seed + i * 29) * 0.65,
        radius: (10 + rnd(seed + i * 31) * 10) * settings.muzzleScale,
        seed: seed + i * 41,
      });
    }
    if (state.smokePuffs.length > 64) {
      state.smokePuffs.splice(0, state.smokePuffs.length - 64);
    }
  }

  // Subtle camera recoil impulse along opposite barrel axis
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

/**
 * Full real-time auto-weapon render pipeline:
 * 1. Detects moving weapon barrel & exact muzzle tip.
 * 2. Fires automatically (single / burst / auto) or on manual trigger right on top of the weapon.
 * 3. Composites real cinema muzzle flash plates, hot sparks, tracers, shooter relighting,
 *    lingering smoke & real tumbling brass/shotgun shell casings.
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

  // Detect rewind/scrub jump so old casings & shots reset cleanly
  if (state.lastFrameTime >= 0 && (time < state.lastFrameTime - 0.12 || time - state.lastFrameTime > 1.2)) {
    state.shots = [];
    state.casings = [];
    state.smokePuffs = [];
    state.lastAutoShotTime = -999;
    state.burstShotsLeft = 0;
  }
  const dt = state.lastFrameTime >= 0 ? Math.max(0, Math.min(0.08, time - state.lastFrameTime)) : 1 / 60;
  state.lastFrameTime = time;

  // Decay camera recoil smoothly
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

  // Apply persistent user move/rotate adjustments on top of live AI track, or provide a draggable manual anchor if no pose is detected yet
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

  // Trigger manual fire immediately (even if paused or without pose, user ALWAYS sees crisp muzzle flash & casings!)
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

  // Prune expired effects
  state.shots = state.shots.filter((s) => time - s.startTime >= 0 && time - s.startTime <= 0.24);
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

  // 2. Render active shots (photorealistic cinema muzzle flash plates, relighting, tracers & sparks)
  for (const shot of state.shots) {
    const elapsed = time - shot.startTime;
    const life = 0.22;
    const fade = Math.max(0, 1 - elapsed / life);
    const profile = resolveWeaponFlashColors(shot.weapon);
    // Lock live shot flash onto moving muzzle tip while it flashes!
    const fx = track ? track.tipX : shot.tipX;
    const fy = track ? track.tipY : shot.tipY;
    const ang = track ? track.angle : shot.angle;
    const dx = track ? track.dirX : shot.dirX;
    const dy = track ? track.dirY : shot.dirY;
    const front = track ? track.isFrontAim : shot.isFrontAim;

    // 2a. Dynamic orange/white interactive relighting illuminating shooter's face, hands & clothes
    if (settings.relighting) {
      const reach = Math.max(w, h) * 0.34 * settings.muzzleScale * profile.scale;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const spill = ctx.createRadialGradient(fx, fy, reach * 0.03, fx, fy, reach);
      spill.addColorStop(0, `rgba(255, 245, 214, ${(fade * 0.52).toFixed(3)})`);
      spill.addColorStop(0.28, `rgba(${profile.spill}, ${(fade * 0.34).toFixed(3)})`);
      spill.addColorStop(1, `rgba(${profile.spill}, 0)`);
      ctx.fillStyle = spill;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // 2b. Fast glowing tracer streak flying out of barrel
    if (settings.tracers && !front && elapsed < 0.14) {
      const tProg = elapsed / 0.14;
      const headDist = (w * 0.12 + tProg * w * 0.92);
      const tailDist = Math.max(0, headDist - w * 0.22);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(255, 232, 163, ${(fade * 0.85).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.5, 3.2 * settings.muzzleScale);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(fx + dx * tailDist, fy + dy * tailDist);
      ctx.lineTo(fx + dx * headDist, fy + dy * headDist);
      ctx.stroke();
      ctx.restore();
    }

    // 2c. Real photographic muzzle flash plate aligned precisely to barrel angle!
    const plateId = selectRealMuzzlePlateId(shot.weapon, front);
    const plate = getRealVfxPlate(plateId);
    const sizeBase = Math.min(w, h) * 0.26 * settings.muzzleScale * profile.scale * (0.9 + Math.sin(elapsed * 42) * 0.14);

    ctx.save();
    ctx.translate(fx, fy);
    if (!front) ctx.rotate(ang);
    ctx.globalCompositeOperation = 'screen';
    if (plate) {
      const drawW = front ? sizeBase * 1.15 : sizeBase * 1.55;
      const drawH = front ? sizeBase * 1.15 : sizeBase * 0.98;
      ctx.globalAlpha = Math.min(1, fade * 1.35);
      // Anchor rear of flame plate right inside the barrel crown
      ctx.drawImage(plate, front ? -drawW * 0.5 : -drawW * 0.16, -drawH * 0.5, drawW, drawH);
      // Extra super-hot inner core punch
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(1, fade * 0.9);
      ctx.drawImage(plate, front ? -drawW * 0.34 : -drawW * 0.1, -drawH * 0.32, drawW * 0.68, drawH * 0.64);
    } else {
      const r = sizeBase * 0.48;
      const fg = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r);
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.35, profile.core);
      fg.addColorStop(0.7, `rgba(${profile.spill}, 0.65)`);
      fg.addColorStop(1, `rgba(${profile.spill}, 0)`);
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2d. Hot shooting gunpowder sparks
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (let i = 0; i < 12; i += 1) {
      const spAngle = front ? rnd(shot.seed + i * 7) * Math.PI * 2 : (rnd(shot.seed + i * 11) - 0.5) * 0.92;
      const speed = (160 + rnd(shot.seed + i * 13) * 420) * settings.muzzleScale;
      const sx1 = Math.cos(spAngle) * speed * elapsed;
      const sy1 = Math.sin(spAngle) * speed * elapsed;
      const sx0 = sx1 - Math.cos(spAngle) * 16;
      const sy0 = sy1 - Math.sin(spAngle) * 16;
      ctx.strokeStyle = `rgba(255, ${175 + Math.round(rnd(shot.seed + i) * 70)}, 90, ${(fade * 0.9).toFixed(3)})`;
      ctx.lineWidth = 1.6;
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
      const eg = ctx.createRadialGradient(ex, ey, 1, ex, ey, 16 * settings.muzzleScale);
      eg.addColorStop(0, `rgba(255, 240, 180, ${((1 - elapsed / 0.08) * 0.85).toFixed(3)})`);
      eg.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(ex, ey, 16 * settings.muzzleScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 3. Render real tumbling metallic brass & red shotgun shell casings with gravity + floor bounce
  if (settings.shellCasings && state.casings.length > 0) {
    const gravity = h * 2.1;
    const floorY = h - Math.max(8, h * 0.02);
    for (const c of state.casings) {
      if (isPlaying || dt > 0) {
        c.vy += gravity * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.angle += c.spin * dt;
        if (c.y >= floorY && c.vy > 0) {
          c.y = floorY;
          c.vy = -c.vy * (0.42 - c.bounces * 0.08);
          c.vx *= 0.68;
          c.spin *= 0.62;
          c.bounces += 1;
        }
      }
      const age = time - c.birthTime;
      const fadeOut = age > c.life - 0.55 ? Math.max(0, (c.life - age) / 0.55) : 1;
      const isShotgun = c.weapon === 'shotgun';
      const isRifle = c.weapon === 'ak47' || c.weapon === 'ar15' || c.weapon === 'assaultRifle' || c.weapon === 'sniper' || c.weapon === 'sniper50' || c.weapon === 'minigun';
      const len = (isShotgun ? 15 : isRifle ? 14 : 9.5) * Math.max(0.85, Math.min(1.5, h / 720)) * (c.isFrontAim ? 1.15 : 1);
      const thick = (isShotgun ? 6.2 : isRifle ? 4.2 : 4.0) * Math.max(0.85, Math.min(1.5, h / 720));

      ctx.save();
      ctx.globalAlpha = fadeOut;
      ctx.translate(c.x, c.y);
      ctx.rotate(c.angle);

      // Subtle motion-blur smear when flying fast
      const speed = Math.hypot(c.vx, c.vy);
      if (speed > 260) {
        ctx.fillStyle = isShotgun ? 'rgba(220, 38, 38, 0.25)' : 'rgba(251, 191, 36, 0.28)';
        ctx.fillRect(-len * 1.1, -thick * 0.45, len * 2.2, thick * 0.9);
      }

      if (isShotgun) {
        // Real 12ga red plastic shotgun hull + brass base rim
        ctx.fillStyle = '#b91c1c';
        ctx.fillRect(-len * 0.5, -thick * 0.5, len * 0.72, thick);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(len * 0.22, -thick * 0.5, len * 0.28, thick);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.fillRect(-len * 0.45, -thick * 0.42, len * 0.9, thick * 0.24);
      } else {
        // Real metallic brass cartridge casing with dark neck & specular glint
        const bg = ctx.createLinearGradient(0, -thick * 0.5, 0, thick * 0.5);
        bg.addColorStop(0, '#fef08a');
        bg.addColorStop(0.35, '#d97706');
        bg.addColorStop(0.75, '#78350f');
        bg.addColorStop(1, '#fbbf24');
        ctx.fillStyle = bg;
        ctx.fillRect(-len * 0.5, -thick * 0.5, len, thick);
        // Dark hollow mouth on casing neck
        ctx.fillStyle = '#1c1917';
        ctx.fillRect(-len * 0.52, -thick * 0.34, len * 0.14, thick * 0.68);
        // Bright rotating metallic sunlight glint
        const glint = Math.abs(Math.cos(c.angle * 2));
        if (glint > 0.65) {
          ctx.fillStyle = `rgba(255, 255, 255, ${((glint - 0.65) * 2.4).toFixed(2)})`;
          ctx.fillRect(-len * 0.2, -thick * 0.48, len * 0.55, thick * 0.28);
        }
      }
      ctx.restore();
    }
  }

  // 4. Optional clean tracking lock reticle on detected muzzle tip & ejection port (PREVIEW ONLY — never exported!)
  if (!isExporting && settings.showLockReticle && track) {
    ctx.save();
    const r = Math.max(10, Math.min(w, h) * 0.018);
    ctx.strokeStyle = track.confidence > 0.55 ? 'rgba(34, 211, 238, 0.9)' : 'rgba(251, 191, 36, 0.85)';
    ctx.lineWidth = 1.6;
    // Barrel line
    if (!track.isFrontAim) {
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(track.gripX, track.gripY);
      ctx.lineTo(track.tipX, track.tipY);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Muzzle tip crosshair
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
    // Ejection port amber marker
    ctx.fillStyle = 'rgba(251, 191, 36, 0.95)';
    ctx.beginPath();
    ctx.arc(track.ejectX, track.ejectY, 3.5, 0, Math.PI * 2);
    ctx.fill();
    // Compact label
    ctx.font = 'bold 10px monospace';
    ctx.fillStyle = 'rgba(34, 211, 238, 0.95)';
    ctx.fillText(`LOCK ${Math.round(track.confidence * 100)}% · ${weapon.toUpperCase()}`, track.tipX + r + 5, track.tipY - 4);
    ctx.restore();
  }

  return { recoilX: state.recoilOffsetX, recoilY: state.recoilOffsetY };
}
