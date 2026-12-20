import gunshotWoundUrl from '../assets/images/vfx_gunshot_wound_1797800907185.jpg';
import bloodSplatterUrl from '../assets/images/vfx_blood_splatter_1797800909668.jpg';
import bulletHoleUrl from '../assets/images/vfx_bullet_hole_1797800909829.jpg';
import bloodBurstUrl from '../assets/images/vfx_blood_burst_1797800909197.jpg';
import muzzleFlashUrl from '../assets/images/vfx_muzzle_flash_1797800911536.jpg';

export type RealVfxPlateId =
  | 'gunshotWound'
  | 'bloodSplatter'
  | 'bulletHole'
  | 'bloodBurst'
  | 'muzzleFlash';

interface RealVfxAssetStore {
  plates: Partial<Record<RealVfxPlateId, HTMLCanvasElement>>;
  version: number;
  loadingStarted: boolean;
  listeners: Set<() => void>;
}

const store: RealVfxAssetStore = {
  plates: {},
  version: 0,
  loadingStarted: false,
  listeners: new Set(),
};

/**
 * Keys pure-white studio VFX plates into clean, halo-free transparent RGBA sprites.
 * Color decontamination removes white fringe so blood & scorch read sharply on BOTH
 * dark black jackets and bright skin/shirts.
 */
function keyWhiteBackgroundToCanvas(
  img: HTMLImageElement,
  maxSize: number,
  options?: { fillInnerCavity?: boolean },
): HTMLCanvasElement {
  const scale = Math.min(1, maxSize / Math.max(img.naturalWidth || maxSize, img.naturalHeight || maxSize));
  const w = Math.max(1, Math.round((img.naturalWidth || maxSize) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || maxSize) * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]!;
    const g = data[i + 1]!;
    const b = data[i + 2]!;
    // Perceptual luminance + chroma check keeps rich red/dark pixels opaque even near edges
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    const sat = maxC - minC;
    const whiteness = minC * 0.72 + luma * 0.28 - sat * 0.35;

    let alpha = 1;
    if (whiteness >= 242) {
      alpha = 0;
    } else if (whiteness > 175) {
      const t = (242 - whiteness) / (242 - 175);
      alpha = t * t * (3 - 2 * t);
    }

    if (alpha <= 0.004) {
      data[i + 3] = 0;
      continue;
    }

    // Decontaminate white background bleed from semi-transparent frayed edges
    if (alpha < 0.995) {
      const inv = 1 / Math.max(0.08, alpha);
      data[i] = Math.max(0, Math.min(255, Math.round((r - 255 * (1 - alpha)) * inv)));
      data[i + 1] = Math.max(0, Math.min(255, Math.round((g - 255 * (1 - alpha)) * inv)));
      data[i + 2] = Math.max(0, Math.min(255, Math.round((b - 255 * (1 - alpha)) * inv)));
    }
    data[i + 3] = Math.round(alpha * 255);
  }
  ctx.putImageData(imageData, 0, 0);

  // Fill the hollow torn cloth center of the gunshot wound with a deep dark cavity
  // so underlying shirt pixels never shine through the hole like a donut sticker.
  if (options?.fillInnerCavity) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    const cx = w * 0.5;
    const cy = h * 0.51;
    const rOuter = Math.min(w, h) * 0.24;
    const grad = ctx.createRadialGradient(cx, cy, rOuter * 0.15, cx, cy, rOuter);
    grad.addColorStop(0, 'rgba(3, 1, 2, 0.99)');
    grad.addColorStop(0.58, 'rgba(14, 2, 4, 0.96)');
    grad.addColorStop(0.84, 'rgba(28, 3, 6, 0.72)');
    grad.addColorStop(1, 'rgba(18, 2, 4, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  return canvas;
}

/**
 * Keys pure-black cinema muzzle flash plate softly into screen-ready RGBA canvas
 * removing any subtle dark compression noise around the outer edges.
 */
function keyBlackBackgroundToCanvas(img: HTMLImageElement, maxSize: number): HTMLCanvasElement {
  const scale = Math.min(1, maxSize / Math.max(img.naturalWidth || maxSize, img.naturalHeight || maxSize));
  const w = Math.max(1, Math.round((img.naturalWidth || maxSize) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || maxSize) * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]!;
    const g = data[i + 1]!;
    const b = data[i + 2]!;
    const maxC = Math.max(r, g, b);
    let alpha = 1;
    if (maxC <= 18) {
      alpha = 0;
    } else if (maxC < 58) {
      const t = (maxC - 18) / 40;
      alpha = t * t * (3 - 2 * t);
    }
    data[i + 3] = Math.round(alpha * 255);
  }
  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

function loadPlate(
  id: RealVfxPlateId,
  url: string,
  processor: (img: HTMLImageElement) => HTMLCanvasElement,
): void {
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    try {
      store.plates[id] = processor(img);
      store.version += 1;
      store.listeners.forEach((cb) => cb());
    } catch {
      // Fall back to procedural renderer if image decode fails
    }
  };
  img.src = url;
}

export function ensureRealVfxAssetsLoaded(): void {
  if (store.loadingStarted || typeof Image === 'undefined' || typeof document === 'undefined') return;
  store.loadingStarted = true;
  loadPlate('gunshotWound', gunshotWoundUrl, (img) => keyWhiteBackgroundToCanvas(img, 512, { fillInnerCavity: true }));
  loadPlate('bloodSplatter', bloodSplatterUrl, (img) => keyWhiteBackgroundToCanvas(img, 512));
  loadPlate('bulletHole', bulletHoleUrl, (img) => keyWhiteBackgroundToCanvas(img, 512));
  loadPlate('bloodBurst', bloodBurstUrl, (img) => keyWhiteBackgroundToCanvas(img, 640));
  loadPlate('muzzleFlash', muzzleFlashUrl, (img) => keyBlackBackgroundToCanvas(img, 768));
}

export function getRealVfxPlate(id: RealVfxPlateId): HTMLCanvasElement | null {
  if (!store.loadingStarted) ensureRealVfxAssetsLoaded();
  return store.plates[id] ?? null;
}

export function getRealVfxAssetsVersion(): number {
  return store.version;
}

export function onRealVfxAssetsUpdate(listener: () => void): () => void {
  store.listeners.add(listener);
  return () => {
    store.listeners.delete(listener);
  };
}
