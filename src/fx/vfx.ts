import { playEnergyBladeHum, playExplosion, playGunshot, playLightningCrack, playShockwave, playSquibImpact, playTelekinesis, playTeleport, type WeaponId } from './sound';

export type VfxId =
  | 'muzzle'
  | 'teleport'
  | 'impact'
  | 'explosion'
  | 'aura'
  | 'telekinesis'
  | 'blood'
  | 'bulletHole'
  | 'zombieEyes'
  | 'greenVeins'
  | 'faceWound'
  | 'squibHit'
  | 'energyBlade'
  | 'lightning'
  | 'shockwave'
  | 'lensFlare'
  | 'cameraShake';

export interface VfxDef {
  id: VfxId;
  label: string;
  hint: string;
  /** Duración en segundos; Infinity = continuo tras activarse. */
  duration: number;
}

export const VFX_EFFECTS: VfxDef[] = [
  { id: 'muzzle', label: 'Fogonazo de Disparo', hint: 'Destello de arma, casquillos y sonido sintetizado', duration: 2.4 },
  { id: 'bulletHole', label: 'Agujero de Bala / Bullet Hole', hint: 'Crater oscuro con grietas que permanece en el fondo', duration: Infinity },
  { id: 'teleport', label: 'Teletransportación Sci-Fi', hint: 'Vórtice, rayos y onda expansiva · 1 s', duration: 1 },
  { id: 'impact', label: 'Impacto Cinemático', hint: 'Partículas, humo y golpe de zoom · 0.6 s', duration: 0.6 },
  { id: 'explosion', label: 'Explosión de Fuego y Humo', hint: 'Bola de fuego, chispas y sacudida · 1.2 s', duration: 1.2 },
  { id: 'aura', label: 'Aura de Energía / Poder', hint: 'Rayos y llamas continuos en el punto', duration: Infinity },
  { id: 'telekinesis', label: 'Telequinesis: Atracción', hint: 'Selecciona el objeto y después su destino · 1.8 s', duration: 1.8 },
  { id: 'blood', label: 'Sangre Cinemática', hint: 'Salpicadura de 40 partículas con manchas persistentes', duration: 1.1 },
  { id: 'squibHit', label: 'Impacto en Cuerpo (Squib Hit)', hint: 'Impacto con niebla de sangre, herida húmeda y seguimiento del torso', duration: Infinity },
];

VFX_EFFECTS.push(
  { id: 'zombieEyes', label: 'Ojos de Zombie', hint: 'Iris y esclerótica verde brillante, pegados a ambos ojos', duration: Infinity },
  { id: 'greenVeins', label: 'Venas Verdes', hint: 'Red tóxica pulsante que sigue la forma y giro del rostro', duration: Infinity },
  { id: 'faceWound', label: 'Agujero de Bala en Rostro', hint: 'Herida oscura con sangre que gotea desde el punto facial', duration: Infinity },
);

const MOTION_TRACKABLE_VFX: VfxId[] = ['muzzle', 'teleport', 'aura', 'telekinesis', 'squibHit'];

VFX_EFFECTS.push(
  { id: 'energyBlade', label: 'Sable de Luz / Energy Blade', hint: 'Núcleo brillante, estela de movimiento y zumbido de energía', duration: 2.8 },
  { id: 'lightning', label: 'Rayos / Relámpagos', hint: 'Arcos eléctricos ramificados con crujido de trueno', duration: 0.95 },
  { id: 'shockwave', label: 'Onda de Choque (Shockwave)', hint: 'Distorsión radial de pantalla con caída de graves', duration: 1.05 },
  { id: 'lensFlare', label: 'Destello Anamórfico (Lens Flare)', hint: 'Destello cinematográfico sincronizado con impactos fuertes', duration: 0.82 },
  { id: 'cameraShake', label: 'Temblor de Cámara (Camera Shake)', hint: 'Sacudida de cámara ligada al tiempo del impacto', duration: 0.72 },
);

MOTION_TRACKABLE_VFX.push('energyBlade');

export function isMotionTrackableVfx(id: VfxId | null): boolean {
  return id !== null && MOTION_TRACKABLE_VFX.includes(id);
}

export interface WeaponDef {
  id: WeaponId;
  label: string;
  color: string;
  casingCount: number;
}

export type FiringAngle = 'front' | 'side' | 'back';

export const FIRING_ANGLES: Array<{ id: FiringAngle; label: string }> = [
  { id: 'front', label: 'De Frente (Front)' },
  { id: 'side', label: 'De Lado Izq/Der (Side Profile)' },
  { id: 'back', label: 'De Espalda (Back Silhouette)' },
];

export const WEAPONS: WeaponDef[] = [
  { id: 'pistol9mm', label: 'Pistola 9mm', color: '#fbbf24', casingCount: 1 },
  { id: 'assaultRifle', label: 'Rifle Asalto', color: '#fb923c', casingCount: 2 },
  { id: 'shotgun', label: 'Escopeta', color: '#f97316', casingCount: 1 },
  { id: 'sniper', label: 'Francotirador', color: '#fff7c2', casingCount: 1 },
  { id: 'sciFiLaser', label: 'Láser Sci-Fi', color: '#22d3ee', casingCount: 1 },
];

export interface VfxTelekinesisSource {
  x: number;
  y: number;
  radius: number;
  time: number;
  sprite: HTMLCanvasElement;
  motionTemplate?: Uint8Array;
}

export interface VfxTelekinesis {
  targetX: number;
  targetY: number;
  radius: number;
  sprite: HTMLCanvasElement;
}

export interface FaceLandmarkPoint {
  x: number;
  y: number;
  z?: number;
}

export interface FaceVfxAnchor {
  faceX: number;
  faceY: number;
  clickX: number;
  clickY: number;
  landmarkIndex: number;
}

export interface FaceVfxTarget {
  landmarks: FaceLandmarkPoint[];
  landmarkIndex: number;
}

export interface VfxMark {
  id: number;
  vfx: VfxId;
  /** Coordenadas en píxeles del canvas. */
  x: number;
  y: number;
  /** Segundo del video donde se activa. */
  time: number;
  /** Uniform manual scale, constrained to 0.2x–4x. */
  scale?: number;
  /** Manual screen-space offset for face effects while their landmarks keep tracking. */
  faceOffsetX?: number;
  faceOffsetY?: number;
  /** Weapon selected when this muzzle flash was placed. */
  weapon?: WeaponId;
  /** Camera perspective used to shape the flash and eject shell casings. */
  firingAngle?: FiringAngle;
  /** Fixed launch point so body-hit droplets detach while the wound remains tracked. */
  burstX?: number;
  burstY?: number;
  /** Track this mark's anchor against the moving video image. */
  motionTrack?: boolean;
  /** Datos del objeto recortado para el efecto de telequinesis. */
  telekinesis?: VfxTelekinesis;
  /** Face mesh identity and nearest clicked landmark, in normalized coordinates. */
  faceAnchor?: FaceVfxAnchor;
}

export function isFaceVfx(id: VfxId | null): boolean {
  return id === 'zombieEyes' || id === 'greenVeins' || id === 'faceWound';
}

function getFaceBoundsCenter(landmarks: FaceLandmarkPoint[]): { x: number; y: number } | null {
  if (landmarks.length === 0) return null;
  let minX = 1;
  let minY = 1;
  let maxX = 0;
  let maxY = 0;
  for (const point of landmarks) {
    minX = Math.min(minX, point.x);
    minY = Math.min(minY, point.y);
    maxX = Math.max(maxX, point.x);
    maxY = Math.max(maxY, point.y);
  }
  return { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
}

/** Creates a face identity and nearest landmark for a clicked point on the video canvas. */
export function createFaceVfxAnchor(
  faces: FaceLandmarkPoint[][],
  x: number,
  y: number,
  width: number,
  height: number,
): FaceVfxAnchor {
  const clickX = x / Math.max(1, width);
  const clickY = y / Math.max(1, height);
  let nearestFace: FaceLandmarkPoint[] | null = null;
  let nearestCenter = { x: clickX, y: clickY };
  let nearestDistance = Number.POSITIVE_INFINITY;

  for (const face of faces) {
    const center = getFaceBoundsCenter(face);
    if (!center) continue;
    const dx = (center.x - clickX) * width;
    const dy = (center.y - clickY) * height;
    const distance = dx * dx + dy * dy;
    if (distance < nearestDistance) {
      nearestFace = face;
      nearestCenter = center;
      nearestDistance = distance;
    }
  }

  let landmarkIndex = -1;
  if (nearestFace) {
    let closestDistance = Number.POSITIVE_INFINITY;
    nearestFace.forEach((point, index) => {
      const dx = (point.x - clickX) * width;
      const dy = (point.y - clickY) * height;
      const distance = dx * dx + dy * dy;
      if (distance < closestDistance) {
        closestDistance = distance;
        landmarkIndex = index;
      }
    });
  }

  return { faceX: nearestCenter.x, faceY: nearestCenter.y, clickX, clickY, landmarkIndex };
}

/** Picks the current face mesh nearest to a tracker's last normalized face center. */
export function findTrackedFace(
  faces: FaceLandmarkPoint[][],
  targetX: number,
  targetY: number,
  width: number,
  height: number,
): { landmarks: FaceLandmarkPoint[]; centerX: number; centerY: number } | null {
  let best: { landmarks: FaceLandmarkPoint[]; centerX: number; centerY: number } | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const landmarks of faces) {
    const center = getFaceBoundsCenter(landmarks);
    if (!center) continue;
    const dx = (center.x - targetX) * width;
    const dy = (center.y - targetY) * height;
    const distance = dx * dx + dy * dy;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = { landmarks, centerX: center.x, centerY: center.y };
    }
  }
  return best;
}

export function vfxLabel(id: VfxId): string {
  return VFX_EFFECTS.find((v) => v.id === id)?.label ?? id;
}

export function vfxColor(id: VfxId): string {
  switch (id) {
    case 'muzzle':
      return '#fbbf24';
    case 'teleport':
      return '#a855f7';
    case 'impact':
      return '#ef4444';
    case 'explosion':
      return '#f97316';
    case 'aura':
      return '#22d3ee';
    case 'telekinesis':
      return '#38bdf8';
    case 'blood':
      return '#991b1b';
    case 'bulletHole':
      return '#4b5563';
    case 'zombieEyes':
      return '#86efac';
    case 'greenVeins':
      return '#22c55e';
    case 'faceWound':
      return '#b91c1c';
    case 'squibHit':
      return '#dc2626';
    case 'energyBlade':
      return '#67e8f9';
    case 'lightning':
      return '#c4b5fd';
    case 'shockwave':
      return '#93c5fd';
    case 'lensFlare':
      return '#fde68a';
    case 'cameraShake':
      return '#f472b6';
  }
}

export interface VfxBounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export function getVfxScale(mark: VfxMark): number {
  return Math.max(0.2, Math.min(4, mark.scale ?? 1));
}

/** Returns the on-canvas transform bounds used by the selection frame and resize handles. */
export function getVfxBounds(
  mark: VfxMark,
  width: number,
  height: number,
  faceTarget?: FaceVfxTarget,
): VfxBounds {
  const fallbackSize: Record<VfxId, [number, number]> = {
    muzzle: mark.weapon === 'sniper' || mark.weapon === 'sciFiLaser' ? [150, 76] : mark.weapon === 'assaultRifle' ? [142, 110] : [94, 88],
    teleport: [210, 210],
    impact: [130, 130],
    explosion: [230, 230],
    aura: [190, 190],
    telekinesis: [Math.max(100, (mark.telekinesis?.radius ?? 52) * 2.5), Math.max(100, (mark.telekinesis?.radius ?? 52) * 2.5)],
    blood: [150, 150],
    bulletHole: [76, 76],
    zombieEyes: [130, 155],
    greenVeins: [150, 180],
    faceWound: [58, 58],
    squibHit: [132, 138],
    energyBlade: [270, 340],
    lightning: [260, 300],
    shockwave: [460, 460],
    lensFlare: [460, 100],
    cameraShake: [96, 96],
  };
  let bounds: VfxBounds;
  if (faceTarget && isFaceVfx(mark.vfx) && faceTarget.landmarks.length > 0) {
    const points = mark.vfx === 'faceWound' && faceTarget.landmarks[faceTarget.landmarkIndex]
      ? [faceTarget.landmarks[faceTarget.landmarkIndex]]
      : faceTarget.landmarks;
    const padding = mark.vfx === 'faceWound' ? 30 : 12;
    bounds = {
      left: Math.min(...points.map((point) => point.x * width)) - padding,
      top: Math.min(...points.map((point) => point.y * height)) - padding,
      right: Math.max(...points.map((point) => point.x * width)) + padding,
      bottom: Math.max(...points.map((point) => point.y * height)) + padding,
    };
  } else if (mark.vfx === 'telekinesis' && mark.telekinesis) {
    const radius = mark.telekinesis.radius;
    bounds = {
      left: Math.min(mark.x, mark.telekinesis.targetX) - radius,
      top: Math.min(mark.y, mark.telekinesis.targetY) - radius,
      right: Math.max(mark.x, mark.telekinesis.targetX) + radius,
      bottom: Math.max(mark.y, mark.telekinesis.targetY) + radius,
    };
  } else {
    const [boxWidth, boxHeight] = fallbackSize[mark.vfx];
    bounds = {
      left: mark.x - boxWidth / 2,
      top: mark.y - boxHeight / 2,
      right: mark.x + boxWidth / 2,
      bottom: mark.y + boxHeight / 2,
    };
  }

  const scale = getVfxScale(mark);
  return {
    left: mark.x + (bounds.left - mark.x) * scale + (mark.faceOffsetX ?? 0) * scale,
    top: mark.y + (bounds.top - mark.y) * scale + (mark.faceOffsetY ?? 0) * scale,
    right: mark.x + (bounds.right - mark.x) * scale + (mark.faceOffsetX ?? 0) * scale,
    bottom: mark.y + (bounds.bottom - mark.y) * scale + (mark.faceOffsetY ?? 0) * scale,
  };
}

export interface MotionMatch {
  x: number;
  y: number;
  /** Mean absolute difference per grayscale pixel (0–255). */
  sad: number;
}

export interface ScaleMotionMatch extends MotionMatch {
  scale: number;
}

export interface ChromaKeyConfig {
  keyColor: string;
  similarity: number;
  edgeSmoothness: number;
}

function hexToRgb(color: string): [number, number, number] {
  const match = /^#?([\da-f]{6})$/i.exec(color);
  if (!match) return [0, 255, 0];
  const value = Number.parseInt(match[1], 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function smoothStep(edge0: number, edge1: number, value: number): number {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Removes pixels close to a sampled key color and softens the transition at its edge. */
export function applyChromaKey(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: ChromaKeyConfig,
): void {
  const image = ctx.getImageData(0, 0, width, height);
  const [keyR, keyG, keyB] = hexToRgb(config.keyColor).map((channel) => channel / 255) as [number, number, number];
  const keyY = 0.299 * keyR + 0.587 * keyG + 0.114 * keyB;
  const keyU = -0.147 * keyR - 0.289 * keyG + 0.436 * keyB;
  const keyV = 0.615 * keyR - 0.515 * keyG - 0.1 * keyB;
  const keyChroma = Math.hypot(keyU, keyV);
  const threshold = 0.025 + (Math.max(0, Math.min(100, config.similarity)) / 100) * 0.22;
  const feather = 0.002 + (Math.max(0, Math.min(100, config.edgeSmoothness)) / 100) * 0.12;

  for (let index = 0; index < image.data.length; index += 4) {
    const red = image.data[index] / 255;
    const green = image.data[index + 1] / 255;
    const blue = image.data[index + 2] / 255;
    const y = 0.299 * red + 0.587 * green + 0.114 * blue;
    const u = -0.147 * red - 0.289 * green + 0.436 * blue;
    const v = 0.615 * red - 0.515 * green - 0.1 * blue;
    const pixelChroma = Math.hypot(u, v);
    const chromaDistance = keyChroma < 0.05
      ? Math.hypot(red - keyR, green - keyG, blue - keyB) / Math.sqrt(3)
      : pixelChroma < 0.035
        ? 1
        : Math.hypot(u / pixelChroma - keyU / keyChroma, v / pixelChroma - keyV / keyChroma) * 0.35
          + Math.abs(pixelChroma - keyChroma) * 0.25
          + Math.abs(y - keyY) * 0.1;
    const retainedAlpha = smoothStep(threshold, threshold + feather, chromaDistance);
    image.data[index + 3] = Math.round(image.data[index + 3] * retainedAlpha);
  }

  ctx.putImageData(image, 0, 0);
}

/** Samples an RGB color from the current rendered video frame. */
export function sampleChromaColor(frame: ImageData, x: number, y: number): string | null {
  const pixelX = Math.max(0, Math.min(frame.width - 1, Math.round(x)));
  const pixelY = Math.max(0, Math.min(frame.height - 1, Math.round(y)));
  const index = (pixelY * frame.width + pixelX) * 4;
  const toHex = (value: number) => Math.round(value).toString(16).padStart(2, '0');
  return `#${toHex(frame.data[index])}${toHex(frame.data[index + 1])}${toHex(frame.data[index + 2])}`;
}

const MOTION_PATCH_SIZE = 24;
const MOTION_PATCH_HALF = MOTION_PATCH_SIZE / 2;

/** Converts one video frame to luma for inexpensive SAD block matching. */
export function createMotionLuma(frame: ImageData): Uint8Array {
  const luma = new Uint8Array(frame.width * frame.height);
  for (let pixel = 0, source = 0; pixel < luma.length; pixel += 1, source += 4) {
    luma[pixel] = (frame.data[source] * 77 + frame.data[source + 1] * 150 + frame.data[source + 2] * 29) >> 8;
  }
  return luma;
}

/** Samples the 24 × 24 grayscale template centered on the user's click. */
export function captureMotionTemplate(frame: ImageData, x: number, y: number): Uint8Array | null {
  if (frame.width < MOTION_PATCH_SIZE || frame.height < MOTION_PATCH_SIZE) return null;
  const template = new Uint8Array(MOTION_PATCH_SIZE * MOTION_PATCH_SIZE);
  const centerX = Math.round(x);
  const centerY = Math.round(y);

  for (let py = 0; py < MOTION_PATCH_SIZE; py += 1) {
    const sourceY = Math.max(0, Math.min(frame.height - 1, centerY - MOTION_PATCH_HALF + py));
    for (let px = 0; px < MOTION_PATCH_SIZE; px += 1) {
      const sourceX = Math.max(0, Math.min(frame.width - 1, centerX - MOTION_PATCH_HALF + px));
      const source = (sourceY * frame.width + sourceX) * 4;
      template[py * MOTION_PATCH_SIZE + px] =
        (frame.data[source] * 77 + frame.data[source + 1] * 150 + frame.data[source + 2] * 29) >> 8;
    }
  }
  return template;
}

/** Searches a 45 px neighborhood with coarse-to-fine sum-of-absolute-differences matching. */
export function findMotionMatch(
  luma: Uint8Array,
  width: number,
  height: number,
  template: Uint8Array,
  x: number,
  y: number,
  searchRadius = 45,
): MotionMatch | null {
  if (template.length !== MOTION_PATCH_SIZE * MOTION_PATCH_SIZE || width < MOTION_PATCH_SIZE || height < MOTION_PATCH_SIZE) {
    return null;
  }

  let templateSum = 0;
  let templateSquares = 0;
  for (const value of template) {
    templateSum += value;
    templateSquares += value * value;
  }
  const templateVariance = templateSquares / template.length - (templateSum / template.length) ** 2;
  if (templateVariance < 100) return null;

  const originX = Math.round(x);
  const originY = Math.round(y);
  const minX = Math.max(0, originX - searchRadius);
  const maxX = Math.min(width - 1, originX + searchRadius);
  const minY = Math.max(0, originY - searchRadius);
  const maxY = Math.min(height - 1, originY + searchRadius);
  let bestX = originX;
  let bestY = originY;
  let bestSad = Number.POSITIVE_INFINITY;

  const scoreAt = (candidateX: number, candidateY: number): number => {
    const dx = candidateX - originX;
    const dy = candidateY - originY;
    if (dx * dx + dy * dy > searchRadius * searchRadius) return Number.POSITIVE_INFINITY;
    let sad = 0;
    for (let py = 0; py < MOTION_PATCH_SIZE; py += 1) {
      const sourceY = Math.max(0, Math.min(height - 1, candidateY - MOTION_PATCH_HALF + py));
      const sourceRow = sourceY * width;
      const templateRow = py * MOTION_PATCH_SIZE;
      for (let px = 0; px < MOTION_PATCH_SIZE; px += 1) {
        const sourceX = Math.max(0, Math.min(width - 1, candidateX - MOTION_PATCH_HALF + px));
        sad += Math.abs(luma[sourceRow + sourceX] - template[templateRow + px]);
        if (sad >= bestSad) return sad;
      }
    }
    return sad;
  };

  const coarseStep = 3;
  for (let candidateY = minY; candidateY <= maxY; candidateY += coarseStep) {
    for (let candidateX = minX; candidateX <= maxX; candidateX += coarseStep) {
      const sad = scoreAt(candidateX, candidateY);
      if (sad < bestSad) {
        bestSad = sad;
        bestX = candidateX;
        bestY = candidateY;
      }
    }
  }

  const coarseX = bestX;
  const coarseY = bestY;
  for (let candidateY = Math.max(minY, coarseY - coarseStep); candidateY <= Math.min(maxY, coarseY + coarseStep); candidateY += 1) {
    for (let candidateX = Math.max(minX, coarseX - coarseStep); candidateX <= Math.min(maxX, coarseX + coarseStep); candidateX += 1) {
      const sad = scoreAt(candidateX, candidateY);
      if (sad < bestSad) {
        bestSad = sad;
        bestX = candidateX;
        bestY = candidateY;
      }
    }
  }

  return Number.isFinite(bestSad)
    ? { x: bestX, y: bestY, sad: bestSad / (MOTION_PATCH_SIZE * MOTION_PATCH_SIZE) }
    : null;
}

/** SAD block match with a small scale pyramid for patches on a moving body surface. */
export function findScaleMotionMatch(
  luma: Uint8Array,
  width: number,
  height: number,
  template: Uint8Array,
  x: number,
  y: number,
  previousScale = 1,
  searchRadius = 45,
): ScaleMotionMatch | null {
  if (template.length !== MOTION_PATCH_SIZE * MOTION_PATCH_SIZE || width < MOTION_PATCH_SIZE || height < MOTION_PATCH_SIZE) {
    return null;
  }
  let templateSum = 0;
  let templateSquares = 0;
  for (const value of template) {
    templateSum += value;
    templateSquares += value * value;
  }
  const templateVariance = templateSquares / template.length - (templateSum / template.length) ** 2;
  if (templateVariance < 100) return null;

  const originX = Math.round(x);
  const originY = Math.round(y);
  const minX = Math.max(0, originX - searchRadius);
  const maxX = Math.min(width - 1, originX + searchRadius);
  const minY = Math.max(0, originY - searchRadius);
  const maxY = Math.min(height - 1, originY + searchRadius);
  const baseScales = [0.74, 0.84, 0.93, 1, 1.08, 1.2, 1.36, 1.55];
  const scales = [...new Set(baseScales.map((scale) => Math.max(0.55, Math.min(2, scale * previousScale))))];
  let bestX = originX;
  let bestY = originY;
  let bestScale = previousScale;
  let bestSad = Number.POSITIVE_INFINITY;
  let bestScore = Number.POSITIVE_INFINITY;

  const scoreAt = (candidateX: number, candidateY: number, scale: number, stride: number): number => {
    const dx = candidateX - originX;
    const dy = candidateY - originY;
    if (dx * dx + dy * dy > searchRadius * searchRadius) return Number.POSITIVE_INFINITY;
    let sad = 0;
    let samples = 0;
    for (let py = 1; py < MOTION_PATCH_SIZE - 1; py += stride) {
      const sourceY = Math.max(0, Math.min(height - 1, Math.round(candidateY + (py - MOTION_PATCH_HALF + 0.5) * scale)));
      const sourceRow = sourceY * width;
      for (let px = 1; px < MOTION_PATCH_SIZE - 1; px += stride) {
        const sourceX = Math.max(0, Math.min(width - 1, Math.round(candidateX + (px - MOTION_PATCH_HALF + 0.5) * scale)));
        sad += Math.abs(luma[sourceRow + sourceX] - template[py * MOTION_PATCH_SIZE + px]);
        samples += 1;
      }
    }
    return sad / Math.max(1, samples);
  };

  const consider = (candidateX: number, candidateY: number, scale: number, stride: number) => {
    const sad = scoreAt(candidateX, candidateY, scale, stride);
    const continuityPenalty = Math.abs(scale - previousScale) * 3.5;
    const score = sad + continuityPenalty;
    if (score < bestScore) {
      bestScore = score;
      bestSad = sad;
      bestX = candidateX;
      bestY = candidateY;
      bestScale = scale;
    }
  };

  for (let candidateY = minY; candidateY <= maxY; candidateY += 3) {
    for (let candidateX = minX; candidateX <= maxX; candidateX += 3) {
      for (const scale of scales) consider(candidateX, candidateY, scale, 2);
    }
  }

  if (!Number.isFinite(bestSad)) return null;
  const coarseX = bestX;
  const coarseY = bestY;
  const coarseScale = bestScale;
  for (let candidateY = Math.max(minY, coarseY - 3); candidateY <= Math.min(maxY, coarseY + 3); candidateY += 1) {
    for (let candidateX = Math.max(minX, coarseX - 3); candidateX <= Math.min(maxX, coarseX + 3); candidateX += 1) {
      for (let scale = Math.max(0.55, coarseScale - 0.12); scale <= Math.min(2, coarseScale + 0.12); scale += 0.04) {
        consider(candidateX, candidateY, scale, 1);
      }
    }
  }
  return { x: bestX, y: bestY, scale: bestScale, sad: bestSad };
}

/** Plays the synthesized sound associated with a VFX mark, when one is defined. */
export function playVfxSound(id: VfxId, weapon?: WeaponId): void {
  switch (id) {
    case 'muzzle':
      playGunshot(weapon ?? 'pistol9mm');
      break;
    case 'explosion':
      playExplosion();
      break;
    case 'teleport':
      playTeleport();
      break;
    case 'telekinesis':
      playTelekinesis();
      break;
    case 'squibHit':
      playSquibImpact();
      break;
    case 'energyBlade':
      playEnergyBladeHum();
      break;
    case 'lightning':
      playLightningCrack();
      break;
    case 'shockwave':
      playShockwave();
      break;
    case 'impact':
    case 'aura':
    case 'blood':
    case 'bulletHole':
    case 'zombieEyes':
    case 'greenVeins':
    case 'faceWound':
    case 'lensFlare':
    case 'cameraShake':
      break;
  }
}

/* ---------- Utilidades deterministas ---------- */

function fract(x: number): number {
  return x - Math.floor(x);
}

/** Ruido determinista: mismo valor para la misma semilla (ideal para exportar). */
function rnd(seed: number): number {
  return fract(Math.sin(seed * 127.1 + 311.7) * 43758.5453);
}

function boltPath(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  segs: number,
  jitter: number,
  seed: number,
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const px = -dy / len;
  const py = dx / len;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const off = (rnd(seed + i) - 0.5) * 2 * jitter;
    ctx.lineTo(x0 + dx * t + px * off, y0 + dy * t + py * off);
  }
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

/* ---------- Efectos individuales ---------- */

function drawBurstStar(
  ctx: CanvasRenderingContext2D,
  points: number,
  outerX: number,
  outerY: number,
  innerX: number,
  innerY: number,
): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const outer = i % 2 === 0;
    const px = Math.cos(angle) * (outer ? outerX : innerX);
    const py = Math.sin(angle) * (outer ? outerY : innerY);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawMuzzleFlash(ctx: CanvasRenderingContext2D, mark: VfxMark, elapsed: number, width: number, height: number): void {
  const flashDuration = 0.17;
  if (elapsed >= flashDuration) return;

  const fade = 1 - elapsed / flashDuration;
  const weapon = mark.weapon ?? 'pistol9mm';
  const angle = mark.firingAngle ?? 'side';
  const palette = weapon === 'sciFiLaser'
    ? ['#c7ffff', '#22d3ee', '#7c3aed']
    : weapon === 'sniper'
      ? ['#ffffff', '#fff7c2', '#f59e0b']
      : weapon === 'shotgun'
        ? ['#fff8db', '#fb923c', '#dc2626']
        : weapon === 'assaultRifle'
          ? ['#fff6cf', '#fb923c', '#c2410c']
          : ['#fffde7', '#fbbf24', '#ea580c'];

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.translate(mark.x, mark.y);
  ctx.rotate((rnd(mark.id * 3.1) - 0.5) * 0.6);

  const waveProgress = Math.min(1, elapsed / 0.14);
  const waveAlpha = (1 - waveProgress) * 0.58;
  if (waveAlpha > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = weapon === 'sciFiLaser'
      ? `rgba(90,245,255,${waveAlpha})`
      : `rgba(255,205,132,${waveAlpha})`;
    ctx.lineWidth = (angle === 'front' ? 2.4 : 1.8) * (1 - waveProgress * 0.55);
    ctx.beginPath();
    if (angle === 'front') {
      const radius = 10 + waveProgress * (weapon === 'shotgun' ? 62 : 46);
      ctx.ellipse(0, 0, radius, radius * 0.92, 0, 0, Math.PI * 2);
    } else if (angle === 'side') {
      const radiusX = 16 + waveProgress * (weapon === 'sniper' ? 94 : 66);
      const radiusY = 7 + waveProgress * 20;
      ctx.ellipse(18 + waveProgress * 24, 0, radiusX, radiusY, 0, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.ellipse(18 + waveProgress * 24, 0, radiusX, radiusY, 0, Math.PI * 0.55, Math.PI * 1.45);
    } else {
      const radius = 13 + waveProgress * 38;
      ctx.ellipse(-4, 0, radius * 0.76, radius * 1.05, 0, 0, Math.PI * 2);
    }
    ctx.stroke();
    ctx.restore();
  }

  if (weapon === 'sniper') {
    if (angle === 'side') {
      const beam = 58 + 20 * fade;
      const gradient = ctx.createLinearGradient(-beam, 0, beam, 0);
      gradient.addColorStop(0, 'rgba(255,247,194,0)');
      gradient.addColorStop(0.48, `rgba(255,255,235,${0.85 * fade})`);
      gradient.addColorStop(0.5, `rgba(255,255,255,${fade})`);
      gradient.addColorStop(0.52, `rgba(255,247,194,${0.85 * fade})`);
      gradient.addColorStop(1, 'rgba(255,247,194,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(-beam * 0.25, -3 - 2 * fade, beam * 1.55, 6 + 4 * fade);
    } else {
      const radius = angle === 'front' ? 26 : 21;
      ctx.fillStyle = `rgba(255,255,232,${0.9 * fade})`;
      drawBurstStar(ctx, angle === 'front' ? 10 : 6, radius, radius, 8, 7);
    }
    ctx.fillStyle = `rgba(255,255,255,${fade})`;
    drawBurstStar(ctx, angle === 'front' ? 8 : 4, 19, angle === 'side' ? 13 : 19, 4, 4);
  } else if (weapon === 'shotgun') {
    const puffRadius = 32 + 15 * fade;
    const cloud = ctx.createRadialGradient(0, 0, 1, 0, 0, puffRadius);
    cloud.addColorStop(0, `rgba(255,255,235,${0.94 * fade})`);
    cloud.addColorStop(0.46, `rgba(255,188,72,${0.75 * fade})`);
    cloud.addColorStop(1, 'rgba(255,100,20,0)');
    ctx.fillStyle = cloud;
    ctx.beginPath();
    const puffX = angle === 'side' ? puffRadius * 0.38 : angle === 'back' ? -puffRadius * 0.1 : 0;
    const puffScaleX = angle === 'front' ? 1 : angle === 'back' ? 0.92 : 1.5;
    const puffScaleY = angle === 'front' ? 1.18 : angle === 'back' ? 0.8 : 0.72;
    ctx.ellipse(puffX, 0, puffRadius * puffScaleX, puffRadius * puffScaleY, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 7; i += 1) {
      const angle = i * (Math.PI * 2 / 7) + rnd(mark.id + i) * 0.3;
      const distance = 22 + rnd(mark.id * 5 + i) * 20;
      ctx.fillStyle = `rgba(255,${155 + Math.round(rnd(i * 9) * 85)},70,${0.72 * fade})`;
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * distance, Math.sin(angle) * distance, 3 + rnd(i + 2) * 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (weapon === 'sciFiLaser') {
    ctx.strokeStyle = `rgba(34,211,238,${0.95 * fade})`;
    ctx.lineWidth = 5 + 5 * fade;
    ctx.beginPath();
    const ringX = angle === 'front' ? 0 : angle === 'back' ? -6 : 14;
    const ringScaleX = angle === 'front' ? 0.8 : angle === 'back' ? 0.68 : 1.6;
    const ringScaleY = angle === 'front' ? 1.15 : angle === 'back' ? 0.9 : 0.68;
    ctx.ellipse(ringX, 0, (30 + 18 * fade) * ringScaleX, (10 + 8 * fade) * ringScaleY, 0, 0, Math.PI * 2);
    ctx.stroke();
    const beam = ctx.createLinearGradient(angle === 'side' ? -18 : -64, 0, 64, 0);
    beam.addColorStop(0, 'rgba(34,211,238,0)');
    beam.addColorStop(0.5, `rgba(220,255,255,${fade})`);
    beam.addColorStop(1, 'rgba(124,58,237,0)');
    ctx.fillStyle = beam;
    if (angle === 'side') ctx.fillRect(-18, -4 - 3 * fade, 112, 8 + 6 * fade);
    else if (angle === 'front') {
      ctx.fillStyle = `rgba(205,255,255,${0.64 * fade})`;
      drawBurstStar(ctx, 8, 38, 38, 12, 11);
    } else ctx.fillRect(-26, -3 - 2 * fade, 42, 6 + 4 * fade);
    ctx.fillStyle = `rgba(199,255,255,${fade})`;
    drawBurstStar(ctx, 6, 29, 18, 10, 6);
  } else {
    const isRifle = weapon === 'assaultRifle';
    const points = angle === 'front' ? (isRifle ? 14 : 10) : isRifle ? 12 : 8;
    const outerX = angle === 'side' ? (isRifle ? 70 : 45) : (isRifle ? 52 : 34);
    const outerY = angle === 'front' ? (isRifle ? 57 : 43) : (isRifle ? 32 : 27);
    const innerX = angle === 'front' ? 15 : isRifle ? 25 : 12;
    const innerY = angle === 'front' ? 13 : isRifle ? 17 : 9;
    if (angle === 'back') ctx.globalAlpha = 0.82;
    ctx.scale(1, isRifle ? (angle === 'front' ? 1 : 0.78) : 1);
    ctx.fillStyle = palette[1];
    drawBurstStar(ctx, points, outerX, outerY, innerX, innerY);
    ctx.fillStyle = palette[0];
    drawBurstStar(ctx, isRifle ? 8 : 5, outerX * 0.55, outerY * 0.55, innerX * 0.55, innerY * 0.55);
    if (isRifle) {
      ctx.strokeStyle = `rgba(255,120,35,${0.86 * fade})`;
      ctx.lineWidth = 4 + 3 * fade;
      ctx.beginPath();
      ctx.moveTo(-74, 0);
      ctx.lineTo(46, 0);
      ctx.stroke();
    }
  }

  const coreRadius = (weapon === 'shotgun' ? 21 : 16) * (angle === 'front' ? 1.18 : angle === 'back' ? 0.84 : 1);
  const core = ctx.createRadialGradient(0, 0, 0, 0, 0, coreRadius);
  core.addColorStop(0, `rgba(255,255,255,${0.95 * fade})`);
  core.addColorStop(0.55, `${palette[0]}cc`);
  core.addColorStop(1, `${palette[1]}00`);
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, coreRadius, 0, Math.PI * 2);
  ctx.fill();
  if (angle === 'back') {
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(17, 18, 19, 0.9)';
    ctx.beginPath();
    ctx.ellipse(-2, 0, weapon === 'sniper' ? 11 : 8, weapon === 'shotgun' ? 13 : 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = weapon === 'sciFiLaser' ? `rgba(34,211,238,${0.82 * fade})` : `rgba(255,193,103,${0.68 * fade})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(-2, 0, weapon === 'sniper' ? 13 : 10, weapon === 'shotgun' ? 15 : 12, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const lightReach = Math.max(width, height) * (angle === 'front' ? 0.5 : angle === 'back' ? 0.32 : 0.4);
  const lightX = mark.x + (angle === 'side' ? lightReach * 0.1 : angle === 'back' ? -lightReach * 0.025 : 0);
  const glow = ctx.createRadialGradient(lightX, mark.y, 0, lightX, mark.y, lightReach);
  const rgb = weapon === 'sciFiLaser' ? [34, 211, 238] : weapon === 'sniper' ? [255, 245, 190] : [255, 150, 45];
  const intensity = angle === 'front' ? 0.4 : angle === 'back' ? 0.22 : 0.31;
  glow.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${intensity * fade})`);
  glow.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

function drawShellCasings(ctx: CanvasRenderingContext2D, mark: VfxMark, elapsed: number, height: number): void {
  const weapon = mark.weapon ?? 'pistol9mm';
  const angle = mark.firingAngle ?? 'side';
  const count = WEAPONS.find((item) => item.id === weapon)?.casingCount ?? 1;
  const gravity = 1050;
  const groundY = height - 3;

  for (let i = 0; i < count; i += 1) {
    const seed = mark.id * 31 + i * 13;
    const direction = i % 2 === 0 ? 1 : -1;
    const perspectiveScale = angle === 'back' ? 0.72 : angle === 'front' ? 1.08 : 1;
    const initialX = mark.x + (rnd(seed) - 0.5) * 8 + (angle === 'front' ? 4 : angle === 'back' ? -3 : 0);
    const initialY = mark.y + (rnd(seed + 1) - 0.5) * 8;
    const ejectionDirection = angle === 'back' ? -direction : direction;
    const velocityX = ejectionDirection * (angle === 'side' ? 145 : 82 + rnd(seed + 2) * 60);
    const velocityY = angle === 'front'
      ? -95 - rnd(seed + 3) * 65
      : angle === 'back'
        ? -205 - rnd(seed + 3) * 75
        : -270 - rnd(seed + 3) * 140;
    const impactTime = Math.max(0, (-velocityY + Math.sqrt(velocityY * velocityY + 2 * gravity * (groundY - initialY))) / gravity);
    const impactVelocity = velocityY + gravity * impactTime;
    const reboundVelocity = -impactVelocity * 0.34;
    const reboundDuration = (-2 * reboundVelocity) / gravity;

    let x: number;
    let y: number;
    let rotation: number;
    if (elapsed <= impactTime) {
      x = initialX + velocityX * elapsed;
      y = initialY + velocityY * elapsed + 0.5 * gravity * elapsed * elapsed;
      rotation = elapsed * ejectionDirection * (18 + rnd(seed + 4) * 12);
    } else {
      const afterImpact = elapsed - impactTime;
      const bounceTime = Math.min(afterImpact, reboundDuration);
      x = initialX + velocityX * impactTime + velocityX * 0.62 * bounceTime;
      if (afterImpact <= reboundDuration) {
        y = groundY + reboundVelocity * afterImpact + 0.5 * gravity * afterImpact * afterImpact;
      } else {
        const fallingTime = afterImpact - reboundDuration;
        y = groundY + 0.5 * gravity * fallingTime * fallingTime;
      }
      rotation = impactTime * ejectionDirection * 22 + afterImpact * ejectionDirection * (28 + rnd(seed + 4) * 18);
    }

    if (elapsed > 2.4 || x < -16 || x > ctx.canvas.width + 16 || y < -16 || y > height + 12) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(perspectiveScale, perspectiveScale);
    const length = 12 + rnd(seed + 5) * 3;
    ctx.fillStyle = '#a66e16';
    ctx.beginPath();
    ctx.roundRect(-2.8, -length / 2, 5.6, length, 2.2);
    ctx.fill();
    ctx.fillStyle = '#f4ca70';
    ctx.fillRect(-1.4, -length / 2 + 1, 1.35, length - 2);
    ctx.fillStyle = '#d9a742';
    ctx.fillRect(-3.2, -length / 2, 6.4, 2.4);
    ctx.restore();
  }
}

function drawMuzzle(ctx: CanvasRenderingContext2D, mark: VfxMark, elapsed: number, width: number, height: number): void {
  drawMuzzleFlash(ctx, mark, elapsed, width, height);
  drawShellCasings(ctx, mark, elapsed, height);
}

function drawBulletHole(ctx: CanvasRenderingContext2D, mark: VfxMark): void {
  const seed = mark.id * 19;
  const radius = 7 + rnd(seed) * 2.5;
  ctx.save();
  ctx.translate(mark.x, mark.y);
  ctx.rotate(rnd(seed + 1) * Math.PI * 2);

  const soot = ctx.createRadialGradient(0, 0, radius * 0.45, 0, 0, radius * 2.8);
  soot.addColorStop(0, 'rgba(5, 6, 8, 0.76)');
  soot.addColorStop(0.45, 'rgba(12, 13, 15, 0.42)');
  soot.addColorStop(1, 'rgba(10, 10, 12, 0)');
  ctx.fillStyle = soot;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 2.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(38, 39, 41, 0.96)';
  ctx.strokeStyle = 'rgba(135, 132, 123, 0.8)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 0; i < 16; i += 1) {
    const angle = (i / 16) * Math.PI * 2;
    const edge = radius * (0.84 + rnd(seed + i * 2) * 0.32);
    const px = Math.cos(angle) * edge;
    const py = Math.sin(angle) * edge * (0.8 + rnd(seed + i * 3) * 0.25);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const crater = ctx.createRadialGradient(-2, -2, 0.5, 0, 0, radius * 0.95);
  crater.addColorStop(0, '#020304');
  crater.addColorStop(0.62, '#08090b');
  crater.addColorStop(0.88, '#242426');
  crater.addColorStop(1, '#090a0c');
  ctx.fillStyle = crater;
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 0.92, radius * 0.76, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < 9; i += 1) {
    const angle = (i / 9) * Math.PI * 2 + (rnd(seed + i * 5) - 0.5) * 0.42;
    const length = radius * (1.3 + rnd(seed + i * 7) * 1.4);
    const kink = radius * (0.22 + rnd(seed + i * 11) * 0.28);
    const side = rnd(seed + i * 13) > 0.5 ? 1 : -1;
    const endX = Math.cos(angle) * length;
    const endY = Math.sin(angle) * length;
    ctx.strokeStyle = 'rgba(4, 5, 6, 0.96)';
    ctx.lineWidth = 1.1 + rnd(seed + i * 17) * 1.1;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * radius * 0.72, Math.sin(angle) * radius * 0.72);
    ctx.lineTo(Math.cos(angle) * (radius + kink) - Math.sin(angle) * kink * side, Math.sin(angle) * (radius + kink) + Math.cos(angle) * kink * side);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    if (i % 2 === 0) {
      ctx.strokeStyle = 'rgba(132, 128, 118, 0.58)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * radius * 0.8, Math.sin(angle) * radius * 0.8);
      ctx.lineTo(Math.cos(angle) * (radius + kink) - Math.sin(angle) * kink * side, Math.sin(angle) * (radius + kink) + Math.cos(angle) * kink * side);
      ctx.stroke();
    }
  }

  for (let i = 0; i < 5; i += 1) {
    const angle = rnd(seed + 100 + i) * Math.PI * 2;
    const distance = radius * (1.05 + rnd(seed + 110 + i) * 1.25);
    const chipSize = 0.8 + rnd(seed + 120 + i) * 1.4;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(12, 13, 15, 0.9)' : 'rgba(185, 178, 161, 0.72)';
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * distance, Math.sin(angle) * distance);
    ctx.lineTo(Math.cos(angle + 0.6) * (distance + chipSize), Math.sin(angle + 0.6) * (distance + chipSize));
    ctx.lineTo(Math.cos(angle - 0.45) * (distance + chipSize * 0.5), Math.sin(angle - 0.45) * (distance + chipSize * 0.5));
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawTeleport(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  e: number,
  w: number,
  h: number,
): void {
  void w;
  void h;
  const alpha = e < 0.15 ? e / 0.15 : e > 0.85 ? (1 - e) / 0.15 : 1;
  const seedBase = Math.floor(e * 30);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Vórtice de anillos giratorios
  for (let ring = 0; ring < 3; ring++) {
    const rr = 24 + ring * 18 + Math.sin(e * 10 + ring) * 6;
    ctx.strokeStyle =
      ring % 2 ? `rgba(168,85,247,${0.8 * alpha})` : `rgba(59,130,246,${0.8 * alpha})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y, rr, rr * 0.72, e * 7 + ring, 0, Math.PI * 1.4);
    ctx.stroke();
  }

  // Rayos eléctricos
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const a = rnd(seedBase * 9 + i) * Math.PI * 2;
    const len = 60 + rnd(seedBase * 7 + i * 3) * 60;
    ctx.strokeStyle = `rgba(150,200,255,${0.85 * alpha})`;
    boltPath(ctx, x, y, x + Math.cos(a) * len, y + Math.sin(a) * len, 6, 14, seedBase * 31 + i);
  }

  // Destello cegador central
  if (e < 0.35) {
    const fa = 1 - e / 0.35;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 70);
    g.addColorStop(0, `rgba(255,255,255,${0.95 * fa * alpha})`);
    g.addColorStop(0.5, `rgba(170,170,255,${0.6 * fa * alpha})`);
    g.addColorStop(1, 'rgba(120,80,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 70, 0, Math.PI * 2);
    ctx.fill();
  }

  // Onda expansiva
  const wr = 20 + e * 280;
  ctx.strokeStyle = `rgba(140,180,255,${(1 - e) * 0.7})`;
  ctx.lineWidth = 3 + 4 * (1 - e);
  ctx.beginPath();
  ctx.ellipse(x, y, wr, wr * 0.6, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Chispas ascendentes
  for (let i = 0; i < 18; i++) {
    const sx = x + (rnd(i * 3.7) - 0.5) * 80;
    const sy = y - e * (140 + rnd(i * 9.1) * 200);
    ctx.fillStyle = `rgba(185,145,255,${alpha * (1 - e)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawImpact(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  e: number,
  w: number,
  h: number,
): void {
  void w;
  void h;
  const fade = 1 - e / 0.6;

  // Partículas oscuras / carmesí con gravedad
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + rnd(i) * 0.5;
    const sp = 160 + rnd(i * 3.3) * 280;
    const px = x + Math.cos(a) * sp * e;
    const py = y + Math.sin(a) * sp * e * 0.8 + 0.5 * 1300 * e * e;
    ctx.fillStyle = i % 3 !== 0 ? `rgba(190,30,40,${fade})` : `rgba(30,28,30,${fade})`;
    ctx.beginPath();
    ctx.arc(px, py, 2 + rnd(i * 7.7) * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Humo
  for (let i = 0; i < 8; i++) {
    const px = x + (rnd(i * 11) - 0.5) * 50 + Math.sin(i * 2) * 20 * e;
    const py = y - e * (40 + rnd(i * 5) * 50);
    const r = 18 + e * 60;
    const g = ctx.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(70,60,60,${0.4 * fade})`);
    g.addColorStop(1, 'rgba(40,35,35,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawExplosion(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  e: number,
  w: number,
  h: number,
): void {
  const fade = Math.max(0, 1 - e / 1.2);
  const growth = Math.min(1, e / 0.35);
  const fr = 30 + 170 * (1 - Math.pow(1 - growth, 2));

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // Bola de fuego expansiva
  const early = e < 0.5 ? 1 - e / 0.5 : 0;
  const core = ctx.createRadialGradient(x, y, 0, x, y, fr);
  core.addColorStop(0, `rgba(255,255,230,${0.95 * Math.max(early, 0.15 * fade)})`);
  core.addColorStop(0.35, `rgba(255,190,60,${0.85 * fade})`);
  core.addColorStop(0.7, `rgba(255,90,25,${0.6 * fade})`);
  core.addColorStop(1, 'rgba(120,20,10,0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, fr, 0, Math.PI * 2);
  ctx.fill();

  // Chispas incandescentes con gravedad
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2 + rnd(i * 1.7);
    const sp = 220 + rnd(i * 5.1) * 380;
    const px = x + Math.cos(a) * sp * e;
    const py = y + Math.sin(a) * sp * e + 0.5 * 900 * e * e;
    ctx.fillStyle = `rgba(255,${(150 + rnd(i) * 80) | 0},60,${fade})`;
    ctx.beginPath();
    ctx.arc(px, py, 1.5 + rnd(i * 3) * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Humo denso que sube
  for (let i = 0; i < 10; i++) {
    const px = x + (rnd(i * 13) - 0.5) * 90;
    const py = y - e * (70 + rnd(i * 17) * 90);
    const r = 25 + e * 95;
    const g = ctx.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(55,48,45,${0.45 * fade})`);
    g.addColorStop(1, 'rgba(30,26,24,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Iluminación cálida de la escena
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const glow = ctx.createRadialGradient(x, y, 0, x, y, Math.max(w, h) * 0.9);
  glow.addColorStop(0, `rgba(255,160,50,${0.45 * fade})`);
  glow.addColorStop(1, 'rgba(255,120,30,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function drawAura(ctx: CanvasRenderingContext2D, x: number, y: number, t: number): void {
  const seedBase = Math.floor(t * 20);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Resplandor pulsante
  const pulse = 1 + 0.15 * Math.sin(t * 4);
  const g = ctx.createRadialGradient(x, y, 0, x, y, 90 * pulse);
  g.addColorStop(0, 'rgba(140,90,255,0.30)');
  g.addColorStop(0.7, 'rgba(60,120,255,0.12)');
  g.addColorStop(1, 'rgba(34,211,238,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, 90 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // Rayos eléctricos orbitando
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const a = t * 2.2 + i * (Math.PI / 2) + Math.sin(t * 7 + i) * 0.4;
    const len = 45 + Math.sin(t * 9 + i * 2) * 18;
    ctx.strokeStyle = `rgba(150,200,255,${0.55 + 0.3 * Math.abs(Math.sin(t * 11 + i))})`;
    boltPath(
      ctx,
      x + Math.cos(a) * 20,
      y + Math.sin(a) * 20,
      x + Math.cos(a) * len,
      y + Math.sin(a) * len,
      5,
      10,
      seedBase * 17 + i,
    );
  }

  // Llamas de energía
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + t * 0.8;
    const bx = x + Math.cos(a) * 55;
    const by = y + Math.sin(a) * 44;
    const fh = 18 + 10 * Math.abs(Math.sin(t * 5 + i * 1.3));
    const fg = ctx.createLinearGradient(bx, by, bx, by - fh);
    fg.addColorStop(0, i % 2 ? 'rgba(168,85,247,0.8)' : 'rgba(34,211,238,0.8)');
    fg.addColorStop(1, 'rgba(168,85,247,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(bx - 5, by);
    ctx.quadraticCurveTo(bx, by - fh * 1.6, bx + 5, by);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Captures a circular, transparent cutout centered on the clicked object. */
export function captureTelekinesisPatch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
): HTMLCanvasElement {
  const size = Math.max(2, Math.ceil(radius * 2));
  const sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const spriteCtx = sprite.getContext('2d');
  if (!spriteCtx) return sprite;

  spriteCtx.save();
  spriteCtx.beginPath();
  spriteCtx.arc(size / 2, size / 2, radius, 0, Math.PI * 2);
  spriteCtx.clip();
  spriteCtx.drawImage(ctx.canvas, x - radius, y - radius, radius * 2, radius * 2, 0, 0, size, size);
  spriteCtx.restore();
  return sprite;
}

/** Fills the source circle by copying pixels from the nearby area around it. */
function fillTelekinesisHole(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
): void {
  const reach = radius * 2;
  const left = Math.max(0, Math.floor(x - reach));
  const top = Math.max(0, Math.floor(y - reach));
  const right = Math.min(ctx.canvas.width, Math.ceil(x + reach));
  const bottom = Math.min(ctx.canvas.height, Math.ceil(y + reach));
  const width = right - left;
  const height = bottom - top;
  if (width <= 0 || height <= 0) return;

  try {
    const patch = ctx.getImageData(left, top, width, height);
    const sourcePixels = new Uint8ClampedArray(patch.data);
    const centerX = x - left;
    const centerY = y - top;

    for (let py = 0; py < height; py += 1) {
      for (let px = 0; px < width; px += 1) {
        const dx = px - centerX;
        const dy = py - centerY;
        const distance = Math.hypot(dx, dy);
        if (distance > radius) continue;

        const angle = distance > 0 ? Math.atan2(dy, dx) : 0;
        const sourceDistance = radius * 1.4 + (radius - distance) * 0.35;
        const sourceX = Math.max(0, Math.min(width - 1, Math.round(centerX + Math.cos(angle) * sourceDistance)));
        const sourceY = Math.max(0, Math.min(height - 1, Math.round(centerY + Math.sin(angle) * sourceDistance)));
        const destinationIndex = (py * width + px) * 4;
        const sourceIndex = (sourceY * width + sourceX) * 4;
        patch.data[destinationIndex] = sourcePixels[sourceIndex];
        patch.data[destinationIndex + 1] = sourcePixels[sourceIndex + 1];
        patch.data[destinationIndex + 2] = sourcePixels[sourceIndex + 2];
        patch.data[destinationIndex + 3] = sourcePixels[sourceIndex + 3];
      }
    }

    ctx.putImageData(patch, left, top);
  } catch {
    // Ignore unreadable canvases; the cutout can still animate over the source.
  }
}

function drawTelekinesisSprite(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement,
  x: number,
  y: number,
  radius: number,
  rotation: number,
  alpha: number,
  blur = 0,
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.filter = blur > 0 ? `blur(${blur}px)` : 'none';
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.drawImage(sprite, -radius, -radius, radius * 2, radius * 2);
  ctx.restore();
}

function drawTelekinesis(ctx: CanvasRenderingContext2D, mark: VfxMark, elapsed: number): void {
  const effect = mark.telekinesis;
  if (!effect) return;

  const { targetX, targetY, radius, sprite } = effect;
  const flightDuration = 1.05;
  fillTelekinesisHole(ctx, mark.x, mark.y, radius);

  if (elapsed < flightDuration) {
    const progress = Math.max(0, elapsed / flightDuration);
    const eased = 1 - Math.pow(1 - progress, 2.4);
    const x = mark.x + (targetX - mark.x) * eased;
    const y = mark.y + (targetY - mark.y) * eased;
    const rotation = eased * Math.PI * 2.2;

    for (let trail = 5; trail >= 1; trail -= 1) {
      const trailProgress = Math.max(0, progress - trail * 0.035);
      const trailEase = 1 - Math.pow(1 - trailProgress, 2.4);
      drawTelekinesisSprite(
        ctx,
        sprite,
        mark.x + (targetX - mark.x) * trailEase,
        mark.y + (targetY - mark.y) * trailEase,
        radius,
        trailEase * Math.PI * 2.2,
        0.22 - trail * 0.025,
        trail * 0.65,
      );
    }
    drawTelekinesisSprite(ctx, sprite, x, y, radius, rotation, 1);
  }

  const ringElapsed = elapsed - flightDuration;
  if (ringElapsed < 0 || ringElapsed > 1.25) return;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let ring = 0; ring < 3; ring += 1) {
    const phase = (ringElapsed + ring * 0.2) / 1.1;
    if (phase < 0 || phase > 1) continue;
    const ringRadius = radius * (0.5 + phase * 2.6);
    ctx.strokeStyle = ring % 2 === 0
      ? `rgba(70,210,255,${0.75 * (1 - phase)})`
      : `rgba(170,100,255,${0.65 * (1 - phase)})`;
    ctx.lineWidth = Math.max(1, 4 * (1 - phase));
    ctx.beginPath();
    ctx.ellipse(targetX, targetY, ringRadius, ringRadius * 0.72, phase * 0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCinematicBlood(ctx: CanvasRenderingContext2D, mark: VfxMark, elapsed: number): void {
  const gravity = 620;
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = 'rgba(104, 5, 22, 0.88)';
  ctx.beginPath();
  ctx.ellipse(mark.x, mark.y, 7, 5, 0.3, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 40; i += 1) {
    const seed = mark.id * 101 + i * 17;
    const angle = (i / 40) * Math.PI * 2 + (rnd(seed) - 0.5) * 0.28;
    const speed = 70 + rnd(seed + 3) * 245;
    const velocityX = Math.cos(angle) * speed;
    const velocityY = Math.sin(angle) * speed - 28;
    const flightTime = 0.3 + rnd(seed + 7) * 0.95;
    const particleTime = Math.min(elapsed, flightTime);
    const px = mark.x + velocityX * particleTime;
    const py = mark.y + velocityY * particleTime + 0.5 * gravity * particleTime * particleTime;
    const size = 1.2 + rnd(seed + 11) * 3.8;
    const rotation = angle + Math.PI / 2;
    const shade = 72 + Math.round(rnd(seed + 13) * 35);

    ctx.fillStyle = `rgba(${shade}, 3, 18, 0.92)`;
    if (elapsed < flightTime) {
      const previousTime = Math.max(0, particleTime - 0.055);
      const previousX = mark.x + velocityX * previousTime;
      const previousY = mark.y + velocityY * previousTime + 0.5 * gravity * previousTime * previousTime;
      ctx.strokeStyle = 'rgba(105, 4, 21, 0.74)';
      ctx.lineWidth = size * 0.8;
      ctx.beginPath();
      ctx.moveTo(previousX, previousY);
      ctx.lineTo(px, py);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.ellipse(px, py, size * 1.35, size * 0.72, rotation, 0, Math.PI * 2);
    ctx.fill();
    if (elapsed >= flightTime) {
      ctx.fillStyle = 'rgba(138, 10, 30, 0.48)';
      ctx.beginPath();
      ctx.ellipse(px - size * 0.25, py - size * 0.18, size * 0.55, size * 0.24, rotation, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawSquibHit(ctx: CanvasRenderingContext2D, mark: VfxMark, elapsed: number): void {
  const growth = 1 - Math.exp(-Math.max(0, elapsed) / 0.72);
  const stainX = 5 + growth * 23;
  const stainY = 3 + growth * 16;
  const stainAlpha = 0.58 + growth * 0.32;
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';

  const diffuse = ctx.createRadialGradient(mark.x, mark.y, 1, mark.x, mark.y, stainX * 1.9);
  diffuse.addColorStop(0, `rgba(48, 3, 10, ${0.55 * stainAlpha})`);
  diffuse.addColorStop(0.54, `rgba(113, 4, 20, ${0.38 * stainAlpha})`);
  diffuse.addColorStop(1, 'rgba(64, 0, 10, 0)');
  ctx.fillStyle = diffuse;
  ctx.beginPath();
  ctx.ellipse(mark.x, mark.y + stainY * 0.18, stainX * 1.9, stainY * 1.65, 0.12, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = `rgba(85, 2, 17, ${stainAlpha})`;
  ctx.beginPath();
  for (let point = 0; point < 32; point += 1) {
    const angle = (point / 32) * Math.PI * 2;
    const irregular = 0.84 + rnd(mark.id * 23 + point * 5) * 0.29;
    const x = mark.x + Math.cos(angle) * stainX * irregular;
    const y = mark.y + Math.sin(angle) * stainY * irregular;
    if (point === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  const wetCenter = ctx.createRadialGradient(mark.x - stainX * 0.18, mark.y - stainY * 0.16, 0, mark.x, mark.y, stainX * 1.06);
  wetCenter.addColorStop(0, 'rgba(161, 18, 38, 0.88)');
  wetCenter.addColorStop(0.42, 'rgba(103, 3, 19, 0.84)');
  wetCenter.addColorStop(0.76, 'rgba(48, 1, 10, 0.94)');
  wetCenter.addColorStop(1, 'rgba(30, 1, 5, 0.9)');
  ctx.fillStyle = wetCenter;
  ctx.beginPath();
  ctx.ellipse(mark.x, mark.y, Math.max(3, stainX * 0.82), Math.max(2.5, stainY * 0.8), -0.16, 0, Math.PI * 2);
  ctx.fill();

  // Torn cloth fibers around the dark entry point.
  ctx.fillStyle = 'rgba(19, 7, 9, 0.98)';
  ctx.strokeStyle = 'rgba(207, 139, 124, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let point = 0; point < 20; point += 1) {
    const angle = (point / 20) * Math.PI * 2;
    const radius = 5 + rnd(mark.id * 31 + point * 7) * (point % 2 === 0 ? 4.4 : 2.2);
    const x = mark.x + Math.cos(angle) * radius;
    const y = mark.y + Math.sin(angle) * radius * 0.72;
    if (point === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(4, 3, 5, 0.98)';
  ctx.beginPath();
  ctx.ellipse(mark.x, mark.y, 3.6, 2.4, -0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(244, 176, 153, 0.72)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(mark.x - 8, mark.y - 2);
  ctx.lineTo(mark.x - 11, mark.y - 5);
  ctx.moveTo(mark.x + 6, mark.y + 2);
  ctx.lineTo(mark.x + 10, mark.y + 4);
  ctx.moveTo(mark.x + 1, mark.y - 6);
  ctx.lineTo(mark.x + 3, mark.y - 9);
  ctx.stroke();

  const burstX = mark.burstX ?? mark.x;
  const burstY = mark.burstY ?? mark.y;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // The initial pressure burst is brief; individual droplets keep their ballistic arcs and land as small stains.
  if (elapsed < 0.26) {
    const mistFade = 1 - elapsed / 0.26;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 64; i += 1) {
      const seed = mark.id * 191 + i * 29;
      const angle = (i / 64) * Math.PI * 2 + (rnd(seed) - 0.5) * 0.22;
      const speed = 260 + rnd(seed + 3) * 760;
      const distance = speed * elapsed;
      const x = burstX + Math.cos(angle) * distance;
      const y = burstY + Math.sin(angle) * distance - 34 * elapsed;
      const radius = 0.6 + rnd(seed + 7) * 1.7;
      ctx.fillStyle = `rgba(210, ${18 + Math.round(rnd(seed + 11) * 46)}, ${28 + Math.round(rnd(seed + 13) * 35)}, ${mistFade * 0.68})`;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.globalCompositeOperation = 'source-over';
  const gravity = 920;
  for (let i = 0; i < 46; i += 1) {
    const seed = mark.id * 313 + i * 37;
    const angle = (i / 46) * Math.PI * 2 + (rnd(seed) - 0.5) * 0.32;
    const speed = 180 + rnd(seed + 2) * 620;
    const velocityX = Math.cos(angle) * speed;
    const velocityY = Math.sin(angle) * speed - 42;
    const flightTime = 0.32 + rnd(seed + 5) * 0.82;
    const travelTime = Math.min(elapsed, flightTime);
    const x = burstX + velocityX * travelTime;
    const y = burstY + velocityY * travelTime + 0.5 * gravity * travelTime * travelTime;
    const size = 1.1 + rnd(seed + 9) * 3.8;
    if (elapsed < flightTime) {
      const previousTime = Math.max(0, travelTime - 0.035);
      ctx.strokeStyle = 'rgba(113, 4, 22, 0.72)';
      ctx.lineWidth = Math.max(0.8, size * 0.62);
      ctx.beginPath();
      ctx.moveTo(burstX + velocityX * previousTime, burstY + velocityY * previousTime + 0.5 * gravity * previousTime * previousTime);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    ctx.fillStyle = `rgba(${72 + Math.round(rnd(seed + 13) * 52)}, 2, 15, 0.96)`;
    ctx.beginPath();
    ctx.ellipse(x, y, size * 1.3, size * 0.8, angle + Math.PI / 2, 0, Math.PI * 2);
    ctx.fill();
    if (elapsed >= flightTime) {
      ctx.fillStyle = 'rgba(171, 19, 42, 0.54)';
      ctx.beginPath();
      ctx.ellipse(x - size * 0.2, y - size * 0.22, size * 0.56, size * 0.26, angle, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = 'rgba(255, 174, 156, 0.34)';
  ctx.beginPath();
  ctx.ellipse(mark.x - stainX * 0.22, mark.y - stainY * 0.24, Math.max(1, stainX * 0.22), Math.max(0.8, stainY * 0.1), -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

function facePoint(
  landmarks: FaceLandmarkPoint[],
  index: number,
  width: number,
  height: number,
): { x: number; y: number } | null {
  const point = landmarks[index];
  return point ? { x: point.x * width, y: point.y * height } : null;
}

function drawZombieEye(
  ctx: CanvasRenderingContext2D,
  landmarks: FaceLandmarkPoint[],
  width: number,
  height: number,
  indices: [number, number, number, number, number],
): void {
  const [outerIndex, innerIndex, topIndex, bottomIndex, irisIndex] = indices;
  const outer = facePoint(landmarks, outerIndex, width, height);
  const inner = facePoint(landmarks, innerIndex, width, height);
  const top = facePoint(landmarks, topIndex, width, height);
  const bottom = facePoint(landmarks, bottomIndex, width, height);
  if (!outer || !inner || !top || !bottom) return;

  const eyeWidth = Math.hypot(inner.x - outer.x, inner.y - outer.y);
  const eyeHeight = Math.max(2, Math.hypot(bottom.x - top.x, bottom.y - top.y));
  const iris = facePoint(landmarks, irisIndex, width, height) ?? {
    x: (outer.x + inner.x) / 2,
    y: (outer.y + inner.y) / 2,
  };
  const irisRadius = Math.max(2.5, Math.min(eyeHeight * 0.72, eyeWidth * 0.2));

  ctx.save();
  ctx.shadowColor = '#4ade80';
  ctx.shadowBlur = Math.max(8, eyeWidth * 0.6);
  ctx.fillStyle = 'rgba(232, 255, 232, 0.96)';
  ctx.beginPath();
  ctx.moveTo(outer.x, outer.y);
  ctx.quadraticCurveTo(top.x, top.y, inner.x, inner.y);
  ctx.quadraticCurveTo(bottom.x, bottom.y, outer.x, outer.y);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(14, 52, 26, 0.88)';
  ctx.lineWidth = Math.max(0.8, eyeWidth * 0.035);
  ctx.stroke();
  ctx.clip();

  ctx.strokeStyle = 'rgba(155, 32, 47, 0.56)';
  ctx.lineWidth = Math.max(0.55, eyeWidth * 0.012);
  for (const side of [-1, 1]) {
    const startX = outer.x + (inner.x - outer.x) * 0.08;
    const startY = outer.y + (inner.y - outer.y) * 0.08;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(
      iris.x + side * eyeWidth * 0.13,
      iris.y - eyeHeight * 0.18,
      iris.x + side * eyeWidth * 0.32,
      iris.y - eyeHeight * 0.08,
    );
    ctx.stroke();
  }

  const irisGlow = ctx.createRadialGradient(iris.x, iris.y, 0, iris.x, iris.y, irisRadius * 1.8);
  irisGlow.addColorStop(0, '#f0fff4');
  irisGlow.addColorStop(0.22, '#bef264');
  irisGlow.addColorStop(0.7, '#22c55e');
  irisGlow.addColorStop(1, 'rgba(20, 83, 45, 0.15)');
  ctx.fillStyle = irisGlow;
  ctx.beginPath();
  ctx.arc(iris.x, iris.y, irisRadius * 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(5, 62, 27, 0.92)';
  ctx.lineWidth = Math.max(0.7, irisRadius * 0.12);
  ctx.beginPath();
  ctx.arc(iris.x, iris.y, irisRadius * 0.92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(190, 255, 87, 0.8)';
  ctx.lineWidth = Math.max(0.45, irisRadius * 0.055);
  for (let spoke = 0; spoke < 12; spoke += 1) {
    const angle = (spoke / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(iris.x + Math.cos(angle) * irisRadius * 0.58, iris.y + Math.sin(angle) * irisRadius * 0.58);
    ctx.lineTo(iris.x + Math.cos(angle) * irisRadius * 0.86, iris.y + Math.sin(angle) * irisRadius * 0.86);
    ctx.stroke();
  }

  ctx.fillStyle = '#06110b';
  ctx.beginPath();
  ctx.ellipse(iris.x, iris.y, irisRadius * 0.38, irisRadius * 1.05, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(248, 255, 220, 0.92)';
  ctx.beginPath();
  ctx.arc(iris.x - irisRadius * 0.34, iris.y - irisRadius * 0.42, Math.max(0.7, irisRadius * 0.12), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawZombieEyes(
  ctx: CanvasRenderingContext2D,
  landmarks: FaceLandmarkPoint[],
  width: number,
  height: number,
): void {
  ctx.save();
  drawZombieEye(ctx, landmarks, width, height, [33, 133, 159, 145, 468]);
  drawZombieEye(ctx, landmarks, width, height, [362, 263, 386, 374, 473]);
  ctx.restore();
}

function drawGreenVeins(
  ctx: CanvasRenderingContext2D,
  landmarks: FaceLandmarkPoint[],
  width: number,
  height: number,
  elapsed: number,
  id: number,
): void {
  const paths = [
    [10, 109, 67, 103, 54, 21],
    [10, 338, 297, 332, 284, 251],
    [50, 101, 118, 205, 187, 123],
    [280, 330, 347, 425, 411, 352],
    [109, 108, 69, 104, 68],
    [338, 337, 299, 333, 298],
    [50, 117, 111, 116],
    [280, 346, 340, 345],
  ];
  const pulse = 0.58 + (Math.sin(elapsed * 4.1 + id) + 1) * 0.2;
  const faceWidth = Math.max(50, (Math.max(...landmarks.map((point) => point.x)) - Math.min(...landmarks.map((point) => point.x))) * width);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = pulse;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = '#22ff52';
  ctx.shadowBlur = Math.max(7, faceWidth * 0.07);

  const veinPaths = paths
    .map((path) => path.map((index) => facePoint(landmarks, index, width, height)))
    .filter((points): points is Array<{ x: number; y: number } | null> => points.length > 1 && points.every((point) => point !== null));
  const strokeVeins = () => {
    for (const points of veinPaths) {
      const first = points[0];
      const last = points[points.length - 1];
      if (!first || !last) continue;
      ctx.beginPath();
      ctx.moveTo(first.x, first.y);
      for (let index = 1; index < points.length - 1; index += 1) {
        const point = points[index];
        const next = points[index + 1];
        if (!point || !next) continue;
        ctx.quadraticCurveTo(point.x, point.y, (point.x + next.x) / 2, (point.y + next.y) / 2);
      }
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    }
  };

  ctx.strokeStyle = 'rgba(2, 70, 23, 0.9)';
  ctx.lineWidth = Math.max(2.6, faceWidth * 0.02);
  strokeVeins();
  ctx.strokeStyle = 'rgba(47, 255, 83, 0.92)';
  ctx.lineWidth = Math.max(1.15, faceWidth * 0.008);
  strokeVeins();

  for (const path of paths) {
    const points = path.map((index) => facePoint(landmarks, index, width, height));
    if (points.some((point) => point === null)) continue;
    ctx.beginPath();
    points.forEach((point, index) => {
      if (!point) return;
      if (index === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(180, 255, 140, 0.75)';
  ctx.lineWidth = Math.max(0.65, faceWidth * 0.0035);
  for (const [start, end] of [[67, 103], [297, 332], [118, 205], [347, 425]]) {
    const from = facePoint(landmarks, start, width, height);
    const to = facePoint(landmarks, end, width, height);
    if (!from || !to) continue;
    const branchX = from.x + (to.x - from.x) * 0.48;
    const branchY = from.y + (to.y - from.y) * 0.48;
    const sign = start < 200 ? -1 : 1;
    ctx.beginPath();
    ctx.moveTo(branchX, branchY);
    ctx.lineTo(branchX + sign * faceWidth * 0.07, branchY + faceWidth * 0.045);
    ctx.lineTo(branchX + sign * faceWidth * 0.12, branchY + faceWidth * 0.035);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFaceWound(
  ctx: CanvasRenderingContext2D,
  point: { x: number; y: number },
  faceWidth: number,
  elapsed: number,
  id: number,
): void {
  const radius = Math.max(3, Math.min(11, faceWidth * 0.035));
  const throb = 0.92 + Math.sin(elapsed * 3 + id) * 0.08;
  ctx.save();
  ctx.translate(point.x, point.y);
  ctx.scale(throb, 1 / throb);

  const bruising = ctx.createRadialGradient(0, 0, radius * 0.35, 0, 0, radius * 2.7);
  bruising.addColorStop(0, 'rgba(8, 3, 6, 0.98)');
  bruising.addColorStop(0.42, 'rgba(63, 9, 20, 0.85)');
  bruising.addColorStop(0.72, 'rgba(122, 15, 31, 0.5)');
  bruising.addColorStop(1, 'rgba(75, 8, 20, 0)');
  ctx.fillStyle = bruising;
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 2.7, radius * 2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#120509';
  ctx.strokeStyle = 'rgba(177, 42, 54, 0.9)';
  ctx.lineWidth = Math.max(1, radius * 0.2);
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 0.9, radius * 0.7, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(2, 2, 4, 0.95)';
  ctx.beginPath();
  ctx.ellipse(-radius * 0.12, -radius * 0.08, radius * 0.55, radius * 0.42, -0.18, 0, Math.PI * 2);
  ctx.fill();

  for (let drip = 0; drip < 3; drip += 1) {
    const offset = (drip - 1) * radius * 0.38;
    const length = radius * (1.5 + (Math.sin(elapsed * 1.7 + id + drip * 2.1) + 1) * 0.75);
    ctx.strokeStyle = `rgba(128, 8, 28, ${0.78 - drip * 0.12})`;
    ctx.lineWidth = Math.max(1, radius * (0.14 - drip * 0.025));
    ctx.beginPath();
    ctx.moveTo(offset, radius * 0.52);
    ctx.bezierCurveTo(offset - radius * 0.16, radius + length * 0.35, offset + radius * 0.18, radius + length * 0.65, offset, radius + length);
    ctx.stroke();
    ctx.fillStyle = 'rgba(148, 11, 31, 0.85)';
    ctx.beginPath();
    ctx.arc(offset, radius + length, Math.max(1, radius * 0.12), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFaceVfx(
  ctx: CanvasRenderingContext2D,
  mark: VfxMark,
  elapsed: number,
  width: number,
  height: number,
  target: FaceVfxTarget,
): void {
  const landmarks = target.landmarks;
  if (landmarks.length === 0) return;
  if (mark.vfx === 'zombieEyes') {
    drawZombieEyes(ctx, landmarks, width, height);
    return;
  }
  if (mark.vfx === 'greenVeins') {
    drawGreenVeins(ctx, landmarks, width, height, elapsed, mark.id);
    return;
  }

  const point = facePoint(landmarks, target.landmarkIndex, width, height);
  if (!point) return;
  const faceWidth = (Math.max(...landmarks.map((item) => item.x)) - Math.min(...landmarks.map((item) => item.x))) * width;
  drawFaceWound(ctx, point, faceWidth, elapsed, mark.id);
}

function drawEnergyBlade(ctx: CanvasRenderingContext2D, mark: VfxMark, elapsed: number): void {
  const life = Math.max(0, Math.min(1, elapsed / 0.16, (2.8 - elapsed) / 0.28));
  if (life <= 0) return;
  const sway = Math.sin(elapsed * 5.8 + mark.id) * 0.035;
  ctx.save();
  ctx.translate(mark.x, mark.y);
  ctx.rotate(-0.22 + sway);
  ctx.globalCompositeOperation = 'lighter';
  for (let trail = 4; trail >= 1; trail -= 1) {
    ctx.save();
    ctx.rotate(-trail * 0.038);
    ctx.globalAlpha = life * (0.035 + (5 - trail) * 0.018);
    ctx.strokeStyle = trail % 2 ? '#22d3ee' : '#c4b5fd';
    ctx.lineWidth = 18 - trail * 2;
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.moveTo(8, -8);
    ctx.lineTo(10, -228);
    ctx.stroke();
    ctx.restore();
  }
  ctx.globalAlpha = life;
  const blade = ctx.createLinearGradient(0, -246, 0, 6);
  blade.addColorStop(0, '#ffffff');
  blade.addColorStop(0.28, '#cffafe');
  blade.addColorStop(0.68, '#67e8f9');
  blade.addColorStop(1, '#0891b2');
  ctx.fillStyle = blade;
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur = 34;
  ctx.beginPath();
  ctx.moveTo(1, -8);
  ctx.lineTo(4, -226);
  ctx.quadraticCurveTo(8, -250, 12, -226);
  ctx.lineTo(17, -8);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 8;
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(7, -224, 4, 205);
  ctx.globalCompositeOperation = 'source-over';
  ctx.shadowBlur = 12;
  ctx.shadowColor = '#22d3ee';
  ctx.fillStyle = '#d1d5db';
  ctx.fillRect(-10, -9, 38, 13);
  ctx.fillStyle = '#475569';
  ctx.fillRect(5, 4, 8, 58);
  ctx.fillStyle = '#94a3b8';
  for (let grip = 0; grip < 4; grip += 1) ctx.fillRect(4, 9 + grip * 12, 10, 3);
  ctx.restore();
}

function drawLightning(ctx: CanvasRenderingContext2D, mark: VfxMark, elapsed: number, width: number, height: number): void {
  const fade = Math.max(0, 1 - elapsed / 0.95);
  const flicker = 0.42 + 0.58 * Math.abs(Math.sin(elapsed * 83 + mark.id * 2.7));
  const seed = mark.id * 19 + Math.floor(elapsed * 28);
  const reach = Math.min(230, height * 0.31);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = fade * flicker;
  const arms = [
    [mark.x - reach * 0.2, Math.max(0, mark.y - reach), mark.x, mark.y + 24],
    [mark.x - reach * 0.42, mark.y - reach * 0.55, mark.x + reach * 0.22, mark.y + reach * 0.12],
    [mark.x + reach * 0.35, mark.y - reach * 0.72, mark.x - reach * 0.12, mark.y + reach * 0.2],
  ];
  for (let arm = 0; arm < arms.length; arm += 1) {
    const [x0, y0, x1, y1] = arms[arm];
    ctx.strokeStyle = '#5b21b6';
    ctx.shadowColor = '#8b5cf6';
    ctx.shadowBlur = 26;
    ctx.lineWidth = 13;
    boltPath(ctx, x0, y0, x1, y1, 12, 20, seed + arm * 11);
    ctx.strokeStyle = '#a78bfa';
    ctx.shadowColor = '#c4b5fd';
    ctx.shadowBlur = 17;
    ctx.lineWidth = 5;
    boltPath(ctx, x0, y0, x1, y1, 12, 16, seed + arm * 11);
    ctx.strokeStyle = '#ffffff';
    ctx.shadowBlur = 5;
    ctx.lineWidth = 1.8;
    boltPath(ctx, x0, y0, x1, y1, 12, 11, seed + arm * 11);
    for (let branch = 0; branch < 3; branch += 1) {
      const t = 0.28 + branch * 0.19;
      const bx = x0 + (x1 - x0) * t;
      const by = y0 + (y1 - y0) * t;
      const sign = branch % 2 ? -1 : 1;
      const ex = Math.max(0, Math.min(width, bx + sign * (30 + rnd(seed + branch) * 45)));
      const ey = Math.max(0, Math.min(height, by + 20 + rnd(seed + branch + 8) * 56));
      ctx.lineWidth = 2.2;
      boltPath(ctx, bx, by, ex, ey, 6, 10, seed + arm * 30 + branch * 7);
    }
  }
  const bloom = ctx.createRadialGradient(mark.x, mark.y, 4, mark.x, mark.y, 120);
  bloom.addColorStop(0, 'rgba(224,231,255,0.55)');
  bloom.addColorStop(1, 'rgba(124,58,237,0)');
  ctx.fillStyle = bloom;
  ctx.fillRect(mark.x - 120, mark.y - 120, 240, 240);
  ctx.restore();
}

function drawShockwave(ctx: CanvasRenderingContext2D, mark: VfxMark, elapsed: number, width: number, height: number): void {
  const progress = Math.max(0, Math.min(1, elapsed / 1.05));
  const maxRadius = Math.min(width, height) * 0.72;
  const radius = maxRadius * (1 - (1 - progress) ** 2.5);
  const left = Math.max(0, Math.floor(mark.x - maxRadius - 8));
  const top = Math.max(0, Math.floor(mark.y - maxRadius - 8));
  const right = Math.min(width, Math.ceil(mark.x + maxRadius + 8));
  const bottom = Math.min(height, Math.ceil(mark.y + maxRadius + 8));
  const regionWidth = right - left;
  const regionHeight = bottom - top;
  if (regionWidth > 0 && regionHeight > 0 && progress < 0.98) {
    try {
      const source = ctx.getImageData(left, top, regionWidth, regionHeight);
      const output = new Uint8ClampedArray(source.data);
      const bandWidth = Math.max(24, 48 * (1 - progress * 0.55));
      const outerRadius = radius + bandWidth;
      const innerRadius = Math.max(0, radius - bandWidth);
      const copyRingPixel = (px: number, py: number) => {
        const globalX = left + px;
        const globalY = top + py;
        const dx = globalX - mark.x;
        const dy = globalY - mark.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 1) return;
        const ringDistance = distance - radius;
        const displacement = 10 * (1 - progress) * Math.sin(ringDistance * 0.16) * Math.exp(-Math.abs(ringDistance) / 22);
        const sourceRadius = Math.max(0, distance + displacement);
        const sx = Math.max(0, Math.min(regionWidth - 1, Math.round(mark.x + (dx / distance) * sourceRadius - left)));
        const sy = Math.max(0, Math.min(regionHeight - 1, Math.round(mark.y + (dy / distance) * sourceRadius - top)));
        const destinationIndex = (py * regionWidth + px) * 4;
        const sourceIndex = (sy * regionWidth + sx) * 4;
        output[destinationIndex] = source.data[sourceIndex];
        output[destinationIndex + 1] = source.data[sourceIndex + 1];
        output[destinationIndex + 2] = source.data[sourceIndex + 2];
      };
      for (let py = 0; py < regionHeight; py += 1) {
        const globalY = top + py;
        const dy = globalY - mark.y;
        const outerSquared = outerRadius * outerRadius - dy * dy;
        if (outerSquared <= 0) continue;
        const outerReach = Math.sqrt(outerSquared);
        const minGlobalX = Math.max(left, Math.ceil(mark.x - outerReach));
        const maxGlobalX = Math.min(right - 1, Math.floor(mark.x + outerReach));
        const pxStart = Math.max(0, minGlobalX - left);
        const pxEnd = Math.min(regionWidth - 1, maxGlobalX - left);
        const innerSquared = innerRadius * innerRadius - dy * dy;
        if (innerSquared > 0) {
          const innerReach = Math.sqrt(innerSquared);
          const leftEnd = Math.min(pxEnd, Math.floor(mark.x - innerReach - left));
          const rightStart = Math.max(pxStart, Math.ceil(mark.x + innerReach - left));
          for (let px = pxStart; px <= leftEnd; px += 1) copyRingPixel(px, py);
          for (let px = rightStart; px <= pxEnd; px += 1) copyRingPixel(px, py);
        } else {
          for (let px = pxStart; px <= pxEnd; px += 1) copyRingPixel(px, py);
        }
      }
      ctx.putImageData(new ImageData(output, regionWidth, regionHeight), left, top);
    } catch {
      // If the canvas is not readable, the animated optical ring below still renders.
    }
  }
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = Math.max(0, 0.75 * (1 - progress));
  ctx.strokeStyle = '#bae6fd';
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 28;
  ctx.lineWidth = Math.max(2, 12 * (1 - progress));
  ctx.beginPath();
  ctx.arc(mark.x, mark.y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(mark.x, mark.y, Math.max(0, radius - 11), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawLensFlare(ctx: CanvasRenderingContext2D, mark: VfxMark, elapsed: number, width: number, height: number): void {
  const fade = Math.max(0, 1 - elapsed / 0.82);
  const pulse = 0.82 + 0.18 * Math.sin(elapsed * 35 + mark.id);
  const streakLength = Math.max(220, width * 0.9);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = fade * pulse;
  const streak = ctx.createLinearGradient(Math.max(0, mark.x - streakLength / 2), mark.y, Math.min(width, mark.x + streakLength / 2), mark.y);
  streak.addColorStop(0, 'rgba(34,211,238,0)');
  streak.addColorStop(0.3, 'rgba(125,211,252,0.12)');
  streak.addColorStop(0.48, 'rgba(255,255,255,0.88)');
  streak.addColorStop(0.52, 'rgba(253,230,138,0.75)');
  streak.addColorStop(0.72, 'rgba(196,181,253,0.18)');
  streak.addColorStop(1, 'rgba(34,211,238,0)');
  ctx.fillStyle = streak;
  ctx.shadowColor = '#bae6fd';
  ctx.shadowBlur = 22;
  ctx.fillRect(Math.max(0, mark.x - streakLength / 2), mark.y - 3, Math.min(width, mark.x + streakLength / 2) - Math.max(0, mark.x - streakLength / 2), 6);
  const flare = ctx.createRadialGradient(mark.x, mark.y, 1, mark.x, mark.y, 92);
  flare.addColorStop(0, 'rgba(255,255,255,0.95)');
  flare.addColorStop(0.12, 'rgba(254,240,180,0.7)');
  flare.addColorStop(1, 'rgba(125,211,252,0)');
  ctx.fillStyle = flare;
  ctx.beginPath();
  ctx.arc(mark.x, mark.y, 92, 0, Math.PI * 2);
  ctx.fill();
  for (const [offset, size, color] of [[-0.28, 26, '#67e8f9'], [0.42, 36, '#c4b5fd'], [0.68, 18, '#fde68a']] as const) {
    const ghostX = Math.max(0, Math.min(width, mark.x + (mark.x - width / 2) * offset));
    const ghostY = Math.max(0, Math.min(height, mark.y + (mark.y - height / 2) * offset));
    ctx.globalAlpha = fade * 0.22;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ghostX, ghostY, size, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/* ---------- API del motor ---------- */

export interface VfxFrame {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  marks: VfxMark[];
  faceTargets?: ReadonlyMap<number, FaceVfxTarget>;
  videoTime: number;
  pendingTelekinesis?: VfxTelekinesisSource | null;
  selectedMarkId?: number | null;
  showSelection?: boolean;
}

/** Dibuja todas las marcas VFX activas para el segundo actual del video. */
export function drawVfxMarks(frame: VfxFrame): void {
  const { ctx, width, height, marks, videoTime, pendingTelekinesis, selectedMarkId, showSelection, faceTargets } = frame;
  for (const m of marks) {
    const e = videoTime - m.time;
    if (e < 0) continue;
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.scale(getVfxScale(m), getVfxScale(m));
    ctx.translate(-m.x, -m.y);
    switch (m.vfx) {
      case 'muzzle':
        if (e <= 2.4) {
          drawMuzzle(ctx, m, e, width, height);
          const heavyWeapon = m.weapon === 'assaultRifle' || m.weapon === 'shotgun' || m.weapon === 'sniper';
          const pairedFlare = marks.some((candidate) => candidate.vfx === 'lensFlare' && Math.abs(candidate.time - m.time) < 0.12 && Math.hypot(candidate.x - m.x, candidate.y - m.y) < 80);
          if (heavyWeapon && !pairedFlare && e <= 0.82) drawLensFlare(ctx, { ...m, vfx: 'lensFlare' }, e, width, height);
        }
        break;
      case 'bulletHole':
        drawBulletHole(ctx, m);
        break;
      case 'teleport':
        if (e <= 1) drawTeleport(ctx, m.x, m.y, e, width, height);
        break;
      case 'impact':
        if (e <= 0.6) drawImpact(ctx, m.x, m.y, e, width, height);
        break;
      case 'explosion':
        if (e <= 1.2) {
          drawExplosion(ctx, m.x, m.y, e, width, height);
          const pairedFlare = marks.some((candidate) => candidate.vfx === 'lensFlare' && Math.abs(candidate.time - m.time) < 0.12 && Math.hypot(candidate.x - m.x, candidate.y - m.y) < 80);
          if (!pairedFlare && e <= 0.82) drawLensFlare(ctx, { ...m, vfx: 'lensFlare' }, e, width, height);
        }
        break;
      case 'aura':
        drawAura(ctx, m.x, m.y, e);
        break;
      case 'telekinesis':
        drawTelekinesis(ctx, m, e);
        break;
      case 'blood':
        drawCinematicBlood(ctx, m, e);
        break;
      case 'squibHit':
        drawSquibHit(ctx, m, e);
        break;
      case 'zombieEyes':
      case 'greenVeins':
      case 'faceWound': {
        const target = faceTargets?.get(m.id);
        if (target) {
          ctx.translate(m.faceOffsetX ?? 0, m.faceOffsetY ?? 0);
          drawFaceVfx(ctx, m, e, width, height, target);
        }
        break;
      }
      case 'energyBlade':
        if (e <= 2.8) drawEnergyBlade(ctx, m, e);
        break;
      case 'lightning':
        if (e <= 0.95) drawLightning(ctx, m, e, width, height);
        break;
      case 'shockwave':
        if (e <= 1.05) drawShockwave(ctx, m, e, width, height);
        break;
      case 'lensFlare':
        if (e <= 0.82) drawLensFlare(ctx, m, e, width, height);
        break;
      case 'cameraShake':
        break;
    }
    ctx.restore();
  }

  if (pendingTelekinesis && videoTime >= pendingTelekinesis.time) {
    fillTelekinesisHole(ctx, pendingTelekinesis.x, pendingTelekinesis.y, pendingTelekinesis.radius);
  }

  if (showSelection && selectedMarkId !== null && selectedMarkId !== undefined) {
    const selected = marks.find((mark) => mark.id === selectedMarkId);
    if (selected) {
      const bounds = getVfxBounds(selected, width, height, faceTargets?.get(selected.id));
      const handleSize = Math.max(12, Math.min(width, height) * 0.025);
      ctx.save();
      ctx.strokeStyle = '#67e8f9';
      ctx.fillStyle = '#ecfeff';
      ctx.lineWidth = Math.max(1, Math.min(width, height) * 0.0025);
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.rect(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);
      ctx.stroke();
      ctx.setLineDash([]);
      for (const [x, y] of [
        [bounds.left, bounds.top],
        [bounds.right, bounds.top],
        [bounds.left, bounds.bottom],
        [bounds.right, bounds.bottom],
      ]) {
        ctx.fillRect(x - handleSize / 2, y - handleSize / 2, handleSize, handleSize);
        ctx.strokeRect(x - handleSize / 2, y - handleSize / 2, handleSize, handleSize);
      }
      ctx.restore();
    }
  }
}

export interface VfxCamera {
  shakeX: number;
  shakeY: number;
  zoom: number;
}

/** Micro-temblor y golpe de zoom que aportan las marcas activas. */
export function getVfxCamera(marks: VfxMark[], videoTime: number): VfxCamera {
  let shakeX = 0;
  let shakeY = 0;
  let zoom = 1;
  for (const m of marks) {
    const e = videoTime - m.time;
    if (e < 0) continue;
    const pairedCameraShake = marks.some((candidate) => candidate.vfx === 'cameraShake' && Math.abs(candidate.time - m.time) < 0.12 && Math.hypot(candidate.x - m.x, candidate.y - m.y) < 80);
    if (m.vfx === 'muzzle' && e < 0.15) {
      const amp = pairedCameraShake ? 0 : (m.weapon === 'shotgun' || m.weapon === 'sniper' || m.weapon === 'assaultRifle' ? 12 : 6) * (1 - e / 0.15);
      shakeX += Math.sin(e * 220) * amp;
      shakeY += Math.cos(e * 190) * amp;
    } else if (m.vfx === 'explosion' && e < 0.55) {
      const amp = pairedCameraShake ? 0 : 12 * (1 - e / 0.55);
      shakeX += Math.sin(e * 160) * amp;
      shakeY += Math.cos(e * 140) * amp;
    } else if (m.vfx === 'impact' && e < 0.15) {
      zoom *= 1 + 0.09 * (1 - e / 0.15);
    } else if (m.vfx === 'cameraShake' && e < 0.72) {
      const decay = 1 - e / 0.72;
      const amp = 18 * decay * decay;
      shakeX += (Math.sin(e * 210 + m.id) + Math.sin(e * 83 + m.id * 0.7) * 0.45) * amp;
      shakeY += (Math.cos(e * 183 + m.id * 0.5) + Math.sin(e * 117 + m.id) * 0.35) * amp;
      zoom *= 1 + 0.018 * decay;
    } else if (m.vfx === 'shockwave' && e < 0.22) {
      const decay = 1 - e / 0.22;
      shakeX += Math.sin(e * 180 + m.id) * 5 * decay;
      shakeY += Math.cos(e * 160 + m.id) * 5 * decay;
    }
  }
  return { shakeX, shakeY, zoom };
}
