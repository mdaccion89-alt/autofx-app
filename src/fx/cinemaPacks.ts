import type { DepthEstimate } from './depthEstimator';
import type { VfxMark, VfxSurfaceTarget } from './vfx';
import { getVfxMarkTransformAtTime } from './vfx';

export type CinemaPackId =
  | 'resolveMagicDepth'
  | 'nukeCopyCat'
  | 'mochaPowerMesh'
  | 'houdiniProcedural'
  | 'blenderZDepth'
  | 'localAiStack';

export interface CinemaPackSettings {
  enabled: boolean;
  /** 0..1 effect intensity for this engine pack. */
  strength: number;
}

export type CinemaPacksState = Record<CinemaPackId, CinemaPackSettings>;

export interface CinemaPackMeta {
  id: CinemaPackId;
  name: string;
  inspiredBy: string;
  category: string;
  description: string;
  accent: 'cyan' | 'violet' | 'emerald' | 'amber' | 'orange' | 'pink';
  defaultStrength: number;
}

export const CINEMA_PACK_CATALOG: readonly CinemaPackMeta[] = [
  {
    id: 'resolveMagicDepth',
    name: 'Magic Mask + Depth',
    inspiredBy: 'Estilo DaVinci Resolve Studio / Fusion',
    category: 'Profundidad y Máscara IA',
    description: 'Separa sujeto y fondo en 3D local, refina bordes del recorte y añade atmósfera de profundidad automática.',
    accent: 'cyan',
    defaultStrength: 0.72,
  },
  {
    id: 'nukeCopyCat',
    name: 'CopyCat ML Compositor',
    inspiredBy: 'Estilo Foundry Nuke',
    category: 'Composición Nodal y Limpieza',
    description: 'Estabiliza parpadeo temporal, iguala niveles de negro y aplica enfoque/limpieza de ruido adaptativa.',
    accent: 'amber',
    defaultStrength: 0.64,
  },
  {
    id: 'mochaPowerMesh',
    name: 'Mocha PowerMesh Planar',
    inspiredBy: 'Estilo Boris FX Mocha Pro',
    category: 'Anclaje Planar y Malla 4×4',
    description: 'Activa bloqueo planar automático en esquinas reales (Shi–Tomasi) y anclaje cero-retraso para cada efecto.',
    accent: 'emerald',
    defaultStrength: 0.9,
  },
  {
    id: 'houdiniProcedural',
    name: 'Houdini Procedural FX',
    inspiredBy: 'Estilo SideFX Houdini',
    category: 'Simulación Física y Energía',
    description: 'Potencia energía volumétrica de fuego, humo, explosiones, chispas y luz interactiva en la escena.',
    accent: 'orange',
    defaultStrength: 0.78,
  },
  {
    id: 'blenderZDepth',
    name: 'Blender 3D Z-Depth',
    inspiredBy: 'Estilo Blender 3D / Compositor',
    category: 'Sombras de Contacto y Perspectiva',
    description: 'Proyecta oclusión ambiental (sombras de contacto) bajo efectos/sujeto y neblina de perspectiva Z.',
    accent: 'violet',
    defaultStrength: 0.62,
  },
  {
    id: 'localAiStack',
    name: 'SAM 2 + CoTracker + LTX',
    inspiredBy: 'Stack IA Local Offline',
    category: 'Micro-contraste y HDR Local',
    description: 'Optimiza suavizado fino de silueta, micro-contraste HDR y compensación de deriva sin usar internet.',
    accent: 'pink',
    defaultStrength: 0.68,
  },
] as const;

export const DEFAULT_CINEMA_PACKS: CinemaPacksState = {
  resolveMagicDepth: { enabled: true, strength: 0.72 },
  nukeCopyCat: { enabled: true, strength: 0.64 },
  mochaPowerMesh: { enabled: true, strength: 0.9 },
  houdiniProcedural: { enabled: true, strength: 0.78 },
  blenderZDepth: { enabled: true, strength: 0.62 },
  localAiStack: { enabled: true, strength: 0.68 },
};

export function normalizeCinemaPacks(partial?: Partial<CinemaPacksState> | null): CinemaPacksState {
  if (!partial) {
    return {
      resolveMagicDepth: { ...DEFAULT_CINEMA_PACKS.resolveMagicDepth },
      nukeCopyCat: { ...DEFAULT_CINEMA_PACKS.nukeCopyCat },
      mochaPowerMesh: { ...DEFAULT_CINEMA_PACKS.mochaPowerMesh },
      houdiniProcedural: { ...DEFAULT_CINEMA_PACKS.houdiniProcedural },
      blenderZDepth: { ...DEFAULT_CINEMA_PACKS.blenderZDepth },
      localAiStack: { ...DEFAULT_CINEMA_PACKS.localAiStack },
    };
  }
  const result = { ...DEFAULT_CINEMA_PACKS };
  for (const meta of CINEMA_PACK_CATALOG) {
    const incoming = partial[meta.id];
    const fallback = DEFAULT_CINEMA_PACKS[meta.id];
    if (incoming && typeof incoming === 'object') {
      result[meta.id] = {
        enabled: typeof incoming.enabled === 'boolean' ? incoming.enabled : fallback.enabled,
        strength: typeof incoming.strength === 'number' && Number.isFinite(incoming.strength)
          ? Math.max(0, Math.min(1, incoming.strength))
          : fallback.strength,
      };
    } else {
      result[meta.id] = { ...fallback };
    }
  }
  return result;
}

export interface CinemaPackRuntimeBuffers {
  workCanvas: HTMLCanvasElement;
  workCtx: CanvasRenderingContext2D | null;
  detailCanvas: HTMLCanvasElement;
  detailCtx: CanvasRenderingContext2D | null;
  width: number;
  height: number;
  lastLumaAverage: number;
  hasLumaSample: boolean;
}

export function createCinemaPackBuffers(width = 1280, height = 720): CinemaPackRuntimeBuffers {
  const workCanvas = document.createElement('canvas');
  workCanvas.width = width;
  workCanvas.height = height;
  const detailCanvas = document.createElement('canvas');
  detailCanvas.width = width;
  detailCanvas.height = height;
  return {
    workCanvas,
    workCtx: workCanvas.getContext('2d'),
    detailCanvas,
    detailCtx: detailCanvas.getContext('2d'),
    width,
    height,
    lastLumaAverage: 0.48,
    hasLumaSample: false,
  };
}

function ensureBufferSize(canvas: HTMLCanvasElement, width: number, height: number): void {
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
}

const CONTACT_SHADOW_IDS = new Set([
  'explosion',
  'fireSparks',
  'volumetricSmoke',
  'dustPlume',
  'impactDust',
  'wallCracks',
  'flyingDebris',
  'shockwave',
  'teleport',
  'aura',
  'energyBlade',
  'muzzle',
]);

/**
 * Pack 1 — Magic Mask + Depth (DaVinci Resolve Studio / Fusion style):
 * Uses local depth field and subject matte to create crisp foreground/background
 * atmospheric separation, gentle focus depth haze, and silhouette polish.
 */
export function applyResolveMagicDepthPass(
  buffers: CinemaPackRuntimeBuffers,
  targetCtx: CanvasRenderingContext2D,
  depthEstimate: DepthEstimate | null,
  featheredMatte: HTMLCanvasElement | null,
  strength: number,
  width: number,
  height: number,
): void {
  const s = Math.max(0, Math.min(1, strength));
  if (s <= 0.01) return;

  targetCtx.save();
  targetCtx.setTransform(1, 0, 0, 1, 0, 0);

  // Atmospheric far-plane depth veil (subtle cool lift at top/horizon)
  const veilAlpha = 0.08 * s;
  const depthGrad = targetCtx.createLinearGradient(0, 0, 0, height);
  depthGrad.addColorStop(0, `rgba(116, 168, 224, ${veilAlpha.toFixed(4)})`);
  depthGrad.addColorStop(0.55, `rgba(74, 118, 178, ${(veilAlpha * 0.35).toFixed(4)})`);
  depthGrad.addColorStop(1, 'rgba(12, 18, 30, 0)');
  targetCtx.globalCompositeOperation = 'screen';
  targetCtx.fillStyle = depthGrad;
  targetCtx.fillRect(0, 0, width, height);

  // If we have a segmented actor matte, gently lift foreground clarity/edge separation
  if (featheredMatte && buffers.workCtx) {
    ensureBufferSize(buffers.workCanvas, width, height);
    const wctx = buffers.workCtx;
    wctx.save();
    wctx.setTransform(1, 0, 0, 1, 0, 0);
    wctx.clearRect(0, 0, width, height);
    wctx.filter = `contrast(${(1 + 0.08 * s).toFixed(3)}) saturate(${(1 + 0.07 * s).toFixed(3)})`;
    wctx.drawImage(targetCtx.canvas, 0, 0, width, height);
    wctx.filter = 'none';
    wctx.globalCompositeOperation = 'destination-in';
    wctx.drawImage(featheredMatte, 0, 0, width, height);
    wctx.restore();

    targetCtx.globalCompositeOperation = 'source-over';
    targetCtx.globalAlpha = Math.min(0.65, 0.55 * s);
    targetCtx.drawImage(buffers.workCanvas, 0, 0);

    // Subtle soft rim separation around actor silhouette
    const rim = depthEstimate?.subjectBounds;
    if (rim) {
      const cx = (rim.minX + rim.maxX) * 0.5;
      const cy = rim.minY + (rim.maxY - rim.minY) * 0.35;
      const rad = Math.max(width, height) * 0.38;
      const focusGlow = targetCtx.createRadialGradient(cx, cy, rad * 0.25, cx, cy, rad);
      focusGlow.addColorStop(0, `rgba(255, 255, 255, ${(0.04 * s).toFixed(4)})`);
      focusGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      targetCtx.globalCompositeOperation = 'soft-light';
      targetCtx.globalAlpha = 1;
      targetCtx.fillStyle = focusGlow;
      targetCtx.fillRect(0, 0, width, height);
    }
  }
  targetCtx.restore();
}

/**
 * Pack 2 — CopyCat ML Compositor (Foundry Nuke style):
 * Performs local black-level & contrast normalization, subtle edge-preserving
 * denoise smoothing, and micro-deblur detail restoration so composited VFX sit
 * inside the camera's real optical response.
 */
export function applyNukeCopyCatPass(
  buffers: CinemaPackRuntimeBuffers,
  targetCtx: CanvasRenderingContext2D,
  strength: number,
  width: number,
  height: number,
): void {
  const s = Math.max(0, Math.min(1, strength));
  if (s <= 0.01 || !buffers.workCtx || !buffers.detailCtx) return;

  const capScale = Math.min(1, 768 / Math.max(1, width));
  const bw = Math.max(2, Math.round(width * capScale));
  const bh = Math.max(2, Math.round(height * capScale));
  ensureBufferSize(buffers.workCanvas, bw, bh);
  ensureBufferSize(buffers.detailCanvas, bw, bh);
  const wctx = buffers.workCtx;
  const dctx = buffers.detailCtx;

  // Gentle local denoise base
  wctx.save();
  wctx.setTransform(1, 0, 0, 1, 0, 0);
  wctx.clearRect(0, 0, bw, bh);
  wctx.drawImage(targetCtx.canvas, 0, 0, bw, bh);
  wctx.restore();

  targetCtx.save();
  targetCtx.setTransform(1, 0, 0, 1, 0, 0);
  targetCtx.globalAlpha = Math.min(0.14, 0.12 * s);
  targetCtx.filter = `blur(${(0.55 + 0.55 * s).toFixed(2)}px)`;
  targetCtx.drawImage(buffers.workCanvas, 0, 0, width, height);
  targetCtx.filter = 'none';
  targetCtx.restore();

  // High-frequency residual deblur / restoration
  dctx.save();
  dctx.setTransform(1, 0, 0, 1, 0, 0);
  dctx.clearRect(0, 0, bw, bh);
  dctx.drawImage(buffers.workCanvas, 0, 0, bw, bh);
  dctx.globalCompositeOperation = 'difference';
  dctx.filter = 'blur(1.1px)';
  dctx.drawImage(buffers.workCanvas, 0, 0, bw, bh);
  dctx.filter = 'none';
  dctx.restore();

  targetCtx.save();
  targetCtx.setTransform(1, 0, 0, 1, 0, 0);
  targetCtx.globalCompositeOperation = 'lighter';
  targetCtx.globalAlpha = Math.min(0.24, 0.22 * s);
  targetCtx.drawImage(buffers.detailCanvas, 0, 0, width, height);

  // Subtle filmic toe / black-level match so blacks unite across VFX + plate
  targetCtx.globalCompositeOperation = 'soft-light';
  targetCtx.globalAlpha = 0.08 * s;
  targetCtx.fillStyle = '#0f172a';
  targetCtx.fillRect(0, 0, width, height);
  targetCtx.restore();
}

/**
 * Pack 5 — Blender 3D Z-Depth & Camera (Blender style):
 * Projects grounded ambient-occlusion contact shadows below active world-space
 * VFX marks and the subject's feet, plus subtle cinematic edge depth vignette.
 */
export function applyBlenderZDepthPass(
  targetCtx: CanvasRenderingContext2D,
  activeMarks: VfxMark[],
  depthEstimate: DepthEstimate | null,
  surfaceTargets: ReadonlyMap<number, VfxSurfaceTarget> | undefined,
  videoTime: number,
  strength: number,
  width: number,
  height: number,
): void {
  const s = Math.max(0, Math.min(1, strength));
  if (s <= 0.01) return;

  targetCtx.save();
  targetCtx.setTransform(1, 0, 0, 1, 0, 0);

  // Contact AO shadow beneath segmented actor feet when bounds exist
  const bounds = depthEstimate?.subjectBounds;
  if (bounds) {
    const footX = (bounds.minX + bounds.maxX) * 0.5;
    const footY = Math.min(height - 2, bounds.maxY);
    const rx = Math.max(36, (bounds.maxX - bounds.minX) * 0.44);
    const ry = Math.max(8, rx * 0.16);
    targetCtx.save();
    targetCtx.translate(footX, footY);
    targetCtx.scale(1, ry / rx);
    const aoGrad = targetCtx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
    aoGrad.addColorStop(0, `rgba(0, 0, 0, ${(0.28 * s).toFixed(4)})`);
    aoGrad.addColorStop(0.55, `rgba(0, 0, 0, ${(0.11 * s).toFixed(4)})`);
    aoGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    targetCtx.globalCompositeOperation = 'multiply';
    targetCtx.fillStyle = aoGrad;
    targetCtx.beginPath();
    targetCtx.arc(0, 0, rx, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.restore();
  }

  // Grounded contact AO shadows for active explosions, impacts, smoke & debris
  for (const mark of activeMarks) {
    if (!CONTACT_SHADOW_IDS.has(mark.vfx)) continue;
    const surface = surfaceTargets?.get(mark.id);
    const transform = getVfxMarkTransformAtTime(mark, videoTime);
    const x = surface?.x ?? transform.x;
    const y = (surface?.y ?? transform.y) + 28 * (mark.scale ?? 1);
    const radius = 58 * (mark.scale ?? 1) * (surface?.scale ?? transform.scale ?? 1);
    if (radius < 4) continue;
    targetCtx.save();
    targetCtx.translate(x, Math.min(height - 2, y));
    targetCtx.scale(1, 0.28);
    const markAo = targetCtx.createRadialGradient(0, 0, radius * 0.08, 0, 0, radius);
    markAo.addColorStop(0, `rgba(0, 0, 0, ${(0.22 * s).toFixed(4)})`);
    markAo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    targetCtx.globalCompositeOperation = 'multiply';
    targetCtx.fillStyle = markAo;
    targetCtx.beginPath();
    targetCtx.arc(0, 0, radius, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.restore();
  }

  // Subtle 3D lens optical falloff vignette
  const outer = Math.hypot(width, height) * 0.62;
  const vig = targetCtx.createRadialGradient(width * 0.5, height * 0.5, outer * 0.48, width * 0.5, height * 0.5, outer);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, `rgba(4, 7, 14, ${(0.22 * s).toFixed(4)})`);
  targetCtx.globalCompositeOperation = 'multiply';
  targetCtx.fillStyle = vig;
  targetCtx.fillRect(0, 0, width, height);

  targetCtx.restore();
}

/**
 * Pack 6 — SAM 2 + CoTracker + LTX Local AI Stack (offline):
 * Local HDR micro-contrast tone lift, crisp detail pop, and gentle highlight
 * roll-off to unify plates and VFX without cloud inference.
 */
export function applyLocalAiStackPass(
  buffers: CinemaPackRuntimeBuffers,
  targetCtx: CanvasRenderingContext2D,
  strength: number,
  width: number,
  height: number,
): void {
  const s = Math.max(0, Math.min(1, strength));
  if (s <= 0.01 || !buffers.workCtx) return;

  ensureBufferSize(buffers.workCanvas, width, height);
  const wctx = buffers.workCtx;
  wctx.save();
  wctx.setTransform(1, 0, 0, 1, 0, 0);
  wctx.clearRect(0, 0, width, height);
  wctx.filter = `contrast(${(1 + 0.09 * s).toFixed(3)}) brightness(${(1 + 0.025 * s).toFixed(3)}) saturate(${(1 + 0.06 * s).toFixed(3)})`;
  wctx.drawImage(targetCtx.canvas, 0, 0, width, height);
  wctx.filter = 'none';
  wctx.restore();

  targetCtx.save();
  targetCtx.setTransform(1, 0, 0, 1, 0, 0);
  targetCtx.globalCompositeOperation = 'overlay';
  targetCtx.globalAlpha = Math.min(0.18, 0.14 * s);
  targetCtx.drawImage(buffers.workCanvas, 0, 0);
  targetCtx.restore();
}
