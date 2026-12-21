import type { ArmPosePoint } from './vfx';

export type FireHandsCoverage = 'hands' | 'forearms' | 'fullArms';
export type FireHandsTarget = 'both' | 'left' | 'right';
export type FireHandsStyle = 'classic' | 'hellfire' | 'blueGas' | 'spectralGreen' | 'purpleVoid' | 'golden';

export interface FireHandsSettings {
  enabled: boolean;
  style: FireHandsStyle;
  coverage: FireHandsCoverage;
  target: FireHandsTarget;
  intensity: number;
  flameSize: number;
  trailStrength: number;
  embers: boolean;
  glow: boolean;
  smoke: boolean;
  coreColor: string;
  midColor: string;
  outerColor: string;
}

export const DEFAULT_FIRE_HANDS: FireHandsSettings = {
  enabled: false,
  style: 'classic',
  coverage: 'forearms',
  target: 'both',
  intensity: 0.95,
  flameSize: 1.08,
  trailStrength: 0.85,
  embers: true,
  glow: true,
  smoke: true,
  coreColor: '#fffbeb',
  midColor: '#f97316',
  outerColor: '#dc2626',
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
  { id: 'hands', label: 'Solo manos' },
  { id: 'forearms', label: 'Antebrazos' },
  { id: 'fullArms', label: 'Todo el brazo' },
];

export function normalizeFireHands(input?: Partial<FireHandsSettings> | null): FireHandsSettings {
  const clamp = (v: unknown, min: number, max: number, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
  const isHex = (c: unknown): c is string => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c);
  const style: FireHandsStyle = input?.style && FIRE_HANDS_PRESETS.some((p) => p.id === input.style)
    ? input.style
    : DEFAULT_FIRE_HANDS.style;
  const coverage: FireHandsCoverage = input?.coverage === 'hands' || input?.coverage === 'forearms' || input?.coverage === 'fullArms'
    ? input.coverage
    : DEFAULT_FIRE_HANDS.coverage;
  const target: FireHandsTarget = input?.target === 'both' || input?.target === 'left' || input?.target === 'right'
    ? input.target
    : DEFAULT_FIRE_HANDS.target;
  return {
    enabled: Boolean(input?.enabled),
    style,
    coverage,
    target,
    intensity: clamp(input?.intensity, 0.2, 1, DEFAULT_FIRE_HANDS.intensity),
    flameSize: clamp(input?.flameSize, 0.5, 2.0, DEFAULT_FIRE_HANDS.flameSize),
    trailStrength: clamp(input?.trailStrength, 0, 1.5, DEFAULT_FIRE_HANDS.trailStrength),
    embers: input?.embers ?? DEFAULT_FIRE_HANDS.embers,
    glow: input?.glow ?? DEFAULT_FIRE_HANDS.glow,
    smoke: input?.smoke ?? DEFAULT_FIRE_HANDS.smoke,
    coreColor: isHex(input?.coreColor) ? input.coreColor : DEFAULT_FIRE_HANDS.coreColor,
    midColor: isHex(input?.midColor) ? input.midColor : DEFAULT_FIRE_HANDS.midColor,
    outerColor: isHex(input?.outerColor) ? input.outerColor : DEFAULT_FIRE_HANDS.outerColor,
  };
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
}

interface Point2D {
  x: number;
  y: number;
}

interface HandVelocityRecord {
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  time: number;
}

export interface FireHandsState {
  particles: FireParticle[];
  velocities: Map<string, HandVelocityRecord>;
  lastTime: number;
  rngState: number;
}

export function createFireHandsState(): FireHandsState {
  return {
    particles: [],
    velocities: new Map(),
    lastTime: Number.NaN,
    rngState: 918273,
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
  const raw = { x: lm.x * w, y: lm.y * h };
  return applyLiftToPoint(raw, lift);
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
): ArmChain | null {
  const sIdx = side === 'left' ? 11 : 12;
  const eIdx = side === 'left' ? 13 : 14;
  const wIdx = side === 'left' ? 15 : 16;
  const pIdx = side === 'left' ? 17 : 18;
  const iIdx = side === 'left' ? 19 : 20;
  const tIdx = side === 'left' ? 21 : 22;

  const shoulder = readLandmark(pose, sIdx, w, h, 0.2, lift);
  const elbow = readLandmark(pose, eIdx, w, h, 0.2, lift);
  const wrist = readLandmark(pose, wIdx, w, h, 0.2, lift);
  const pinky = readLandmark(pose, pIdx, w, h, 0.12, lift);
  const index = readLandmark(pose, iIdx, w, h, 0.12, lift);
  const thumb = readLandmark(pose, tIdx, w, h, 0.12, lift);

  if (!wrist && !elbow) return null;

  const knuckles = [pinky, index, thumb].filter((p): p is Point2D => p !== null);
  let palm: Point2D | null = null;
  if (wrist && knuckles.length > 0) {
    const sx = knuckles.reduce((acc, p) => acc + p.x, 0) / knuckles.length;
    const sy = knuckles.reduce((acc, p) => acc + p.y, 0) / knuckles.length;
    palm = {
      x: wrist.x * 0.35 + sx * 0.65,
      y: wrist.y * 0.35 + sy * 0.65,
    };
  } else if (wrist && elbow) {
    // Extrapolate hand slightly beyond wrist along forearm bone
    const dx = wrist.x - elbow.x;
    const dy = wrist.y - elbow.y;
    palm = { x: wrist.x + dx * 0.26, y: wrist.y + dy * 0.26 };
  } else if (wrist) {
    palm = { x: wrist.x, y: wrist.y };
  }

  let segLen = Math.max(40, w * 0.08);
  if (elbow && wrist) segLen = Math.max(24, Math.hypot(wrist.x - elbow.x, wrist.y - elbow.y));
  else if (shoulder && elbow) segLen = Math.max(28, Math.hypot(elbow.x - shoulder.x, elbow.y - shoulder.y));
  const armThickness = Math.max(12, Math.min(w * 0.065, segLen * 0.24));

  return {
    key: `${personIdx}-${side}`,
    shoulder,
    elbow,
    wrist,
    palm,
    knuckles,
    armThickness,
  };
}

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
): void {
  const tipX = x + sway;
  const tipY = y - height;
  const grad = ctx.createLinearGradient(x, y + radius * 0.2, tipX, tipY);
  grad.addColorStop(0, `rgba(${coreRgb[0]}, ${coreRgb[1]}, ${coreRgb[2]}, ${(alpha * 0.92).toFixed(3)})`);
  grad.addColorStop(0.28, `rgba(${midRgb[0]}, ${midRgb[1]}, ${midRgb[2]}, ${(alpha * 0.85).toFixed(3)})`);
  grad.addColorStop(0.72, `rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, ${(alpha * 0.56).toFixed(3)})`);
  grad.addColorStop(1, `rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, 0)`);

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - radius, y);
  ctx.quadraticCurveTo(x - radius * 1.15, y - height * 0.42, tipX, tipY);
  ctx.quadraticCurveTo(x + radius * 1.15, y - height * 0.42, x + radius, y);
  ctx.quadraticCurveTo(x, y + radius * 0.45, x - radius, y);
  ctx.closePath();
  ctx.fill();
}

/**
 * Velocity-driven blazing fire hands & burning arms engine locked live to MediaPipe PoseLandmarker.
 * Real particle simulation inherits arm movement velocity so flames whip, trail, and throw
 * flying embers behind the arms wherever they move.
 * Renders directly on the main canvas so it appears identically in preview and exported video.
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
): boolean {
  if (!settings.enabled || poseLandmarks.length === 0) {
    if (!settings.enabled && state.particles.length > 0) state.particles.length = 0;
    return false;
  }

  let dt = Number.isFinite(state.lastTime) ? time - state.lastTime : 1 / 30;
  // Handle seeking backwards or large jumps cleanly
  if (dt < -0.05 || dt > 0.25) {
    state.particles.length = 0;
    state.velocities.clear();
    dt = 1 / 30;
  }
  dt = Math.max(1 / 120, Math.min(0.06, dt || 1 / 30));
  state.lastTime = time;

  const coreRgb = hexToRgb(settings.coreColor);
  const midRgb = hexToRgb(settings.midColor);
  const outerRgb = hexToRgb(settings.outerColor);

  const activeArms: ArmChain[] = [];
  for (let p = 0; p < poseLandmarks.length; p += 1) {
    const pose = poseLandmarks[p];
    if (!pose || pose.length < 17) continue;
    if (settings.target === 'both' || settings.target === 'left') {
      const left = extractArmChain(pose, 'left', p, w, h, liftTransform);
      if (left) activeArms.push(left);
    }
    if (settings.target === 'both' || settings.target === 'right') {
      const right = extractArmChain(pose, 'right', p, w, h, liftTransform);
      if (right) activeArms.push(right);
    }
  }
  if (activeArms.length === 0) return false;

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
    const vx = prev.vx * 0.52 + rawVx * 0.48;
    const vy = prev.vy * 0.52 + rawVy * 0.48;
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
      x: x + (nextRand(state) - 0.5) * baseRadius * 0.9,
      y: y + (nextRand(state) - 0.5) * baseRadius * 0.65,
      vx: vx * 0.22 * trail + (nextRand(state) - 0.5) * baseRadius * 1.9,
      vy: vy * 0.16 * trail - baseRadius * (3.8 + nextRand(state) * 3.4),
      age: 0,
      life: lifeMin + nextRand(state) * (lifeMax - lifeMin),
      size: baseRadius * (0.72 + nextRand(state) * 0.68),
      seed: nextRand(state) * 100,
      kind: 'flame',
    });
  };

  const emitEmber = (x: number, y: number, vx: number, vy: number, baseRadius: number) => {
    if (!settings.embers || state.particles.length >= maxParticles) return;
    const trail = settings.trailStrength;
    state.particles.push({
      x: x + (nextRand(state) - 0.5) * baseRadius * 1.2,
      y: y + (nextRand(state) - 0.5) * baseRadius * 0.9,
      vx: vx * 0.34 * trail + (nextRand(state) - 0.5) * baseRadius * 6.2,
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
      x: x + (nextRand(state) - 0.5) * baseRadius * 0.8,
      y: y - baseRadius * 0.45,
      vx: vx * 0.14 + (nextRand(state) - 0.5) * baseRadius * 1.6,
      vy: vy * 0.08 - baseRadius * (4.4 + nextRand(state) * 2.4),
      age: 0,
      life: 0.42 + nextRand(state) * 0.45,
      size: baseRadius * (0.9 + nextRand(state) * 0.65),
      seed: nextRand(state) * 100,
      kind: 'smoke',
    });
  };

  // Emit particles along every active arm segment
  for (const arm of activeArms) {
    const r = arm.armThickness * settings.flameSize;
    const handAnchor = arm.palm ?? arm.wrist;
    const handVel = handAnchor ? updateVel(`${arm.key}-palm`, handAnchor) : { vx: 0, vy: 0 };
    const elbowVel = arm.elbow ? updateVel(`${arm.key}-elbow`, arm.elbow) : handVel;
    const shoulderVel = arm.shoulder ? updateVel(`${arm.key}-shoulder`, arm.shoulder) : elbowVel;

    const handSpeed = Math.hypot(handVel.vx, handVel.vy);
    const speedBoost = Math.min(2.2, 1 + handSpeed / 650);

    // 1) Blazing palm / hand fireball core
    if (handAnchor) {
      const palmCount = Math.round(3 * speedBoost);
      for (let i = 0; i < palmCount; i += 1) {
        emitFlame(handAnchor.x, handAnchor.y, handVel.vx, handVel.vy, r * 1.15, 0.18, 0.36);
      }
      if (nextRand(state) < 0.72 * speedBoost) {
        emitEmber(handAnchor.x, handAnchor.y, handVel.vx, handVel.vy, r);
      }
      if (nextRand(state) < 0.42) {
        emitSmoke(handAnchor.x, handAnchor.y, handVel.vx, handVel.vy, r * 1.1);
      }
      // Fingers / knuckles flamelets
      for (const kn of arm.knuckles) {
        if (nextRand(state) < 0.78) {
          emitFlame(kn.x, kn.y, handVel.vx, handVel.vy, r * 0.68, 0.14, 0.28);
        }
      }
    }

    // 2) Wrist cuff fire
    if (arm.wrist) {
      emitFlame(arm.wrist.x, arm.wrist.y, handVel.vx, handVel.vy, r * 0.96, 0.16, 0.34);
      if (nextRand(state) < 0.5) emitEmber(arm.wrist.x, arm.wrist.y, handVel.vx, handVel.vy, r * 0.85);
    }

    // 3) Forearm blazing sleeve (follows elbow -> wrist dynamically)
    if ((settings.coverage === 'forearms' || settings.coverage === 'fullArms') && arm.elbow && arm.wrist) {
      const steps = 6;
      for (let s = 0; s <= steps; s += 1) {
        const t = s / steps;
        const px = arm.elbow.x + (arm.wrist.x - arm.elbow.x) * t;
        const py = arm.elbow.y + (arm.wrist.y - arm.elbow.y) * t;
        const vx = elbowVel.vx + (handVel.vx - elbowVel.vx) * t;
        const vy = elbowVel.vy + (handVel.vy - elbowVel.vy) * t;
        if (nextRand(state) < 0.68 * speedBoost) {
          emitFlame(px, py, vx, vy, r * (0.72 + t * 0.26), 0.15, 0.32);
        }
        if (s % 2 === 0 && nextRand(state) < 0.35 * speedBoost) {
          emitEmber(px, py, vx, vy, r * 0.8);
        }
      }
    }

    // 4) Upper arm blazing sleeve (shoulder -> elbow)
    if (settings.coverage === 'fullArms' && arm.shoulder && arm.elbow) {
      const steps = 5;
      for (let s = 0; s <= steps; s += 1) {
        const t = s / steps;
        const px = arm.shoulder.x + (arm.elbow.x - arm.shoulder.x) * t;
        const py = arm.shoulder.y + (arm.elbow.y - arm.shoulder.y) * t;
        const vx = shoulderVel.vx + (elbowVel.vx - shoulderVel.vx) * t;
        const vy = shoulderVel.vy + (elbowVel.vy - shoulderVel.vy) * t;
        if (nextRand(state) < 0.56) {
          emitFlame(px, py, vx, vy, r * (0.78 + t * 0.12), 0.16, 0.34);
        }
        if (s % 2 === 0 && nextRand(state) < 0.25) {
          emitEmber(px, py, vx, vy, r * 0.78);
        }
      }
    }
  }

  // Advance particle simulation with upward thermal buoyancy & organic curl flicker
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const pt = state.particles[i]!;
    pt.age += dt;
    if (pt.age >= pt.life) {
      state.particles.splice(i, 1);
      continue;
    }
    const swirl = Math.sin(time * 9.5 + pt.seed + pt.age * 11) * pt.size * 3.1;
    if (pt.kind === 'flame') {
      pt.vx *= Math.pow(0.28, dt);
      pt.vx += swirl * dt * 2.2;
      pt.vy -= pt.size * 6.5 * dt; // upward fire buoyancy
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

  // Pass 1: Soft warm interactive light cast onto body & nearby background
  if (settings.glow) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const arm of activeArms) {
      const r = arm.armThickness * settings.flameSize;
      const anchor = arm.palm ?? arm.wrist;
      if (anchor) {
        const flicker = 0.88 + 0.12 * Math.sin(time * 18 + anchor.x * 0.05);
        const glowR = r * 4.4 * flicker;
        const g = ctx.createRadialGradient(anchor.x, anchor.y, r * 0.2, anchor.x, anchor.y, glowR);
        g.addColorStop(0, `rgba(${midRgb[0]}, ${midRgb[1]}, ${midRgb[2]}, ${(0.42 * settings.intensity * flicker).toFixed(3)})`);
        g.addColorStop(0.5, `rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, ${(0.18 * settings.intensity * flicker).toFixed(3)})`);
        g.addColorStop(1, `rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(anchor.x, anchor.y, glowR, 0, Math.PI * 2);
        ctx.fill();
      }
      if ((settings.coverage === 'forearms' || settings.coverage === 'fullArms') && arm.elbow && arm.wrist) {
        const mx = (arm.elbow.x + arm.wrist.x) * 0.5;
        const my = (arm.elbow.y + arm.wrist.y) * 0.5;
        const glowR = r * 3.6;
        const g = ctx.createRadialGradient(mx, my, r * 0.15, mx, my, glowR);
        g.addColorStop(0, `rgba(${midRgb[0]}, ${midRgb[1]}, ${midRgb[2]}, ${(0.28 * settings.intensity).toFixed(3)})`);
        g.addColorStop(1, `rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(mx, my, glowR, 0, Math.PI * 2);
        ctx.fill();
      }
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

  // Pass 3: Live skin-hugging volumetric flame tongues directly anchored to hands & arm bones
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const arm of activeArms) {
    const r = arm.armThickness * settings.flameSize;
    const drawSegmentTongues = (a: Point2D, b: Point2D, count: number, sizeMul: number, velX: number) => {
      for (let i = 0; i <= count; i += 1) {
        const t = i / Math.max(1, count);
        const px = a.x + (b.x - a.x) * t;
        const py = a.y + (b.y - a.y) * t;
        const ph = time * 15 + i * 2.17 + (arm.key.includes('right') ? 3.1 : 0);
        const sway = Math.sin(ph) * r * 0.52 - Math.max(-r * 1.4, Math.min(r * 1.4, velX * 0.04));
        const tongueH = r * sizeMul * (2.2 + 0.72 * Math.sin(ph * 1.35 + i));
        drawVolumetricFlameTongue(
          ctx,
          px,
          py + r * 0.15,
          r * sizeMul * 0.72,
          tongueH,
          sway,
          coreRgb,
          midRgb,
          outerRgb,
          0.62 * settings.intensity,
        );
      }
    };

    const palm = arm.palm ?? arm.wrist;
    const palmVel = state.velocities.get(`${arm.key}-palm`);
    const vx = palmVel?.vx ?? 0;

    if (arm.elbow && arm.wrist && (settings.coverage === 'forearms' || settings.coverage === 'fullArms')) {
      drawSegmentTongues(arm.elbow, arm.wrist, 6, 0.96, vx);
    }
    if (arm.shoulder && arm.elbow && settings.coverage === 'fullArms') {
      drawSegmentTongues(arm.shoulder, arm.elbow, 5, 0.88, vx);
    }
    if (palm) {
      for (let f = 0; f < 3; f += 1) {
        const ph = time * 19 + f * 2.4;
        const ox = (f - 1) * r * 0.42;
        const sway = Math.sin(ph) * r * 0.68 - Math.max(-r * 1.8, Math.min(r * 1.8, vx * 0.055));
        const tongueH = r * (2.6 + 0.9 * Math.sin(ph * 1.5));
        drawVolumetricFlameTongue(
          ctx,
          palm.x + ox,
          palm.y + r * 0.12,
          r * 0.92,
          tongueH,
          sway,
          coreRgb,
          midRgb,
          outerRgb,
          0.74 * settings.intensity,
        );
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
    const rad = pt.size * (t < 0.35 ? 1 + t * 0.35 : Math.max(0.18, 1.12 - (t - 0.35) * 1.35));
    const alpha = Math.pow(1 - t, 1.25) * 0.68 * settings.intensity;

    const g = ctx.createRadialGradient(pt.x, pt.y, rad * 0.08, pt.x, pt.y, rad);
    g.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`);
    g.addColorStop(0.55, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(alpha * 0.48).toFixed(3)})`);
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
