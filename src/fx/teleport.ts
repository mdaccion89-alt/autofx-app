import type { ArmPosePoint } from './vfx';
import type { LiftTransformOverride } from './fireHands';
import { DEFAULT_TIMED_EFFECT_DURATION } from './effectTiming';

export type TeleportStyle = 'nightcrawler' | 'glitch' | 'portal' | 'disintegrate' | 'lightning' | 'shadow';
export type TeleportMode = 'vanish' | 'appear' | 'blink' | 'manual';

export interface TeleportSettings {
  enabled: boolean;
  /** Video playhead time when this effect starts. */
  startTime: number;
  /** Seconds this effect remains active on the timeline. */
  duration: number;
  style: TeleportStyle;
  mode: TeleportMode;
  color: string;
  secondaryColor: string;
  intensity: number;
  speed: number;
  scale: number;
  /** Manual teleport progress 0 (visible) -> 1 (completely teleported) */
  phase: number;
  /** Epoch timestamp (liveFxTime) when the user clicked the one-shot trigger */
  triggerAt: number | null;
  particles: boolean;
  afterimage: boolean;
  fillStrength: number;
}

export const DEFAULT_TELEPORT: TeleportSettings = {
  enabled: false,
  startTime: 0,
  duration: DEFAULT_TIMED_EFFECT_DURATION,
  style: 'nightcrawler',
  mode: 'blink',
  color: '#a855f7',
  secondaryColor: '#38bdf8',
  intensity: 0.95,
  speed: 1.0,
  scale: 1.0,
  phase: 0.55,
  triggerAt: null,
  particles: true,
  afterimage: true,
  fillStrength: 0.92,
};

export interface TeleportPreset {
  id: TeleportStyle;
  label: string;
  color: string;
  secondaryColor: string;
}

export const TELEPORT_STYLES: ReadonlyArray<TeleportPreset> = [
  { id: 'nightcrawler', label: 'Humo Oscuro', color: '#a855f7', secondaryColor: '#1e1b4b' },
  { id: 'glitch', label: 'Glitch Digital', color: '#22d3ee', secondaryColor: '#f43f5e' },
  { id: 'portal', label: 'Portal Fuego', color: '#f97316', secondaryColor: '#fef08a' },
  { id: 'disintegrate', label: 'Cenizas / Polvo', color: '#fbbf24', secondaryColor: '#78350f' },
  { id: 'lightning', label: 'Rayo Flash', color: '#38bdf8', secondaryColor: '#f0f9ff' },
  { id: 'shadow', label: 'Sombra Terror', color: '#dc2626', secondaryColor: '#09090b' },
];

export const TELEPORT_MODES: ReadonlyArray<{ id: TeleportMode; label: string }> = [
  { id: 'blink', label: 'Salto bucle' },
  { id: 'vanish', label: 'Desaparecer' },
  { id: 'appear', label: 'Aparecer' },
  { id: 'manual', label: 'Manual' },
];

export function normalizeTeleport(input?: Partial<TeleportSettings> | null): TeleportSettings {
  const clamp = (v: unknown, min: number, max: number, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
  const isHex = (c: unknown): c is string => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c);
  const style: TeleportStyle = input?.style && TELEPORT_STYLES.some((s) => s.id === input.style)
    ? input.style
    : DEFAULT_TELEPORT.style;
  const mode: TeleportMode = input?.mode && TELEPORT_MODES.some((m) => m.id === input.mode)
    ? input.mode
    : DEFAULT_TELEPORT.mode;
  return {
    enabled: Boolean(input?.enabled),
    startTime: clamp(input?.startTime, 0, 36000, DEFAULT_TELEPORT.startTime),
    duration: clamp(input?.duration, 0.2, 36000, DEFAULT_TELEPORT.duration),
    style,
    mode,
    color: isHex(input?.color) ? input.color : DEFAULT_TELEPORT.color,
    secondaryColor: isHex(input?.secondaryColor) ? input.secondaryColor : DEFAULT_TELEPORT.secondaryColor,
    intensity: clamp(input?.intensity, 0.2, 1, DEFAULT_TELEPORT.intensity),
    speed: clamp(input?.speed, 0.3, 2.5, DEFAULT_TELEPORT.speed),
    scale: clamp(input?.scale, 0.3, 2.5, DEFAULT_TELEPORT.scale),
    phase: clamp(input?.phase, 0, 1, DEFAULT_TELEPORT.phase),
    triggerAt: typeof input?.triggerAt === 'number' && Number.isFinite(input.triggerAt) ? input.triggerAt : null,
    particles: input?.particles ?? DEFAULT_TELEPORT.particles,
    afterimage: input?.afterimage ?? DEFAULT_TELEPORT.afterimage,
    fillStrength: clamp(input?.fillStrength, 0, 1, DEFAULT_TELEPORT.fillStrength),
  };
}

interface SmoothBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  cx: number;
  cy: number;
  w: number;
  h: number;
}

interface GhostFrame {
  canvas: HTMLCanvasElement;
  cx: number;
  cy: number;
  alpha: number;
  createdAt: number;
}

export interface TeleportBuffers {
  sourceCanvas: HTMLCanvasElement;
  personCanvas: HTMLCanvasElement;
  bgCleanCanvas: HTMLCanvasElement;
  inpaintLowCanvas: HTMLCanvasElement;
  inpaintMaskCanvas: HTMLCanvasElement;
  dilatedMaskCanvas: HTMLCanvasElement;
  fxCanvas: HTMLCanvasElement;
  smoothBox: SmoothBox | null;
  lastMaskTime: number;
  ghosts: GhostFrame[];
  lastGhostTime: number;
}

export function createTeleportBuffers(): TeleportBuffers {
  return {
    sourceCanvas: document.createElement('canvas'),
    personCanvas: document.createElement('canvas'),
    bgCleanCanvas: document.createElement('canvas'),
    inpaintLowCanvas: document.createElement('canvas'),
    inpaintMaskCanvas: document.createElement('canvas'),
    dilatedMaskCanvas: document.createElement('canvas'),
    fxCanvas: document.createElement('canvas'),
    smoothBox: null,
    lastMaskTime: Number.NaN,
    ghosts: [],
    lastGhostTime: Number.NaN,
  };
}

function ensureCtx(canvas: HTMLCanvasElement, w: number, h: number): CanvasRenderingContext2D | null {
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  return canvas.getContext('2d');
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = Number.parseInt(clean, 16);
  if (!Number.isFinite(num)) return [168, 85, 247];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function seededRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function applyLift(pt: { x: number; y: number }, lift: LiftTransformOverride | null | undefined) {
  if (!lift || (Math.abs(lift.liftPx) < 0.01 && Math.abs(lift.tiltRad) < 0.0001)) return pt;
  const dx = pt.x - lift.pivotX;
  const dy = pt.y - (lift.pivotY + lift.liftPx);
  const cos = Math.cos(lift.tiltRad);
  const sin = Math.sin(lift.tiltRad);
  return {
    x: lift.pivotX + dx * cos - dy * sin,
    y: lift.pivotY + dx * sin + dy * cos,
  };
}

function measureBox(
  maskCanvas: HTMLCanvasElement | null,
  poseLandmarks: ArmPosePoint[][] | undefined,
  w: number,
  h: number,
): SmoothBox | null {
  if (maskCanvas && maskCanvas.width > 0 && maskCanvas.height > 0) {
    const mctx = maskCanvas.getContext('2d', { willReadFrequently: true });
    if (mctx) {
      try {
        const mw = maskCanvas.width;
        const mh = maskCanvas.height;
        const data = mctx.getImageData(0, 0, mw, mh).data;
        const sx = Math.max(1, Math.floor(mw / 60));
        const sy = Math.max(1, Math.floor(mh / 60));
        let minX = mw;
        let maxX = -1;
        let minY = mh;
        let maxY = -1;
        let hits = 0;
        for (let y = 0; y < mh; y += sy) {
          for (let x = 0; x < mw; x += sx) {
            if ((data[(y * mw + x) * 4 + 3] ?? 0) > 100) {
              hits += 1;
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        if (hits >= 8 && maxX > minX && maxY > minY) {
          const rx = w / mw;
          const ry = h / mh;
          const bx0 = Math.max(0, minX * rx);
          const bx1 = Math.min(w, (maxX + sx) * rx);
          const by0 = Math.max(0, minY * ry);
          const by1 = Math.min(h, (maxY + sy) * ry);
          return {
            minX: bx0,
            maxX: bx1,
            minY: by0,
            maxY: by1,
            cx: (bx0 + bx1) * 0.5,
            cy: (by0 + by1) * 0.5,
            w: Math.max(36, bx1 - bx0),
            h: Math.max(60, by1 - by0),
          };
        }
      } catch {
        // fallback to pose
      }
    }
  }

  // Rock-solid fallback from pose landmarks if segmentation mask temporarily drops
  const pose = poseLandmarks?.[0];
  if (pose && pose.length >= 17) {
    let minX = 1;
    let maxX = 0;
    let minY = 1;
    let maxY = 0;
    let count = 0;
    for (const lm of pose) {
      if (!lm || (typeof lm.visibility === 'number' && lm.visibility < 0.25)) continue;
      if (lm.x < minX) minX = lm.x;
      if (lm.x > maxX) maxX = lm.x;
      if (lm.y < minY) minY = lm.y;
      if (lm.y > maxY) maxY = lm.y;
      count += 1;
    }
    if (count >= 4) {
      const padX = Math.max(0.06, (maxX - minX) * 0.26);
      const padY = Math.max(0.08, (maxY - minY) * 0.16);
      const bx0 = Math.max(0, (minX - padX) * w);
      const bx1 = Math.min(w, (maxX + padX) * w);
      const by0 = Math.max(0, (minY - padY) * h);
      const by1 = Math.min(h, (maxY + padY * 0.6) * h);
      return {
        minX: bx0,
        maxX: bx1,
        minY: by0,
        maxY: by1,
        cx: (bx0 + bx1) * 0.5,
        cy: (by0 + by1) * 0.5,
        w: Math.max(40, bx1 - bx0),
        h: Math.max(64, by1 - by0),
      };
    }
  }
  return null;
}

/**
 * Inpaints the empty silhouette cavity with horizontal neighboring background pixels
 * so the person genuinely vanishes into the real video scene!
 */
function buildInpaintedBackground(
  buf: TeleportBuffers,
  w: number,
  h: number,
): boolean {
  const lowW = Math.max(64, Math.min(200, Math.round(w / 6)));
  const lowH = Math.max(48, Math.min(120, Math.round(h / 6)));
  const sCtx = ensureCtx(buf.inpaintLowCanvas, lowW, lowH);
  const mCtx = ensureCtx(buf.inpaintMaskCanvas, lowW, lowH);
  if (!sCtx || !mCtx) return false;

  sCtx.clearRect(0, 0, lowW, lowH);
  sCtx.drawImage(buf.sourceCanvas, 0, 0, lowW, lowH);
  mCtx.clearRect(0, 0, lowW, lowH);
  mCtx.drawImage(buf.dilatedMaskCanvas, 0, 0, lowW, lowH);

  let sImg: ImageData;
  let mData: Uint8ClampedArray;
  try {
    sImg = sCtx.getImageData(0, 0, lowW, lowH);
    mData = mCtx.getImageData(0, 0, lowW, lowH).data;
  } catch {
    return false;
  }
  const px = sImg.data;
  const isMask = (x: number, y: number) => (mData[(y * lowW + x) * 4 + 3] ?? 0) > 45;

  for (let y = 0; y < lowH; y += 1) {
    let x = 0;
    while (x < lowW) {
      if (!isMask(x, y)) {
        x += 1;
        continue;
      }
      const start = x;
      while (x < lowW && isMask(x, y)) x += 1;
      const end = x - 1;
      const leftX = start > 0 ? start - 1 : -1;
      const rightX = end < lowW - 1 ? end + 1 : -1;
      if (leftX < 0 && rightX < 0) continue;

      const span = Math.max(1, end - start + 1);
      for (let k = start; k <= end; k += 1) {
        const ti = (y * lowW + k) * 4;
        if (leftX >= 0 && rightX >= 0) {
          const t = (k - start + 1) / (span + 1);
          const li = (y * lowW + leftX) * 4;
          const ri = (y * lowW + rightX) * 4;
          px[ti] = Math.round((px[li] ?? 0) * (1 - t) + (px[ri] ?? 0) * t);
          px[ti + 1] = Math.round((px[li + 1] ?? 0) * (1 - t) + (px[ri + 1] ?? 0) * t);
          px[ti + 2] = Math.round((px[li + 2] ?? 0) * (1 - t) + (px[ri + 2] ?? 0) * t);
        } else {
          const srcX = leftX >= 0 ? leftX : rightX;
          const si = (y * lowW + srcX) * 4;
          px[ti] = px[si] ?? 0;
          px[ti + 1] = px[si + 1] ?? 0;
          px[ti + 2] = px[si + 2] ?? 0;
        }
        px[ti + 3] = 255;
      }
    }
  }
  sCtx.putImageData(sImg, 0, 0);

  const bgCtx = ensureCtx(buf.bgCleanCanvas, w, h);
  if (!bgCtx) return false;
  bgCtx.clearRect(0, 0, w, h);
  bgCtx.save();
  bgCtx.filter = 'blur(3px)';
  bgCtx.drawImage(buf.inpaintLowCanvas, 0, 0, w, h);
  bgCtx.restore();
  return true;
}

function drawLightningBolt(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  rgb: [number, number, number],
  seed: number,
  alpha: number,
  width: number,
): void {
  const segs = 10;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const drawPass = (stroke: string, lw: number) => {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    for (let i = 1; i < segs; i += 1) {
      const t = i / segs;
      const jit = (seededRand(seed + i * 29.7) - 0.5) * len * 0.18;
      ctx.lineTo(x0 + dx * t + nx * jit, y0 + dy * t + ny * jit);
    }
    ctx.lineTo(x1, y1);
    ctx.stroke();
  };

  drawPass(`rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(alpha * 0.55).toFixed(3)})`, width * 4.5);
  drawPass(`rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(alpha * 0.92).toFixed(3)})`, width * 1.9);
  drawPass(`rgba(255, 255, 255, ${alpha.toFixed(3)})`, Math.max(1.2, width * 0.8));
  ctx.restore();
}

function computePhase(settings: TeleportSettings, time: number): number {
  if (settings.mode === 'manual') return settings.phase;
  const dur = Math.max(0.45, 1.45 / Math.max(0.3, settings.speed));
  if (settings.triggerAt !== null) {
    const elapsed = Math.max(0, time - settings.triggerAt);
    if (settings.mode === 'vanish') {
      return easeInOutCubic(Math.min(1, elapsed / dur));
    }
    if (settings.mode === 'appear') {
      return 1 - easeInOutCubic(Math.min(1, elapsed / dur));
    }
    // blink one-shot: vanish -> hold -> reappear
    const cycle = elapsed % (dur * 2.4);
    if (cycle < dur * 0.8) return easeInOutCubic(cycle / (dur * 0.8));
    if (cycle < dur * 1.35) return 1;
    if (cycle < dur * 2.15) return 1 - easeInOutCubic((cycle - dur * 1.35) / (dur * 0.8));
    return 0;
  }
  const t = (time * settings.speed * 0.65) % 1;
  if (settings.mode === 'vanish') return easeInOutCubic(t);
  if (settings.mode === 'appear') return 1 - easeInOutCubic(t);
  // smooth blink pulse so preview is alive immediately
  if (t < 0.16) return 0;
  if (t < 0.44) return easeInOutCubic((t - 0.16) / 0.28);
  if (t < 0.62) return 1;
  if (t < 0.9) return 1 - easeInOutCubic((t - 0.62) / 0.28);
  return 0;
}

/**
 * Real person-tracked teleportation VFX using live MediaPipe ImageSegmenter silhouette extraction,
 * horizontal background cavity inpainting, EMA-smoothed bounding box + pose fallback.
 */
export function drawTeleportOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  subjectMaskCanvas: HTMLCanvasElement | null,
  poseLandmarks: ArmPosePoint[][] | undefined,
  settings: TeleportSettings,
  time: number,
  buf: TeleportBuffers,
  liftTransform?: LiftTransformOverride | null,
): boolean {
  if (!settings.enabled) {
    buf.smoothBox = null;
    buf.ghosts.length = 0;
    return false;
  }

  const rawBox = measureBox(subjectMaskCanvas, poseLandmarks, w, h);
  if (rawBox) {
    buf.lastMaskTime = time;
    if (!buf.smoothBox) {
      buf.smoothBox = { ...rawBox };
    } else {
      const a = 0.28;
      const sb = buf.smoothBox;
      sb.minX += (rawBox.minX - sb.minX) * a;
      sb.maxX += (rawBox.maxX - sb.maxX) * a;
      sb.minY += (rawBox.minY - sb.minY) * a;
      sb.maxY += (rawBox.maxY - sb.maxY) * a;
      sb.cx = (sb.minX + sb.maxX) * 0.5;
      sb.cy = (sb.minY + sb.maxY) * 0.5;
      sb.w = Math.max(36, sb.maxX - sb.minX);
      sb.h = Math.max(60, sb.maxY - sb.minY);
    }
  } else if (!buf.smoothBox || Math.abs(time - buf.lastMaskTime) > 1.2) {
    // Fallback center box so the user never sees a blank effect while AI loads
    buf.smoothBox = {
      minX: w * 0.34,
      maxX: w * 0.66,
      minY: h * 0.14,
      maxY: h * 0.92,
      cx: w * 0.5,
      cy: h * 0.53,
      w: w * 0.32,
      h: h * 0.78,
    };
  }

  const box = buf.smoothBox!;
  const center = applyLift({ x: box.cx, y: box.cy }, liftTransform);
  const topPt = applyLift({ x: box.cx, y: box.minY }, liftTransform);
  const phase = computePhase(settings, time);
  const burst = Math.sin(phase * Math.PI); // peaks at mid-teleport (0.5)
  const mainRgb = hexToRgb(settings.color);
  const secRgb = hexToRgb(settings.secondaryColor);
  const fxScale = settings.scale;
  const hasRealMask = Boolean(subjectMaskCanvas && subjectMaskCanvas.width > 0 && subjectMaskCanvas.height > 0);

  // Capture source frame & extract silhouette ONLY if we have a real mask
  let hasExtractedPerson = false;
  if (hasRealMask && subjectMaskCanvas) {
    const srcCtx = ensureCtx(buf.sourceCanvas, w, h);
    const dilCtx = ensureCtx(buf.dilatedMaskCanvas, w, h);
    const perCtx = ensureCtx(buf.personCanvas, w, h);
    if (srcCtx && dilCtx && perCtx) {
      srcCtx.clearRect(0, 0, w, h);
      srcCtx.drawImage(ctx.canvas, 0, 0, w, h);

      dilCtx.clearRect(0, 0, w, h);
      dilCtx.save();
      dilCtx.filter = 'blur(5px)';
      dilCtx.drawImage(subjectMaskCanvas, 0, 0, w, h);
      dilCtx.drawImage(subjectMaskCanvas, 0, 0, w, h);
      dilCtx.restore();

      perCtx.clearRect(0, 0, w, h);
      perCtx.save();
      perCtx.drawImage(buf.sourceCanvas, 0, 0, w, h);
      perCtx.globalCompositeOperation = 'destination-in';
      perCtx.filter = 'blur(1.5px)';
      perCtx.drawImage(subjectMaskCanvas, 0, 0, w, h);
      perCtx.restore();
      hasExtractedPerson = true;
    }
  }

  // Record trailing afterimage ghost during transition
  if (settings.afterimage && hasExtractedPerson && phase > 0.08 && phase < 0.88 && (!Number.isFinite(buf.lastGhostTime) || Math.abs(time - buf.lastGhostTime) > 0.07)) {
    const gCanvas = document.createElement('canvas');
    gCanvas.width = Math.max(64, Math.round(w * 0.5));
    gCanvas.height = Math.max(48, Math.round(h * 0.5));
    const gCtx = gCanvas.getContext('2d');
    if (gCtx) {
      gCtx.drawImage(buf.personCanvas, 0, 0, gCanvas.width, gCanvas.height);
      buf.ghosts.push({ canvas: gCanvas, cx: center.x, cy: center.y, alpha: 0.45 * settings.intensity, createdAt: time });
      if (buf.ghosts.length > 4) buf.ghosts.shift();
      buf.lastGhostTime = time;
    }
  }
  for (let i = buf.ghosts.length - 1; i >= 0; i -= 1) {
    if (Math.abs(time - buf.ghosts[i]!.createdAt) > 0.42) buf.ghosts.splice(i, 1);
  }

  // Replace the person with clean horizontal-inpainted background as phase rises
  if (hasExtractedPerson && phase > 0.02) {
    const filled = buildInpaintedBackground(buf, w, h);
    if (filled) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, phase * 1.15) * settings.fillStrength;
      ctx.drawImage(buf.bgCleanCanvas, 0, 0, w, h);
      ctx.restore();
    }
  }

  // Render fading silhouette afterimage ghosts
  if (settings.afterimage && buf.ghosts.length > 0) {
    ctx.save();
    for (const g of buf.ghosts) {
      const age = Math.abs(time - g.createdAt);
      const a = Math.max(0, (1 - age / 0.42)) * g.alpha;
      ctx.globalCompositeOperation = settings.style === 'shadow' ? 'multiply' : 'lighter';
      ctx.globalAlpha = a * 0.55;
      ctx.drawImage(g.canvas, 0, 0, w, h);
    }
    ctx.restore();
  }

  // Re-composite the transforming person silhouette based on teleport style
  const vis = Math.max(0, 1 - phase);
  if (hasExtractedPerson && vis > 0.01) {
    ctx.save();
    if (settings.style === 'nightcrawler') {
      // Squeeze and implode into the torso center while fading
      const scaleX = 0.25 + 0.75 * vis;
      const scaleY = 0.85 + 0.15 * vis;
      ctx.translate(center.x, center.y);
      ctx.scale(scaleX, scaleY);
      ctx.globalAlpha = Math.pow(vis, 0.85);
      ctx.drawImage(buf.personCanvas, -center.x, -center.y, w, h);
    } else if (settings.style === 'glitch') {
      // Horizontal RGB chromatic slice displacement
      const bands = 16;
      const bandH = Math.ceil(box.h / bands);
      for (let i = 0; i < bands; i += 1) {
        const y0 = Math.max(0, Math.floor(box.minY + i * bandH));
        const bh = Math.min(h - y0, bandH + 1);
        if (bh <= 0) continue;
        const drop = seededRand(i * 19.3 + Math.floor(time * 24));
        if (drop < phase * 0.82) continue;
        const shift = (seededRand(i * 41.7 + Math.floor(time * 30)) - 0.5) * box.w * 0.55 * burst * settings.intensity;
        ctx.globalAlpha = Math.min(1, vis * 1.15);
        ctx.drawImage(buf.personCanvas, 0, y0, w, bh, shift, y0, w, bh);
        if (burst > 0.15) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.42 * burst * settings.intensity;
          ctx.drawImage(buf.personCanvas, 0, y0, w, bh, shift + 12 * burst, y0, w, bh);
          ctx.globalCompositeOperation = 'source-over';
        }
      }
    } else if (settings.style === 'portal') {
      // Suck the person silhouette into the spinning portal center
      const scale = Math.max(0.05, Math.pow(vis, 1.1));
      ctx.translate(center.x, center.y);
      ctx.rotate(phase * 1.45);
      ctx.scale(scale, scale);
      ctx.globalAlpha = Math.min(1, vis * 1.3);
      ctx.drawImage(buf.personCanvas, -center.x, -center.y, w, h);
    } else if (settings.style === 'disintegrate') {
      // Vertical noise erosion mask across the silhouette
      const bands = 24;
      const bandH = Math.ceil(box.h / bands);
      for (let i = 0; i < bands; i += 1) {
        const y0 = Math.max(0, Math.floor(box.minY + i * bandH));
        const bh = Math.min(h - y0, bandH + 1);
        const thresh = i / bands;
        if (phase > thresh + 0.18) continue;
        const localVis = Math.max(0, Math.min(1, 1 - (phase - (thresh - 0.12)) / 0.3));
        const driftX = (1 - localVis) * (seededRand(i * 11.7) * 55 + 22) * settings.intensity;
        ctx.globalAlpha = localVis;
        ctx.drawImage(buf.personCanvas, 0, y0, w, bh, driftX, y0 - (1 - localVis) * 28, w, bh);
      }
    } else if (settings.style === 'lightning') {
      ctx.globalAlpha = vis;
      ctx.drawImage(buf.personCanvas, 0, 0, w, h);
      if (burst > 0.25) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.min(0.9, burst * 0.9 * settings.intensity);
        ctx.drawImage(buf.personCanvas, 0, 0, w, h);
      }
    } else {
      // shadow dissolve rising upward with dark ghost stretch
      ctx.translate(center.x, center.y - phase * box.h * 0.16);
      ctx.scale(0.8 + 0.2 * vis, 1 + phase * 0.35);
      ctx.globalAlpha = Math.pow(vis, 0.9);
      ctx.drawImage(buf.personCanvas, -center.x, -center.y, w, h);
    }
    ctx.restore();
  }

  // Style-specific signature VFX layer locked to the tracked person!
  ctx.save();
  if (settings.style === 'nightcrawler') {
    const puffCount = settings.particles ? 22 : 10;
    const smokePower = Math.max(0.22, burst);
    for (let i = 0; i < puffCount; i += 1) {
      const a = seededRand(i * 13.1) * Math.PI * 2;
      const dist = (0.08 + seededRand(i * 7.7) * 0.42) * Math.max(box.w, box.h * 0.65) * (0.4 + phase * 0.85);
      const px = center.x + Math.cos(a) * dist + Math.sin(time * 2.5 + i) * 14;
      const py = center.y + Math.sin(a) * dist * 1.1 - phase * 42;
      const rad = Math.max(16, box.w * (0.18 + seededRand(i * 23.3) * 0.22) * (0.55 + smokePower * 0.8) * fxScale);
      const g = ctx.createRadialGradient(px, py, rad * 0.1, px, py, rad);
      const al = Math.min(0.85, smokePower * settings.intensity * 0.72);
      g.addColorStop(0, `rgba(${secRgb[0]}, ${secRgb[1]}, ${secRgb[2]}, ${al.toFixed(3)})`);
      g.addColorStop(0.55, `rgba(${mainRgb[0]}, ${mainRgb[1]}, ${mainRgb[2]}, ${(al * 0.48).toFixed(3)})`);
      g.addColorStop(1, 'rgba(10, 5, 20, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    // Electric purple snap flash at peak
    if (burst > 0.35) {
      ctx.globalCompositeOperation = 'lighter';
      const fr = box.w * (0.55 + burst * 0.65) * fxScale;
      const fg = ctx.createRadialGradient(center.x, center.y, 4, center.x, center.y, fr);
      fg.addColorStop(0, `rgba(255, 255, 255, ${(burst * 0.6 * settings.intensity).toFixed(3)})`);
      fg.addColorStop(0.4, `rgba(${mainRgb[0]}, ${mainRgb[1]}, ${mainRgb[2]}, ${(burst * 0.55 * settings.intensity).toFixed(3)})`);
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(center.x, center.y, fr, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (settings.style === 'portal') {
    const baseR = Math.max(28, Math.min(box.w * 0.72, box.h * 0.42)) * (0.35 + Math.max(0.4, burst) * 0.9) * fxScale;
    ctx.translate(center.x, center.y);
    ctx.globalCompositeOperation = 'lighter';
    // Dark warp void inside portal
    ctx.globalCompositeOperation = 'source-over';
    const voidG = ctx.createRadialGradient(0, 0, baseR * 0.1, 0, 0, baseR * 0.92);
    voidG.addColorStop(0, `rgba(8, 4, 2, ${(Math.max(0.25, burst) * 0.85 * settings.intensity).toFixed(3)})`);
    voidG.addColorStop(0.8, `rgba(${mainRgb[0]}, ${mainRgb[1]}, ${mainRgb[2]}, ${(burst * 0.25).toFixed(3)})`);
    voidG.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = voidG;
    ctx.beginPath();
    ctx.ellipse(0, 0, baseR * 0.86, baseR * 1.12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glowing swirling ring arcs
    ctx.globalCompositeOperation = 'lighter';
    for (let ring = 0; ring < 3; ring += 1) {
      const rOff = ring * 6 - 6;
      ctx.strokeStyle = ring === 1
        ? `rgba(${secRgb[0]}, ${secRgb[1]}, ${secRgb[2]}, ${(0.95 * settings.intensity).toFixed(3)})`
        : `rgba(${mainRgb[0]}, ${mainRgb[1]}, ${mainRgb[2]}, ${(0.75 * settings.intensity).toFixed(3)})`;
      ctx.lineWidth = ring === 1 ? 3.5 : 8;
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.max(10, baseR * 0.88 + rOff), Math.max(12, baseR * 1.14 + rOff), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Orbiting tangent sling-ring sparks
    if (settings.particles) {
      const sparkCount = 46;
      for (let i = 0; i < sparkCount; i += 1) {
        const ang = (i / sparkCount) * Math.PI * 2 + time * 6.5 * settings.speed;
        const rx = Math.cos(ang) * baseR * 0.9;
        const ry = Math.sin(ang) * baseR * 1.16;
        const tx = -Math.sin(ang) * (14 + seededRand(i * 3.1) * 28);
        const ty = Math.cos(ang) * (14 + seededRand(i * 3.1) * 28) + 12;
        const rgb = i % 3 === 0 ? secRgb : mainRgb;
        ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(0.88 * settings.intensity).toFixed(3)})`;
        ctx.lineWidth = 1.6 + (i % 2) * 1.1;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + tx, ry + ty);
        ctx.stroke();
      }
    }
  } else if (settings.style === 'disintegrate' && settings.particles) {
    ctx.globalCompositeOperation = 'lighter';
    const dustCount = 110;
    for (let i = 0; i < dustCount; i += 1) {
      const row = seededRand(i * 9.7);
      const localProgress = Math.max(0, Math.min(1, (phase - (row - 0.15)) * 2.2));
      if (localProgress <= 0.01) continue;
      const sx = box.minX + seededRand(i * 21.3) * box.w;
      const sy = box.minY + row * box.h;
      const px = sx + localProgress * (50 + seededRand(i * 5.9) * 140) * settings.intensity;
      const py = sy - localProgress * (30 + seededRand(i * 17.7) * 90) + Math.sin(time * 8 + i) * 6;
      const r = Math.max(1.2, (1 - localProgress * 0.7) * (2.2 + seededRand(i * 11.1) * 3.8));
      const alpha = (1 - localProgress) * 0.92 * settings.intensity;
      const rgb = i % 3 === 0 ? mainRgb : secRgb;
      ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (settings.style === 'lightning') {
    const boltAlpha = Math.max(0.28, burst) * settings.intensity;
    drawLightningBolt(ctx, topPt.x + Math.sin(time * 19) * 28, 0, center.x, box.maxY, mainRgb, Math.floor(time * 24), boltAlpha, 2.8);
    drawLightningBolt(ctx, center.x - box.w * 0.3, topPt.y, center.x + box.w * 0.35, center.y + box.h * 0.2, secRgb, Math.floor(time * 31) + 7, boltAlpha * 0.85, 1.8);
    if (burst > 0.25) {
      ctx.globalCompositeOperation = 'lighter';
      const glowR = box.w * (0.75 + burst * 0.9);
      const g = ctx.createRadialGradient(center.x, center.y, 4, center.x, center.y, glowR);
      g.addColorStop(0, `rgba(255, 255, 255, ${(burst * 0.7 * settings.intensity).toFixed(3)})`);
      g.addColorStop(0.35, `rgba(${mainRgb[0]}, ${mainRgb[1]}, ${mainRgb[2]}, ${(burst * 0.45 * settings.intensity).toFixed(3)})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(center.x, center.y, glowR, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (settings.style === 'glitch') {
    // Neon scanline laser bar slicing across the tracked person
    const scanY = box.minY + ((time * 280 * settings.speed) % Math.max(40, box.h));
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(${mainRgb[0]}, ${mainRgb[1]}, ${mainRgb[2]}, ${(0.55 * settings.intensity).toFixed(3)})`;
    ctx.fillRect(box.minX - 18, scanY, box.w + 36, 4);
    ctx.fillStyle = `rgba(${secRgb[0]}, ${secRgb[1]}, ${secRgb[2]}, ${(0.38 * settings.intensity).toFixed(3)})`;
    ctx.fillRect(box.minX - 24, Math.min(box.maxY, scanY + 12), box.w + 48, 2);
  } else if (settings.style === 'shadow') {
    // Swirling black shadow wisps + eerie crimson rim embers
    const wisps = settings.particles ? 20 : 8;
    for (let i = 0; i < wisps; i += 1) {
      const t = (time * settings.speed * 0.7 + seededRand(i * 15.7)) % 1;
      const wx = box.minX + seededRand(i * 27.1) * box.w + Math.sin(time * 3 + i) * 24;
      const wy = box.maxY - t * box.h * 1.15;
      const rad = Math.max(18, box.w * (0.14 + seededRand(i * 9.3) * 0.22));
      const g = ctx.createRadialGradient(wx, wy, 4, wx, wy, rad);
      const al = Math.sin(t * Math.PI) * Math.max(0.35, burst) * 0.78 * settings.intensity;
      g.addColorStop(0, `rgba(5, 5, 10, ${al.toFixed(3)})`);
      g.addColorStop(0.7, `rgba(${mainRgb[0]}, ${mainRgb[1]}, ${mainRgb[2]}, ${(al * 0.28).toFixed(3)})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(wx, wy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  return true;
}
