import { playExplosion, playGunshot, playTelekinesis, playTeleport } from './sound';

export type VfxId =
  | 'muzzle'
  | 'teleport'
  | 'impact'
  | 'explosion'
  | 'aura'
  | 'telekinesis'
  | 'blood';

export interface VfxDef {
  id: VfxId;
  label: string;
  hint: string;
  /** Duración en segundos; Infinity = continuo tras activarse. */
  duration: number;
}

export const VFX_EFFECTS: VfxDef[] = [
  { id: 'muzzle', label: 'Fogonazo de Disparo', hint: 'Destello, casquillos y luz cálida · 0.15 s', duration: 0.15 },
  { id: 'teleport', label: 'Teletransportación Sci-Fi', hint: 'Vórtice, rayos y onda expansiva · 1 s', duration: 1 },
  { id: 'impact', label: 'Impacto Cinemático', hint: 'Partículas, humo y golpe de zoom · 0.6 s', duration: 0.6 },
  { id: 'explosion', label: 'Explosión de Fuego y Humo', hint: 'Bola de fuego, chispas y sacudida · 1.2 s', duration: 1.2 },
  { id: 'aura', label: 'Aura de Energía / Poder', hint: 'Rayos y llamas continuos en el punto', duration: Infinity },
  { id: 'telekinesis', label: 'Telequinesis: Atracción', hint: 'Selecciona el objeto y después su destino · 1.8 s', duration: 1.8 },
  { id: 'blood', label: 'Sangre Cinemática', hint: 'Salpicadura de 40 partículas con manchas persistentes', duration: 1.1 },
];

export interface VfxTelekinesisSource {
  x: number;
  y: number;
  radius: number;
  time: number;
  sprite: HTMLCanvasElement;
}

export interface VfxTelekinesis {
  targetX: number;
  targetY: number;
  radius: number;
  sprite: HTMLCanvasElement;
}

export interface VfxMark {
  id: number;
  vfx: VfxId;
  /** Coordenadas en píxeles del canvas. */
  x: number;
  y: number;
  /** Segundo del video donde se activa. */
  time: number;
  /** Datos del objeto recortado para el efecto de telequinesis. */
  telekinesis?: VfxTelekinesis;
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
  }
}

/** Plays the synthesized sound associated with a VFX mark, when one is defined. */
export function playVfxSound(id: VfxId): void {
  switch (id) {
    case 'muzzle':
      playGunshot();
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
    case 'impact':
    case 'aura':
    case 'blood':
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

function drawMuzzle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  e: number,
  w: number,
  h: number,
): void {
  const fade = 1 - e / 0.15;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.translate(x, y);
  // Lenguas de fuego del fogonazo
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3 + e * 4;
    const len = 26 + rnd(i * 7) * 32;
    const wdt = 7 + 10 * fade;
    const g = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
    g.addColorStop(0, `rgba(255,250,220,${0.95 * fade})`);
    g.addColorStop(0.5, `rgba(255,180,60,${0.8 * fade})`);
    g.addColorStop(1, 'rgba(255,90,20,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * len - Math.sin(a) * wdt, Math.sin(a) * len + Math.cos(a) * wdt);
    ctx.lineTo(Math.cos(a) * len + Math.sin(a) * wdt, Math.sin(a) * len - Math.cos(a) * wdt);
    ctx.closePath();
    ctx.fill();
  }
  // Núcleo incandescente
  const cr = 30 + 26 * fade;
  const core = ctx.createRadialGradient(0, 0, 0, 0, 0, cr);
  core.addColorStop(0, `rgba(255,255,240,${fade})`);
  core.addColorStop(0.4, `rgba(255,200,80,${0.8 * fade})`);
  core.addColorStop(1, 'rgba(255,120,30,0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, cr, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2 casquillos dorados girando con gravedad
  for (let i = 0; i < 2; i++) {
    const dir = i === 0 ? 1 : -1;
    const vx = dir * (90 + rnd(i * 13) * 50);
    const vy = -230 - rnd(i * 29) * 60;
    const cx = x + vx * e;
    const cy = y + vy * e + 0.5 * 1900 * e * e;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(dir * e * 16);
    ctx.fillStyle = `rgba(224,179,80,${fade})`;
    ctx.fillRect(-3, -5, 6, 10);
    ctx.fillStyle = `rgba(255,230,150,${0.7 * fade})`;
    ctx.fillRect(-3, -5, 6, 3);
    ctx.restore();
  }

  // Resplandor cálido sobre todo el cuadro (luz del fuego en el rostro)
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const glow = ctx.createRadialGradient(x, y, 0, x, y, Math.max(w, h) * 0.95);
  glow.addColorStop(0, `rgba(255,170,60,${0.5 * fade})`);
  glow.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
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

/* ---------- API del motor ---------- */

export interface VfxFrame {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  marks: VfxMark[];
  videoTime: number;
  pendingTelekinesis?: VfxTelekinesisSource | null;
}

/** Dibuja todas las marcas VFX activas para el segundo actual del video. */
export function drawVfxMarks(frame: VfxFrame): void {
  const { ctx, width, height, marks, videoTime, pendingTelekinesis } = frame;
  for (const m of marks) {
    const e = videoTime - m.time;
    if (e < 0) continue;
    switch (m.vfx) {
      case 'muzzle':
        if (e <= 0.15) drawMuzzle(ctx, m.x, m.y, e, width, height);
        break;
      case 'teleport':
        if (e <= 1) drawTeleport(ctx, m.x, m.y, e, width, height);
        break;
      case 'impact':
        if (e <= 0.6) drawImpact(ctx, m.x, m.y, e, width, height);
        break;
      case 'explosion':
        if (e <= 1.2) drawExplosion(ctx, m.x, m.y, e, width, height);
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
    }
  }

  if (pendingTelekinesis && videoTime >= pendingTelekinesis.time) {
    fillTelekinesisHole(ctx, pendingTelekinesis.x, pendingTelekinesis.y, pendingTelekinesis.radius);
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
    if (m.vfx === 'muzzle' && e < 0.15) {
      const amp = 6 * (1 - e / 0.15);
      shakeX += Math.sin(e * 220) * amp;
      shakeY += Math.cos(e * 190) * amp;
    } else if (m.vfx === 'explosion' && e < 0.55) {
      const amp = 12 * (1 - e / 0.55);
      shakeX += Math.sin(e * 160) * amp;
      shakeY += Math.cos(e * 140) * amp;
    } else if (m.vfx === 'impact' && e < 0.15) {
      zoom *= 1 + 0.09 * (1 - e / 0.15);
    }
  }
  return { shakeX, shakeY, zoom };
}
