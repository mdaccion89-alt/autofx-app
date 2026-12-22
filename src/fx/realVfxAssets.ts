import gunshotWoundUrl from '../assets/images/vfx_gunshot_wound_1797800907185.jpg';
import bloodSplatterUrl from '../assets/images/vfx_blood_splatter_1797800909668.jpg';
import bulletHoleUrl from '../assets/images/vfx_bullet_hole_1797800909829.jpg';
import bloodBurstUrl from '../assets/images/vfx_blood_burst_1797800909197.jpg';
import muzzleFlashUrl from '../assets/images/vfx_muzzle_flash_1797800911536.jpg';
import muzzlePistolUrl from '../assets/images/vfx_muzzle_pistol_1797950586450.jpg';
import muzzleShotgunUrl from '../assets/images/vfx_muzzle_shotgun_1797950586764.jpg';
import muzzleSniperUrl from '../assets/images/vfx_muzzle_sniper_1797950588620.jpg';
import muzzleFrontUrl from '../assets/images/vfx_muzzle_front_1797950588621.jpg';
import firePlumeTallUrl from '../assets/images/vfx_fire_plume_tall_1797950584968.jpg';
import fireSheetWideUrl from '../assets/images/vfx_fire_sheet_wide_1797950586761.jpg';

export type RealVfxPlateId =
  | 'gunshotWound'
  | 'bloodSplatter'
  | 'bulletHole'
  | 'bloodBurst'
  | 'muzzleFlash'
  | 'muzzlePistol'
  | 'muzzleShotgun'
  | 'muzzleSniper'
  | 'muzzleFront'
  | 'firePlumeTall'
  | 'fireSheetWide';

interface RealVfxAssetStore {
  plates: Partial<Record<RealVfxPlateId, HTMLCanvasElement>>;
  tintedFire: Map<string, HTMLCanvasElement>;
  version: number;
  loadingStarted: boolean;
  listeners: Set<() => void>;
}

const store: RealVfxAssetStore = {
  plates: {},
  tintedFire: new Map(),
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
 * Keys pure-black cinema fire and muzzle flash plates softly into screen-ready RGBA canvases
 * removing subtle dark compression noise while keeping delicate crimson wisps & sparks intact.
 */
function keyBlackBackgroundToCanvas(
  img: HTMLImageElement,
  maxSize: number,
  blackCut = 18,
  softCut = 58,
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
  const range = Math.max(1, softCut - blackCut);

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]!;
    const g = data[i + 1]!;
    const b = data[i + 2]!;
    const maxC = Math.max(r, g, b);
    let alpha = 1;
    if (maxC <= blackCut) {
      alpha = 0;
    } else if (maxC < softCut) {
      const t = (maxC - blackCut) / range;
      alpha = t * t * (3 - 2 * t);
    }
    data[i + 3] = Math.round(alpha * 255);
  }
  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = Number.parseInt(clean, 16);
  if (!Number.isFinite(num)) return [249, 115, 22];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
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
      if (id === 'firePlumeTall' || id === 'fireSheetWide') {
        store.tintedFire.clear();
      }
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
  loadPlate('muzzleFlash', muzzleFlashUrl, (img) => keyBlackBackgroundToCanvas(img, 768, 18, 58));
  loadPlate('muzzlePistol', muzzlePistolUrl, (img) => keyBlackBackgroundToCanvas(img, 768, 16, 54));
  loadPlate('muzzleShotgun', muzzleShotgunUrl, (img) => keyBlackBackgroundToCanvas(img, 768, 16, 54));
  loadPlate('muzzleSniper', muzzleSniperUrl, (img) => keyBlackBackgroundToCanvas(img, 768, 16, 54));
  loadPlate('muzzleFront', muzzleFrontUrl, (img) => keyBlackBackgroundToCanvas(img, 768, 16, 54));
  loadPlate('firePlumeTall', firePlumeTallUrl, (img) => keyBlackBackgroundToCanvas(img, 640, 14, 52));
  loadPlate('fireSheetWide', fireSheetWideUrl, (img) => keyBlackBackgroundToCanvas(img, 640, 14, 52));
}

export function getRealVfxPlate(id: RealVfxPlateId): HTMLCanvasElement | null {
  if (!store.loadingStarted) ensureRealVfxAssetsLoaded();
  return store.plates[id] ?? null;
}

/**
 * Returns the authentic photographic fire plate for `'classic'`, or a cached
 * luminance-mapped recolored plate for magical/stylized fire presets so every
 * flame color retains 100% real photographic tendrils and sparks.
 */
export function getTintedFirePlate(
  id: 'firePlumeTall' | 'fireSheetWide',
  style: string,
  coreHex: string,
  midHex: string,
  outerHex: string,
): HTMLCanvasElement | null {
  const base = getRealVfxPlate(id);
  if (!base) return null;
  if (style === 'classic') return base;

  const key = `${id}:${style}:${coreHex}:${midHex}:${outerHex}`;
  const cached = store.tintedFire.get(key);
  if (cached) return cached;

  const w = base.width;
  const h = base.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return base;
  ctx.drawImage(base, 0, 0);

  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;
  const core = parseHex(coreHex);
  const mid = parseHex(midHex);
  const outer = parseHex(outerHex);

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3]!;
    if (a === 0) continue;
    const r = data[i]!;
    const g = data[i + 1]!;
    const b = data[i + 2]!;
    const lum = Math.min(1, (0.34 * r + 0.52 * g + 0.14 * b) / 255);
    let nr: number;
    let ng: number;
    let nb: number;
    if (lum < 0.45) {
      const t = lum / 0.45;
      nr = outer[0] * t * 1.15;
      ng = outer[1] * t * 1.15;
      nb = outer[2] * t * 1.15;
    } else if (lum < 0.8) {
      const t = (lum - 0.45) / 0.35;
      nr = outer[0] + (mid[0] - outer[0]) * t;
      ng = outer[1] + (mid[1] - outer[1]) * t;
      nb = outer[2] + (mid[2] - outer[2]) * t;
    } else {
      const t = (lum - 0.8) / 0.2;
      nr = mid[0] + (core[0] - mid[0]) * t;
      ng = mid[1] + (core[1] - mid[1]) * t;
      nb = mid[2] + (core[2] - mid[2]) * t;
    }
    data[i] = Math.max(0, Math.min(255, Math.round(nr)));
    data[i + 1] = Math.max(0, Math.min(255, Math.round(ng)));
    data[i + 2] = Math.max(0, Math.min(255, Math.round(nb)));
  }
  ctx.putImageData(imageData, 0, 0);

  if (store.tintedFire.size > 16) {
    const firstKey = store.tintedFire.keys().next().value;
    if (firstKey !== undefined) store.tintedFire.delete(firstKey);
  }
  store.tintedFire.set(key, canvas);
  return canvas;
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
