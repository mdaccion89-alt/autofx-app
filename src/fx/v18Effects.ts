import { getMuzzlePresetById } from './muzzlePresets';
import { getRealVfxPlate } from './realVfxAssets';
import { drawHeatHazeDisplacement, type FaceLandmarkPoint, type VfxMark } from './vfx';

export type EyeVfxMode =
  | 'fire'
  | 'laser'
  | 'energyBlue'
  | 'energyRed'
  | 'zombieVeins'
  | 'glowTrail';

export const EYE_VFX_MODES: Array<{ id: EyeVfxMode; label: string; color: string; hint: string }> = [
  { id: 'fire', label: 'Ojos de Fuego', color: '#fb923c', hint: 'Llamas vivas y brasas en ambos ojos' },
  { id: 'laser', label: 'Rayos Láser', color: '#f43f5e', hint: 'Haces gemelos de energía con núcleo blanco' },
  { id: 'energyBlue', label: 'Energía Azul', color: '#38bdf8', hint: 'Arcos eléctricos y resplandor cian' },
  { id: 'energyRed', label: 'Energía Roja', color: '#ef4444', hint: 'Aura carmesí con destellos de poder' },
  { id: 'zombieVeins', label: 'Zombi / Venas', color: '#4ade80', hint: 'Esclerótica tóxica y venas pulsantes' },
  { id: 'glowTrail', label: 'Brillo + Estela', color: '#e879f9', hint: 'Ojos luminosos con estela de movimiento' },
];

export interface ArmPosePoint {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

function rnd(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

let cloakWorkCanvas: HTMLCanvasElement | null = null;
let cloakWorkCtx: CanvasRenderingContext2D | null = null;
let cloakRCanvas: HTMLCanvasElement | null = null;
let cloakRCtx: CanvasRenderingContext2D | null = null;
let cloakBCanvas: HTMLCanvasElement | null = null;
let cloakBCtx: CanvasRenderingContext2D | null = null;

function ensureScratch(canvas: HTMLCanvasElement | null, w: number, h: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const target = canvas ?? document.createElement('canvas');
  if (target.width !== w || target.height !== h) {
    target.width = w;
    target.height = h;
  }
  return target;
}

/**
 * Renders deterministic unique star/streak/sparks overlay for one of the 500 muzzle presets.
 */
export function drawMuzzlePreset500Overlay(
  ctx: CanvasRenderingContext2D,
  mark: VfxMark,
  elapsed: number,
  width: number,
  hasRealMuzzlePlate = false,
): void {
  const preset = getMuzzlePresetById(mark.muzzlePresetId);
  if (!preset || elapsed < 0 || elapsed > preset.duration) return;
  const fade = Math.max(0, 1 - elapsed / preset.duration);
  const scale = preset.scale * (mark.scale ?? 1);
  const seed = preset.seed;
  const rawAngle = mark.firingAngle ?? 'side';
  const dir = rawAngle === 'left' ? -1 : 1;

  ctx.save();
  ctx.translate(mark.x, mark.y);
  if (rawAngle === 'topDown') ctx.rotate(Math.PI * 0.5);
  ctx.scale(dir, 1);

  const outerR = (38 + rnd(seed) * 28) * scale * (0.72 + fade * 0.45);
  if (!hasRealMuzzlePlate) {
    // Fallback procedural starburst when real photographic plate has not decoded yet
    ctx.globalCompositeOperation = 'lighter';
    const innerR = outerR * (0.14 + rnd(seed + 1) * 0.12);
    ctx.fillStyle = preset.outerColor;
    ctx.globalAlpha = fade * 0.72;
    ctx.beginPath();
    for (let i = 0; i < preset.starPoints * 2; i += 1) {
      const a = (i / (preset.starPoints * 2)) * Math.PI * 2 + rnd(seed + 2) * 0.4;
      const isTip = i % 2 === 0;
      const jitter = isTip ? 0.65 + rnd(seed + 10 + i * 3) * 0.75 : 0.8 + rnd(seed + 20 + i) * 0.35;
      const r = (isTip ? outerR : innerR) * jitter;
      const px = Math.cos(a) * r * (isTip && i === 0 ? 1.55 : 1);
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Horizontal anamorphic optical flare streak
    const streakW = Math.max(160, width * 0.34 * preset.anamorphicStreak) * fade;
    const streakH = Math.max(3, 12 * scale * fade);
    const streakGrad = ctx.createLinearGradient(-streakW * 0.4, 0, streakW * 0.65, 0);
    streakGrad.addColorStop(0, 'rgba(255,255,255,0)');
    streakGrad.addColorStop(0.38, preset.outerColor);
    streakGrad.addColorStop(0.5, preset.coreColor);
    streakGrad.addColorStop(0.62, preset.outerColor);
    streakGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = fade * 0.68;
    ctx.fillStyle = streakGrad;
    ctx.fillRect(-streakW * 0.4, -streakH * 0.5, streakW * 1.05, streakH);
  }

  // Subtle preset-tinted incandescent core glint
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = fade * (hasRealMuzzlePlate ? 0.42 : 0.95);
  const core = ctx.createRadialGradient(0, 0, 1, 0, 0, outerR * (hasRealMuzzlePlate ? 0.24 : 0.38));
  core.addColorStop(0, '#ffffff');
  core.addColorStop(0.45, preset.coreColor);
  core.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, outerR * (hasRealMuzzlePlate ? 0.24 : 0.38), 0, Math.PI * 2);
  ctx.fill();

  // Ballistic spark streaks
  ctx.lineCap = 'round';
  for (let i = 0; i < preset.sparkCount; i += 1) {
    const angle = (rnd(seed + i * 13) - 0.5) * (rawAngle === 'front' ? Math.PI * 1.9 : 1.15);
    const speed = (180 + rnd(seed + i * 17) * 420) * scale;
    const dist = speed * elapsed * 0.95;
    const sx = Math.cos(angle) * dist;
    const sy = Math.sin(angle) * dist + 140 * elapsed * elapsed;
    const tail = 8 + rnd(seed + i * 19) * 18;
    ctx.strokeStyle = i % 3 === 0 ? '#ffffff' : preset.outerColor;
    ctx.globalAlpha = fade * (0.45 + rnd(seed + i * 23) * 0.5);
    ctx.lineWidth = 1.2 + rnd(seed + i * 29) * 1.6;
    ctx.beginPath();
    ctx.moveTo(sx - Math.cos(angle) * tail, sy - Math.sin(angle) * tail);
    ctx.lineTo(sx, sy);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Cardiac-rhythm arterial pumped blood wound:
 * pulsing dark crater anchored to body, pressurized parabolic jets synced to ~72 BPM lub-dub,
 * droplets with gravity, and wet specular highlights.
 */
export function drawPumpedBloodEffect(
  ctx: CanvasRenderingContext2D,
  mark: VfxMark,
  elapsed: number,
  height: number,
): void {
  const seed = mark.id * 31;
  const scale = Math.max(0.45, Math.min(2.6, mark.scale ?? 1));
  const beatPeriod = 0.82; // ~73 BPM
  const beatPhase = (elapsed % beatPeriod) / beatPeriod;
  const systolic = Math.exp(-Math.pow((beatPhase - 0.1) / 0.08, 2));
  const diastolic = 0.65 * Math.exp(-Math.pow((beatPhase - 0.32) / 0.09, 2));
  const pulse = Math.min(1, systolic + diastolic);

  ctx.save();
  ctx.translate(mark.x, mark.y);

  const realWound = getRealVfxPlate('gunshotWound');
  const realSplatter = getRealVfxPlate('bloodSplatter');
  if (realWound) {
    const wSize = (62 + pulse * 6) * scale;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (realSplatter) {
      const spSize = wSize * 1.45;
      ctx.save();
      ctx.globalAlpha = 0.58;
      ctx.rotate((rnd(seed + 4) - 0.5) * 0.6);
      ctx.drawImage(realSplatter, -spSize / 2, -spSize * 0.44, spSize, spSize);
      ctx.restore();
    }
    ctx.rotate(rnd(seed + 2) * Math.PI * 2);
    ctx.drawImage(realWound, -wSize / 2, -wSize / 2, wSize, wSize);
    ctx.restore();
  } else {
    // Embedded wound absorption (multiply) fallback
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    const stain = ctx.createRadialGradient(0, 0, 2, 0, 0, 34 * scale);
    stain.addColorStop(0, 'rgba(65, 4, 12, 0.96)');
    stain.addColorStop(0.55, 'rgba(130, 12, 22, 0.78)');
    stain.addColorStop(1, 'rgba(130, 12, 22, 0)');
    ctx.fillStyle = stain;
    ctx.beginPath();
    ctx.ellipse(0, 0, 34 * scale, 38 * scale, rnd(seed) * 0.6 - 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Pulsing cavity with inner depth shadow
    const r = (9 + pulse * 3.2) * scale;
    const cavity = ctx.createRadialGradient(-1, -1, 0.5, 0, 0, r * 1.15);
    cavity.addColorStop(0, '#090002');
    cavity.addColorStop(0.55, '#4a030c');
    cavity.addColorStop(0.85, '#991b1b');
    cavity.addColorStop(1, 'rgba(40,0,6,0)');
    ctx.fillStyle = cavity;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pressurized blood jets ejected every heartbeat
  const beatIndex = Math.floor(elapsed / beatPeriod);
  const jetCount = 6;
  const floorOffsetY = Math.max(40, (mark.floorY ?? height * 0.85) - mark.y);
  for (let b = Math.max(0, beatIndex - 1); b <= beatIndex; b += 1) {
    const localAge = elapsed - b * beatPeriod;
    if (localAge < 0 || localAge > 0.72) continue;
    const life = 1 - localAge / 0.72;
    for (let j = 0; j < jetCount; j += 1) {
      const s = seed + b * 97 + j * 19;
      const spread = (rnd(s) - 0.5) * 1.35;
      const vx = (spread * 165 + (j % 2 === 0 ? 55 : -55)) * scale;
      const vy = (-180 - rnd(s + 1) * 170) * scale;
      const gravity = 640;

      ctx.strokeStyle = j % 2 === 0 ? `rgba(185, 14, 30, ${0.88 * life})` : `rgba(110, 6, 18, ${0.92 * life})`;
      ctx.lineWidth = Math.max(1.2, (3.2 - localAge * 2.4) * scale);
      ctx.lineCap = 'round';
      ctx.beginPath();
      let started = false;
      for (let step = 0; step < 8; step += 1) {
        const dt = Math.max(0, localAge - step * 0.018);
        const px = vx * dt;
        const py = Math.min(floorOffsetY, vy * dt + 0.5 * gravity * dt * dt);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();

      // Leading glistening droplet
      const dx = vx * localAge;
      const dy = Math.min(floorOffsetY, vy * localAge + 0.5 * gravity * localAge * localAge);
      ctx.fillStyle = `rgba(220, 38, 38, ${0.85 * life})`;
      ctx.beginPath();
      ctx.arc(dx, dy, Math.max(1.4, (2.6 + rnd(s + 2) * 1.8) * scale * life), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle wet specular rim glint only for the procedural fallback (real plate already carries wet highlights)
  if (!realWound && pulse > 0.3) {
    const r = (9 + pulse * 3.2) * scale;
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = `rgba(255, 190, 190, ${0.26 * pulse})`;
    ctx.beginPath();
    ctx.ellipse(-r * 0.25, -r * 0.22, r * 0.34, r * 0.16, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Persistent widening blood pool (`floorBlood`) left beneath a `pumpedBlood` wound. */
export function drawPumpedFloorPool(
  ctx: CanvasRenderingContext2D,
  mark: VfxMark,
  elapsed: number,
  height: number,
): void {
  if (elapsed < 0.22) return;
  const grow = Math.min(1, (elapsed - 0.22) / 3.8);
  const scale = Math.max(0.5, Math.min(2.4, mark.scale ?? 1));
  const fx = mark.floorX ?? mark.x;
  const fy = mark.floorY ?? height * 0.85;
  const rx = (22 + grow * 68) * scale;
  const ry = (6 + grow * 16) * scale;

  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  const pool = ctx.createRadialGradient(fx, fy, 2, fx, fy, rx);
  pool.addColorStop(0, 'rgba(55, 4, 12, 0.94)');
  pool.addColorStop(0.65, 'rgba(115, 10, 20, 0.82)');
  pool.addColorStop(1, 'rgba(115, 10, 20, 0)');
  ctx.fillStyle = pool;
  ctx.beginPath();
  ctx.ellipse(fx, fy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = `rgba(255, 160, 160, ${0.14 * grow})`;
  ctx.beginPath();
  ctx.ellipse(fx - rx * 0.18, fy - ry * 0.22, rx * 0.36, ry * 0.25, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Wall/body bullet impact dust cloud with radial concrete/fabric debris chunks.
 */
export function drawImpactDustEffect(
  ctx: CanvasRenderingContext2D,
  mark: VfxMark,
  elapsed: number,
): void {
  if (elapsed > 2.1) return;
  const seed = mark.id * 43;
  const scale = Math.max(0.5, Math.min(2.5, mark.scale ?? 1));
  const progress = Math.min(1, elapsed / 2.1);
  const fade = Math.max(0, 1 - Math.pow(progress, 1.35));

  ctx.save();
  ctx.translate(mark.x, mark.y);

  // Expanding volumetric dust puffs (screen)
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 9; i += 1) {
    const a = rnd(seed + i * 7) * Math.PI * 2;
    const dist = (10 + rnd(seed + i * 11) * 78) * Math.pow(progress, 0.55) * scale;
    const px = Math.cos(a) * dist;
    const py = Math.sin(a) * dist - progress * 24 * scale;
    const r = (18 + rnd(seed + i * 13) * 36) * (0.65 + progress * 1.15) * scale;
    const grad = ctx.createRadialGradient(px, py, 2, px, py, r);
    grad.addColorStop(0, `rgba(214, 211, 209, ${0.34 * fade})`);
    grad.addColorStop(0.5, `rgba(168, 162, 158, ${0.18 * fade})`);
    grad.addColorStop(1, 'rgba(120, 113, 108, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Flying concrete/fabric chunks with gravity
  ctx.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 16; i += 1) {
    const a = (rnd(seed + 100 + i * 5) - 0.5) * Math.PI * 1.6 - Math.PI * 0.5;
    const speed = (90 + rnd(seed + 100 + i * 9) * 260) * scale;
    const dx = Math.cos(a) * speed * elapsed;
    const dy = Math.sin(a) * speed * elapsed + 420 * elapsed * elapsed;
    const size = (2.2 + rnd(seed + 100 + i * 11) * 4.5) * scale;
    ctx.save();
    ctx.translate(dx, dy);
    ctx.rotate(elapsed * (4 + i));
    ctx.globalAlpha = fade;
    ctx.fillStyle = i % 3 === 0 ? '#57534e' : '#a8a29e';
    ctx.fillRect(-size * 0.5, -size * 0.35, size, size * 0.7);
    ctx.restore();
  }
  ctx.restore();
}

/**
 * High-velocity metallic spark burst with white-hot core and orange streaks.
 */
export function drawSparkBurstEffect(
  ctx: CanvasRenderingContext2D,
  mark: VfxMark,
  elapsed: number,
): void {
  if (elapsed > 1.1) return;
  const seed = mark.id * 59;
  const scale = Math.max(0.5, Math.min(2.5, mark.scale ?? 1));
  const fade = Math.max(0, 1 - elapsed / 1.1);

  ctx.save();
  ctx.translate(mark.x, mark.y);
  ctx.globalCompositeOperation = 'lighter';

  if (elapsed < 0.14) {
    const flash = 1 - elapsed / 0.14;
    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 52 * scale);
    g.addColorStop(0, `rgba(255,255,255,${0.9 * flash})`);
    g.addColorStop(0.4, `rgba(251,191,36,${0.6 * flash})`);
    g.addColorStop(1, 'rgba(249,115,22,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 52 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.lineCap = 'round';
  for (let i = 0; i < 34; i += 1) {
    const a = rnd(seed + i * 11) * Math.PI * 2;
    const speed = (140 + rnd(seed + i * 17) * 440) * scale;
    const vx = Math.cos(a) * speed;
    const vy = Math.sin(a) * speed - 60 * scale;
    const x1 = vx * elapsed;
    const y1 = vy * elapsed + 380 * elapsed * elapsed;
    const dtPrev = Math.max(0, elapsed - 0.036);
    const x0 = vx * dtPrev;
    const y0 = vy * dtPrev + 380 * dtPrev * dtPrev;
    ctx.strokeStyle = i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? '#fde047' : '#fb923c';
    ctx.globalAlpha = fade * (0.45 + rnd(seed + i * 23) * 0.55);
    ctx.lineWidth = (1.1 + rnd(seed + i * 7) * 1.9) * scale;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Predator-style Optical Invisibility:
 * replaces the segmented body silhouette with wave-refracted background pixels,
 * movement-amplified distortion ripples, and chromatic aberration rim edges.
 */
export function drawOpticalInvisibilityEffect(
  ctx: CanvasRenderingContext2D,
  mark: VfxMark,
  elapsed: number,
  width: number,
  height: number,
  subjectMask: HTMLCanvasElement | null | undefined,
  sourceFrameCanvas: HTMLCanvasElement | null | undefined,
  velocity: { x: number; y: number } = { x: 0, y: 0 },
): void {
  const speed = Math.hypot(velocity.x, velocity.y);
  const shimmerBoost = 1 + Math.min(1.8, speed / 260);
  const src = sourceFrameCanvas ?? ctx.canvas;

  cloakWorkCanvas = ensureScratch(cloakWorkCanvas, width, height);
  cloakRCanvas = ensureScratch(cloakRCanvas, width, height);
  cloakBCanvas = ensureScratch(cloakBCanvas, width, height);
  if (cloakWorkCanvas && !cloakWorkCtx) cloakWorkCtx = cloakWorkCanvas.getContext('2d');
  if (cloakRCanvas && !cloakRCtx) cloakRCtx = cloakRCanvas.getContext('2d');
  if (cloakBCanvas && !cloakBCtx) cloakBCtx = cloakBCanvas.getContext('2d');
  if (!cloakWorkCanvas || !cloakWorkCtx || !cloakRCanvas || !cloakRCtx || !cloakBCanvas || !cloakBCtx) return;

  const wctx = cloakWorkCtx;
  wctx.save();
  wctx.setTransform(1, 0, 0, 1, 0, 0);
  wctx.clearRect(0, 0, width, height);

  // Build silhouette clip (real MediaPipe subject mask if available, else soft oval fallback around mark)
  if (subjectMask && subjectMask.width > 0 && subjectMask.height > 0) {
    // Draw zoomed/shifted wave strips of the background to simulate optical bending
    const band = 8;
    const amp = 9 * shimmerBoost;
    for (let sy = 0; sy < height; sy += band) {
      const wave = Math.sin(sy * 0.045 - elapsed * 9.5) * 0.65 + Math.cos(sy * 0.095 + elapsed * 14) * 0.35;
      const dx = wave * amp;
      wctx.drawImage(src, 0, sy, width, band, dx, sy, width, band);
    }
    wctx.globalCompositeOperation = 'destination-in';
    wctx.drawImage(subjectMask, 0, 0, width, height);
    wctx.restore();

    // Composite refracted cloak over the subject
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 0.92;
    ctx.drawImage(cloakWorkCanvas, 0, 0);

    // Chromatic aberration shimmer rim (cyan & crimson edge split)
    cloakRCtx.setTransform(1, 0, 0, 1, 0, 0);
    cloakRCtx.clearRect(0, 0, width, height);
    cloakRCtx.drawImage(subjectMask, 0, 0, width, height);
    cloakRCtx.globalCompositeOperation = 'source-in';
    cloakRCtx.fillStyle = 'rgba(34, 211, 238, 0.42)';
    cloakRCtx.fillRect(0, 0, width, height);
    cloakRCtx.globalCompositeOperation = 'destination-out';
    cloakRCtx.drawImage(subjectMask, -3 * shimmerBoost, 0, width, height);
    cloakRCtx.globalCompositeOperation = 'source-over';

    cloakBCtx.setTransform(1, 0, 0, 1, 0, 0);
    cloakBCtx.clearRect(0, 0, width, height);
    cloakBCtx.drawImage(subjectMask, 0, 0, width, height);
    cloakBCtx.globalCompositeOperation = 'source-in';
    cloakBCtx.fillStyle = 'rgba(244, 63, 94, 0.36)';
    cloakBCtx.fillRect(0, 0, width, height);
    cloakBCtx.globalCompositeOperation = 'destination-out';
    cloakBCtx.drawImage(subjectMask, 3 * shimmerBoost, 0, width, height);
    cloakBCtx.globalCompositeOperation = 'source-over';

    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.7;
    ctx.drawImage(cloakRCanvas, 0, 0);
    ctx.drawImage(cloakBCanvas, 0, 0);
    ctx.restore();
    return;
  }

  // Graceful fallback shimmer bubble when segmentation mask is still warming up
  wctx.restore();
  const radius = 110 * (mark.scale ?? 1);
  drawHeatHazeDisplacement(ctx, mark.x, mark.y, radius, elapsed, mark.id * 11, 8 * shimmerBoost, width, height);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.38)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(mark.x, mark.y, radius * 0.56, radius * 0.9, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.28)';
  ctx.beginPath();
  ctx.ellipse(mark.x + 3, mark.y, radius * 0.56, radius * 0.9, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawRealisticFlameTongue(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  height: number,
  phase: number,
  alpha = 0.85,
): void {
  const sway = Math.sin(phase) * radius * 0.5;
  const curl1 = Math.sin(phase * 1.9 + 0.6) * radius * 0.52;
  const curl2 = Math.cos(phase * 2.6 + 1.2) * radius * 0.38;
  const tipX = x + sway + curl1 * 0.6;
  const tipY = y - height;

  const trace = (ws: number, hs: number, ox: number, extra: number) => {
    const r = radius * ws;
    const h = height * hs;
    ctx.beginPath();
    ctx.moveTo(x + ox - r * 0.86, y + r * 0.16);
    ctx.bezierCurveTo(
      x + ox - r * 1.28, y - h * 0.24,
      x + ox - r * 0.68 + curl1 * 0.65, y - h * 0.62,
      x + ox + sway * hs + extra, y - h,
    );
    ctx.bezierCurveTo(
      x + ox + r * 0.56 + curl2 * 0.65, y - h * 0.58,
      x + ox + r * 1.2, y - h * 0.2,
      x + ox + r * 0.84, y + r * 0.16,
    );
    ctx.quadraticCurveTo(x + ox, y + r * 0.48, x + ox - r * 0.86, y + r * 0.16);
    ctx.closePath();
  };

  ctx.save();
  // Saturated outer fire body (source-over keeps crimson-orange contrast on bright video!)
  ctx.globalCompositeOperation = 'source-over';
  const outerG = ctx.createLinearGradient(x, y + radius * 0.2, tipX, tipY);
  outerG.addColorStop(0, `rgba(249, 115, 22, ${(alpha * 0.9).toFixed(3)})`);
  outerG.addColorStop(0.46, `rgba(220, 38, 38, ${(alpha * 0.82).toFixed(3)})`);
  outerG.addColorStop(0.84, `rgba(127, 29, 29, ${(alpha * 0.36).toFixed(3)})`);
  outerG.addColorStop(1, 'rgba(69, 10, 10, 0)');
  ctx.fillStyle = outerG;
  trace(1.04, 1.0, 0, curl1 * 0.32);
  ctx.fill();

  // Golden mid sheet
  ctx.globalCompositeOperation = 'screen';
  const midG = ctx.createLinearGradient(x, y, tipX - curl2 * 0.3, y - height * 0.72);
  midG.addColorStop(0, `rgba(254, 240, 138, ${(alpha * 0.95).toFixed(3)})`);
  midG.addColorStop(0.36, `rgba(251, 146, 60, ${(alpha * 0.86).toFixed(3)})`);
  midG.addColorStop(1, 'rgba(234, 88, 12, 0)');
  ctx.fillStyle = midG;
  trace(0.66, 0.74, curl2 * 0.12, -curl2 * 0.4);
  ctx.fill();

  // Incandescent base core
  ctx.globalCompositeOperation = 'lighter';
  const coreG = ctx.createLinearGradient(x, y, x + sway * 0.25, y - height * 0.42);
  coreG.addColorStop(0, `rgba(255, 255, 248, ${(alpha * 0.82).toFixed(3)})`);
  coreG.addColorStop(0.45, `rgba(253, 224, 71, ${(alpha * 0.54).toFixed(3)})`);
  coreG.addColorStop(1, 'rgba(249, 115, 22, 0)');
  ctx.fillStyle = coreG;
  trace(0.36, 0.4, 0, curl1 * 0.12);
  ctx.fill();
  ctx.restore();
}

function drawFlameSegment(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  elapsed: number,
  seed: number,
  scale: number,
): void {
  const steps = 6;
  // Subtle dark rising smoke plumes behind flame tips for realism
  ctx.save();
  for (let s = 0; s < 3; s += 1) {
    const t = (s + 0.5) / 3;
    const sx = ax + (bx - ax) * t + Math.sin(elapsed * 4.5 + seed + s * 2.1) * 14 * scale;
    const sy = ay + (by - ay) * t - (38 + rnd(seed + s * 13) * 32) * scale;
    const sr = (22 + rnd(seed + s * 7) * 14) * scale;
    const sg = ctx.createRadialGradient(sx, sy, 2, sx, sy, sr);
    sg.addColorStop(0, 'rgba(28, 20, 18, 0.26)');
    sg.addColorStop(1, 'rgba(18, 12, 10, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const fireSheet = getRealVfxPlate('fireSheetWide');
  const firePlume = getRealVfxPlate('firePlumeTall');

  if (fireSheet && firePlume) {
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy);
    if (len >= 8) {
      let rawAng = Math.atan2(dy, dx);
      if (rawAng > Math.PI * 0.5) rawAng -= Math.PI;
      else if (rawAng < -Math.PI * 0.5) rawAng += Math.PI;
      const cx = (ax + bx) * 0.5;
      const cy = (ay + by) * 0.5;
      const drawW = Math.max(72 * scale, len * 1.28);
      const drawH = Math.max(82 * scale, drawW * 0.62);
      const leanA = Math.sin(elapsed * 8.4 + seed) * 0.24;
      const leanB = Math.cos(elapsed * 10.1 + seed * 1.3) * 0.26;
      const pulseA = 0.64 + 0.3 * Math.sin(elapsed * 12.2 + seed);
      const pulseB = 0.52 + 0.32 * Math.cos(elapsed * 14.3 + seed * 1.2);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rawAng * 0.44);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      ctx.save();
      ctx.transform(1, 0, leanA, 1, 0, 0);
      if (rnd(seed + 1) > 0.5) ctx.scale(-1, 1);
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = Math.min(1, pulseA);
      ctx.drawImage(fireSheet, -drawW * 0.5, -drawH * 0.72, drawW, drawH);
      ctx.restore();

      ctx.save();
      ctx.transform(1, 0, leanB, 1, Math.sin(elapsed * 5.2 + seed) * 4, 0);
      if (rnd(seed + 1) <= 0.5) ctx.scale(-1, 1);
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = Math.min(0.92, pulseB * 0.85);
      ctx.drawImage(fireSheet, -drawW * 0.45, -drawH * 0.68, drawW * 0.9, drawH * 0.94);
      ctx.restore();
      ctx.restore();
    }

    const aspect = firePlume.width / Math.max(1, firePlume.height);
    for (let i = 0; i < 4; i += 1) {
      const t = (i + 0.5) / 4;
      const px = ax + (bx - ax) * t;
      const py = ay + (by - ay) * t;
      const ph = elapsed * (11.2 + rnd(seed + i * 3) * 3.2) + seed + i * 2.1;
      const drawH = (74 + rnd(seed + i * 9) * 38) * scale * (0.84 + 0.22 * Math.sin(ph));
      const drawW = Math.max(46 * scale, drawH * aspect * 0.76);
      const lean = Math.sin(ph * 0.85) * 0.26;
      ctx.save();
      ctx.translate(px, py + 8 * scale);
      ctx.transform(1, 0, lean, 1, 0, 0);
      if (i % 2 === 1) ctx.scale(-1, 1);
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.88;
      ctx.drawImage(firePlume, -drawW * 0.5, -drawH * 0.94, drawW, drawH);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.36;
      ctx.drawImage(firePlume, -drawW * 0.38, -drawH * 0.76, drawW * 0.76, drawH * 0.82);
      ctx.restore();
    }
  } else {
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const px = ax + (bx - ax) * t;
      const py = ay + (by - ay) * t;
      const phase = elapsed * (12.5 + rnd(seed + i * 3) * 3.5) + seed + i * 2.1;
      const flick = 0.8 + 0.26 * Math.sin(phase * 1.15);
      const r = (14 + rnd(seed + i * 5) * 9) * scale * flick;
      const h = (38 + rnd(seed + i * 9) * 34) * scale * flick;
      drawRealisticFlameTongue(ctx, px, py, r, h, phase, 0.84);
    }
  }

  // Rising curved glowing embers
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (let e = 0; e < 8; e += 1) {
    const cycle = (elapsed * (0.95 + rnd(seed + e * 3) * 0.85) + rnd(seed + e * 7)) % 1;
    const t = rnd(seed + e * 11);
    const drift = Math.sin(elapsed * 8 + e * 2.4) * 18 * cycle;
    const sx = ax + (bx - ax) * t + drift;
    const sy = ay + (by - ay) * t - cycle * 115 * scale;
    ctx.strokeStyle = e % 2 === 0 ? '#fef08a' : '#fb923c';
    ctx.globalAlpha = (1 - cycle) * 0.9;
    ctx.lineWidth = Math.max(1.2, (2.4 - cycle * 1.2) * scale);
    ctx.beginPath();
    ctx.moveTo(sx - drift * 0.14, sy + 7 * scale);
    ctx.lineTo(sx, sy);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Wraps both full arms (shoulder -> elbow -> wrist -> hand) and chest seam in living ascending fire
 * with realistic multi-layered cubic-Bezier flames, dark rising smoke, heat haze, embers,
 * and flickering warm lighting onto the body.
 */
export function drawArmFireWrapEffect(
  ctx: CanvasRenderingContext2D,
  mark: VfxMark,
  elapsed: number,
  width: number,
  height: number,
  poseLandmarks?: ArmPosePoint[][],
): void {
  const scale = Math.max(0.45, Math.min(2.6, mark.scale ?? 1));
  const pose = poseLandmarks?.[0];
  const segments: Array<[ArmPosePoint, ArmPosePoint]> = [];

  if (pose && pose.length >= 21) {
    const toPx = (idx: number): ArmPosePoint | null => {
      const p = pose[idx];
      if (!p || (typeof p.visibility === 'number' && p.visibility < 0.25)) return null;
      return { x: p.x * width, y: p.y * height, visibility: p.visibility };
    };
    const leftChains: Array<[number, number]> = [[11, 13], [13, 15], [15, 19]];
    const rightChains: Array<[number, number]> = [[12, 14], [14, 16], [16, 20]];
    for (const [s, e] of [...leftChains, ...rightChains]) {
      const a = toPx(s);
      const b = toPx(e);
      if (a && b) segments.push([a, b]);
    }
    const ls = toPx(11);
    const rs = toPx(12);
    if (ls && rs) {
      // Shoulder/clavicle mantle connects arms cleanly across upper chest
      segments.push([
        { x: ls.x * 0.8 + rs.x * 0.2, y: ls.y * 0.8 + rs.y * 0.2 },
        { x: rs.x * 0.8 + ls.x * 0.2, y: rs.y * 0.8 + ls.y * 0.2 },
      ]);
    }
  }

  // Fallback twin flame arms around mark position while PoseLandmarker loads
  if (segments.length === 0) {
    segments.push(
      [{ x: mark.x - 56 * scale, y: mark.y - 30 * scale }, { x: mark.x - 102 * scale, y: mark.y + 72 * scale }],
      [{ x: mark.x + 56 * scale, y: mark.y - 30 * scale }, { x: mark.x + 102 * scale, y: mark.y + 72 * scale }],
    );
  }

  // Heat haze distortion behind each arm cluster
  for (let i = 0; i < segments.length; i += 2) {
    const midX = (segments[i][0].x + segments[i][1].x) * 0.5;
    const midY = (segments[i][0].y + segments[i][1].y) * 0.5;
    drawHeatHazeDisplacement(ctx, midX, midY - 12, 72 * scale, elapsed, mark.id * 17 + i, 3.8, width, height);
  }

  segments.forEach(([a, b], idx) => {
    drawFlameSegment(ctx, a.x, a.y, b.x, b.y, elapsed, mark.id * 37 + idx * 19, scale);
  });

  // Flickering warm bounce light on torso
  const midX = segments.reduce((sum, [a, b]) => sum + a.x + b.x, 0) / (segments.length * 2);
  const midY = segments.reduce((sum, [a, b]) => sum + a.y + b.y, 0) / (segments.length * 2);
  const flicker = 0.78 + 0.22 * Math.sin(elapsed * 26 + mark.id);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const glow = ctx.createRadialGradient(midX, midY, 10, midX, midY, 220 * scale);
  glow.addColorStop(0, `rgba(255, 165, 62, ${0.32 * flicker})`);
  glow.addColorStop(0.55, `rgba(234, 88, 12, ${0.14 * flicker})`);
  glow.addColorStop(1, 'rgba(234, 88, 12, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(midX, midY, 220 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function getEyeCenter(
  landmarks: FaceLandmarkPoint[],
  irisIndex: number,
  leftCorner: number,
  rightCorner: number,
  width: number,
  height: number,
): { x: number; y: number; radius: number } | null {
  const c1 = landmarks[leftCorner];
  const c2 = landmarks[rightCorner];
  if (!c1 || !c2) return null;
  const iris = landmarks[irisIndex];
  const x = (iris ? iris.x : (c1.x + c2.x) * 0.5) * width;
  const y = (iris ? iris.y : (c1.y + c2.y) * 0.5) * height;
  const eyeWidth = Math.hypot((c2.x - c1.x) * width, (c2.y - c1.y) * height);
  return { x, y, radius: Math.max(6, eyeWidth * 0.36) };
}

/**
 * Multi-mode face-tracked Eye VFX:
 * fire, laser, energyBlue, energyRed, zombieVeins, and glowTrail with eyelid lighting & motion trails.
 */
export function drawEyeVfxEffect(
  ctx: CanvasRenderingContext2D,
  mark: VfxMark,
  elapsed: number,
  width: number,
  height: number,
  landmarks: FaceLandmarkPoint[],
  velocity: { x: number; y: number } = { x: 0, y: 0 },
): void {
  const mode: EyeVfxMode = mark.eyeVfxMode ?? 'fire';
  const leftEye = getEyeCenter(landmarks, 468, 33, 133, width, height);
  const rightEye = getEyeCenter(landmarks, 473, 362, 263, width, height);
  const eyes = [leftEye, rightEye].filter((e): e is { x: number; y: number; radius: number } => e !== null);
  if (eyes.length === 0) return;

  const palette = mode === 'fire'
    ? { outer: '#ea580c', mid: '#fb923c', rgb: '255,140,40' }
    : mode === 'laser'
      ? { outer: '#e11d48', mid: '#fb7185', rgb: '255,60,96' }
      : mode === 'energyBlue'
        ? { outer: '#0284c7', mid: '#38bdf8', rgb: '56,189,248' }
        : mode === 'energyRed'
          ? { outer: '#b91c1c', mid: '#ef4444', rgb: '239,68,68' }
          : mode === 'zombieVeins'
            ? { outer: '#15803d', mid: '#4ade80', rgb: '74,222,128' }
            : { outer: '#c026d3', mid: '#e879f9', rgb: '232,121,249' };

  const pulse = 0.8 + 0.2 * Math.sin(elapsed * 18 + mark.id);
  const speed = Math.hypot(velocity.x, velocity.y);

  for (let i = 0; i < eyes.length; i += 1) {
    const eye = eyes[i];
    const r = eye.radius * (mark.scale ?? 1);

    // Eyelid ambient lighting (color-dodge)
    ctx.save();
    ctx.globalCompositeOperation = 'color-dodge';
    const lid = ctx.createRadialGradient(eye.x, eye.y, r * 0.2, eye.x, eye.y, r * 3.8);
    lid.addColorStop(0, `rgba(${palette.rgb}, ${0.52 * pulse})`);
    lid.addColorStop(1, `rgba(${palette.rgb}, 0)`);
    ctx.fillStyle = lid;
    ctx.beginPath();
    ctx.arc(eye.x, eye.y, r * 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Motion trail copies when head/eyes move fast
    if (speed > 28 || mode === 'glowTrail') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const trailSteps = 4;
      const vx = speed > 28 ? -velocity.x * 0.015 : -8 * (i === 0 ? 1 : -1) * Math.sin(elapsed * 5);
      const vy = speed > 28 ? -velocity.y * 0.015 : 0;
      for (let t = trailSteps; t >= 1; t -= 1) {
        ctx.globalAlpha = 0.22 / t;
        ctx.fillStyle = palette.mid;
        ctx.beginPath();
        ctx.arc(eye.x + vx * t, eye.y + vy * t, r * (1 + t * 0.12), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Core glow + iris
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const iris = ctx.createRadialGradient(eye.x, eye.y, 1, eye.x, eye.y, r * 1.9);
    iris.addColorStop(0, '#ffffff');
    iris.addColorStop(0.32, palette.mid);
    iris.addColorStop(0.7, palette.outer);
    iris.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = iris;
    ctx.beginPath();
    ctx.arc(eye.x, eye.y, r * 1.9, 0, Math.PI * 2);
    ctx.fill();

    if (mode === 'fire') {
      for (let f = 0; f < 4; f += 1) {
        const flick = 0.75 + 0.25 * Math.sin(elapsed * 24 + f * 1.9 + i);
        const fx = eye.x + (f - 1.5) * r * 0.35;
        const fy = eye.y - r * 0.9 * flick;
        const fg = ctx.createRadialGradient(fx, fy, 1, fx, fy, r * 1.25);
        fg.addColorStop(0, '#fef08a');
        fg.addColorStop(0.5, 'rgba(251,146,60,0.65)');
        fg.addColorStop(1, 'rgba(234,88,12,0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.ellipse(fx, fy, r * 0.55, r * 1.25 * flick, (f - 1.5) * 0.18, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (mode === 'laser') {
      const beamLen = Math.max(width, height) * 0.72;
      const angle = (mark.rotation ?? 0) * Math.PI / 180 + (i === 0 ? -0.04 : 0.04);
      const bx = eye.x + Math.cos(angle) * beamLen;
      const by = eye.y + Math.sin(angle) * beamLen;
      ctx.lineCap = 'round';
      ctx.strokeStyle = palette.outer;
      ctx.lineWidth = r * 1.75;
      ctx.globalAlpha = 0.38 * pulse;
      ctx.beginPath();
      ctx.moveTo(eye.x, eye.y);
      ctx.lineTo(bx, by);
      ctx.stroke();

      ctx.strokeStyle = palette.mid;
      ctx.lineWidth = r * 0.85;
      ctx.globalAlpha = 0.82;
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2, r * 0.34);
      ctx.globalAlpha = 1;
      ctx.stroke();
    } else if (mode === 'energyBlue' || mode === 'energyRed') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      for (let a = 0; a < 5; a += 1) {
        const ang = (a / 5) * Math.PI * 2 + elapsed * 9 + i;
        ctx.beginPath();
        ctx.moveTo(eye.x, eye.y);
        const mx = eye.x + Math.cos(ang + 0.2) * r * 1.3;
        const my = eye.y + Math.sin(ang + 0.2) * r * 1.3;
        ctx.lineTo(mx, my);
        ctx.lineTo(eye.x + Math.cos(ang) * r * 2.4, eye.y + Math.sin(ang) * r * 2.4);
        ctx.stroke();
      }
    } else if (mode === 'zombieVeins') {
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.72)';
      ctx.lineWidth = 1.5;
      for (let v = 0; v < 6; v += 1) {
        const ang = (v / 6) * Math.PI * 2 + 0.35;
        ctx.beginPath();
        ctx.moveTo(eye.x + Math.cos(ang) * r * 0.8, eye.y + Math.sin(ang) * r * 0.8);
        ctx.quadraticCurveTo(
          eye.x + Math.cos(ang + 0.25) * r * 2.2,
          eye.y + Math.sin(ang + 0.25) * r * 2.2,
          eye.x + Math.cos(ang) * r * 3.4,
          eye.y + Math.sin(ang) * r * 3.4,
        );
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}
