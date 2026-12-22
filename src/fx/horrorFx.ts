import type { ArmPosePoint, FaceLandmarkPoint } from './vfx';
import type { LiftTransformOverride } from './fireHands';
import { DEFAULT_TIMED_EFFECT_DURATION } from './effectTiming';

export type HorrorPresetId = 'possessed' | 'ghost' | 'bloodTears' | 'shadowDemon' | 'cursedVhs' | 'totalHorror';

export interface HorrorFxSettings {
  enabled: boolean;
  /** Video playhead time when this effect starts. */
  startTime: number;
  /** Seconds this effect remains active on the timeline. */
  duration: number;
  preset: HorrorPresetId;
  color: string;
  intensity: number;
  speed: number;
  scale: number;
  /** Dark spreading veins strictly clipped inside the inset face oval */
  faceVeins: boolean;
  /** Continuous glossy crimson tears running from tracked inner eye corners */
  bloodTears: boolean;
  /** Pitch-black void shadow inside tracked mouth & deep eye sockets */
  mouthVoid: boolean;
  /** Semi-transparent drifting spectral ghost silhouette double */
  ghostDouble: boolean;
  /** Writhing black smoke tendrils emerging from shoulders & torso */
  shadowTendrils: boolean;
  /** Rising ominous dark ground fog + colored rim aura around silhouette */
  darkAura: boolean;
  /** Terrifying strobe blackout flicker + VHS static lines */
  horrorFlicker: boolean;
}

export const DEFAULT_HORROR_FX: HorrorFxSettings = {
  enabled: false,
  startTime: 0,
  duration: DEFAULT_TIMED_EFFECT_DURATION,
  preset: 'possessed',
  color: '#b91c1c',
  intensity: 0.9,
  speed: 1.0,
  scale: 1.0,
  faceVeins: true,
  bloodTears: true,
  mouthVoid: true,
  ghostDouble: false,
  shadowTendrils: true,
  darkAura: true,
  horrorFlicker: false,
};

export interface HorrorPreset {
  id: HorrorPresetId;
  label: string;
  color: string;
  patch: Partial<HorrorFxSettings>;
}

export const HORROR_FX_PRESETS: ReadonlyArray<HorrorPreset> = [
  {
    id: 'possessed',
    label: 'Poseído',
    color: '#991b1b',
    patch: { faceVeins: true, bloodTears: false, mouthVoid: true, ghostDouble: false, shadowTendrils: true, darkAura: true, horrorFlicker: true },
  },
  {
    id: 'ghost',
    label: 'Espectro',
    color: '#22d3ee',
    patch: { faceVeins: false, bloodTears: false, mouthVoid: false, ghostDouble: true, shadowTendrils: false, darkAura: true, horrorFlicker: false },
  },
  {
    id: 'bloodTears',
    label: 'Lágrimas',
    color: '#dc2626',
    patch: { faceVeins: true, bloodTears: true, mouthVoid: true, ghostDouble: false, shadowTendrils: false, darkAura: false, horrorFlicker: false },
  },
  {
    id: 'shadowDemon',
    label: 'Demonio',
    color: '#7c3aed',
    patch: { faceVeins: true, bloodTears: false, mouthVoid: true, ghostDouble: true, shadowTendrils: true, darkAura: true, horrorFlicker: false },
  },
  {
    id: 'cursedVhs',
    label: 'VHS Maldito',
    color: '#10b981',
    patch: { faceVeins: false, bloodTears: false, mouthVoid: false, ghostDouble: true, shadowTendrils: false, darkAura: false, horrorFlicker: true },
  },
  {
    id: 'totalHorror',
    label: 'Terror Total',
    color: '#b91c1c',
    patch: { faceVeins: true, bloodTears: true, mouthVoid: true, ghostDouble: true, shadowTendrils: true, darkAura: true, horrorFlicker: true },
  },
];

export function normalizeHorrorFx(input?: Partial<HorrorFxSettings> | null): HorrorFxSettings {
  const clamp = (v: unknown, min: number, max: number, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
  const isHex = (c: unknown): c is string => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c);
  const preset: HorrorPresetId = input?.preset && HORROR_FX_PRESETS.some((p) => p.id === input.preset)
    ? input.preset
    : DEFAULT_HORROR_FX.preset;
  return {
    enabled: Boolean(input?.enabled),
    startTime: clamp(input?.startTime, 0, 36000, DEFAULT_HORROR_FX.startTime),
    duration: clamp(input?.duration, 0.2, 36000, DEFAULT_HORROR_FX.duration),
    preset,
    color: isHex(input?.color) ? input.color : DEFAULT_HORROR_FX.color,
    intensity: clamp(input?.intensity, 0.2, 1, DEFAULT_HORROR_FX.intensity),
    speed: clamp(input?.speed, 0.3, 2.5, DEFAULT_HORROR_FX.speed),
    scale: clamp(input?.scale, 0.4, 2.2, DEFAULT_HORROR_FX.scale),
    faceVeins: input?.faceVeins ?? DEFAULT_HORROR_FX.faceVeins,
    bloodTears: input?.bloodTears ?? DEFAULT_HORROR_FX.bloodTears,
    mouthVoid: input?.mouthVoid ?? DEFAULT_HORROR_FX.mouthVoid,
    ghostDouble: input?.ghostDouble ?? DEFAULT_HORROR_FX.ghostDouble,
    shadowTendrils: input?.shadowTendrils ?? DEFAULT_HORROR_FX.shadowTendrils,
    darkAura: input?.darkAura ?? DEFAULT_HORROR_FX.darkAura,
    horrorFlicker: input?.horrorFlicker ?? DEFAULT_HORROR_FX.horrorFlicker,
  };
}

export interface HorrorFxBuffers {
  personCanvas: HTMLCanvasElement;
  rimCanvas: HTMLCanvasElement;
  ghostHistory: Array<{ canvas: HTMLCanvasElement; time: number }>;
  lastGhostCapture: number;
  lastBox: { minX: number; maxX: number; minY: number; maxY: number; cx: number; cy: number; w: number; h: number } | null;
}

export function createHorrorFxBuffers(): HorrorFxBuffers {
  return {
    personCanvas: document.createElement('canvas'),
    rimCanvas: document.createElement('canvas'),
    ghostHistory: [],
    lastGhostCapture: Number.NaN,
    lastBox: null,
  };
}

const FACE_OVAL_INDICES = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288,
  397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136,
  172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109,
];
const INNER_MOUTH_INDICES = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = Number.parseInt(clean, 16);
  if (!Number.isFinite(num)) return [185, 28, 28];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function seededRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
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

function traceSmoothClosed(ctx: CanvasRenderingContext2D, pts: Array<{ x: number; y: number }>): void {
  const n = pts.length;
  if (n < 3) return;
  ctx.beginPath();
  const last = pts[n - 1]!;
  const first = pts[0]!;
  ctx.moveTo((last.x + first.x) * 0.5, (last.y + first.y) * 0.5);
  for (let i = 0; i < n; i += 1) {
    const c = pts[i]!;
    const nx = pts[(i + 1) % n]!;
    ctx.quadraticCurveTo(c.x, c.y, (c.x + nx.x) * 0.5, (c.y + nx.y) * 0.5);
  }
  ctx.closePath();
}

function drawBranchingVein(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  angle: number,
  length: number,
  width: number,
  alpha: number,
  seed: number,
  depth: number,
): void {
  if (depth <= 0 || length < 4) return;
  const steps = 4;
  let cx = x0;
  let cy = y0;
  let ca = angle;
  ctx.strokeStyle = `rgba(14, 4, 8, ${alpha.toFixed(3)})`;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  for (let i = 1; i <= steps; i += 1) {
    ca += (seededRand(seed + i * 17.3) - 0.5) * 0.55;
    cx += Math.cos(ca) * (length / steps);
    cy += Math.sin(ca) * (length / steps);
    ctx.lineTo(cx, cy);
    if (i === 2 && depth > 1) {
      const side = seededRand(seed + 41.1) > 0.5 ? 1 : -1;
      drawBranchingVein(ctx, cx, cy, ca + side * 0.6, length * 0.58, Math.max(0.6, width * 0.6), alpha * 0.78, seed + 73.7, depth - 1);
    }
  }
  ctx.stroke();
}

function ensureCtx(c: HTMLCanvasElement, w: number, h: number): CanvasRenderingContext2D | null {
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  }
  return c.getContext('2d');
}

/**
 * Multi-layered Hollywood horror engine locked live to MediaPipe FaceLandmarker,
 * PoseLandmarker, and ImageSegmenter silhouette mask. Face veins, dark sockets,
 * and abyss mouth stay STRICTLY clipped inside the inset 0.94x face oval!
 */
export function drawHorrorFxOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  settings: HorrorFxSettings,
  time: number,
  buf: HorrorFxBuffers,
  faceLandmarks?: FaceLandmarkPoint[][],
  poseLandmarks?: ArmPosePoint[][],
  subjectMaskCanvas?: HTMLCanvasElement | null,
  liftTransform?: LiftTransformOverride | null,
): boolean {
  if (!settings.enabled) {
    buf.ghostHistory.length = 0;
    return false;
  }

  const rgb = hexToRgb(settings.color);
  const spd = settings.speed;
  const inten = settings.intensity;
  const fxScale = settings.scale;

  // Measure approximate tracked subject box from pose or mask for aura & tendrils
  const pose = poseLandmarks?.[0];
  let cx = w * 0.5;
  let cy = h * 0.52;
  let bw = w * 0.28;
  let bh = h * 0.72;
  if (pose && pose.length >= 13) {
    const lSh = pose[11];
    const rSh = pose[12];
    const lHip = pose[23];
    const rHip = pose[24];
    if (lSh && rSh) {
      const a = applyLift({ x: lSh.x * w, y: lSh.y * h }, liftTransform);
      const b = applyLift({ x: rSh.x * w, y: rSh.y * h }, liftTransform);
      cx = (a.x + b.x) * 0.5;
      bw = Math.max(70, Math.hypot(b.x - a.x, b.y - a.y) * 1.45);
      if (lHip && rHip) {
        const lh = applyLift({ x: lHip.x * w, y: lHip.y * h }, liftTransform);
        cy = (a.y + lh.y) * 0.5;
        bh = Math.max(120, Math.abs(lh.y - a.y) * 2.1);
      } else {
        cy = (a.y + b.y) * 0.5 + bw * 0.55;
        bh = bw * 2.2;
      }
      buf.lastBox = { minX: cx - bw * 0.5, maxX: cx + bw * 0.5, minY: cy - bh * 0.5, maxY: cy + bh * 0.5, cx, cy, w: bw, h: bh };
    }
  } else if (buf.lastBox) {
    ({ cx, cy, w: bw, h: bh } = buf.lastBox);
  }

  // 1) Extract live person silhouette when mask is ready (for ghost double & rim backlight)
  const hasMask = Boolean(subjectMaskCanvas && subjectMaskCanvas.width > 0 && subjectMaskCanvas.height > 0);
  if (hasMask && subjectMaskCanvas && (settings.ghostDouble || settings.darkAura)) {
    const pCtx = ensureCtx(buf.personCanvas, w, h);
    if (pCtx) {
      pCtx.clearRect(0, 0, w, h);
      pCtx.drawImage(ctx.canvas, 0, 0, w, h);
      pCtx.globalCompositeOperation = 'destination-in';
      pCtx.drawImage(subjectMaskCanvas, 0, 0, w, h);
      pCtx.globalCompositeOperation = 'source-over';
    }
  }

  // 2) Rising Dark Aura & Silhouette Rim Glow
  if (settings.darkAura) {
    ctx.save();
    // Low swirling dark mist clouds hugging the tracked person
    const fogCount = 14;
    for (let i = 0; i < fogCount; i += 1) {
      const t = (time * 0.22 * spd + seededRand(i * 19.1)) % 1;
      const fx = cx + (seededRand(i * 7.3) - 0.5) * bw * 2.4 + Math.sin(time * 1.4 * spd + i) * 32;
      const fy = (cy + bh * 0.52) - t * bh * 0.78;
      const rad = Math.max(24, bw * (0.42 + seededRand(i * 13.7) * 0.45) * fxScale);
      const g = ctx.createRadialGradient(fx, fy, 8, fx, fy, rad);
      const al = Math.sin(t * Math.PI) * 0.5 * inten;
      g.addColorStop(0, `rgba(4, 3, 8, ${al.toFixed(3)})`);
      g.addColorStop(0.65, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(al * 0.16).toFixed(3)})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(fx, fy, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tight colored rim halo around silhouette edge
    if (hasMask && subjectMaskCanvas) {
      const rCtx = ensureCtx(buf.rimCanvas, w, h);
      if (rCtx) {
        rCtx.clearRect(0, 0, w, h);
        rCtx.drawImage(subjectMaskCanvas, 0, 0, w, h);
        rCtx.globalCompositeOperation = 'source-in';
        rCtx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(0.45 * inten).toFixed(3)})`;
        rCtx.fillRect(0, 0, w, h);
        rCtx.globalCompositeOperation = 'source-over';
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.filter = 'blur(12px)';
        ctx.drawImage(buf.rimCanvas, 0, 0, w, h);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // 3) Writhing Shadow Tendrils attached live to tracked shoulders & spine
  if (settings.shadowTendrils) {
    const anchors: Array<{ x: number; y: number; side: number }> = [];
    if (pose && pose.length >= 13) {
      const lSh = pose[11];
      const rSh = pose[12];
      if (lSh) {
        const p = applyLift({ x: lSh.x * w, y: lSh.y * h }, liftTransform);
        anchors.push({ x: p.x, y: p.y, side: -1 });
      }
      if (rSh) {
        const p = applyLift({ x: rSh.x * w, y: rSh.y * h }, liftTransform);
        anchors.push({ x: p.x, y: p.y, side: 1 });
      }
    }
    if (anchors.length === 0) {
      anchors.push({ x: cx - bw * 0.35, y: cy - bh * 0.12, side: -1 });
      anchors.push({ x: cx + bw * 0.35, y: cy - bh * 0.12, side: 1 });
    }
    ctx.save();
    for (const anc of anchors) {
      for (let tIdx = 0; tIdx < 4; tIdx += 1) {
        const len = bw * (0.62 + seededRand(tIdx * 11.3) * 0.68) * fxScale;
        const baseAng = anc.side < 0 ? Math.PI - 0.5 + tIdx * 0.42 : -0.5 + tIdx * 0.42;
        ctx.beginPath();
        ctx.moveTo(anc.x, anc.y);
        for (let s = 1; s <= 10; s += 1) {
          const u = s / 10;
          const wave = Math.sin(time * 4.2 * spd - u * 4.8 + tIdx * 1.9) * (16 + u * 26);
          const px = anc.x + Math.cos(baseAng) * len * u + Math.sin(baseAng) * wave;
          const py = anc.y + Math.sin(baseAng) * len * u - u * 45 + Math.cos(baseAng) * wave;
          ctx.lineTo(px, py);
        }
        ctx.lineCap = 'round';
        ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(0.22 * inten).toFixed(3)})`;
        ctx.lineWidth = Math.max(6, bw * 0.09 * fxScale);
        ctx.stroke();
        ctx.strokeStyle = `rgba(6, 3, 10, ${(0.82 * inten).toFixed(3)})`;
        ctx.lineWidth = Math.max(3, bw * 0.045 * fxScale);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 4) Eerie Spectral Ghost Double trailing the real moving silhouette
  if (settings.ghostDouble && hasMask) {
    if (!Number.isFinite(buf.lastGhostCapture) || Math.abs(time - buf.lastGhostCapture) > 0.14) {
      const gc = document.createElement('canvas');
      gc.width = Math.max(64, Math.round(w * 0.5));
      gc.height = Math.max(48, Math.round(h * 0.5));
      const gCtx = gc.getContext('2d');
      if (gCtx) {
        gCtx.drawImage(buf.personCanvas, 0, 0, gc.width, gc.height);
        buf.ghostHistory.push({ canvas: gc, time });
        if (buf.ghostHistory.length > 3) buf.ghostHistory.shift();
        buf.lastGhostCapture = time;
      }
    }
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < buf.ghostHistory.length; i += 1) {
      const g = buf.ghostHistory[i]!;
      const shiftX = Math.sin(time * 2.1 * spd + i * 2.3) * bw * 0.22 + (i - 1) * 18;
      const shiftY = -i * 12;
      ctx.globalAlpha = (0.16 + i * 0.09) * inten;
      ctx.drawImage(g.canvas, shiftX, shiftY, w, h);
    }
    ctx.restore();
  }

  // 5) Face-Locked Horror Effects (STRICTLY CLIPPED inside inset 0.94x Face Oval!)
  if (faceLandmarks && faceLandmarks.length > 0 && (settings.faceVeins || settings.mouthVoid || settings.bloodTears)) {
    const ptOf = (face: FaceLandmarkPoint[], idx: number) => {
      const lm = face[idx];
      return lm ? applyLift({ x: lm.x * w, y: lm.y * h }, liftTransform) : null;
    };

    for (const face of faceLandmarks) {
      if (!face || face.length < 300) continue;
      const oval: Array<{ x: number; y: number }> = [];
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
      const faceCx = (minX + maxX) * 0.5;
      const faceCy = (minY + maxY) * 0.5;
      const insetOval = oval.map((p) => ({
        x: faceCx + (p.x - faceCx) * 0.94,
        y: faceCy + (p.y - faceCy) * 0.94,
      }));

      ctx.save();
      traceSmoothClosed(ctx, insetOval);
      ctx.clip();

      // Desaturated sickly bruise tint inside the face oval
      if (settings.faceVeins || settings.mouthVoid) {
        ctx.fillStyle = `rgba(18, 12, 22, ${(0.18 * inten).toFixed(3)})`;
        ctx.fillRect(minX, minY, faceW, maxY - minY);
      }

      // Dark spreading branching veins around eyes & temples
      if (settings.faceVeins) {
        const lEye = ptOf(face, 33);
        const rEye = ptOf(face, 263);
        const lTemple = ptOf(face, 127);
        const rTemple = ptOf(face, 356);
        const pulse = 0.8 + 0.2 * Math.sin(time * 2.5 * spd);
        const origins = [
          { p: lEye, ang: Math.PI + 0.3 },
          { p: lEye, ang: Math.PI - 0.8 },
          { p: lEye, ang: 1.9 },
          { p: rEye, ang: -0.3 },
          { p: rEye, ang: 0.8 },
          { p: rEye, ang: 1.2 },
          { p: lTemple, ang: 0.6 },
          { p: rTemple, ang: Math.PI - 0.6 },
        ];
        for (let i = 0; i < origins.length; i += 1) {
          const o = origins[i]!;
          if (!o.p) continue;
          drawBranchingVein(ctx, o.p.x, o.p.y, o.ang, faceW * 0.22 * pulse * fxScale, Math.max(0.9, faceW * 0.014 * fxScale), 0.72 * inten, i * 31.7, 3);
        }
      }

      // Deep dark eye sockets & void mouth abyss
      if (settings.mouthVoid) {
        for (const eyeIdx of [468, 473]) {
          const ep = ptOf(face, eyeIdx);
          if (!ep) continue;
          const sr = faceW * 0.14;
          const eg = ctx.createRadialGradient(ep.x, ep.y, sr * 0.1, ep.x, ep.y, sr);
          eg.addColorStop(0, `rgba(4, 2, 6, ${(0.62 * inten).toFixed(3)})`);
          eg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = eg;
          ctx.beginPath();
          ctx.arc(ep.x, ep.y, sr, 0, Math.PI * 2);
          ctx.fill();
        }
        const mouthPts: Array<{ x: number; y: number }> = [];
        for (const idx of INNER_MOUTH_INDICES) {
          const mp = ptOf(face, idx);
          if (mp) mouthPts.push(mp);
        }
        if (mouthPts.length >= 6) {
          traceSmoothClosed(ctx, mouthPts);
          ctx.fillStyle = `rgba(3, 1, 4, ${(0.92 * inten).toFixed(3)})`;
          ctx.fill();
        }
      }

      // Continuous glossy blood tears streaming down from inner eye corners!
      if (settings.bloodTears) {
        const tearAnchors = [ptOf(face, 145), ptOf(face, 374), ptOf(face, 133), ptOf(face, 362)];
        for (let i = 0; i < tearAnchors.length; i += 1) {
          const tp = tearAnchors[i];
          if (!tp) continue;
          const maxLen = faceW * (0.28 + seededRand(i * 17.3) * 0.18);
          const flow = Math.min(1, ((time * 0.25 * spd + i * 0.22) % 1.25));
          const len = maxLen * (0.52 + 0.48 * flow);
          const tw = Math.max(2, faceW * (i < 2 ? 0.024 : 0.017));

          ctx.strokeStyle = `rgba(92, 6, 12, ${(0.94 * inten).toFixed(3)})`;
          ctx.lineWidth = tw;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tp.x, tp.y);
          ctx.quadraticCurveTo(tp.x + Math.sin(i * 2.1) * tw * 1.4, tp.y + len * 0.5, tp.x + Math.sin(i * 3.7) * tw, tp.y + len);
          ctx.stroke();

          ctx.fillStyle = `rgba(185, 16, 26, ${(0.95 * inten).toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(tp.x + Math.sin(i * 3.7) * tw, tp.y + len, tw * 0.85, tw * 1.25, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }
  }

  // 6) Terrifying Fluorescent Strobe Blackout & Analog VHS Static Lines
  if (settings.horrorFlicker) {
    const strobe = seededRand(Math.floor(time * 18 * spd));
    ctx.save();
    if (strobe > 0.82) {
      ctx.fillStyle = `rgba(0, 0, 0, ${(0.48 * inten).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    } else if (strobe < 0.08) {
      ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(0.22 * inten).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }
    // Fine analog VHS scanlines
    ctx.fillStyle = `rgba(0, 0, 0, ${(0.18 * inten).toFixed(3)})`;
    for (let y = 0; y < h; y += 6) {
      ctx.fillRect(0, y, w, 2);
    }
    // Ominous horror vignette framing
    const vg = ctx.createRadialGradient(cx, cy, Math.min(w, h) * 0.25, cx, cy, Math.max(w, h) * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, `rgba(6, 0, 4, ${(0.68 * inten).toFixed(3)})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  return true;
}
