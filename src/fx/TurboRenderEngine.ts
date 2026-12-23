/**
 * TurboRenderEngine
 * -----------------
 * Isolated, optional ultra-high-performance GPU rendering & hardware video encoding module
 * for autofx-app.
 *
 * Key guarantees:
 * 1. WebGL 2 GLSL ES 3.00 shader pipeline for real-time color grading, sharpen, vignette,
 *    and cinema blend modes (`normal`, `screen`, `multiply`, `add`) at 60 FPS.
 * 2. Preview resolution scaling (`full` = 1.0, `half` = 0.5, `quarter` = 0.25) strictly
 *    during editing while guaranteeing 100% full resolution on export.
 * 3. WebCodecs (`VideoEncoder` with `hardwareAcceleration: 'prefer-hardware'`) helpers with
 *    guaranteed `frame.close()` cleanup and queue backpressure to prevent RAM leaks on 4K/5GB files.
 * 4. Full `try/catch` protection with automatic fallback to standard Canvas 2D whenever
 *    WebGL 2 or WebCodecs is unavailable or the GPU context is lost.
 */

export type PreviewQuality = 'full' | 'half' | 'quarter';
export type GpuBlendMode = 'normal' | 'screen' | 'multiply' | 'add';

export interface GpuColorGrade {
  /** -0.5 .. 0.5 (0 = neutral) */
  brightness: number;
  /** 0.5 .. 1.8 (1 = neutral) */
  contrast: number;
  /** 0 .. 2.0 (1 = neutral) */
  saturation: number;
  /** -1 .. 1 (warm/cool balance, 0 = neutral) */
  temperature: number;
  /** -1 .. 1 (green/magenta tint, 0 = neutral) */
  tint: number;
  /** 0 .. 1 (0 = off) */
  sharpen: number;
  /** 0 .. 1 (0 = off) */
  vignette: number;
}

export interface TurboRenderConfig {
  enabled: boolean;
  previewQuality: PreviewQuality;
  preferHardwareEncoder: boolean;
  blendMode: GpuBlendMode;
  blendOpacity: number;
  colorGrade: GpuColorGrade;
}

export interface TurboRenderCapabilities {
  webgl2: boolean;
  webcodecs: boolean;
  hardwareEncode: boolean;
  gpuRenderer: string;
}

export const DEFAULT_GPU_COLOR_GRADE: GpuColorGrade = {
  brightness: 0,
  contrast: 1,
  saturation: 1,
  temperature: 0,
  tint: 0,
  sharpen: 0,
  vignette: 0,
};

export const DEFAULT_TURBO_RENDER_CONFIG: TurboRenderConfig = {
  enabled: true,
  previewQuality: 'full',
  preferHardwareEncoder: true,
  blendMode: 'normal',
  blendOpacity: 1,
  colorGrade: { ...DEFAULT_GPU_COLOR_GRADE },
};

const STORAGE_KEY = 'autofx-turbo-render-config';

export function getPreviewQualityScale(quality: PreviewQuality, isExporting: boolean): number {
  if (isExporting) return 1.0;
  if (quality === 'quarter') return 0.25;
  if (quality === 'half') return 0.5;
  return 1.0;
}

export function hasActiveGpuAdjustments(config: TurboRenderConfig): boolean {
  const g = config.colorGrade;
  return (
    Math.abs(g.brightness) > 0.005 ||
    Math.abs(g.contrast - 1) > 0.005 ||
    Math.abs(g.saturation - 1) > 0.005 ||
    Math.abs(g.temperature) > 0.005 ||
    Math.abs(g.tint) > 0.005 ||
    g.sharpen > 0.005 ||
    g.vignette > 0.005 ||
    config.blendMode !== 'normal'
  );
}

export function normalizeTurboRenderConfig(partial?: Partial<TurboRenderConfig> | null): TurboRenderConfig {
  if (!partial) return { ...DEFAULT_TURBO_RENDER_CONFIG, colorGrade: { ...DEFAULT_GPU_COLOR_GRADE } };
  const quality: PreviewQuality =
    partial.previewQuality === 'quarter' || partial.previewQuality === 'half' || partial.previewQuality === 'full'
      ? partial.previewQuality
      : 'full';
  const blendMode: GpuBlendMode =
    partial.blendMode === 'screen' || partial.blendMode === 'multiply' || partial.blendMode === 'add' || partial.blendMode === 'normal'
      ? partial.blendMode
      : 'normal';
  const g = partial.colorGrade ?? DEFAULT_GPU_COLOR_GRADE;
  return {
    enabled: partial.enabled ?? true,
    previewQuality: quality,
    preferHardwareEncoder: partial.preferHardwareEncoder ?? true,
    blendMode,
    blendOpacity: Math.max(0, Math.min(1, Number(partial.blendOpacity ?? 1) || 0)),
    colorGrade: {
      brightness: Math.max(-0.5, Math.min(0.5, Number(g.brightness ?? 0) || 0)),
      contrast: Math.max(0.5, Math.min(1.8, Number(g.contrast ?? 1) || 1)),
      saturation: Math.max(0, Math.min(2, Number(g.saturation ?? 1) || 0)),
      temperature: Math.max(-1, Math.min(1, Number(g.temperature ?? 0) || 0)),
      tint: Math.max(-1, Math.min(1, Number(g.tint ?? 0) || 0)),
      sharpen: Math.max(0, Math.min(1, Number(g.sharpen ?? 0) || 0)),
      vignette: Math.max(0, Math.min(1, Number(g.vignette ?? 0) || 0)),
    },
  };
}

export function loadSavedTurboRenderConfig(): TurboRenderConfig {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_TURBO_RENDER_CONFIG, colorGrade: { ...DEFAULT_GPU_COLOR_GRADE } };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return normalizeTurboRenderConfig(JSON.parse(raw) as Partial<TurboRenderConfig>);
    const legacyQ = window.localStorage.getItem('autofx-preview-quality');
    return normalizeTurboRenderConfig({
      previewQuality: legacyQ === 'quarter' ? 'quarter' : legacyQ === 'half' ? 'half' : 'full',
    });
  } catch {
    return { ...DEFAULT_TURBO_RENDER_CONFIG, colorGrade: { ...DEFAULT_GPU_COLOR_GRADE } };
  }
}

export function saveTurboRenderConfig(config: TurboRenderConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    window.localStorage.setItem('autofx-preview-quality', config.previewQuality);
  } catch {
    // Ignore storage quota errors
  }
}

const VERTEX_SHADER_SRC = `#version 300 es
precision highp float;
in vec2 aPos;
in vec2 aUv;
out vec2 vUv;
void main() {
  vUv = aUv;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER_SRC = `#version 300 es
precision mediump float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uBaseTex;
uniform sampler2D uOverlayTex;
uniform int uHasOverlay;
uniform int uBlendMode; // 0=normal, 1=screen, 2=multiply, 3=add
uniform float uBlendOpacity;
uniform vec2 uTexelSize;

uniform float uBrightness;
uniform float uContrast;
uniform float uSaturation;
uniform float uTemperature;
uniform float uTint;
uniform float uSharpen;
uniform float uVignette;

vec3 applyBlend(vec3 base, vec3 top, int mode) {
  if (mode == 1) {
    // Screen blend (ideal for muzzle flashes, fire, smoke, flares)
    return 1.0 - (1.0 - base) * (1.0 - top);
  }
  if (mode == 2) {
    // Multiply blend (shadows, dirt, film grain)
    return base * top;
  }
  if (mode == 3) {
    // Linear Dodge / Add blend (intense sparks, lasers, energy)
    return clamp(base + top, 0.0, 1.0);
  }
  return top;
}

void main() {
  vec4 baseSample = texture(uBaseTex, vUv);
  vec3 color = baseSample.rgb;

  // Fast 5-tap GPU unsharp mask (zero CPU cost)
  if (uSharpen > 0.005) {
    vec3 n = texture(uBaseTex, vUv + vec2(0.0, -uTexelSize.y)).rgb;
    vec3 s = texture(uBaseTex, vUv + vec2(0.0,  uTexelSize.y)).rgb;
    vec3 e = texture(uBaseTex, vUv + vec2( uTexelSize.x, 0.0)).rgb;
    vec3 w = texture(uBaseTex, vUv + vec2(-uTexelSize.x, 0.0)).rgb;
    vec3 blur = (n + s + e + w) * 0.25;
    color = clamp(color + (color - blur) * (uSharpen * 1.4), 0.0, 1.0);
  }

  // Optional GPU overlay composite (Screen / Multiply / Add / Normal)
  if (uHasOverlay == 1 && uBlendOpacity > 0.001) {
    vec4 ov = texture(uOverlayTex, vUv);
    vec3 blended = applyBlend(color, ov.rgb, uBlendMode);
    color = mix(color, blended, clamp(ov.a * uBlendOpacity, 0.0, 1.0));
  }

  // Brightness & contrast
  color += uBrightness;
  color = (color - 0.5) * uContrast + 0.5;

  // White balance temperature & tint
  color.r += uTemperature * 0.14 + uTint * 0.06;
  color.g -= uTint * 0.08;
  color.b -= uTemperature * 0.14 - uTint * 0.06;

  // Saturation (Rec.709 luma)
  float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
  color = mix(vec3(luma), color, uSaturation);

  // Subtle cinema vignette
  if (uVignette > 0.005) {
    vec2 centered = vUv - 0.5;
    float dist = length(centered) * 1.4142;
    float vig = 1.0 - smoothstep(0.45, 1.15, dist) * uVignette * 0.72;
    color *= vig;
  }

  fragColor = vec4(clamp(color, 0.0, 1.0), baseSample.a);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  try {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  } catch {
    return null;
  }
}

function blendModeToUniform(mode: GpuBlendMode): number {
  switch (mode) {
    case 'screen': return 1;
    case 'multiply': return 2;
    case 'add': return 3;
    default: return 0;
  }
}

export class TurboRenderEngine {
  private glCanvas: HTMLCanvasElement | null = null;
  private gl: WebGL2RenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private vbo: WebGLBuffer | null = null;
  private baseTex: WebGLTexture | null = null;
  private overlayTex: WebGLTexture | null = null;
  private contextLost = false;
  private gpuRenderer = 'CPU / Canvas 2D';
  private hardwareEncodeSupported = false;
  private webgl2Ready = false;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};

  private onContextLost = (e: Event) => {
    try {
      e.preventDefault();
    } catch {
      // ignore
    }
    this.contextLost = true;
    this.webgl2Ready = false;
  };

  private onContextRestored = () => {
    this.contextLost = false;
    this.initWebGL2();
  };

  constructor() {
    this.initWebGL2();
    void this.probeHardwareEncoder();
  }

  private initWebGL2(): void {
    if (typeof document === 'undefined') return;
    try {
      const canvas = this.glCanvas ?? document.createElement('canvas');
      if (!this.glCanvas) {
        canvas.addEventListener('webglcontextlost', this.onContextLost, false);
        canvas.addEventListener('webglcontextrestored', this.onContextRestored, false);
        this.glCanvas = canvas;
      }

      const gl = canvas.getContext('webgl2', {
        alpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        premultipliedAlpha: false,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
      if (!gl) {
        this.webgl2Ready = false;
        this.gpuRenderer = 'Canvas 2D (Fallback)';
        return;
      }

      // Query friendly GPU name if permitted
      try {
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        if (dbg) {
          const raw = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) ?? '').trim();
          if (raw) this.gpuRenderer = raw;
        } else {
          this.gpuRenderer = 'WebGL 2 GPU';
        }
      } catch {
        this.gpuRenderer = 'WebGL 2 GPU';
      }

      const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
      if (!vs || !fs) {
        if (vs) gl.deleteShader(vs);
        if (fs) gl.deleteShader(fs);
        this.webgl2Ready = false;
        return;
      }

      const program = gl.createProgram();
      if (!program) {
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        this.webgl2Ready = false;
        return;
      }
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);

      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.deleteProgram(program);
        this.webgl2Ready = false;
        return;
      }

      // Full-screen quad (x, y, u, v)
      const quad = new Float32Array([
        -1, -1, 0, 0,
         1, -1, 1, 0,
        -1,  1, 0, 1,
        -1,  1, 0, 1,
         1, -1, 1, 0,
         1,  1, 1, 1,
      ]);

      const vao = gl.createVertexArray();
      const vbo = gl.createBuffer();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

      const posLoc = gl.getAttribLocation(program, 'aPos');
      const uvLoc = gl.getAttribLocation(program, 'aUv');
      if (posLoc >= 0) {
        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 16, 0);
      }
      if (uvLoc >= 0) {
        gl.enableVertexAttribArray(uvLoc);
        gl.vertexAttribPointer(uvLoc, 2, gl.FLOAT, false, 16, 8);
      }
      gl.bindVertexArray(null);

      const createTex = (): WebGLTexture | null => {
        const tex = gl.createTexture();
        if (!tex) return null;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        return tex;
      };

      const baseTex = createTex();
      const overlayTex = createTex();
      if (!baseTex || !overlayTex) {
        if (baseTex) gl.deleteTexture(baseTex);
        if (overlayTex) gl.deleteTexture(overlayTex);
        gl.deleteProgram(program);
        this.webgl2Ready = false;
        return;
      }

      this.gl = gl;
      this.program = program;
      this.vao = vao;
      this.vbo = vbo;
      this.baseTex = baseTex;
      this.overlayTex = overlayTex;
      this.uniforms = {
        uBaseTex: gl.getUniformLocation(program, 'uBaseTex'),
        uOverlayTex: gl.getUniformLocation(program, 'uOverlayTex'),
        uHasOverlay: gl.getUniformLocation(program, 'uHasOverlay'),
        uBlendMode: gl.getUniformLocation(program, 'uBlendMode'),
        uBlendOpacity: gl.getUniformLocation(program, 'uBlendOpacity'),
        uTexelSize: gl.getUniformLocation(program, 'uTexelSize'),
        uBrightness: gl.getUniformLocation(program, 'uBrightness'),
        uContrast: gl.getUniformLocation(program, 'uContrast'),
        uSaturation: gl.getUniformLocation(program, 'uSaturation'),
        uTemperature: gl.getUniformLocation(program, 'uTemperature'),
        uTint: gl.getUniformLocation(program, 'uTint'),
        uSharpen: gl.getUniformLocation(program, 'uSharpen'),
        uVignette: gl.getUniformLocation(program, 'uVignette'),
      };
      this.webgl2Ready = true;
    } catch {
      this.webgl2Ready = false;
      this.gpuRenderer = 'Canvas 2D (Fallback)';
    }
  }

  private async probeHardwareEncoder(): Promise<void> {
    try {
      const supported = await probeHardwareVideoEncoder(1920, 1080, 30, 8_000_000);
      this.hardwareEncodeSupported = supported;
    } catch {
      this.hardwareEncodeSupported = false;
    }
  }

  public isWebGL2Ready(): boolean {
    return this.webgl2Ready && !this.contextLost && Boolean(this.gl && this.program && this.glCanvas);
  }

  public getCapabilities(): TurboRenderCapabilities {
    return {
      webgl2: this.isWebGL2Ready(),
      webcodecs: isWebCodecsAvailable(),
      hardwareEncode: this.hardwareEncodeSupported,
      gpuRenderer: this.gpuRenderer,
    };
  }

  /**
   * Renders `source` (and optional `overlay` with GPU blend modes `screen`/`multiply`/`add`)
   * through the WebGL 2 shader pipeline onto `targetCtx`.
   * Automatically falls back to plain Canvas 2D on any error or when disabled.
   */
  public renderToContext2D(
    source: HTMLCanvasElement | HTMLVideoElement | ImageBitmap,
    targetCtx: CanvasRenderingContext2D,
    dx: number,
    dy: number,
    dw: number,
    dh: number,
    config: TurboRenderConfig,
    overlay?: HTMLCanvasElement | HTMLVideoElement | ImageBitmap | null,
  ): boolean {
    const safeW = Math.max(1, Math.round(dw));
    const safeH = Math.max(1, Math.round(dh));

    const fallback = () => {
      try {
        targetCtx.drawImage(source, dx, dy, dw, dh);
        if (overlay) {
          targetCtx.save();
          if (config.blendMode === 'screen') targetCtx.globalCompositeOperation = 'screen';
          else if (config.blendMode === 'multiply') targetCtx.globalCompositeOperation = 'multiply';
          else if (config.blendMode === 'add') targetCtx.globalCompositeOperation = 'lighter';
          targetCtx.globalAlpha = config.blendOpacity;
          targetCtx.drawImage(overlay, dx, dy, dw, dh);
          targetCtx.restore();
        }
      } catch {
        // Ignore transient source errors
      }
      return false;
    };

    if (!config.enabled || !this.isWebGL2Ready()) {
      return fallback();
    }

    const gl = this.gl!;
    const glCanvas = this.glCanvas!;
    const program = this.program!;
    const baseTex = this.baseTex!;
    const overlayTex = this.overlayTex!;

    try {
      if (glCanvas.width !== safeW || glCanvas.height !== safeH) {
        glCanvas.width = safeW;
        glCanvas.height = safeH;
      }

      gl.viewport(0, 0, safeW, safeH);
      gl.useProgram(program);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, baseTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.uniform1i(this.uniforms.uBaseTex ?? null, 0);

      if (overlay) {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, overlayTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, overlay);
        gl.uniform1i(this.uniforms.uOverlayTex ?? null, 1);
        gl.uniform1i(this.uniforms.uHasOverlay ?? null, 1);
      } else {
        gl.uniform1i(this.uniforms.uHasOverlay ?? null, 0);
      }

      const g = config.colorGrade;
      gl.uniform1i(this.uniforms.uBlendMode ?? null, blendModeToUniform(config.blendMode));
      gl.uniform1f(this.uniforms.uBlendOpacity ?? null, config.blendOpacity);
      gl.uniform2f(this.uniforms.uTexelSize ?? null, 1 / safeW, 1 / safeH);
      gl.uniform1f(this.uniforms.uBrightness ?? null, g.brightness);
      gl.uniform1f(this.uniforms.uContrast ?? null, g.contrast);
      gl.uniform1f(this.uniforms.uSaturation ?? null, g.saturation);
      gl.uniform1f(this.uniforms.uTemperature ?? null, g.temperature);
      gl.uniform1f(this.uniforms.uTint ?? null, g.tint);
      gl.uniform1f(this.uniforms.uSharpen ?? null, g.sharpen);
      gl.uniform1f(this.uniforms.uVignette ?? null, g.vignette);

      gl.bindVertexArray(this.vao);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.bindVertexArray(null);

      targetCtx.drawImage(glCanvas, dx, dy, dw, dh);
      return true;
    } catch {
      return fallback();
    }
  }

  public dispose(): void {
    try {
      const gl = this.gl;
      if (gl) {
        if (this.baseTex) gl.deleteTexture(this.baseTex);
        if (this.overlayTex) gl.deleteTexture(this.overlayTex);
        if (this.vbo) gl.deleteBuffer(this.vbo);
        if (this.vao) gl.deleteVertexArray(this.vao);
        if (this.program) gl.deleteProgram(this.program);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      }
      if (this.glCanvas) {
        this.glCanvas.removeEventListener('webglcontextlost', this.onContextLost);
        this.glCanvas.removeEventListener('webglcontextrestored', this.onContextRestored);
      }
    } catch {
      // Safe cleanup
    }
    this.gl = null;
    this.program = null;
    this.vao = null;
    this.vbo = null;
    this.baseTex = null;
    this.overlayTex = null;
    this.glCanvas = null;
    this.webgl2Ready = false;
  }
}

/* ---------------- WebCodecs Hardware VideoEncoder Helpers ---------------- */

export function isWebCodecsAvailable(): boolean {
  try {
    return typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined';
  } catch {
    return false;
  }
}

export async function probeHardwareVideoEncoder(
  width: number,
  height: number,
  fps = 30,
  bitrate = 12_000_000,
): Promise<boolean> {
  if (!isWebCodecsAvailable()) return false;
  const codecs = ['avc1.640033', 'avc1.4d0032', 'avc1.42E01E', 'vp09.00.41.08', 'vp8'];
  for (const codec of codecs) {
    try {
      const res = await VideoEncoder.isConfigSupported({
        codec,
        width: Math.max(2, width & ~1),
        height: Math.max(2, height & ~1),
        bitrate,
        framerate: fps,
        hardwareAcceleration: 'prefer-hardware',
      });
      if (res.supported) return true;
    } catch {
      // try next codec
    }
  }
  return false;
}

export interface HardwareEncoderOptions {
  width: number;
  height: number;
  fps?: number;
  bitrate?: number;
  preferHardware?: boolean;
  onChunk: (chunk: EncodedVideoChunk, meta?: EncodedVideoChunkMetadata) => void;
  onError?: (err: Error) => void;
}

/**
 * Creates a WebCodecs VideoEncoder preferring GPU hardware acceleration (`prefer-hardware`)
 * with automatic codec & software fallback so 4K / 5GB exports never crash.
 */
export async function createHardwareVideoEncoder(
  options: HardwareEncoderOptions,
): Promise<VideoEncoder | null> {
  if (!isWebCodecsAvailable()) return null;
  const width = Math.max(2, Math.round(options.width) & ~1);
  const height = Math.max(2, Math.round(options.height) & ~1);
  const framerate = options.fps ?? 30;
  const bitrate = options.bitrate ?? (width >= 3000 ? 28_000_000 : width >= 1900 ? 12_000_000 : 6_000_000);
  const accelModes: HardwareAcceleration[] = options.preferHardware === false
    ? ['no-preference']
    : ['prefer-hardware', 'no-preference'];
  const codecs = ['avc1.640033', 'avc1.4d0032', 'avc1.42E01E', 'vp09.00.41.08', 'vp8'];

  for (const hardwareAcceleration of accelModes) {
    for (const codec of codecs) {
      try {
        const config: VideoEncoderConfig = {
          codec,
          width,
          height,
          bitrate,
          framerate,
          hardwareAcceleration,
          latencyMode: 'quality',
        };
        const check = await VideoEncoder.isConfigSupported(config);
        if (!check.supported) continue;
        const encoder = new VideoEncoder({
          output: options.onChunk,
          error: (err) => options.onError?.(err instanceof Error ? err : new Error(String(err))),
        });
        encoder.configure(config);
        return encoder;
      } catch {
        // try next candidate
      }
    }
  }
  return null;
}

/**
 * Encodes a single canvas frame with WebCodecs and guarantees `frame.close()`
 * runs immediately in `finally` to prevent RAM/VRAM leaks on long 4K / 5GB exports.
 */
export async function encodeCanvasFrameZeroLeak(
  encoder: VideoEncoder,
  source: HTMLCanvasElement | OffscreenCanvas,
  timestampUs: number,
  durationUs: number,
  keyFrame: boolean,
  maxQueueDepth = 6,
): Promise<boolean> {
  if (!isWebCodecsAvailable() || encoder.state !== 'configured') return false;

  // Apply backpressure so queued 4K frames never blow up RAM
  while (encoder.encodeQueueSize > maxQueueDepth && encoder.state === 'configured') {
    await new Promise<void>((resolve) => {
      const done = () => {
        encoder.removeEventListener('dequeue', done);
        resolve();
      };
      encoder.addEventListener('dequeue', done, { once: true });
      window.setTimeout(done, 40);
    });
  }

  let frame: VideoFrame | null = null;
  try {
    frame = new VideoFrame(source, {
      timestamp: Math.round(timestampUs),
      duration: Math.max(1, Math.round(durationUs)),
    });
    encoder.encode(frame, { keyFrame });
    return true;
  } catch {
    return false;
  } finally {
    try {
      frame?.close();
    } catch {
      // ignore close errors
    }
  }
}
