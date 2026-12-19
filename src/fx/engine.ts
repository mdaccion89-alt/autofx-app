import type { FilterId, OverlayId } from './definitions';

export interface FxFrame {
  ctx: CanvasRenderingContext2D;
  video: HTMLVideoElement;
  width: number;
  height: number;
  /** Segundos desde que arrancó el render (performance.now()/1000). */
  time: number;
  shakeIntensity: number;
}

type OverlayRender = (frame: FxFrame) => void;

/* ---------- Filtros (dibujo el frame con ctx.filter) ---------- */

const FILTER_CSS: Record<Exclude<FilterId, 'none'>, string> = {
  cinematic: 'contrast(1.25) saturate(0.85) brightness(0.92) hue-rotate(-8deg)',
  tealOrange: 'contrast(1.18) saturate(1.18) brightness(0.98) sepia(0.12)',
  matrixGreen: 'contrast(1.22) saturate(1.3) brightness(0.88) hue-rotate(82deg)',
  neonNoir: 'contrast(1.32) saturate(1.28) brightness(0.86) hue-rotate(265deg)',
  madMaxDesert: 'contrast(1.3) saturate(1.2) sepia(0.32) hue-rotate(-8deg) brightness(1.02)',
  horrorCold: 'contrast(1.18) saturate(0.48) brightness(0.91) hue-rotate(188deg)',
  vintage35: 'contrast(0.96) saturate(0.82) sepia(0.28) brightness(1.03)',
  cyberpunk: 'saturate(2.1) contrast(1.2) hue-rotate(285deg) brightness(1.05)',
  noir: 'grayscale(1) contrast(1.65) brightness(0.95)',
  kodak2383: 'contrast(1.14) saturate(1.05) sepia(0.15) brightness(0.98)',
  bleachBypass: 'contrast(1.38) saturate(0.42) brightness(0.92)',
  goldenHour: 'contrast(1.08) saturate(1.2) sepia(0.22) brightness(1.07)',
  arcticThriller: 'contrast(1.18) saturate(0.84) brightness(0.96) hue-rotate(178deg)',
  vhs: 'saturate(1.4) contrast(1.1) sepia(0.25) hue-rotate(300deg) blur(0.4px)',
};

interface GradeWash {
  color: string;
  blend: GlobalCompositeOperation;
  region: 'full' | 'shadows' | 'highlights';
}

const GRADE_WASHES: Partial<Record<FilterId, GradeWash[]>> = {
  tealOrange: [
    { color: 'rgba(0, 83, 91, 0.24)', blend: 'multiply', region: 'shadows' },
    { color: 'rgba(255, 142, 66, 0.17)', blend: 'soft-light', region: 'highlights' },
  ],
  matrixGreen: [
    { color: 'rgba(0, 63, 21, 0.28)', blend: 'multiply', region: 'full' },
    { color: 'rgba(34, 255, 89, 0.12)', blend: 'screen', region: 'highlights' },
  ],
  neonNoir: [
    { color: 'rgba(7, 17, 49, 0.3)', blend: 'multiply', region: 'shadows' },
    { color: 'rgba(196, 40, 137, 0.18)', blend: 'screen', region: 'highlights' },
  ],
  madMaxDesert: [
    { color: 'rgba(115, 47, 11, 0.2)', blend: 'multiply', region: 'shadows' },
    { color: 'rgba(255, 173, 61, 0.2)', blend: 'soft-light', region: 'highlights' },
  ],
  horrorCold: [
    { color: 'rgba(16, 45, 78, 0.3)', blend: 'multiply', region: 'full' },
    { color: 'rgba(147, 194, 220, 0.09)', blend: 'screen', region: 'highlights' },
  ],
  vintage35: [
    { color: 'rgba(125, 72, 33, 0.18)', blend: 'soft-light', region: 'full' },
    { color: 'rgba(255, 215, 155, 0.1)', blend: 'screen', region: 'highlights' },
  ],
  cyberpunk: [
    { color: 'rgba(33, 26, 85, 0.18)', blend: 'multiply', region: 'shadows' },
    { color: 'rgba(255, 30, 155, 0.12)', blend: 'screen', region: 'highlights' },
  ],
  kodak2383: [
    { color: 'rgba(91, 54, 22, 0.16)', blend: 'multiply', region: 'shadows' },
    { color: 'rgba(255, 198, 126, 0.18)', blend: 'soft-light', region: 'highlights' },
  ],
  bleachBypass: [
    { color: 'rgba(13, 21, 31, 0.23)', blend: 'multiply', region: 'shadows' },
    { color: 'rgba(219, 230, 236, 0.13)', blend: 'soft-light', region: 'highlights' },
  ],
  goldenHour: [
    { color: 'rgba(137, 62, 18, 0.13)', blend: 'multiply', region: 'shadows' },
    { color: 'rgba(255, 177, 61, 0.26)', blend: 'screen', region: 'highlights' },
  ],
  arcticThriller: [
    { color: 'rgba(18, 57, 91, 0.24)', blend: 'multiply', region: 'shadows' },
    { color: 'rgba(128, 218, 243, 0.14)', blend: 'screen', region: 'highlights' },
  ],
};

function applyGradeWash(ctx: CanvasRenderingContext2D, width: number, height: number, filter: FilterId): void {
  const washes = GRADE_WASHES[filter];
  if (!washes) return;
  for (const wash of washes) {
    ctx.save();
    ctx.globalCompositeOperation = wash.blend;
    if (wash.region === 'full') {
      ctx.fillStyle = wash.color;
    } else {
      const [red = '0', green = '0', blue = '0', opacityText = '0'] = wash.color.slice(5, -1).split(',').map((channel) => channel.trim());
      const opacity = Number(opacityText) || 0;
      const colorAt = (factor: number) => `rgba(${red}, ${green}, ${blue}, ${opacity * factor})`;
      const gradient = ctx.createLinearGradient(0, 0, 0, height);
      if (wash.region === 'shadows') {
        gradient.addColorStop(0, colorAt(0));
        gradient.addColorStop(0.44, colorAt(0.22));
        gradient.addColorStop(1, wash.color);
      } else {
        gradient.addColorStop(0, wash.color);
        gradient.addColorStop(0.58, colorAt(0.24));
        gradient.addColorStop(1, colorAt(0));
      }
      ctx.fillStyle = gradient;
    }
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}

export function applyFilter(frame: FxFrame, filter: FilterId): void {
  const { ctx, video, width, height } = frame;
  ctx.save();
  if (filter !== 'none') {
    ctx.filter = FILTER_CSS[filter];
  }
  const sourceWidth = video.videoWidth || width;
  const sourceHeight = video.videoHeight || height;
  const sourceRatio = sourceWidth / sourceHeight;
  const canvasRatio = width / height;
  let sx = 0;
  let sy = 0;
  let sw = sourceWidth;
  let sh = sourceHeight;
  if (sourceRatio > canvasRatio) {
    sw = sourceHeight * canvasRatio;
    sx = (sourceWidth - sw) / 2;
  } else if (sourceRatio < canvasRatio) {
    sh = sourceWidth / canvasRatio;
    sy = (sourceHeight - sh) / 2;
  }
  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, width, height);
  ctx.restore();

  applyGradeWash(ctx, width, height, filter);

  if (filter === 'vhs') drawVhsOverlay(frame);
  if (filter === 'cinematic') drawCinematicBars(frame);
}

function drawVhsOverlay({ ctx, width, height, time }: FxFrame): void {
  ctx.save();
  // Línea de barrido
  const scanY = ((time * 140) % (height + 120)) - 60;
  const grad = ctx.createLinearGradient(0, scanY - 40, 0, scanY + 40);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.08)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, scanY - 40, width, 80);

  // Líneas de escaneo horizontales
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let y = 0; y < height; y += 4) {
    ctx.fillRect(0, y, width, 1);
  }

  // Tinte de borrado cromático
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = 'rgba(255,0,120,0.05)';
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

function drawCinematicBars({ ctx, width, height }: FxFrame): void {
  const bar = Math.round(height * 0.11);
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, bar);
  ctx.fillRect(0, height - bar, width, bar);
}

/* ---------- Overlays animados ---------- */

interface Particle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  hue: number;
  phase: number;
  speed: number;
}

interface MatrixColumn {
  x: number;
  y: number;
  speed: number;
  glyphs: string[];
}

const MATRIX_CHARS = 'アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789AUTOFX'.split('');

class SparklesLayer {
  private particles: Particle[] = [];

  constructor(
    private width: number,
    private height: number,
  ) {}

  resize(w: number, h: number): void {
    this.width = w;
    this.height = h;
  }

  draw(frame: FxFrame): void {
    // Keep a fixed upper bound even on 4K timelines; the array is a reusable pool.
    const target = Math.min(96, Math.round((this.width * this.height) / 26000));
    while (this.particles.length < target) {
      this.particles.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        r: 1 + Math.random() * 3.2,
        vx: (Math.random() - 0.5) * 22,
        vy: -8 - Math.random() * 26,
        hue: Math.random() > 0.5 ? 275 : 217,
        phase: Math.random() * Math.PI * 2,
        speed: 1.5 + Math.random() * 2.5,
      });
    }
    if (this.particles.length > target) this.particles.length = target;

    const { ctx, time } = frame;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.particles) {
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(time * p.speed + p.phase));
      p.x += (p.vx * 1) / 60;
      p.y += (p.vy * 1) / 60;
      if (p.y < -12) {
        p.y = this.height + 8;
        p.x = Math.random() * this.width;
      }
      if (p.x < -12) p.x = this.width + 8;
      if (p.x > this.width + 12) p.x = -8;

      const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
      glow.addColorStop(0, `hsla(${p.hue}, 100%, 75%, ${0.9 * twinkle})`);
      glow.addColorStop(1, `hsla(${p.hue}, 100%, 60%, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

class MatrixLayer {
  private columns: MatrixColumn[] = [];
  private fontSize = 16;

  constructor(
    private width: number,
    private height: number,
  ) {}

  resize(w: number, h: number): void {
    this.width = w;
    this.height = h;
  }

  private buildColumns(): void {
    const cols = Math.max(1, Math.floor(this.width / (this.fontSize * 0.85)));
    this.columns = Array.from({ length: cols }, (_, i) => ({
      x: i * this.fontSize * 0.85,
      y: Math.random() * this.height,
      speed: 120 + Math.random() * 260,
      glyphs: Array.from(
        { length: 18 },
        () => MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)],
      ),
    }));
  }

  draw(frame: FxFrame): void {
    const { ctx } = frame;
    if (this.columns.length === 0) this.buildColumns();

    ctx.save();
    ctx.font = `${this.fontSize}px monospace`;
    for (const col of this.columns) {
      for (let i = 0; i < col.glyphs.length; i++) {
        const y = col.y - i * this.fontSize;
        if (y < -this.fontSize || y > this.height + this.fontSize) continue;
        const t = 1 - i / col.glyphs.length;
        if (i === 0) {
          ctx.fillStyle = 'rgba(220, 255, 240, 0.95)';
        } else {
          ctx.fillStyle = `rgba(34, 220, 130, ${t * 0.8})`;
        }
        ctx.fillText(col.glyphs[i], col.x, y);
      }
      col.y += (col.speed * 1) / 60;
      if (col.y - col.glyphs.length * this.fontSize > this.height) {
        col.y = -Math.random() * this.height * 0.5;
        col.speed = 120 + Math.random() * 260;
        col.glyphs = col.glyphs.map(
          () => MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)],
        );
      }
    }
    ctx.restore();
  }
}

/** Dibuja el overlay activo sobre el frame ya filtrado. */
export function drawOverlay(
  frame: FxFrame,
  overlay: OverlayId,
  layers: { sparkles: SparklesLayer; matrix: MatrixLayer },
): void {
  if (overlay === 'sparkles') layers.sparkles.draw(frame);
  if (overlay === 'matrix') layers.matrix.draw(frame);
}

/** Calcula transformación de cámara (shake / zoom). Devuelve el estado a aplicar. */
export interface CameraTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export function computeCameraTransform(
  overlay: OverlayId,
  time: number,
  shakeIntensity: number,
): CameraTransform {
  if (overlay === 'shake') {
    const amp = shakeIntensity;
    const offsetX = Math.sin(time * 23.7) * amp + Math.sin(time * 41.3) * amp * 0.5;
    const offsetY = Math.cos(time * 19.1) * amp + Math.sin(time * 33.7) * amp * 0.5;
    return { scale: 1 + amp / 60, offsetX, offsetY };
  }
  if (overlay === 'zoom') {
    const breathe = 1 + 0.06 * (0.5 + 0.5 * Math.sin(time * 1.4));
    const sway = Math.sin(time * 0.7) * 6;
    return { scale: breathe, offsetX: sway, offsetY: 0 };
  }
  return { scale: 1, offsetX: 0, offsetY: 0 };
}

export function createFxLayers(width: number, height: number) {
  return {
    sparkles: new SparklesLayer(width, height),
    matrix: new MatrixLayer(width, height),
  };
}

export function resizeFxLayers(
  layers: ReturnType<typeof createFxLayers>,
  width: number,
  height: number,
): void {
  layers.sparkles.resize(width, height);
  layers.matrix.resize(width, height);
}
