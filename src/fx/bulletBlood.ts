import type { ArmPosePoint, FaceLandmarkPoint } from './vfx';
import type { LiftTransformOverride } from './fireHands';

export type BulletBloodStyle = 'impact' | 'bleeding' | 'arterial' | 'headshot';
export type BulletBloodAnchorType = 'face' | 'pose' | 'screen';

export interface BulletBloodWound {
  id: number;
  anchorType: BulletBloodAnchorType;
  /** Primary MediaPipe landmark index (or -1 for chest/stomach midpoint) */
  landmarkIndex: number;
  /** Secondary landmark index used when anchorType is midpoint (e.g. chest = 11+12) */
  secondaryIndex?: number;
  /** Normalized offset relative to face/shoulder width so wound scales with camera distance */
  offsetX: number;
  offsetY: number;
  /** Fallback screen coords in [0..1] if landmarks temporarily drop */
  fallbackX: number;
  fallbackY: number;
  /** Time when the shot triggered (video timestamp or preview clock) */
  triggerTime: number;
  /** Seconds this wound remains visible from its placement time. */
  duration?: number;
  style: BulletBloodStyle;
  scale: number;
}

export interface BulletBloodSettings {
  enabled: boolean;
  /** Default duration assigned to each newly placed impact. */
  duration: number;
  defaultStyle: BulletBloodStyle;
  intensity: number;
  scale: number;
  dripLength: number;
  loopSpray: boolean;
  wounds: BulletBloodWound[];
}

export const DEFAULT_BULLET_BLOOD: BulletBloodSettings = {
  enabled: false,
  duration: 4.5,
  defaultStyle: 'impact',
  intensity: 0.95,
  scale: 1.0,
  dripLength: 1.0,
  loopSpray: true,
  wounds: [],
};

export const BULLET_BLOOD_STYLES: ReadonlyArray<{ id: BulletBloodStyle; label: string }> = [
  { id: 'impact', label: 'Impacto Bala' },
  { id: 'bleeding', label: 'Sangrado' },
  { id: 'arterial', label: 'Chorro Arterial' },
  { id: 'headshot', label: 'Cabeza / Mortal' },
];

export function normalizeBulletBlood(input?: Partial<BulletBloodSettings> | null): BulletBloodSettings {
  const clamp = (v: unknown, min: number, max: number, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
  const defaultStyle: BulletBloodStyle = input?.defaultStyle && BULLET_BLOOD_STYLES.some((s) => s.id === input.defaultStyle)
    ? input.defaultStyle
    : DEFAULT_BULLET_BLOOD.defaultStyle;
  const duration = clamp(input?.duration, 0.2, 36000, DEFAULT_BULLET_BLOOD.duration);
  const wounds = Array.isArray(input?.wounds)
    ? input.wounds.filter((w): w is BulletBloodWound => Boolean(w && typeof w.id === 'number' && typeof w.fallbackX === 'number' && typeof w.fallbackY === 'number'))
      .map((wound) => ({
        ...wound,
        triggerTime: clamp(wound.triggerTime, 0, 36000, 0),
        duration: clamp(wound.duration, 0.2, 36000, duration),
      }))
    : [];
  return {
    enabled: Boolean(input?.enabled),
    duration,
    defaultStyle,
    intensity: clamp(input?.intensity, 0.2, 1, DEFAULT_BULLET_BLOOD.intensity),
    scale: clamp(input?.scale, 0.4, 2.2, DEFAULT_BULLET_BLOOD.scale),
    dripLength: clamp(input?.dripLength, 0.2, 2.0, DEFAULT_BULLET_BLOOD.dripLength),
    loopSpray: input?.loopSpray ?? DEFAULT_BULLET_BLOOD.loopSpray,
    wounds,
  };
}

export function isBulletBloodWoundActiveAtTime(wound: BulletBloodWound, time: number): boolean {
  const duration = typeof wound.duration === 'number' && Number.isFinite(wound.duration)
    ? Math.max(0.2, wound.duration)
    : DEFAULT_BULLET_BLOOD.duration;
  return Number.isFinite(time) && time >= wound.triggerTime && time <= wound.triggerTime + duration;
}

export function isBulletBloodActiveAtTime(settings: BulletBloodSettings, time: number): boolean {
  return settings.enabled && settings.wounds.some((wound) => isBulletBloodWoundActiveAtTime(wound, time));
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

/**
 * Resolves the nearest live FaceLandmarker or PoseLandmarker anchor when the user
 * clicks anywhere on the video so the bullet wound stays glued while moving, turning, or floating.
 */
export function createBulletWoundAtPoint(
  normX: number,
  normY: number,
  time: number,
  style: BulletBloodStyle,
  scale: number,
  faceLandmarks: FaceLandmarkPoint[][],
  poseLandmarks: ArmPosePoint[][],
): BulletBloodWound {
  const id = Date.now() + Math.floor(Math.random() * 10000);

  // 1) Try snapping to face if click is near a detected face oval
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
    if (normX >= minX - faceW * 0.25 && normX <= maxX + faceW * 0.25 && normY >= minY - faceH * 0.25 && normY <= maxY + faceH * 0.25) {
      // Find closest stable facial anchor
      const candidates = [10, 151, 9, 1, 152, 234, 454, 116, 345, 50, 280, 127, 356, 61, 291];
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
        triggerTime: time,
        style,
        scale,
      };
    }
  }

  // 2) Try snapping to nearest pose body joint (shoulders, chest midpoint, elbows, wrists, hips)
  const pose = poseLandmarks[0];
  if (pose && pose.length >= 25) {
    const lSh = pose[11];
    const rSh = pose[12];
    const refScale = lSh && rSh ? Math.max(0.06, Math.hypot(rSh.x - lSh.x, rSh.y - lSh.y)) : 0.22;

    const options: Array<{ idx: number; sec?: number; x: number; y: number }> = [];
    for (const idx of [0, 11, 12, 13, 14, 15, 16, 23, 24]) {
      const p = pose[idx];
      if (!p || (typeof p.visibility === 'number' && p.visibility < 0.2)) continue;
      options.push({ idx, x: p.x, y: p.y });
    }
    if (lSh && rSh) {
      options.push({ idx: 11, sec: 12, x: (lSh.x + rSh.x) * 0.5, y: (lSh.y + rSh.y) * 0.5 + refScale * 0.28 });
    }
    const lHip = pose[23];
    const rHip = pose[24];
    if (lSh && rSh && lHip && rHip) {
      options.push({
        idx: 11,
        sec: 24,
        x: (lSh.x + rSh.x + lHip.x + rHip.x) * 0.25,
        y: (lSh.y + rSh.y + lHip.y + rHip.y) * 0.25,
      });
    }

    let bestOpt: { idx: number; sec?: number; x: number; y: number } | null = null;
    let bestDist = Number.POSITIVE_INFINITY;
    for (const opt of options) {
      const d = Math.hypot(opt.x - normX, opt.y - normY);
      if (d < bestDist) {
        bestDist = d;
        bestOpt = opt;
      }
    }
    if (bestOpt) {
      return {
        id,
        anchorType: 'pose',
        landmarkIndex: bestOpt.idx,
        secondaryIndex: bestOpt.sec,
        offsetX: (normX - bestOpt.x) / refScale,
        offsetY: (normY - bestOpt.y) / refScale,
        fallbackX: normX,
        fallbackY: normY,
        triggerTime: time,
        style,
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
    triggerTime: time,
    style,
    scale,
  };
}

export function createPresetBulletWound(
  zone: 'forehead' | 'cheek' | 'chest' | 'shoulder' | 'stomach',
  time: number,
  style: BulletBloodStyle,
  scale: number,
): BulletBloodWound {
  const id = Date.now() + Math.floor(Math.random() * 10000);
  if (zone === 'forehead') {
    return { id, anchorType: 'face', landmarkIndex: 151, offsetX: 0, offsetY: -0.05, fallbackX: 0.5, fallbackY: 0.22, triggerTime: time, style, scale };
  }
  if (zone === 'cheek') {
    return { id, anchorType: 'face', landmarkIndex: 50, offsetX: 0.02, offsetY: 0.02, fallbackX: 0.46, fallbackY: 0.3, triggerTime: time, style, scale };
  }
  if (zone === 'chest') {
    return { id, anchorType: 'pose', landmarkIndex: 11, secondaryIndex: 12, offsetX: -0.04, offsetY: 0.34, fallbackX: 0.48, fallbackY: 0.48, triggerTime: time, style, scale };
  }
  if (zone === 'shoulder') {
    return { id, anchorType: 'pose', landmarkIndex: 12, offsetX: 0.08, offsetY: 0.08, fallbackX: 0.4, fallbackY: 0.42, triggerTime: time, style, scale };
  }
  return { id, anchorType: 'pose', landmarkIndex: 11, secondaryIndex: 24, offsetX: 0.02, offsetY: 0.16, fallbackX: 0.5, fallbackY: 0.62, triggerTime: time, style, scale };
}

function resolveWoundPosition(
  wound: BulletBloodWound,
  faceLandmarks: FaceLandmarkPoint[][],
  poseLandmarks: ArmPosePoint[][],
  w: number,
  h: number,
  lift: LiftTransformOverride | null | undefined,
): { x: number; y: number; radius: number } {
  let x = wound.fallbackX * w;
  let y = wound.fallbackY * h;
  let baseR = Math.max(8, Math.min(w, h) * 0.022);

  if (wound.anchorType === 'face' && faceLandmarks.length > 0) {
    const face = faceLandmarks[0]!;
    const p = face[wound.landmarkIndex];
    const l = face[234];
    const r = face[454];
    if (p && l && r) {
      const faceW = Math.max(24, Math.hypot((r.x - l.x) * w, (r.y - l.y) * h));
      x = p.x * w + wound.offsetX * faceW;
      y = p.y * h + wound.offsetY * faceW;
      baseR = Math.max(7, faceW * 0.085);
    }
  } else if (wound.anchorType === 'pose' && poseLandmarks.length > 0) {
    const pose = poseLandmarks[0]!;
    const p1 = pose[wound.landmarkIndex];
    const p2 = wound.secondaryIndex !== undefined ? pose[wound.secondaryIndex] : undefined;
    const lSh = pose[11];
    const rSh = pose[12];
    const shW = lSh && rSh ? Math.max(40, Math.hypot((rSh.x - lSh.x) * w, (rSh.y - lSh.y) * h)) : w * 0.22;
    if (p1 && p2) {
      const mx = (p1.x + p2.x) * 0.5 * w;
      const my = (p1.y + p2.y) * 0.5 * h;
      x = mx + wound.offsetX * shW;
      y = my + wound.offsetY * shW;
      baseR = Math.max(9, shW * 0.068);
    } else if (p1) {
      x = p1.x * w + wound.offsetX * shW;
      y = p1.y * h + wound.offsetY * shW;
      baseR = Math.max(9, shW * 0.068);
    }
  }

  const lifted = applyLift({ x, y }, lift);
  return { x: lifted.x, y: lifted.y, radius: baseR * wound.scale };
}

/**
 * Renders realistic Hollywood bullet impact wounds with arterial blood spray bursts
 * and continuous gravity-pulled oozing blood streams locked live to face/body landmarks.
 */
export function drawBulletBloodOverlay(
  ctx: CanvasRenderingContext2D,
  settings: BulletBloodSettings,
  faceLandmarks: FaceLandmarkPoint[][],
  poseLandmarks: ArmPosePoint[][],
  w: number,
  h: number,
  time: number,
  liftTransform?: LiftTransformOverride | null,
): void {
  if (!settings.enabled || settings.wounds.length === 0) return;

  for (const wound of settings.wounds) {
    const elapsed = time - wound.triggerTime;
    if (elapsed < 0 || !isBulletBloodWoundActiveAtTime(wound, time)) continue;
    const { x, y, radius } = resolveWoundPosition(wound, faceLandmarks, poseLandmarks, w, h, liftTransform);
    const r = radius * settings.scale;
    const seed = wound.id % 997;

    const cycleDuration = wound.style === 'arterial' ? 1.15 : 2.8;
    const burstAge = settings.loopSpray ? (elapsed % cycleDuration) : elapsed;
    const alpha = settings.intensity;

    ctx.save();

    // 1) Continuous gravity-pulled glossy blood streams dripping down from the wound
    const streamCount = wound.style === 'headshot' ? 5 : wound.style === 'bleeding' ? 4 : 3;
    const growth = Math.min(1, Math.max(0.25, settings.loopSpray ? 0.55 + 0.45 * Math.sin(elapsed * 0.9) : elapsed * 0.65));
    for (let i = 0; i < streamCount; i += 1) {
      const spreadX = (seededRand(seed + i * 17) - 0.5) * r * 1.15;
      const len = r * (2.6 + seededRand(seed + i * 31) * 4.4) * settings.dripLength * growth;
      const width = Math.max(1.8, r * (0.19 + seededRand(seed + i * 23) * 0.22));
      const sx = x + spreadX;
      const sy = y + r * 0.15;
      const ex = sx + (seededRand(seed + i * 41) - 0.5) * r * 0.45;
      const ey = sy + len;

      const streamGrad = ctx.createLinearGradient(sx, sy, ex, ey);
      streamGrad.addColorStop(0, `rgba(68, 4, 8, ${(0.95 * alpha).toFixed(3)})`);
      streamGrad.addColorStop(0.65, `rgba(128, 10, 18, ${(0.9 * alpha).toFixed(3)})`);
      streamGrad.addColorStop(1, `rgba(165, 16, 24, ${(0.82 * alpha).toFixed(3)})`);

      ctx.strokeStyle = streamGrad;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.bezierCurveTo(
        sx + Math.sin(seed + i) * r * 0.22,
        sy + len * 0.35,
        ex - Math.cos(seed + i * 2) * r * 0.18,
        sy + len * 0.72,
        ex,
        ey,
      );
      ctx.stroke();

      // Glossy wet drip bead at the bottom tip
      ctx.fillStyle = `rgba(145, 12, 20, ${(0.95 * alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(ex, ey, width * 0.68, width * 0.92, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 220, 220, ${(0.42 * alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(ex - width * 0.2, ey - width * 0.25, Math.max(0.7, width * 0.22), 0, Math.PI * 2);
      ctx.fill();
    }

    // 2) Bruised crimson halo + bullet entry crater
    const haloGrad = ctx.createRadialGradient(x, y, r * 0.15, x, y, r * 1.9);
    haloGrad.addColorStop(0, `rgba(48, 4, 8, ${(0.92 * alpha).toFixed(3)})`);
    haloGrad.addColorStop(0.45, `rgba(128, 10, 18, ${(0.68 * alpha).toFixed(3)})`);
    haloGrad.addColorStop(0.75, `rgba(110, 18, 22, ${(0.28 * alpha).toFixed(3)})`);
    haloGrad.addColorStop(1, 'rgba(90, 8, 12, 0)');
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.9, 0, Math.PI * 2);
    ctx.fill();

    // Jagged torn bullet hole cavity
    ctx.fillStyle = `rgba(16, 2, 4, ${(0.96 * alpha).toFixed(3)})`;
    ctx.beginPath();
    for (let i = 0; i <= 10; i += 1) {
      const a = (i / 10) * Math.PI * 2;
      const rr = r * (0.42 + seededRand(seed + i * 19) * 0.24);
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Wet torn flesh highlight rim
    ctx.strokeStyle = `rgba(215, 28, 38, ${(0.82 * alpha).toFixed(3)})`;
    ctx.lineWidth = Math.max(1.2, r * 0.12);
    ctx.stroke();

    // Static clinging spatter dots right around entry point
    for (let i = 0; i < 14; i += 1) {
      const a = seededRand(seed + i * 53) * Math.PI * 2;
      const dist = r * (0.85 + seededRand(seed + i * 67) * 1.45);
      const dr = Math.max(1.1, r * (0.07 + seededRand(seed + i * 71) * 0.14));
      ctx.fillStyle = i % 2 === 0
        ? `rgba(120, 8, 14, ${(0.88 * alpha).toFixed(3)})`
        : `rgba(168, 16, 24, ${(0.78 * alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * dist, y + Math.sin(a) * dist, dr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3) Dynamic bullet impact blood spray burst & arterial mist
    const sprayLife = wound.style === 'arterial' ? 0.85 : 0.72;
    if (burstAge < sprayLife && wound.style !== 'bleeding') {
      const t = burstAge / sprayLife;
      const fade = Math.pow(1 - t, 1.35) * alpha;
      const sprayCount = wound.style === 'headshot' ? 28 : wound.style === 'arterial' ? 22 : 18;

      // Fine crimson mist puff
      const mistR = r * (1.4 + t * (wound.style === 'headshot' ? 5.6 : 4.2));
      const mistGrad = ctx.createRadialGradient(x, y - r * t * 0.4, r * 0.1, x, y - r * t * 0.4, mistR);
      mistGrad.addColorStop(0, `rgba(175, 14, 22, ${(0.58 * fade).toFixed(3)})`);
      mistGrad.addColorStop(0.55, `rgba(130, 8, 14, ${(0.3 * fade).toFixed(3)})`);
      mistGrad.addColorStop(1, 'rgba(90, 4, 8, 0)');
      ctx.fillStyle = mistGrad;
      ctx.beginPath();
      ctx.arc(x, y - r * t * 0.4, mistR, 0, Math.PI * 2);
      ctx.fill();

      // High-velocity blood droplets flying outward with gravity curve
      for (let i = 0; i < sprayCount; i += 1) {
        const a = (wound.style === 'arterial'
          ? -Math.PI * 0.5 + (seededRand(seed + i * 29) - 0.5) * 0.9
          : seededRand(seed + i * 29) * Math.PI * 2);
        const speed = r * (3.2 + seededRand(seed + i * 37) * (wound.style === 'headshot' ? 8.2 : 5.8));
        const px = x + Math.cos(a) * speed * t;
        const py = y + Math.sin(a) * speed * t + t * t * r * 3.8;
        const prevT = Math.max(0, t - 0.08);
        const ox = x + Math.cos(a) * speed * prevT;
        const oy = y + Math.sin(a) * speed * prevT + prevT * prevT * r * 3.8;
        const lw = Math.max(1.4, r * (0.08 + seededRand(seed + i * 43) * 0.16) * (1 - t * 0.45));

        ctx.strokeStyle = i % 3 === 0
          ? `rgba(185, 18, 28, ${(0.9 * fade).toFixed(3)})`
          : `rgba(115, 6, 12, ${(0.92 * fade).toFixed(3)})`;
        ctx.lineWidth = lw;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(px, py);
        ctx.stroke();
      }
    }

    ctx.restore();
  }
}
