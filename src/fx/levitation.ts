import { DEFAULT_TIMED_EFFECT_DURATION } from './effectTiming';

export type LevitationMode = 'hover' | 'rise' | 'pulse' | 'manual';

export interface LevitationSettings {
  enabled: boolean;
  /** Video playhead time when this effect starts. */
  startTime: number;
  /** Seconds this effect remains active on the timeline. */
  duration: number;
  mode: LevitationMode;
  /** Fraction of canvas height to lift the character (0.02..0.38) */
  height: number;
  /** Fraction of canvas height for smooth hover oscillation (0..0.08) */
  bobAmplitude: number;
  /** Animation speed multiplier (0.2..3) */
  speed: number;
  /** Max subtle sway angle in degrees (0..8) */
  tilt: number;
  powerColor: string;
  powerSecondaryColor: string;
  auraIntensity: number;
  rings: boolean;
  particles: boolean;
  lightning: boolean;
  shadow: boolean;
  /** Strength of background cavity fill behind the lifted body (0..1) */
  fillStrength: number;
  /** Softness of cutout edge in pixels (0..1 -> 0..6px) */
  feather: number;
}

export const DEFAULT_LEVITATION: LevitationSettings = {
  enabled: false,
  startTime: 0,
  duration: DEFAULT_TIMED_EFFECT_DURATION,
  mode: 'hover',
  height: 0.14,
  bobAmplitude: 0.025,
  speed: 1.0,
  tilt: 2.2,
  powerColor: '#22d3ee',
  powerSecondaryColor: '#e0f2fe',
  auraIntensity: 0.72,
  rings: true,
  particles: true,
  lightning: true,
  shadow: true,
  fillStrength: 0.85,
  feather: 0.45,
};

export interface LevitationPreset {
  id: string;
  label: string;
  powerColor: string;
  powerSecondaryColor: string;
  mode: LevitationMode;
  height: number;
  auraIntensity: number;
  lightning: boolean;
}

export const LEVITATION_PRESETS: ReadonlyArray<LevitationPreset> = [
  { id: 'telekinesisCyan', label: 'Telequinesis', powerColor: '#22d3ee', powerSecondaryColor: '#e0f2fe', mode: 'hover', height: 0.15, auraIntensity: 0.76, lightning: true },
  { id: 'demonCrimson', label: 'Poseído Rojo', powerColor: '#ef4444', powerSecondaryColor: '#fde047', mode: 'hover', height: 0.17, auraIntensity: 0.82, lightning: true },
  { id: 'mysticViolet', label: 'Fuerza Violeta', powerColor: '#a855f7', powerSecondaryColor: '#f5d0fe', mode: 'pulse', height: 0.16, auraIntensity: 0.8, lightning: true },
  { id: 'godGold', label: 'Dios Dorado', powerColor: '#f59e0b', powerSecondaryColor: '#fef9c3', mode: 'rise', height: 0.2, auraIntensity: 0.84, lightning: false },
  { id: 'radioactiveGreen', label: 'Energía Verde', powerColor: '#22c55e', powerSecondaryColor: '#dcfce7', mode: 'hover', height: 0.14, auraIntensity: 0.74, lightning: true },
  { id: 'shadowVoid', label: 'Sombra Oscura', powerColor: '#6366f1', powerSecondaryColor: '#0f172a', mode: 'hover', height: 0.18, auraIntensity: 0.68, lightning: false },
];

export const LEVITATION_MODES: ReadonlyArray<{ id: LevitationMode; label: string }> = [
  { id: 'hover', label: 'Flotar' },
  { id: 'rise', label: 'Subir' },
  { id: 'pulse', label: 'Pulso' },
  { id: 'manual', label: 'Fijo' },
];

export function normalizeLevitation(input?: Partial<LevitationSettings> | null): LevitationSettings {
  const clamp = (v: unknown, min: number, max: number, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
  const isHex = (c: unknown): c is string => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c);
  const mode: LevitationMode = input?.mode === 'hover' || input?.mode === 'rise' || input?.mode === 'pulse' || input?.mode === 'manual'
    ? input.mode
    : DEFAULT_LEVITATION.mode;
  return {
    enabled: Boolean(input?.enabled),
    startTime: clamp(input?.startTime, 0, 36000, DEFAULT_LEVITATION.startTime),
    duration: clamp(input?.duration, 0.2, 36000, DEFAULT_LEVITATION.duration),
    mode,
    height: clamp(input?.height, 0.02, 0.38, DEFAULT_LEVITATION.height),
    bobAmplitude: clamp(input?.bobAmplitude, 0, 0.08, DEFAULT_LEVITATION.bobAmplitude),
    speed: clamp(input?.speed, 0.2, 3, DEFAULT_LEVITATION.speed),
    tilt: clamp(input?.tilt, 0, 8, DEFAULT_LEVITATION.tilt),
    powerColor: isHex(input?.powerColor) ? input.powerColor : DEFAULT_LEVITATION.powerColor,
    powerSecondaryColor: isHex(input?.powerSecondaryColor) ? input.powerSecondaryColor : DEFAULT_LEVITATION.powerSecondaryColor,
    auraIntensity: clamp(input?.auraIntensity, 0, 1, DEFAULT_LEVITATION.auraIntensity),
    rings: input?.rings ?? DEFAULT_LEVITATION.rings,
    particles: input?.particles ?? DEFAULT_LEVITATION.particles,
    lightning: input?.lightning ?? DEFAULT_LEVITATION.lightning,
    shadow: input?.shadow ?? DEFAULT_LEVITATION.shadow,
    fillStrength: clamp(input?.fillStrength, 0, 1, DEFAULT_LEVITATION.fillStrength),
    feather: clamp(input?.feather, 0, 1, DEFAULT_LEVITATION.feather),
  };
}

export interface LevitationTransform {
  liftPx: number;
  tiltRad: number;
  pivotX: number;
  pivotY: number;
}

export interface LevitationBuffers {
  sourceCanvas: HTMLCanvasElement;
  personCanvas: HTMLCanvasElement;
  auraCanvas: HTMLCanvasElement;
  inpaintLowCanvas: HTMLCanvasElement;
  inpaintMaskCanvas: HTMLCanvasElement;
  bgCleanCanvas: HTMLCanvasElement;
  dilatedMaskCanvas: HTMLCanvasElement;
  smoothBounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    centerX: number;
    centerY: number;
    bodyW: number;
    bodyH: number;
  } | null;
}

export function createLevitationBuffers(): LevitationBuffers {
  return {
    sourceCanvas: document.createElement('canvas'),
    personCanvas: document.createElement('canvas'),
    auraCanvas: document.createElement('canvas'),
    inpaintLowCanvas: document.createElement('canvas'),
    inpaintMaskCanvas: document.createElement('canvas'),
    bgCleanCanvas: document.createElement('canvas'),
    dilatedMaskCanvas: document.createElement('canvas'),
    smoothBounds: null,
  };
}

function ensureCanvasSize(canvas: HTMLCanvasElement, w: number, h: number): CanvasRenderingContext2D | null {
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  return canvas.getContext('2d');
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = Number.parseInt(clean, 16);
  if (!Number.isFinite(num)) return [34, 211, 238];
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

interface MaskBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  centerX: number;
  centerY: number;
  bodyW: number;
  bodyH: number;
}

function measureMaskBounds(maskCanvas: HTMLCanvasElement, w: number, h: number): MaskBounds | null {
  const mw = maskCanvas.width;
  const mh = maskCanvas.height;
  if (mw <= 0 || mh <= 0) return null;
  const mctx = maskCanvas.getContext('2d', { willReadFrequently: true });
  if (!mctx) return null;
  let data: Uint8ClampedArray;
  try {
    data = mctx.getImageData(0, 0, mw, mh).data;
  } catch {
    return null;
  }
  const stepX = Math.max(1, Math.floor(mw / 64));
  const stepY = Math.max(1, Math.floor(mh / 64));
  let minX = mw;
  let maxX = -1;
  let minY = mh;
  let maxY = -1;
  let hits = 0;

  for (let y = 0; y < mh; y += stepY) {
    for (let x = 0; x < mw; x += stepX) {
      const alpha = data[(y * mw + x) * 4 + 3] ?? 0;
      if (alpha > 110) {
        hits += 1;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (hits < 8 || maxX <= minX || maxY <= minY) return null;

  const sx = w / mw;
  const sy = h / mh;
  const bx0 = minX * sx;
  const bx1 = (maxX + stepX) * sx;
  const by0 = minY * sy;
  const by1 = (maxY + stepY) * sy;
  return {
    minX: Math.max(0, bx0),
    maxX: Math.min(w, bx1),
    minY: Math.max(0, by0),
    maxY: Math.min(h, by1),
    centerX: (bx0 + bx1) * 0.5,
    centerY: (by0 + by1) * 0.5,
    bodyW: Math.max(24, bx1 - bx0),
    bodyH: Math.max(36, by1 - by0),
  };
}

function drawLightningArc(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  secondary: string,
  seed: number,
  widthScale: number,
): void {
  const segments = 6;
  const pts: Array<{ x: number; y: number }> = [{ x: x0, y: y0 }];
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  for (let i = 1; i < segments; i += 1) {
    const t = i / segments;
    const jitter = (seededRand(seed + i * 17.3) - 0.5) * len * 0.28;
    pts.push({
      x: x0 + dx * t + nx * jitter,
      y: y0 + dy * t + ny * jitter,
    });
  }
  pts.push({ x: x1, y: y1 });

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outer glow
  ctx.strokeStyle = rgba(color, 0.55);
  ctx.lineWidth = Math.max(2, widthScale * 4.2);
  ctx.beginPath();
  ctx.moveTo(pts[0]!.x, pts[0]!.y);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i]!.x, pts[i]!.y);
  ctx.stroke();

  // Hot core
  ctx.strokeStyle = rgba(secondary, 0.92);
  ctx.lineWidth = Math.max(0.8, widthScale * 1.4);
  ctx.stroke();
  ctx.restore();
}

/**
 * Superpower Levitation engine: separates the segmented person from the background,
 * softly fills the vacated silhouette cavity, draws dynamic ground shadow + glowing
 * levitation rings + rising energy particles + body aura + lightning arcs, and lifts
 * the character (along with any face effects already painted on the frame!).
 * Runs on the main canvas so it appears identically in preview and exported video.
 */
export function drawSuperpowerLevitation(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  subjectMaskCanvas: HTMLCanvasElement | null,
  settings: LevitationSettings,
  time: number,
  buffers: LevitationBuffers,
): LevitationTransform | null {
  if (!settings.enabled || !subjectMaskCanvas || subjectMaskCanvas.width <= 0 || subjectMaskCanvas.height <= 0) {
    buffers.smoothBounds = null;
    return null;
  }

  const rawBounds = measureMaskBounds(subjectMaskCanvas, w, h);
  if (!rawBounds) return null;

  // Smooth bounding box across frames so rings/shadow/aura never jitter like a cut-and-paste sticker
  if (!buffers.smoothBounds) {
    buffers.smoothBounds = { ...rawBounds };
  } else {
    const k = 0.28;
    const sb = buffers.smoothBounds;
    sb.minX += (rawBounds.minX - sb.minX) * k;
    sb.maxX += (rawBounds.maxX - sb.maxX) * k;
    sb.minY += (rawBounds.minY - sb.minY) * k;
    sb.maxY += (rawBounds.maxY - sb.maxY) * k;
    sb.centerX = (sb.minX + sb.maxX) * 0.5;
    sb.centerY = (sb.minY + sb.maxY) * 0.5;
    sb.bodyW = Math.max(24, sb.maxX - sb.minX);
    sb.bodyH = Math.max(36, sb.maxY - sb.minY);
  }
  const bounds = buffers.smoothBounds;

  // 1) Snapshot current composited frame (already includes horror contact lenses!)
  const sourceCtx = ensureCanvasSize(buffers.sourceCanvas, w, h);
  const personCtx = ensureCanvasSize(buffers.personCanvas, w, h);
  if (!sourceCtx || !personCtx) return null;

  sourceCtx.clearRect(0, 0, w, h);
  sourceCtx.drawImage(ctx.canvas, 0, 0, w, h);

  // 2) Cut out the person cleanly with optional feathering
  const featherPx = Math.round(settings.feather * 5);
  personCtx.save();
  personCtx.clearRect(0, 0, w, h);
  if (featherPx > 0) {
    personCtx.filter = `blur(${featherPx}px)`;
  }
  personCtx.drawImage(subjectMaskCanvas, 0, 0, w, h);
  personCtx.filter = 'none';
  personCtx.globalCompositeOperation = 'source-in';
  personCtx.drawImage(buffers.sourceCanvas, 0, 0, w, h);
  personCtx.restore();

  // 3) Compute lift motion & gentle power sway
  const speed = settings.speed;
  const baseLift = settings.height * h;
  const bob = Math.sin(time * speed * 2.1) * settings.bobAmplitude * h;
  let liftPx = baseLift + bob;
  if (settings.mode === 'rise') {
    const cycle = (time * speed * 0.28) % 1;
    // Smooth ease-out takeoff, brief hover at top, soft descend
    const wave = cycle < 0.7 ? Math.sin((cycle / 0.7) * Math.PI * 0.5) : 1 - Math.sin(((cycle - 0.7) / 0.3) * Math.PI * 0.5);
    liftPx = baseLift * (0.2 + 0.85 * wave) + bob * 0.55;
  } else if (settings.mode === 'pulse') {
    const surge = Math.pow(0.5 + 0.5 * Math.sin(time * speed * 3.1), 1.6);
    liftPx = baseLift * (0.55 + 0.55 * surge) + bob * 0.4;
  } else if (settings.mode === 'manual') {
    liftPx = baseLift;
  }
  liftPx = Math.max(0, Math.min(h * 0.48, liftPx));
  const liftNorm = Math.max(0, Math.min(1, liftPx / Math.max(1, h * 0.28)));
  const tiltRad = (Math.sin(time * speed * 1.15) * settings.tilt * Math.PI) / 180;

  // 4) Draw base background with clean silhouette cavity fill so no double ghost remains
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(buffers.sourceCanvas, 0, 0, w, h);

  if (settings.fillStrength > 0.02 && liftPx > 2) {
    // Row-by-row horizontal neighbor interpolation removes the person cleanly while keeping walls/floors straight!
    const lw = Math.max(64, Math.round(w / 6));
    const lh = Math.max(36, Math.round(h / 6));
    const lowCtx = ensureCanvasSize(buffers.inpaintLowCanvas, lw, lh);
    const lowMaskCtx = ensureCanvasSize(buffers.inpaintMaskCanvas, lw, lh);
    const bgCleanCtx = ensureCanvasSize(buffers.bgCleanCanvas, lw, lh);
    const dilateCtx = ensureCanvasSize(buffers.dilatedMaskCanvas, w, h);
    if (lowCtx && lowMaskCtx && bgCleanCtx && dilateCtx) {
      lowMaskCtx.clearRect(0, 0, lw, lh);
      lowMaskCtx.filter = 'blur(2px)';
      lowMaskCtx.drawImage(subjectMaskCanvas, 0, 0, lw, lh);
      lowMaskCtx.filter = 'none';

      lowCtx.clearRect(0, 0, lw, lh);
      lowCtx.drawImage(buffers.sourceCanvas, 0, 0, lw, lh);

      const srcImg = lowCtx.getImageData(0, 0, lw, lh);
      const maskImg = lowMaskCtx.getImageData(0, 0, lw, lh);
      const sd = srcImg.data;
      const md = maskImg.data;

      // Scan each row: find clean background pixels outside the dilated silhouette and interpolate smoothly across the gap
      for (let y = 0; y < lh; y += 1) {
        let x = 0;
        while (x < lw) {
          const mAlpha = md[(y * lw + x) * 4 + 3] ?? 0;
          if (mAlpha < 28) {
            x += 1;
            continue;
          }
          const gapStart = x;
          while (x < lw && (md[(y * lw + x) * 4 + 3] ?? 0) >= 28) {
            x += 1;
          }
          const gapEnd = x - 1;
          const leftIdx = Math.max(0, gapStart - 2);
          const rightIdx = Math.min(lw - 1, gapEnd + 2);
          const hasLeft = gapStart >= 2;
          const hasRight = gapEnd <= lw - 3;

          const lOff = (y * lw + leftIdx) * 4;
          const rOff = (y * lw + rightIdx) * 4;
          const span = Math.max(1, gapEnd - gapStart + 1);
          for (let gx = gapStart; gx <= gapEnd; gx += 1) {
            const gOff = (y * lw + gx) * 4;
            const t = hasLeft && hasRight ? (gx - gapStart) / span : hasLeft ? 0 : 1;
            sd[gOff] = Math.round((sd[lOff] ?? 0) * (1 - t) + (sd[rOff] ?? 0) * t);
            sd[gOff + 1] = Math.round((sd[lOff + 1] ?? 0) * (1 - t) + (sd[rOff + 1] ?? 0) * t);
            sd[gOff + 2] = Math.round((sd[lOff + 2] ?? 0) * (1 - t) + (sd[rOff + 2] ?? 0) * t);
            sd[gOff + 3] = 255;
          }
        }
      }

      lowCtx.putImageData(srcImg, 0, 0);
      bgCleanCtx.save();
      bgCleanCtx.clearRect(0, 0, lw, lh);
      bgCleanCtx.filter = 'blur(2.5px)';
      bgCleanCtx.drawImage(buffers.inpaintLowCanvas, 0, 0, lw, lh);
      bgCleanCtx.filter = 'none';
      bgCleanCtx.restore();

      // Composite filled patch cleanly over the vacated silhouette cavity
      dilateCtx.save();
      dilateCtx.clearRect(0, 0, w, h);
      dilateCtx.filter = `blur(${Math.max(4, Math.round(w * 0.007))}px)`;
      dilateCtx.drawImage(subjectMaskCanvas, 0, 0, w, h);
      dilateCtx.filter = 'none';
      dilateCtx.globalCompositeOperation = 'source-in';
      dilateCtx.drawImage(buffers.bgCleanCanvas, 0, 0, w, h);
      dilateCtx.restore();

      ctx.save();
      ctx.globalAlpha = settings.fillStrength;
      ctx.drawImage(buffers.dilatedMaskCanvas, 0, 0, w, h);
      ctx.restore();
    }
  }

  // Ground anchor beneath the original feet position
  const feetX = bounds.centerX;
  const feetY = Math.min(h - 4, bounds.maxY - Math.min(18, bounds.bodyH * 0.025));
  const rx = Math.max(28, bounds.bodyW * (0.48 + liftNorm * 0.2));
  const ry = Math.max(8, rx * 0.22);

  // 5) Ground shadow + cast superpower light pool
  if (settings.shadow) {
    ctx.save();
    const shadowGrad = ctx.createRadialGradient(feetX, feetY, rx * 0.1, feetX, feetY, rx * (1.05 + liftNorm * 0.28));
    const shadowAlpha = Math.max(0.18, 0.56 - liftNorm * 0.24);
    shadowGrad.addColorStop(0, `rgba(0, 0, 0, ${shadowAlpha.toFixed(3)})`);
    shadowGrad.addColorStop(0.58, `rgba(0, 0, 0, ${(shadowAlpha * 0.48).toFixed(3)})`);
    shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.translate(feetX, feetY);
    ctx.scale(1, ry / Math.max(1, rx));
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.arc(0, 0, rx * (1.05 + liftNorm * 0.28), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (settings.auraIntensity > 0.05) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const poolGrad = ctx.createRadialGradient(feetX, feetY, rx * 0.05, feetX, feetY, rx * 1.15);
    poolGrad.addColorStop(0, rgba(settings.powerSecondaryColor, 0.4 * settings.auraIntensity));
    poolGrad.addColorStop(0.45, rgba(settings.powerColor, 0.26 * settings.auraIntensity));
    poolGrad.addColorStop(1, rgba(settings.powerColor, 0));
    ctx.translate(feetX, feetY);
    ctx.scale(1, ry / Math.max(1, rx));
    ctx.fillStyle = poolGrad;
    ctx.beginPath();
    ctx.arc(0, 0, rx * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 6) Expanding superpower levitation rings beneath the lifted feet
  if (settings.rings) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const ringCount = 3;
    for (let i = 0; i < ringCount; i += 1) {
      const phase = (time * speed * 0.72 + i / ringCount) % 1;
      const rr = rx * (0.42 + phase * 0.92);
      const ryLocal = rr * 0.24;
      const ringY = feetY - liftPx * (0.04 + phase * 0.14);
      const alpha = (1 - phase) * (0.55 + settings.auraIntensity * 0.4);
      ctx.strokeStyle = i % 2 === 0 ? rgba(settings.powerColor, alpha) : rgba(settings.powerSecondaryColor, alpha * 0.85);
      ctx.lineWidth = Math.max(1.2, (1 - phase) * Math.max(2.5, w * 0.004));
      if (i === 1) ctx.setLineDash([Math.max(8, rr * 0.16), Math.max(6, rr * 0.09)]);
      else ctx.setLineDash([]);
      ctx.beginPath();
      ctx.ellipse(feetX, ringY, rr, ryLocal, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  // 7) Anti-gravity particles rising from ground (back layer)
  const drawParticleLayer = (front: boolean) => {
    const count = front ? 14 : 18;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < count; i += 1) {
      const s = i * 31.7 + (front ? 500 : 100);
      const pPhase = (time * speed * (0.35 + seededRand(s) * 0.55) + seededRand(s + 3)) % 1;
      const xSpread = (seededRand(s + 7) - 0.5) * bounds.bodyW * 1.35;
      const px = bounds.centerX + xSpread + Math.sin(time * speed * 2 + s) * 8;
      const py = feetY - pPhase * (bounds.bodyH * 0.95 + liftPx * 1.15);
      const radius = Math.max(1.2, (1 - pPhase * 0.45) * (2.2 + seededRand(s + 13) * Math.max(2, w * 0.0038)));
      const alpha = Math.sin(pPhase * Math.PI) * (0.45 + settings.auraIntensity * 0.5);

      ctx.fillStyle = i % 3 === 0 ? rgba(settings.powerSecondaryColor, alpha) : rgba(settings.powerColor, alpha);
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fill();

      // Short vertical anti-gravity streak
      ctx.strokeStyle = rgba(settings.powerColor, alpha * 0.55);
      ctx.lineWidth = Math.max(0.8, radius * 0.65);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px, py + radius * (3.2 + pPhase * 4.5));
      ctx.stroke();
    }
    ctx.restore();
  };

  if (settings.particles) drawParticleLayer(false);

  // 8) Prepare transformed coordinates for lifted person & silhouette aura
  const pivotX = bounds.centerX;
  const pivotY = bounds.centerY - liftPx;

  // Aura glow behind lifted body
  if (settings.auraIntensity > 0.04) {
    const auraCtx = ensureCanvasSize(buffers.auraCanvas, w, h);
    if (auraCtx) {
      auraCtx.save();
      auraCtx.clearRect(0, 0, w, h);
      auraCtx.drawImage(subjectMaskCanvas, 0, 0, w, h);
      auraCtx.globalCompositeOperation = 'source-in';
      auraCtx.fillStyle = settings.powerColor;
      auraCtx.fillRect(0, 0, w, h);
      auraCtx.restore();

      const pulse = 0.86 + 0.14 * Math.sin(time * speed * 4.4);
      const glowBlur = Math.max(6, Math.round(w * (0.008 + settings.auraIntensity * 0.012)));

      ctx.save();
      ctx.translate(pivotX, pivotY);
      ctx.rotate(tiltRad);
      ctx.scale(1.035, 1.02);
      ctx.translate(-bounds.centerX, -bounds.centerY);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(0.85, settings.auraIntensity * 0.68 * pulse);
      ctx.filter = `blur(${glowBlur}px)`;
      ctx.drawImage(buffers.auraCanvas, 0, 0, w, h);
      ctx.filter = 'none';
      ctx.restore();

      // Tight inner rim aura
      ctx.save();
      ctx.translate(pivotX, pivotY);
      ctx.rotate(tiltRad);
      ctx.scale(1.012, 1.008);
      ctx.translate(-bounds.centerX, -bounds.centerY);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(0.65, settings.auraIntensity * 0.42 * pulse);
      ctx.filter = 'blur(3px)';
      ctx.drawImage(buffers.auraCanvas, 0, 0, w, h);
      ctx.filter = 'none';
      ctx.restore();
    }
  }

  // 9) Draw the lifted character (including horror contact lenses already painted onto sourceCanvas!)
  ctx.save();
  ctx.translate(pivotX, pivotY);
  ctx.rotate(tiltRad);
  ctx.translate(-bounds.centerX, -bounds.centerY);
  ctx.drawImage(buffers.personCanvas, 0, 0, w, h);
  ctx.restore();

  // 10) Crackling superpower lightning arcs around the lifted silhouette
  if (settings.lightning) {
    const tick = Math.floor(time * speed * 11);
    const widthScale = Math.max(0.8, w / 960);
    const arcCount = 4;
    for (let i = 0; i < arcCount; i += 1) {
      const s = tick * 43 + i * 97;
      if (seededRand(s) < 0.25) continue;
      const side = i % 2 === 0 ? -1 : 1;
      const yFrac = 0.25 + seededRand(s + 5) * 0.65;
      const ax0 = bounds.centerX + side * bounds.bodyW * (0.3 + seededRand(s + 9) * 0.14);
      const ay0 = bounds.minY - liftPx + bounds.bodyH * yFrac;
      const ax1 = ax0 + side * bounds.bodyW * (0.08 + seededRand(s + 13) * 0.16);
      const ay1 = ay0 + (seededRand(s + 19) - 0.35) * bounds.bodyH * 0.26;
      drawLightningArc(ctx, ax0, ay0, ax1, ay1, settings.powerColor, settings.powerSecondaryColor, s, widthScale);
    }
    // Under-feet discharge arc
    const fSeed = tick * 71 + 301;
    drawLightningArc(
      ctx,
      feetX - bounds.bodyW * 0.32,
      feetY - liftPx * 0.18,
      feetX + bounds.bodyW * 0.32,
      feetY - liftPx * 0.12,
      settings.powerColor,
      settings.powerSecondaryColor,
      fSeed,
      widthScale * 0.9,
    );
  }

  // 11) Front rising anti-gravity particles
  if (settings.particles) drawParticleLayer(true);

  ctx.restore();
  return { liftPx, tiltRad, pivotX, pivotY };
}
