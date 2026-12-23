import {
  FaceLandmarker,
  FilesetResolver,
  PoseLandmarker,
  type NormalizedLandmark,
} from '@mediapipe/tasks-vision';

export type BodyTrackerZone = 'torso' | 'leftArm' | 'rightArm' | 'head';

export type BodyTrackerEffectStyle = 'fireAura' | 'energyCore' | 'cyberGlow' | 'sparks' | 'crimsonMist' | 'custom';

export interface BodyTrackerClipRange {
  id: number;
  startTime: number;
  duration: number;
}

export interface BodyTrackerSettings {
  enabled: boolean;
  startTime?: number;
  duration?: number;
  /** Optional independent timeline clip ranges for split/duplicate/paste. */
  clips?: BodyTrackerClipRange[];
  zone: BodyTrackerZone;
  effectStyle: BodyTrackerEffectStyle;
  scale: number; // 0.35..3.5
  opacity: number; // 0.1..1
  smoothing: number; // 0.1..0.95
  offsetX: number; // -0.45..0.45 (normalized)
  offsetY: number; // -0.45..0.45 (normalized)
  showSkeletonGuide: boolean;
  syncSelectedMark: boolean;
}

export const DEFAULT_BODY_TRACKER_SETTINGS: BodyTrackerSettings = {
  enabled: false,
  startTime: 0,
  duration: 6,
  zone: 'torso',
  effectStyle: 'fireAura',
  scale: 1.0,
  opacity: 0.9,
  smoothing: 0.55,
  offsetX: 0,
  offsetY: 0,
  showSkeletonGuide: true,
  syncSelectedMark: true,
};

export function getBodyTrackerClips(settings: BodyTrackerSettings, fallbackDuration = 6): BodyTrackerClipRange[] {
  if (settings.clips && settings.clips.length > 0) return settings.clips;
  const start = settings.startTime ?? 0;
  const dur = settings.duration && settings.duration > 0 ? settings.duration : Math.max(0.2, fallbackDuration);
  return [{ id: 0, startTime: start, duration: Math.max(0.2, dur) }];
}

export function isBodyTrackerActiveAtTime(settings: BodyTrackerSettings, time: number): boolean {
  if (!settings.enabled) return false;
  if (settings.clips && settings.clips.length > 0) {
    return settings.clips.some((clip) => time >= clip.startTime && time <= clip.startTime + Math.max(0.2, clip.duration));
  }
  const start = settings.startTime ?? 0;
  const end = settings.duration && settings.duration > 0 ? start + settings.duration : Number.POSITIVE_INFINITY;
  return time >= start && time <= end;
}

export interface BodyTrackerPoint {
  x: number; // 0..1 normalized to cover frame
  y: number; // 0..1 normalized to cover frame
  angle: number; // radians
  scale: number; // relative anatomical size factor
  confidence: number; // 0..1
  source: 'pose' | 'face';
}

export type BodyTrackerStatus = 'idle' | 'loading' | 'ready' | 'error';

export const MEDIAPIPE_WASM_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm';
export const MEDIAPIPE_POSE_LITE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
export const MEDIAPIPE_FACE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

export const BODY_TRACKER_ZONE_LABELS: Record<BodyTrackerZone, string> = {
  torso: 'Pecho / Torso',
  leftArm: 'Brazo Izquierdo',
  rightArm: 'Brazo Derecho',
  head: 'Cabeza / Rostro',
};

function mapPointToCover(
  nx: number,
  ny: number,
  videoWidth: number,
  videoHeight: number,
  canvasWidth: number,
  canvasHeight: number,
): { x: number; y: number } {
  if (!videoWidth || !videoHeight || !canvasWidth || !canvasHeight) {
    return { x: nx, y: ny };
  }
  const vRatio = videoWidth / videoHeight;
  const cRatio = canvasWidth / canvasHeight;
  if (vRatio > cRatio) {
    const visibleFrac = cRatio / vRatio;
    const cropOffset = (1 - visibleFrac) * 0.5;
    return {
      x: (nx - cropOffset) / visibleFrac,
      y: ny,
    };
  }
  const visibleFrac = vRatio / cRatio;
  const cropOffset = (1 - visibleFrac) * 0.5;
  return {
    x: nx,
    y: (ny - cropOffset) / visibleFrac,
  };
}

function avgLandmarks(points: Array<NormalizedLandmark | undefined>): { x: number; y: number; vis: number } | null {
  const valid = points.filter((p): p is NormalizedLandmark => Boolean(p && Number.isFinite(p.x) && Number.isFinite(p.y)));
  if (valid.length === 0) return null;
  let sx = 0;
  let sy = 0;
  let sv = 0;
  for (const p of valid) {
    sx += p.x;
    sy += p.y;
    sv += p.visibility ?? 0.7;
  }
  return { x: sx / valid.length, y: sy / valid.length, vis: sv / valid.length };
}

/**
 * Isolated, optional Web/GPU BodyTracker powered by official `@mediapipe/tasks-vision`
 * (`PoseLandmarker` pose_landmarker_lite.task + `FaceLandmarker`).
 *
 * - Safe by design: every async init & per-frame inference is wrapped in try/catch.
 * - Falls back automatically from GPU delegate to CPU delegate if WebGL is unavailable.
 * - Smooths anchor coordinates (X, Y) and renders attached VFX with
 *   `globalCompositeOperation = 'screen'` without touching timeline/export core logic.
 */
export class BodyTracker {
  private poseLandmarker: PoseLandmarker | null = null;
  private faceLandmarker: FaceLandmarker | null = null;
  private status: BodyTrackerStatus = 'idle';
  private errorMessage: string | null = null;
  private initPromise: Promise<boolean> | null = null;
  private lastTimestampMs = 0;
  private lastVideoTime = -1;
  private lastAnchor: BodyTrackerPoint | null = null;
  private lastPoseLandmarks: NormalizedLandmark[] = [];
  private lastFaceLandmarks: NormalizedLandmark[] = [];
  private customMedia: HTMLImageElement | HTMLVideoElement | null = null;
  private customMediaUrl: string | null = null;
  private delegateUsed: 'GPU' | 'CPU' | null = null;
  private disposed = false;

  public getStatus(): BodyTrackerStatus {
    return this.status;
  }

  public getError(): string | null {
    return this.errorMessage;
  }

  public getDelegate(): 'GPU' | 'CPU' | null {
    return this.delegateUsed;
  }

  public getLastAnchor(): BodyTrackerPoint | null {
    return this.lastAnchor;
  }

  public setCustomOverlayFile(file: File | null): void {
    try {
      if (this.customMediaUrl) {
        URL.revokeObjectURL(this.customMediaUrl);
        this.customMediaUrl = null;
      }
      this.customMedia = null;
      if (!file) return;

      const url = URL.createObjectURL(file);
      this.customMediaUrl = url;
      if (file.type.startsWith('video/')) {
        const vid = document.createElement('video');
        vid.src = url;
        vid.loop = true;
        vid.muted = true;
        vid.playsInline = true;
        void vid.play().catch(() => {});
        this.customMedia = vid;
      } else {
        const img = new Image();
        img.src = url;
        this.customMedia = img;
      }
    } catch (error) {
      this.errorMessage = error instanceof Error ? error.message : 'No se pudo cargar el overlay personalizado.';
    }
  }

  public async initialize(): Promise<boolean> {
    if (this.disposed) return false;
    if (this.status === 'ready' && this.poseLandmarker) return true;
    if (this.initPromise) return this.initPromise;

    this.status = 'loading';
    this.errorMessage = null;

    this.initPromise = (async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_CDN);

        const tryCreatePose = async (delegate: 'GPU' | 'CPU') =>
          PoseLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: MEDIAPIPE_POSE_LITE_MODEL_URL,
              delegate,
            },
            runningMode: 'VIDEO',
            numPoses: 1,
            minPoseDetectionConfidence: 0.45,
            minPosePresenceConfidence: 0.45,
            minTrackingConfidence: 0.45,
          });

        const tryCreateFace = async (delegate: 'GPU' | 'CPU') =>
          FaceLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: MEDIAPIPE_FACE_MODEL_URL,
              delegate,
            },
            runningMode: 'VIDEO',
            numFaces: 1,
            minFaceDetectionConfidence: 0.45,
            minFacePresenceConfidence: 0.45,
            minTrackingConfidence: 0.45,
          });

        try {
          this.poseLandmarker = await tryCreatePose('GPU');
          this.delegateUsed = 'GPU';
        } catch {
          this.poseLandmarker = await tryCreatePose('CPU');
          this.delegateUsed = 'CPU';
        }

        // FaceLandmarker enriches head/face precision; failures remain non-fatal.
        try {
          this.faceLandmarker = await tryCreateFace(this.delegateUsed ?? 'GPU');
        } catch {
          try {
            this.faceLandmarker = await tryCreateFace('CPU');
          } catch {
            this.faceLandmarker = null;
          }
        }

        if (this.disposed) {
          this.dispose();
          return false;
        }
        this.status = 'ready';
        return true;
      } catch (error) {
        this.status = 'error';
        this.errorMessage = error instanceof Error
          ? `BodyTracker: ${error.message}`
          : 'No se pudo inicializar BodyTracker (verifica tu conexión al CDN de MediaPipe).';
        return false;
      } finally {
        this.initPromise = null;
      }
    })();

    return this.initPromise;
  }

  /**
   * Detects current body anchor (X, Y) for the selected zone (`torso`, `leftArm`, `rightArm`, `head`)
   * without throwing or stalling the main render thread.
   */
  public detectZone(
    video: HTMLVideoElement,
    canvasWidth: number,
    canvasHeight: number,
    settings: BodyTrackerSettings,
    videoTime: number,
  ): BodyTrackerPoint | null {
    if (!settings.enabled || !this.poseLandmarker || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
      return null;
    }

    try {
      const needsFreshInference = Math.abs(videoTime - this.lastVideoTime) >= 0.008;
      if (needsFreshInference) {
        this.lastVideoTime = videoTime;
        const ts = Math.max(Math.floor(performance.now()), this.lastTimestampMs + 1);
        this.lastTimestampMs = ts;

        const poseResult = this.poseLandmarker.detectForVideo(video, ts);
        this.lastPoseLandmarks = poseResult.landmarks?.[0] ?? [];

        if (settings.zone === 'head' && this.faceLandmarker) {
          try {
            const faceResult = this.faceLandmarker.detectForVideo(video, ts);
            this.lastFaceLandmarks = faceResult.faceLandmarks?.[0] ?? [];
          } catch {
            this.lastFaceLandmarks = [];
          }
        }
      }

      const vw = video.videoWidth || canvasWidth;
      const vh = video.videoHeight || canvasHeight;
      let raw: BodyTrackerPoint | null = null;

      // 1. Prefer FaceLandmarker when tracking Cabeza / Rostro
      if (settings.zone === 'head' && this.lastFaceLandmarks.length > 10) {
        const nose = this.lastFaceLandmarks[1];
        const forehead = this.lastFaceLandmarks[10];
        const chin = this.lastFaceLandmarks[152];
        const leftCheek = this.lastFaceLandmarks[234];
        const rightCheek = this.lastFaceLandmarks[454];
        if (nose && forehead && chin && leftCheek && rightCheek) {
          const pCenter = mapPointToCover((nose.x + forehead.x + chin.x) / 3, (nose.y + forehead.y + chin.y) / 3, vw, vh, canvasWidth, canvasHeight);
          const pL = mapPointToCover(leftCheek.x, leftCheek.y, vw, vh, canvasWidth, canvasHeight);
          const pR = mapPointToCover(rightCheek.x, rightCheek.y, vw, vh, canvasWidth, canvasHeight);
          const faceW = Math.hypot(pR.x - pL.x, pR.y - pL.y);
          raw = {
            x: pCenter.x,
            y: pCenter.y,
            angle: Math.atan2(pR.y - pL.y, pR.x - pL.x),
            scale: Math.max(0.45, Math.min(2.4, faceW / 0.16)),
            confidence: 0.94,
            source: 'face',
          };
        }
      }

      // 2. PoseLandmarker fallback or selected body zone
      if (!raw && this.lastPoseLandmarks.length >= 25) {
        const lm = this.lastPoseLandmarks;
        const lShoulder = lm[11];
        const rShoulder = lm[12];
        const lElbow = lm[13];
        const rElbow = lm[14];
        const lWrist = lm[15];
        const rWrist = lm[16];
        const lHip = lm[23];
        const rHip = lm[24];
        const nose = lm[0];

        const pLS = lShoulder ? mapPointToCover(lShoulder.x, lShoulder.y, vw, vh, canvasWidth, canvasHeight) : null;
        const pRS = rShoulder ? mapPointToCover(rShoulder.x, rShoulder.y, vw, vh, canvasWidth, canvasHeight) : null;
        const shoulderSpan = pLS && pRS ? Math.max(0.08, Math.hypot(pRS.x - pLS.x, pRS.y - pLS.y)) : 0.22;
        const relScale = Math.max(0.45, Math.min(2.4, shoulderSpan / 0.22));

        if (settings.zone === 'torso') {
          const chest = avgLandmarks([lShoulder, rShoulder, lHip, rHip]);
          if (chest) {
            const p = mapPointToCover(chest.x, chest.y - 0.03, vw, vh, canvasWidth, canvasHeight);
            const ang = pLS && pRS ? Math.atan2(pLS.y - pRS.y, pLS.x - pRS.x) : 0;
            raw = { x: p.x, y: p.y, angle: ang, scale: relScale, confidence: Math.min(1, chest.vis), source: 'pose' };
          }
        } else if (settings.zone === 'leftArm') {
          const arm = avgLandmarks([lElbow, lWrist, lShoulder]);
          if (arm) {
            const p = mapPointToCover(arm.x, arm.y, vw, vh, canvasWidth, canvasHeight);
            const pE = lElbow ? mapPointToCover(lElbow.x, lElbow.y, vw, vh, canvasWidth, canvasHeight) : p;
            const pW = lWrist ? mapPointToCover(lWrist.x, lWrist.y, vw, vh, canvasWidth, canvasHeight) : p;
            raw = { x: p.x, y: p.y, angle: Math.atan2(pW.y - pE.y, pW.x - pE.x), scale: relScale * 0.85, confidence: Math.min(1, arm.vis), source: 'pose' };
          }
        } else if (settings.zone === 'rightArm') {
          const arm = avgLandmarks([rElbow, rWrist, rShoulder]);
          if (arm) {
            const p = mapPointToCover(arm.x, arm.y, vw, vh, canvasWidth, canvasHeight);
            const pE = rElbow ? mapPointToCover(rElbow.x, rElbow.y, vw, vh, canvasWidth, canvasHeight) : p;
            const pW = rWrist ? mapPointToCover(rWrist.x, rWrist.y, vw, vh, canvasWidth, canvasHeight) : p;
            raw = { x: p.x, y: p.y, angle: Math.atan2(pW.y - pE.y, pW.x - pE.x), scale: relScale * 0.85, confidence: Math.min(1, arm.vis), source: 'pose' };
          }
        } else if (settings.zone === 'head' && nose) {
          const p = mapPointToCover(nose.x, nose.y, vw, vh, canvasWidth, canvasHeight);
          raw = { x: p.x, y: p.y, angle: 0, scale: relScale * 0.9, confidence: Math.min(1, nose.visibility ?? 0.7), source: 'pose' };
        }
      }

      if (!raw) return this.lastAnchor;

      const targetX = Math.max(0.02, Math.min(0.98, raw.x + settings.offsetX));
      const targetY = Math.max(0.02, Math.min(0.98, raw.y + settings.offsetY));

      if (this.lastAnchor) {
        const alpha = 1 - Math.max(0.1, Math.min(0.92, settings.smoothing));
        this.lastAnchor = {
          x: this.lastAnchor.x + (targetX - this.lastAnchor.x) * alpha,
          y: this.lastAnchor.y + (targetY - this.lastAnchor.y) * alpha,
          angle: this.lastAnchor.angle + (raw.angle - this.lastAnchor.angle) * alpha,
          scale: this.lastAnchor.scale + (raw.scale - this.lastAnchor.scale) * alpha,
          confidence: raw.confidence,
          source: raw.source,
        };
      } else {
        this.lastAnchor = { ...raw, x: targetX, y: targetY };
      }

      return this.lastAnchor;
    } catch (error) {
      this.errorMessage = error instanceof Error ? error.message : 'Error durante el rastreo corporal.';
      return this.lastAnchor;
    }
  }

  /**
   * Renders the active BodyTracker VFX effect anchored at the detected body zone (X, Y)
   * using `globalCompositeOperation = 'screen'` for clean cinema transparency.
   */
  public renderOverlay(
    ctx: CanvasRenderingContext2D,
    canvasWidth: number,
    canvasHeight: number,
    anchor: BodyTrackerPoint | null,
    settings: BodyTrackerSettings,
    time: number,
    isExporting = false,
  ): void {
    if (!settings.enabled || !anchor) return;
    try {
      const px = anchor.x * canvasWidth;
      const py = anchor.y * canvasHeight;
      const baseR = Math.min(canvasWidth, canvasHeight) * 0.16 * anchor.scale * settings.scale;

      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = Math.max(0.08, Math.min(1, settings.opacity));

      if (settings.effectStyle === 'custom' && this.customMedia) {
        const mw = this.customMedia instanceof HTMLVideoElement ? this.customMedia.videoWidth : this.customMedia.naturalWidth;
        const mh = this.customMedia instanceof HTMLVideoElement ? this.customMedia.videoHeight : this.customMedia.naturalHeight;
        if (mw > 0 && mh > 0) {
          const drawW = baseR * 2.2;
          const drawH = drawW * (mh / mw);
          ctx.translate(px, py);
          ctx.rotate(anchor.angle);
          ctx.drawImage(this.customMedia, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
        }
      } else {
        const pulse = 1 + Math.sin(time * 8.2) * 0.08;
        const r = baseR * pulse;
        const grad = ctx.createRadialGradient(px, py, r * 0.06, px, py, r);

        if (settings.effectStyle === 'fireAura') {
          grad.addColorStop(0, 'rgba(255, 250, 210, 0.95)');
          grad.addColorStop(0.32, 'rgba(255, 138, 36, 0.78)');
          grad.addColorStop(0.68, 'rgba(239, 68, 68, 0.36)');
          grad.addColorStop(1, 'rgba(180, 20, 0, 0)');
        } else if (settings.effectStyle === 'energyCore') {
          grad.addColorStop(0, 'rgba(240, 253, 255, 0.95)');
          grad.addColorStop(0.28, 'rgba(56, 189, 248, 0.8)');
          grad.addColorStop(0.68, 'rgba(14, 165, 233, 0.34)');
          grad.addColorStop(1, 'rgba(14, 116, 144, 0)');
        } else if (settings.effectStyle === 'cyberGlow') {
          grad.addColorStop(0, 'rgba(255, 230, 255, 0.92)');
          grad.addColorStop(0.35, 'rgba(232, 121, 249, 0.76)');
          grad.addColorStop(0.7, 'rgba(124, 58, 237, 0.34)');
          grad.addColorStop(1, 'rgba(88, 28, 135, 0)');
        } else if (settings.effectStyle === 'crimsonMist') {
          grad.addColorStop(0, 'rgba(255, 160, 160, 0.78)');
          grad.addColorStop(0.42, 'rgba(220, 38, 38, 0.56)');
          grad.addColorStop(1, 'rgba(127, 29, 29, 0)');
        } else {
          // sparks
          grad.addColorStop(0, 'rgba(255, 255, 220, 0.95)');
          grad.addColorStop(0.4, 'rgba(251, 191, 36, 0.65)');
          grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
        }

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();

        // Orbiting embers/energy arcs so motion feels alive & volumetric
        const sparkCount = settings.effectStyle === 'sparks' ? 14 : 6;
        for (let i = 0; i < sparkCount; i += 1) {
          const ang = time * (2.6 + (i % 3) * 0.9) + (i / sparkCount) * Math.PI * 2;
          const dist = r * (0.35 + ((i * 19) % 10) * 0.055);
          const sx = px + Math.cos(ang) * dist;
          const sy = py + Math.sin(ang) * dist * 0.85;
          ctx.fillStyle = settings.effectStyle === 'energyCore'
            ? 'rgba(186, 230, 253, 0.85)'
            : settings.effectStyle === 'cyberGlow'
              ? 'rgba(245, 208, 254, 0.85)'
              : 'rgba(254, 240, 138, 0.85)';
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(1.8, baseR * 0.032), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      if (!isExporting && settings.showSkeletonGuide) {
        ctx.save();
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.88)';
        ctx.lineWidth = 1.6;
        const gr = 14;
        ctx.beginPath();
        ctx.arc(px, py, gr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(px - gr - 5, py); ctx.lineTo(px - gr + 4, py);
        ctx.moveTo(px + gr - 4, py); ctx.lineTo(px + gr + 5, py);
        ctx.moveTo(px, py - gr - 5); ctx.lineTo(px, py - gr + 4);
        ctx.moveTo(px, py + gr - 4); ctx.lineTo(px, py + gr + 5);
        ctx.stroke();
        ctx.font = 'bold 10px monospace';
        ctx.fillStyle = 'rgba(165, 243, 252, 0.95)';
        ctx.fillText(
          `${BODY_TRACKER_ZONE_LABELS[settings.zone].toUpperCase()} · ${Math.round(anchor.confidence * 100)}% (${anchor.source.toUpperCase()})`,
          px + gr + 7,
          py + 3,
        );
        ctx.restore();
      }
    } catch {
      // Never allow an overlay render error to break the video loop
    }
  }

  public dispose(): void {
    this.disposed = true;
    try {
      this.poseLandmarker?.close();
    } catch {
      // ignore close errors
    }
    try {
      this.faceLandmarker?.close();
    } catch {
      // ignore close errors
    }
    this.poseLandmarker = null;
    this.faceLandmarker = null;
    if (this.customMediaUrl) {
      try {
        URL.revokeObjectURL(this.customMediaUrl);
      } catch {
        // ignore revoke errors
      }
      this.customMediaUrl = null;
    }
    this.customMedia = null;
    this.lastAnchor = null;
    this.status = 'idle';
  }
}
