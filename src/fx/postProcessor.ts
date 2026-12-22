export type VirtualSceneId =
  | 'cyberpunkCity'
  | 'studioDark'
  | 'sunsetBeach'
  | 'forestMist'
  | 'matrixGrid';

export interface BackgroundChangerSettings {
  enabled: boolean;
  mode: 'virtual' | 'media';
  virtualScene: VirtualSceneId;
  lightWrapStrength: number; // 0..1
  edgeFeather: number;       // 0..12
  backgroundBlur: number;    // 0..24
  mediaName: string;
}

export const DEFAULT_BACKGROUND_CHANGER: BackgroundChangerSettings = {
  enabled: false,
  mode: 'virtual',
  virtualScene: 'cyberpunkCity',
  lightWrapStrength: 0.62,
  edgeFeather: 4,
  backgroundBlur: 2,
  mediaName: '',
};

export const VIRTUAL_SCENES: Array<{ id: VirtualSceneId; label: string; wrapColor: string; hint: string }> = [
  { id: 'cyberpunkCity', label: 'Ciudad Cyberpunk', wrapColor: '192, 132, 252', hint: 'Neón magenta y cian nocturno' },
  { id: 'studioDark', label: 'Estudio Oscuro Pro', wrapColor: '148, 163, 184', hint: 'Fondo limpio con luz cenital suave' },
  { id: 'sunsetBeach', label: 'Atardecer Dorado', wrapColor: '251, 146, 60', hint: 'Cielo ámbar y horizonte cálido' },
  { id: 'forestMist', label: 'Bosque con Niebla', wrapColor: '110, 231, 183', hint: 'Atmósfera fría verde esmeralda' },
  { id: 'matrixGrid', label: 'Red Digital Matrix', wrapColor: '52, 211, 153', hint: 'Perspectiva sci-fi verde fósforo' },
];

export type QualityPresetId = 'natural' | 'cinema4k' | 'crispAction' | 'vintageFilm';

export interface QualityEnhancerSettings {
  enabled: boolean;
  preset: QualityPresetId;
  sharpen: number;   // 0..1
  denoise: number;   // 0..1
  contrast: number;  // 0..1
  autoGrade: boolean;
  filmGrain: number; // 0..1
}

export const DEFAULT_QUALITY_ENHANCER: QualityEnhancerSettings = {
  enabled: false,
  preset: 'cinema4k',
  sharpen: 0.42,
  denoise: 0.18,
  contrast: 0.35,
  autoGrade: true,
  filmGrain: 0.14,
};

export const QUALITY_PRESETS: Record<QualityPresetId, { label: string; settings: Omit<QualityEnhancerSettings, 'enabled' | 'preset'> }> = {
  natural: {
    label: 'Natural Limpio',
    settings: { sharpen: 0.22, denoise: 0.15, contrast: 0.15, autoGrade: false, filmGrain: 0.04 },
  },
  cinema4k: {
    label: 'Cine 4K',
    settings: { sharpen: 0.48, denoise: 0.2, contrast: 0.38, autoGrade: true, filmGrain: 0.14 },
  },
  crispAction: {
    label: 'Acción Nítida',
    settings: { sharpen: 0.72, denoise: 0.1, contrast: 0.52, autoGrade: true, filmGrain: 0.08 },
  },
  vintageFilm: {
    label: 'Película 35mm',
    settings: { sharpen: 0.18, denoise: 0.08, contrast: 0.28, autoGrade: true, filmGrain: 0.38 },
  },
};

export interface PostProcessorState {
  bgCanvas: HTMLCanvasElement;
  bgCtx: CanvasRenderingContext2D | null;
  subjectCanvas: HTMLCanvasElement;
  subjectCtx: CanvasRenderingContext2D | null;
  wrapCanvas: HTMLCanvasElement;
  wrapCtx: CanvasRenderingContext2D | null;
  workCanvas: HTMLCanvasElement;
  workCtx: CanvasRenderingContext2D | null;
  grainPatternCanvas: HTMLCanvasElement;
  grainPattern: CanvasPattern | null;
  width: number;
  height: number;
}

function buildGrainTile(): HTMLCanvasElement {
  const tile = document.createElement('canvas');
  tile.width = 160;
  tile.height = 160;
  const gctx = tile.getContext('2d');
  if (!gctx) return tile;
  const img = gctx.createImageData(160, 160);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = 112 + Math.floor((Math.random() - 0.5) * 84);
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
    d[i + 3] = 255;
  }
  gctx.putImageData(img, 0, 0);
  return tile;
}

export function createPostProcessorState(width = 1280, height = 720): PostProcessorState {
  const make = () => {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    return c;
  };
  const bgCanvas = make();
  const subjectCanvas = make();
  const wrapCanvas = make();
  const workCanvas = make();
  const grainPatternCanvas = buildGrainTile();
  const workCtx = workCanvas.getContext('2d');
  return {
    bgCanvas,
    bgCtx: bgCanvas.getContext('2d'),
    subjectCanvas,
    subjectCtx: subjectCanvas.getContext('2d'),
    wrapCanvas,
    wrapCtx: wrapCanvas.getContext('2d'),
    workCanvas,
    workCtx,
    grainPatternCanvas,
    grainPattern: workCtx ? workCtx.createPattern(grainPatternCanvas, 'repeat') : null,
    width,
    height,
  };
}

function ensureSize(canvas: HTMLCanvasElement, width: number, height: number): void {
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
}

function drawVirtualScene(
  ctx: CanvasRenderingContext2D,
  scene: VirtualSceneId,
  width: number,
  height: number,
  time: number,
): void {
  ctx.save();
  if (scene === 'cyberpunkCity') {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#09061a');
    sky.addColorStop(0.55, '#1e1038');
    sky.addColorStop(1, '#0b1930');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    const glowL = ctx.createRadialGradient(width * 0.22, height * 0.42, 10, width * 0.22, height * 0.42, width * 0.42);
    glowL.addColorStop(0, 'rgba(232, 121, 249, 0.34)');
    glowL.addColorStop(1, 'rgba(232, 121, 249, 0)');
    ctx.fillStyle = glowL;
    ctx.fillRect(0, 0, width, height);

    const glowR = ctx.createRadialGradient(width * 0.78, height * 0.36, 10, width * 0.78, height * 0.36, width * 0.42);
    glowR.addColorStop(0, 'rgba(34, 211, 238, 0.32)');
    glowR.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = glowR;
    ctx.fillRect(0, 0, width, height);

    // Distant skyline silhouettes with soft bokeh lights
    for (let i = 0; i < 18; i += 1) {
      const bw = width * (0.045 + ((i * 19) % 5) * 0.014);
      const bx = (i / 18) * width - 10;
      const bh = height * (0.28 + ((i * 29) % 9) * 0.055);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(10, 8, 26, 0.88)' : 'rgba(15, 18, 38, 0.82)';
      ctx.fillRect(bx, height - bh, bw, bh);
      const winColor = i % 3 === 0 ? 'rgba(34,211,238,0.45)' : i % 3 === 1 ? 'rgba(232,121,249,0.4)' : 'rgba(253,224,71,0.32)';
      ctx.fillStyle = winColor;
      for (let w = 0; w < 6; w += 1) {
        const pulse = 0.65 + 0.35 * Math.sin(time * 2.1 + i + w * 1.4);
        ctx.globalAlpha = pulse * 0.65;
        ctx.fillRect(bx + 6 + (w % 2) * (bw * 0.38), height - bh + 18 + Math.floor(w / 2) * 26, 6, 4);
      }
      ctx.globalAlpha = 1;
    }
  } else if (scene === 'studioDark') {
    const bg = ctx.createRadialGradient(width * 0.5, height * 0.34, width * 0.04, width * 0.5, height * 0.5, width * 0.72);
    bg.addColorStop(0, '#334155');
    bg.addColorStop(0.5, '#111827');
    bg.addColorStop(1, '#030712');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
  } else if (scene === 'sunsetBeach') {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#1e1b4b');
    sky.addColorStop(0.38, '#be185d');
    sky.addColorStop(0.68, '#f97316');
    sky.addColorStop(1, '#451a03');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    const sun = ctx.createRadialGradient(width * 0.5, height * 0.62, 8, width * 0.5, height * 0.62, width * 0.28);
    sun.addColorStop(0, 'rgba(255, 251, 235, 0.92)');
    sun.addColorStop(0.28, 'rgba(253, 186, 116, 0.52)');
    sun.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.fillRect(0, height * 0.68, width, height * 0.32);
  } else if (scene === 'forestMist') {
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, '#052e2b');
    bg.addColorStop(0.55, '#0f3d3e');
    bg.addColorStop(1, '#041c1a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < 14; i += 1) {
      const tx = (i / 13) * width;
      const tw = 14 + (i % 4) * 10;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(2, 18, 17, 0.72)' : 'rgba(6, 36, 32, 0.58)';
      ctx.fillRect(tx - tw * 0.5, 0, tw, height);
    }
    const mist = ctx.createLinearGradient(0, height * 0.45, 0, height);
    mist.addColorStop(0, 'rgba(167, 243, 208, 0)');
    mist.addColorStop(1, 'rgba(167, 243, 208, 0.24)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, height * 0.45, width, height * 0.55);
  } else {
    ctx.fillStyle = '#020b08';
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.26)';
    ctx.lineWidth = 1.5;
    const horizonY = height * 0.56;
    const scroll = (time * 40) % 48;
    for (let i = -8; i <= 8; i += 1) {
      ctx.beginPath();
      ctx.moveTo(width * 0.5 + i * 24, horizonY);
      ctx.lineTo(width * 0.5 + i * 190, height);
      ctx.stroke();
    }
    for (let y = horizonY; y < height; y += 34) {
      const py = y + scroll * 0.65;
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(width, py);
      ctx.stroke();
    }
    const glow = ctx.createRadialGradient(width * 0.5, horizonY, 8, width * 0.5, horizonY, width * 0.42);
    glow.addColorStop(0, 'rgba(52, 211, 153, 0.34)');
    glow.addColorStop(1, 'rgba(52, 211, 153, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.restore();
}

function drawCoverMedia(
  ctx: CanvasRenderingContext2D,
  media: HTMLImageElement | HTMLVideoElement,
  width: number,
  height: number,
): void {
  const mw = media instanceof HTMLVideoElement ? media.videoWidth : media.naturalWidth;
  const mh = media instanceof HTMLVideoElement ? media.videoHeight : media.naturalHeight;
  if (!mw || !mh) return;
  const scale = Math.max(width / mw, height / mh);
  const dw = mw * scale;
  const dh = mh * scale;
  ctx.drawImage(media, (width - dw) * 0.5, (height - dh) * 0.5, dw, dh);
}

/**
 * Replaces the video background behind the segmented subject matte and adds
 * automatic colored edge Light Wrap so the actor sits naturally in the new scene.
 */
export function renderBackgroundReplacement(
  state: PostProcessorState,
  targetCtx: CanvasRenderingContext2D,
  featheredMatte: HTMLCanvasElement,
  settings: BackgroundChangerSettings,
  backgroundMedia: HTMLImageElement | HTMLVideoElement | null | undefined,
  width: number,
  height: number,
  videoTime: number,
): void {
  if (!settings.enabled || !state.bgCtx || !state.subjectCtx || !state.wrapCtx) return;
  ensureSize(state.bgCanvas, width, height);
  ensureSize(state.subjectCanvas, width, height);
  ensureSize(state.wrapCanvas, width, height);

  // 1. Copy clean foreground actor cut out using feathered subject matte
  const sctx = state.subjectCtx;
  sctx.save();
  sctx.setTransform(1, 0, 0, 1, 0, 0);
  sctx.clearRect(0, 0, width, height);
  sctx.drawImage(targetCtx.canvas, 0, 0, width, height);
  sctx.globalCompositeOperation = 'destination-in';
  if (settings.edgeFeather > 0) {
    sctx.filter = `blur(${Math.min(12, settings.edgeFeather)}px)`;
  }
  sctx.drawImage(featheredMatte, 0, 0, width, height);
  sctx.filter = 'none';
  sctx.restore();

  // 2. Render replacement background (custom image/video or procedural virtual scene)
  const bctx = state.bgCtx;
  bctx.save();
  bctx.setTransform(1, 0, 0, 1, 0, 0);
  bctx.clearRect(0, 0, width, height);
  if (settings.backgroundBlur > 0) {
    bctx.filter = `blur(${Math.min(24, settings.backgroundBlur)}px)`;
  }
  if (settings.mode === 'media' && backgroundMedia) {
    drawCoverMedia(bctx, backgroundMedia, width, height);
  } else {
    drawVirtualScene(bctx, settings.virtualScene, width, height, videoTime);
  }
  bctx.filter = 'none';
  bctx.restore();

  // 3. Draw background then foreground actor
  targetCtx.save();
  targetCtx.setTransform(1, 0, 0, 1, 0, 0);
  targetCtx.clearRect(0, 0, width, height);
  targetCtx.drawImage(state.bgCanvas, 0, 0);
  targetCtx.drawImage(state.subjectCanvas, 0, 0);

  // 4. Automatic Light Wrap around subject silhouette edges
  if (settings.lightWrapStrength > 0.02) {
    const wctx = state.wrapCtx;
    wctx.save();
    wctx.setTransform(1, 0, 0, 1, 0, 0);
    wctx.clearRect(0, 0, width, height);
    wctx.filter = 'blur(18px)';
    wctx.drawImage(state.bgCanvas, 0, 0);
    wctx.filter = 'none';
    wctx.globalCompositeOperation = 'destination-in';
    wctx.drawImage(featheredMatte, 0, 0, width, height);
    // Keep mainly outer edge wrap
    wctx.globalCompositeOperation = 'destination-out';
    wctx.filter = 'blur(10px)';
    wctx.globalAlpha = 0.72;
    wctx.drawImage(featheredMatte, 0, 0, width, height);
    wctx.filter = 'none';
    wctx.globalAlpha = 1;
    wctx.restore();

    targetCtx.globalCompositeOperation = 'screen';
    targetCtx.globalAlpha = Math.min(0.85, settings.lightWrapStrength * 0.78);
    targetCtx.drawImage(state.wrapCanvas, 0, 0);
  }
  targetCtx.restore();
}

/**
 * Lightweight high-FPS post-processing quality enhancer:
 * adaptive unsharp mask sharpening, gentle noise reduction, cinematic contrast,
 * automatic split-tone color grading, and pre-baked tileable film grain.
 */
export function applyQualityEnhancer(
  state: PostProcessorState,
  targetCtx: CanvasRenderingContext2D,
  settings: QualityEnhancerSettings,
  width: number,
  height: number,
  videoTime: number,
): void {
  if (!settings.enabled || !state.workCtx) return;
  const bufScale = Math.min(1, 960 / Math.max(1, width));
  const bw = Math.max(2, Math.round(width * bufScale));
  const bh = Math.max(2, Math.round(height * bufScale));
  ensureSize(state.workCanvas, bw, bh);
  const wctx = state.workCtx;

  const hasFilter = settings.contrast > 0.01 || settings.autoGrade || settings.denoise > 0.01;
  if (hasFilter) {
    wctx.save();
    wctx.setTransform(1, 0, 0, 1, 0, 0);
    wctx.clearRect(0, 0, bw, bh);
    const contrast = (1 + settings.contrast * 0.24).toFixed(3);
    const saturate = (settings.autoGrade ? 1.12 : 1).toFixed(3);
    const brightness = (1 + settings.contrast * 0.03).toFixed(3);
    wctx.filter = `contrast(${contrast}) saturate(${saturate}) brightness(${brightness})`;
    wctx.drawImage(targetCtx.canvas, 0, 0, bw, bh);
    wctx.filter = 'none';
    wctx.restore();

    targetCtx.save();
    targetCtx.setTransform(1, 0, 0, 1, 0, 0);
    targetCtx.drawImage(state.workCanvas, 0, 0, width, height);

    // Subtle denoise smoothing pass on flat areas
    if (settings.denoise > 0.02) {
      targetCtx.globalAlpha = Math.min(0.24, settings.denoise * 0.22);
      targetCtx.filter = `blur(${(0.5 + settings.denoise * 1.1).toFixed(2)}px)`;
      targetCtx.drawImage(state.workCanvas, 0, 0, width, height);
      targetCtx.filter = 'none';
      targetCtx.globalAlpha = 1;
    }
    targetCtx.restore();
  }

  // Adaptive unsharp-mask style detail boost via downscaled difference pass
  if (settings.sharpen > 0.02) {
    wctx.save();
    wctx.setTransform(1, 0, 0, 1, 0, 0);
    wctx.clearRect(0, 0, bw, bh);
    wctx.drawImage(targetCtx.canvas, 0, 0, bw, bh);
    wctx.globalCompositeOperation = 'difference';
    wctx.filter = 'blur(1.2px)';
    wctx.drawImage(targetCtx.canvas, 0, 0, bw, bh);
    wctx.filter = 'none';
    wctx.restore();

    targetCtx.save();
    targetCtx.setTransform(1, 0, 0, 1, 0, 0);
    targetCtx.globalCompositeOperation = 'lighter';
    targetCtx.globalAlpha = Math.min(0.52, settings.sharpen * 0.48);
    targetCtx.drawImage(state.workCanvas, 0, 0, width, height);
    targetCtx.restore();
  }

  // Auto cinema split-tone grading (cool deep shadows, warm skin highlights)
  if (settings.autoGrade) {
    targetCtx.save();
    targetCtx.setTransform(1, 0, 0, 1, 0, 0);
    targetCtx.globalCompositeOperation = 'soft-light';
    targetCtx.globalAlpha = 0.2;
    const grade = targetCtx.createLinearGradient(0, 0, width, height);
    grade.addColorStop(0, '#0f3d5e');
    grade.addColorStop(0.5, '#7c6a5a');
    grade.addColorStop(1, '#f59e0b');
    targetCtx.fillStyle = grade;
    targetCtx.fillRect(0, 0, width, height);
    targetCtx.restore();
  }

  // Pre-baked tileable film grain (offset randomly by frameTime for authentic flicker)
  if (settings.filmGrain > 0.01 && state.grainPattern) {
    const ox = Math.floor((Math.sin(videoTime * 59.3) * 0.5 + 0.5) * 160);
    const oy = Math.floor((Math.cos(videoTime * 73.1) * 0.5 + 0.5) * 160);
    targetCtx.save();
    targetCtx.setTransform(1, 0, 0, 1, 0, 0);
    targetCtx.globalCompositeOperation = 'overlay';
    targetCtx.globalAlpha = Math.min(0.28, settings.filmGrain * 0.24);
    targetCtx.translate(-ox, -oy);
    targetCtx.fillStyle = state.grainPattern;
    targetCtx.fillRect(ox, oy, width, height);
    targetCtx.restore();
  }
}
