import type { FaceLandmarker, PoseLandmarker } from '@mediapipe/tasks-vision';
import {
  AutoVfxPipelineError,
  buildPlanarMesh4x4,
  createKalmanState,
  findLostTargetRange,
  measureLumaContrast,
  updateKalmanState,
} from './leoEngine.mjs';
import {
  createInitialOpticalSurfaceState,
  createOpticalSurfaceAnchor,
  createSurfaceLumaPyramid,
  getVfxMarkTransformAtTime,
  isFaceVfx,
  trackOpticalSurface,
  type FaceLandmarkPoint,
  type OpticalSurfaceAnchor,
  type OpticalSurfaceTrackerState,
  type VfxKeyframe,
  type VfxMark,
  type VfxSurfaceTarget,
} from './vfx';

const DEFAULT_SAMPLE_INTERVAL = 2 / 30;
const MIN_TRACK_CONFIDENCE = 0.32;
const MAX_EXTRAPOLATION_SECONDS = 0.2;
const MAX_EXTRAPOLATION_SPEED = 1200;

export interface TrackerPoint {
  x: number;
  y: number;
  visibility?: number;
}

export interface SmartMotionTrackingOptions {
  video: HTMLVideoElement;
  mark: VfxMark;
  startTime: number;
  endTime: number;
  captureFrame: () => ImageData;
  mapLandmark: (point: TrackerPoint) => { x: number; y: number };
  poseLandmarker?: PoseLandmarker | null;
  faceLandmarker?: FaceLandmarker | null;
  signal?: AbortSignal;
  sampleInterval?: number;
  onProgress?: (progress: number) => void;
}

export interface OcclusionBakeOptions {
  video: HTMLVideoElement;
  keyframes: VfxKeyframe[];
  captureFrame: () => ImageData;
  captureOcclusionMask: (frame: VfxKeyframe, signal?: AbortSignal) => Promise<VfxKeyframe['occlusionMask']>;
  signal?: AbortSignal;
  onProgress?: (progress: number) => void;
}

interface Point {
  x: number;
  y: number;
}

type Quad = [Point, Point, Point, Point];

type PoseSurfaceBinding =
  | { kind: 'torso'; uv: Point; baseQuad: Quad }
  | { kind: 'bone'; start: number; end: number; along: number; normal: number; baseStart: Point; baseEnd: Point };

interface FaceSurfaceBinding {
  along: number;
  normal: number;
  baseWidth: number;
  baseAngle: number;
}

function createAbortError(): DOMException {
  return new DOMException('Smart Motion Tracking was cancelled.', 'AbortError');
}

function assertNotAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw createAbortError();
}

function waitForSeeked(video: HTMLVideoElement, targetTime: number, signal?: AbortSignal): Promise<void> {
  assertNotAborted(signal);
  if (!video.seeking && Math.abs(video.currentTime - targetTime) < 0.001 && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
    return Promise.resolve();
  }

  return new Promise<void>((resolve, reject) => {
    let settled = false;
    const timeout = window.setTimeout(() => finish(new Error('The video did not finish seeking to the requested tracking frame.')), 5000);
    const onSeeked = () => finish();
    const onError = () => finish(new Error('The source video could not decode the requested tracking frame.'));
    const onAbort = () => finish(createAbortError());
    const finish = (error?: Error | DOMException) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      video.removeEventListener('seeked', onSeeked);
      video.removeEventListener('error', onError);
      signal?.removeEventListener('abort', onAbort);
      if (error) reject(error);
      else resolve();
    };
    video.addEventListener('seeked', onSeeked);
    video.addEventListener('error', onError);
    signal?.addEventListener('abort', onAbort, { once: true });
    try {
      video.currentTime = targetTime;
      if (!video.seeking && Math.abs(video.currentTime - targetTime) < 0.001 && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) finish();
    } catch {
      finish(new Error('The requested tracking frame could not be selected.'));
    }
  });
}

/**
 * Seeks to a time, waits for `seeked`, then waits for a presented video frame
 * or a verified canvas draw before returning its pixels. This avoids tracking
 * the previous decoded frame after a rapid seek.
 */
export async function seekAndCaptureVideoFrame(
  video: HTMLVideoElement,
  targetTime: number,
  captureFrame: () => ImageData,
  signal?: AbortSignal,
): Promise<ImageData> {
  await waitForSeeked(video, targetTime, signal);
  assertNotAborted(signal);

  const videoWithFrameCallback = video as HTMLVideoElement & {
    requestVideoFrameCallback?: (callback: (now: number, metadata: { mediaTime: number }) => void) => number;
    cancelVideoFrameCallback?: (callbackId: number) => void;
  };
  const captureDecodedPixels = (): ImageData => {
    assertNotAborted(signal);
    if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || Math.abs(video.currentTime - targetTime) > 1 / 120) {
      throw new Error('The decoded video frame does not match the requested tracking time.');
    }
    const pixels = captureFrame();
    if (pixels.width <= 0 || pixels.height <= 0 || pixels.data.length !== pixels.width * pixels.height * 4) {
      throw new Error('Canvas verification failed for the decoded tracking frame.');
    }
    const centerAlpha = pixels.data[(Math.floor(pixels.height / 2) * pixels.width + Math.floor(pixels.width / 2)) * 4 + 3];
    if (centerAlpha === undefined || centerAlpha === 0) {
      throw new Error('The decoded video frame was not drawn to the tracking canvas.');
    }
    return pixels;
  };

  const waitForPresentedFrame = () => new Promise<ImageData>((resolve, reject) => {
    let settled = false;
    let frameCallback = 0;
    let animationFrame = 0;
    let timeout = 0;
    let fallbackAttempts = 0;
    let previousHash = -1;
    const finish = (pixels?: ImageData, error?: Error | DOMException) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      if (frameCallback && videoWithFrameCallback.cancelVideoFrameCallback) {
        videoWithFrameCallback.cancelVideoFrameCallback(frameCallback);
      }
      signal?.removeEventListener('abort', onAbort);
      if (error) reject(error);
      else if (pixels) resolve(pixels);
      else reject(new Error('The decoded video frame could not be verified.'));
    };
    const onAbort = () => finish(undefined, createAbortError());
    signal?.addEventListener('abort', onAbort, { once: true });
    const frameHash = (pixels: ImageData): number => {
      let hash = 2166136261;
      const sampleCount = 32;
      const pixelCount = pixels.width * pixels.height;
      for (let index = 0; index < sampleCount; index += 1) {
        const pixel = Math.floor((index + 0.5) * pixelCount / sampleCount);
        const offset = pixel * 4;
        hash = Math.imul(hash ^ (pixels.data[offset] ?? 0), 16777619);
        hash = Math.imul(hash ^ (pixels.data[offset + 1] ?? 0), 16777619);
        hash = Math.imul(hash ^ (pixels.data[offset + 2] ?? 0), 16777619);
      }
      return hash;
    };
    const verifyCanvasDraw = () => {
      animationFrame = 0;
      if (settled) return;
      if (signal?.aborted) {
        finish(undefined, createAbortError());
        return;
      }
      if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || Math.abs(video.currentTime - targetTime) > 1 / 120) {
        animationFrame = window.requestAnimationFrame(verifyCanvasDraw);
        return;
      }
      try {
        const pixels = captureDecodedPixels();
        const hash = frameHash(pixels);
        fallbackAttempts += 1;
        // Require two consecutive canvas draws to contain the same decoded
        // pixels when requestVideoFrameCallback is unavailable or stale.
        if (hash === previousHash) {
          finish(pixels);
          return;
        }
        previousHash = hash;
        if (fallbackAttempts >= 5) {
          finish(undefined, new Error('The sought frame did not stabilize on the tracking canvas.'));
          return;
        }
        animationFrame = window.requestAnimationFrame(verifyCanvasDraw);
      } catch (error) {
        finish(undefined, error instanceof Error ? error : new Error('Canvas frame verification failed.'));
      }
    };
    const scheduleCanvasVerification = () => {
      if (frameCallback && videoWithFrameCallback.cancelVideoFrameCallback) {
        videoWithFrameCallback.cancelVideoFrameCallback(frameCallback);
        frameCallback = 0;
      }
      if (timeout) window.clearTimeout(timeout);
      // A decoded video frame is normally presented immediately after seeked.
      // The canvas path is the fallback for browsers without a usable frame
      // callback and also confirms stable pixels before feature extraction.
      animationFrame = window.requestAnimationFrame(() => {
        animationFrame = window.requestAnimationFrame(verifyCanvasDraw);
      });
    };
    timeout = window.setTimeout(scheduleCanvasVerification, 400);
    if (videoWithFrameCallback.requestVideoFrameCallback) {
      const requestMatchingFrame = () => {
        if (settled) return;
        frameCallback = videoWithFrameCallback.requestVideoFrameCallback((_now, metadata) => {
          frameCallback = 0;
          if (Math.abs(video.currentTime - targetTime) <= 1 / 120 && Math.abs(metadata.mediaTime - targetTime) <= 1 / 40) {
            try {
              finish(captureDecodedPixels());
            } catch (error) {
              finish(undefined, error instanceof Error ? error : new Error('Video frame decoding failed.'));
            }
            return;
          }
          requestMatchingFrame();
        });
      };
      requestMatchingFrame();
    } else {
      scheduleCanvasVerification();
    }
  });
  return waitForPresentedFrame();
}

function bilinearPoint(quad: Quad, u: number, v: number): Point {
  const [topLeft, topRight, bottomRight, bottomLeft] = quad;
  return {
    x: (1 - u) * (1 - v) * topLeft.x + u * (1 - v) * topRight.x + u * v * bottomRight.x + (1 - u) * v * bottomLeft.x,
    y: (1 - u) * (1 - v) * topLeft.y + u * (1 - v) * topRight.y + u * v * bottomRight.y + (1 - u) * v * bottomLeft.y,
  };
}

function invertBilinearPoint(quad: Quad, point: Point): Point {
  let u = 0.5;
  let v = 0.5;
  for (let iteration = 0; iteration < 8; iteration += 1) {
    const current = bilinearPoint(quad, u, v);
    const [topLeft, topRight, bottomRight, bottomLeft] = quad;
    const du = {
      x: (1 - v) * (topRight.x - topLeft.x) + v * (bottomRight.x - bottomLeft.x),
      y: (1 - v) * (topRight.y - topLeft.y) + v * (bottomRight.y - bottomLeft.y),
    };
    const dv = {
      x: (1 - u) * (bottomLeft.x - topLeft.x) + u * (bottomRight.x - topRight.x),
      y: (1 - u) * (bottomLeft.y - topLeft.y) + u * (bottomRight.y - topRight.y),
    };
    const determinant = du.x * dv.y - du.y * dv.x;
    if (Math.abs(determinant) < 1e-6) break;
    const residualX = point.x - current.x;
    const residualY = point.y - current.y;
    u += (residualX * dv.y - residualY * dv.x) / determinant;
    v += (du.x * residualY - du.y * residualX) / determinant;
    if (Math.abs(residualX) + Math.abs(residualY) < 0.05) break;
  }
  return { x: u, y: v };
}

function landmarkPoint(points: TrackerPoint[], index: number, mapLandmark: SmartMotionTrackingOptions['mapLandmark']): Point | null {
  const point = points[index];
  if (!point || (point.visibility !== undefined && point.visibility < 0.2)) return null;
  return mapLandmark(point);
}

function closestPointOnSegment(point: Point, start: Point, end: Point): { point: Point; t: number; distance: number } {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = Math.max(1e-6, dx * dx + dy * dy);
  const t = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared));
  const closest = { x: start.x + dx * t, y: start.y + dy * t };
  return { point: closest, t, distance: Math.hypot(point.x - closest.x, point.y - closest.y) };
}

function createPoseSurfaceBinding(
  clicked: Point,
  landmarks: TrackerPoint[],
  mapLandmark: SmartMotionTrackingOptions['mapLandmark'],
): PoseSurfaceBinding | null {
  const torsoIndices = [11, 12, 24, 23] as const;
  const torsoPoints = torsoIndices.map((index) => landmarkPoint(landmarks, index, mapLandmark));
  if (torsoPoints.every((point): point is Point => point !== null)) {
    const baseQuad = torsoPoints as unknown as Quad;
    const uv = invertBilinearPoint(baseQuad, clicked);
    const closest = bilinearPoint(baseQuad, Math.max(0, Math.min(1, uv.x)), Math.max(0, Math.min(1, uv.y)));
    if (uv.x >= -0.18 && uv.x <= 1.18 && uv.y >= -0.18 && uv.y <= 1.18 && Math.hypot(closest.x - clicked.x, closest.y - clicked.y) <= 60) {
      return { kind: 'torso', uv: { x: Math.max(0, Math.min(1, uv.x)), y: Math.max(0, Math.min(1, uv.y)) }, baseQuad };
    }
  }

  const segments: Array<[number, number]> = [
    [11, 13], [13, 15], [12, 14], [14, 16],
    [11, 23], [12, 24], [23, 25], [25, 27], [24, 26], [26, 28],
    [27, 31], [28, 32], [11, 12], [23, 24],
  ];
  let best: { start: number; end: number; startPoint: Point; endPoint: Point; along: number; normal: number; distance: number } | null = null;
  for (const [startIndex, endIndex] of segments) {
    const start = landmarkPoint(landmarks, startIndex, mapLandmark);
    const end = landmarkPoint(landmarks, endIndex, mapLandmark);
    if (!start || !end) continue;
    const closest = closestPointOnSegment(clicked, start, end);
    const length = Math.hypot(end.x - start.x, end.y - start.y);
    if (length < 4 || closest.distance > 76 || (best && closest.distance >= best.distance)) continue;
    const tangent = { x: (end.x - start.x) / length, y: (end.y - start.y) / length };
    const normal = { x: -tangent.y, y: tangent.x };
    const offsetX = clicked.x - closest.point.x;
    const offsetY = clicked.y - closest.point.y;
    best = {
      start: startIndex,
      end: endIndex,
      startPoint: start,
      endPoint: end,
      along: closest.t * length + offsetX * tangent.x + offsetY * tangent.y,
      normal: offsetX * normal.x + offsetY * normal.y,
      distance: closest.distance,
    };
  }
  return best
    ? { kind: 'bone', start: best.start, end: best.end, along: best.along, normal: best.normal, baseStart: best.startPoint, baseEnd: best.endPoint }
    : null;
}

function resolvePoseSurfaceTarget(
  binding: PoseSurfaceBinding,
  landmarks: TrackerPoint[],
  mapLandmark: SmartMotionTrackingOptions['mapLandmark'],
): VfxSurfaceTarget | null {
  if (binding.kind === 'torso') {
    const torsoIndices = [11, 12, 24, 23] as const;
    const resolved = torsoIndices.map((index) => landmarkPoint(landmarks, index, mapLandmark));
    if (!resolved.every((point): point is Point => point !== null)) return null;
    const quad = resolved as unknown as Quad;
    const position = bilinearPoint(quad, binding.uv.x, binding.uv.y);
    const [baseLeft, baseRight, baseHipRight, baseHipLeft] = binding.baseQuad;
    const [left, right, hipRight, hipLeft] = quad;
    const baseWidth = Math.max(1, (Math.hypot(baseRight.x - baseLeft.x, baseRight.y - baseLeft.y) + Math.hypot(hipRight.x - hipLeft.x, hipRight.y - hipLeft.y)) * 0.5);
    const currentWidth = Math.max(1, (Math.hypot(right.x - left.x, right.y - left.y) + Math.hypot(hipRight.x - hipLeft.x, hipRight.y - hipLeft.y)) * 0.5);
    const baseHeight = Math.max(1, (Math.hypot(baseHipLeft.x - baseLeft.x, baseHipLeft.y - baseLeft.y) + Math.hypot(hipRight.x - baseRight.x, hipRight.y - baseRight.y)) * 0.5);
    const currentHeight = Math.max(1, (Math.hypot(hipLeft.x - left.x, hipLeft.y - left.y) + Math.hypot(hipRight.x - right.x, hipRight.y - right.y)) * 0.5);
    const baseAngle = Math.atan2(baseRight.y - baseLeft.y, baseRight.x - baseLeft.x);
    const angle = Math.atan2(right.y - left.y, right.x - left.x) - baseAngle;
    const scaleX = currentWidth / baseWidth;
    const scaleY = currentHeight / baseHeight;
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);
    return {
      ...position,
      rotation: angle,
      scale: Math.sqrt(Math.max(0.05, scaleX * scaleY)),
      confidence: 0.58,
      affine: [cosine * scaleX, sine * scaleX, -sine * scaleY, cosine * scaleY],
    };
  }

  const start = landmarkPoint(landmarks, binding.start, mapLandmark);
  const end = landmarkPoint(landmarks, binding.end, mapLandmark);
  if (!start || !end) return null;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy);
  const baseDx = binding.baseEnd.x - binding.baseStart.x;
  const baseDy = binding.baseEnd.y - binding.baseStart.y;
  const baseLength = Math.max(1, Math.hypot(baseDx, baseDy));
  if (length < 2) return null;
  const tangent = { x: dx / length, y: dy / length };
  const normal = { x: -tangent.y, y: tangent.x };
  const scale = Math.max(0.15, Math.min(4, length / baseLength));
  const position = {
    x: start.x + tangent.x * binding.along * scale + normal.x * binding.normal * scale,
    y: start.y + tangent.y * binding.along * scale + normal.y * binding.normal * scale,
  };
  const rotation = Math.atan2(dy, dx) - Math.atan2(baseDy, baseDx);
  const cosine = Math.cos(rotation) * scale;
  const sine = Math.sin(rotation) * scale;
  return { ...position, rotation, scale, confidence: 0.54, affine: [cosine, sine, -sine, cosine] };
}

function createFaceSurfaceBinding(clicked: Point, landmarks: TrackerPoint[], mapLandmark: SmartMotionTrackingOptions['mapLandmark']): FaceSurfaceBinding | null {
  const mapped = landmarks.map(mapLandmark);
  if (mapped.length === 0) return null;
  const nearestDistance = Math.min(...mapped.map((point) => Math.hypot(point.x - clicked.x, point.y - clicked.y)));
  if (nearestDistance > 100) return null;
  const leftEye = mapped[33] ?? mapped[0];
  const rightEye = mapped[263] ?? mapped[mapped.length - 1];
  if (!leftEye || !rightEye) return null;
  const dx = rightEye.x - leftEye.x;
  const dy = rightEye.y - leftEye.y;
  const baseWidth = Math.max(8, Math.hypot(dx, dy));
  const tangent = { x: dx / baseWidth, y: dy / baseWidth };
  const normal = { x: -tangent.y, y: tangent.x };
  const center = { x: (leftEye.x + rightEye.x) * 0.5, y: (leftEye.y + rightEye.y) * 0.5 };
  const offset = { x: clicked.x - center.x, y: clicked.y - center.y };
  return {
    along: (offset.x * tangent.x + offset.y * tangent.y) / baseWidth,
    normal: (offset.x * normal.x + offset.y * normal.y) / baseWidth,
    baseWidth,
    baseAngle: Math.atan2(dy, dx),
  };
}

function resolveFaceSurfaceTarget(binding: FaceSurfaceBinding, landmarks: TrackerPoint[], mapLandmark: SmartMotionTrackingOptions['mapLandmark']): VfxSurfaceTarget | null {
  const mapped = landmarks.map(mapLandmark);
  const leftEye = mapped[33] ?? mapped[0];
  const rightEye = mapped[263] ?? mapped[mapped.length - 1];
  if (!leftEye || !rightEye) return null;
  const dx = rightEye.x - leftEye.x;
  const dy = rightEye.y - leftEye.y;
  const width = Math.max(4, Math.hypot(dx, dy));
  const tangent = { x: dx / width, y: dy / width };
  const normal = { x: -tangent.y, y: tangent.x };
  const center = { x: (leftEye.x + rightEye.x) * 0.5, y: (leftEye.y + rightEye.y) * 0.5 };
  const scale = Math.max(0.2, Math.min(3, width / binding.baseWidth));
  const position = {
    x: center.x + (tangent.x * binding.along + normal.x * binding.normal) * width,
    y: center.y + (tangent.y * binding.along + normal.y * binding.normal) * width,
  };
  const rotation = Math.atan2(dy, dx) - binding.baseAngle;
  const cosine = Math.cos(rotation) * scale;
  const sine = Math.sin(rotation) * scale;
  return { ...position, rotation, scale, confidence: 0.56, affine: [cosine, sine, -sine, cosine] };
}

function smoothTarget(previous: VfxSurfaceTarget, next: VfxSurfaceTarget, alpha: number): VfxSurfaceTarget {
  const blend = (left: number, right: number) => left + (right - left) * alpha;
  return {
    x: blend(previous.x, next.x),
    y: blend(previous.y, next.y),
    rotation: blend(previous.rotation, next.rotation),
    scale: blend(previous.scale, next.scale),
    confidence: next.confidence,
    affine: [
      blend(previous.affine[0], next.affine[0]),
      blend(previous.affine[1], next.affine[1]),
      blend(previous.affine[2], next.affine[2]),
      blend(previous.affine[3], next.affine[3]),
    ],
  };
}

function translateTrackerState(state: OpticalSurfaceTrackerState, target: VfxSurfaceTarget, videoTime: number, misses: number): OpticalSurfaceTrackerState {
  const [oldA, oldB, oldC, oldD] = state.target.affine;
  const oldDeterminant = oldA * oldD - oldB * oldC;
  const [newA, newB, newC, newD] = target.affine;
  return {
    points: state.points.map((point) => {
      const dx = point.x - state.target.x;
      const dy = point.y - state.target.y;
      if (Math.abs(oldDeterminant) < 1e-5) return { x: point.x + target.x - state.target.x, y: point.y + target.y - state.target.y };
      const localX = (oldD * dx - oldC * dy) / oldDeterminant;
      const localY = (-oldB * dx + oldA * dy) / oldDeterminant;
      return {
        x: target.x + newA * localX + newC * localY,
        y: target.y + newB * localX + newD * localY,
      };
    }),
    target,
    lastVideoTime: videoTime,
    misses,
  };
}

function residualSurfaceAffine(target: VfxSurfaceTarget): [number, number, number, number] {
  const scale = Math.max(0.05, target.scale);
  const cosine = Math.cos(target.rotation) / scale;
  const sine = Math.sin(target.rotation) / scale;
  const inverse: [number, number, number, number] = [cosine, -sine, sine, cosine];
  const [a, b, c, d] = target.affine;
  return [
    a * inverse[0] + c * inverse[1],
    b * inverse[0] + d * inverse[1],
    a * inverse[2] + c * inverse[3],
    b * inverse[2] + d * inverse[3],
  ];
}

function mapMediaPipeLandmarks<T extends { x: number; y: number; visibility?: number }>(
  landmarks: T[] | undefined,
  mapLandmark: SmartMotionTrackingOptions['mapLandmark'],
): TrackerPoint[] {
  return (landmarks ?? []).map((point) => ({ ...mapLandmark(point), visibility: point.visibility }));
}

function mapFaceLandmarks(landmarks: FaceLandmarkPoint[] | undefined, mapLandmark: SmartMotionTrackingOptions['mapLandmark']): TrackerPoint[] {
  return (landmarks ?? []).map((point) => mapLandmark(point));
}

function selectAssistedTarget(
  mark: VfxMark,
  poseBinding: PoseSurfaceBinding | null,
  poseLandmarks: TrackerPoint[],
  faceBinding: FaceSurfaceBinding | null,
  faceLandmarks: TrackerPoint[],
  mapLandmark: SmartMotionTrackingOptions['mapLandmark'],
): VfxSurfaceTarget | null {
  const faceTarget = faceBinding ? resolveFaceSurfaceTarget(faceBinding, faceLandmarks, mapLandmark) : null;
  const poseTarget = poseBinding ? resolvePoseSurfaceTarget(poseBinding, poseLandmarks, mapLandmark) : null;
  if (isFaceVfx(mark.vfx)) return faceTarget ?? poseTarget;
  return poseTarget ?? faceTarget;
}

/**
 * Offline hybrid tracker: 48x48 multi-scale LK/NCC texture features are fused
 * with local PoseLandmarker/FaceLandmarker surface coordinates. Low-confidence
 * frames hold or extrapolate briefly and move the search window with anatomy so
 * the next good optical match can reacquire the same surface.
 */
export async function generateSmartMotionTrack(options: SmartMotionTrackingOptions): Promise<VfxKeyframe[]> {
  const {
    video, mark, captureFrame, mapLandmark, poseLandmarker, faceLandmarker,
    signal, onProgress,
  } = options;
  const startTime = Math.max(0, Math.min(video.duration, options.startTime));
  const endTime = Math.max(startTime, Math.min(video.duration, options.endTime));
  const interval = Math.max(1 / 60, options.sampleInterval ?? DEFAULT_SAMPLE_INTERVAL);
  const sampleTimes = [startTime];
  for (let time = startTime + interval; time < endTime - 0.001; time += interval) sampleTimes.push(time);
  if (endTime - (sampleTimes[sampleTimes.length - 1] ?? startTime) > 0.001) sampleTimes.push(endTime);

  const baseTransform = getVfxMarkTransformAtTime(mark, startTime);
  const clicked = { x: baseTransform.x, y: baseTransform.y };
  const keyframes: VfxKeyframe[] = [];
  let anchor: OpticalSurfaceAnchor | null = null;
  let opticalState: OpticalSurfaceTrackerState | null = null;
  let poseBinding: PoseSurfaceBinding | null = null;
  let faceBinding: FaceSurfaceBinding | null = null;
  let lastTarget: VfxSurfaceTarget = {
    x: baseTransform.x,
    y: baseTransform.y,
    rotation: 0,
    scale: 1,
    confidence: 1,
    affine: [1, 0, 0, 1],
  };
  let lastReliableTarget = lastTarget;
  let lastReliableTime = startTime;
  let velocityX = 0;
  let velocityY = 0;
  let detectorTimestamp = 0;
  let kalmanState: ReturnType<typeof createKalmanState> | null = null;

  for (let index = 0; index < sampleTimes.length; index += 1) {
    assertNotAborted(signal);
    const sampleTime = sampleTimes[index] ?? startTime;
    const image = await seekAndCaptureVideoFrame(video, sampleTime, captureFrame, signal);
    assertNotAborted(signal);

    detectorTimestamp = Math.max(Math.floor(performance.now()), detectorTimestamp + 1);
    let poseLandmarks: TrackerPoint[] = [];
    let faceLandmarks: TrackerPoint[] = [];
    if (poseLandmarker) {
      try {
        const poseResult = poseLandmarker.detectForVideo(video, detectorTimestamp);
        poseLandmarks = mapMediaPipeLandmarks(poseResult.landmarks[0], mapLandmark);
      } catch (error) {
        throw new AutoVfxPipelineError(
          'model',
          'PoseLandmarker falló al analizar ' + sampleTime.toFixed(2) + ' s: ' + (error instanceof Error ? error.message : 'inferencia no disponible') + '.',
          sampleTime,
          sampleTime,
          'Comprueba la inicialización local del detector y corrige el objetivo manualmente en ese tiempo.',
        );
      }
    }
    if (faceLandmarker) {
      try {
        detectorTimestamp = Math.max(Math.floor(performance.now()), detectorTimestamp + 1);
        const faceResult = faceLandmarker.detectForVideo(video, detectorTimestamp);
        faceLandmarks = mapFaceLandmarks(faceResult.faceLandmarks[0], mapLandmark);
      } catch (error) {
        throw new AutoVfxPipelineError(
          'model',
          'FaceLandmarker falló al analizar ' + sampleTime.toFixed(2) + ' s: ' + (error instanceof Error ? error.message : 'inferencia no disponible') + '.',
          sampleTime,
          sampleTime,
          'Comprueba face_landmarker.task y corrige el keyframe manualmente en ese tiempo.',
        );
      }
    }

    if (!anchor && index === 0) {
      const contrast = measureLumaContrast(image, clicked.x, clicked.y, 24);
      const nearBodyOrFace = [...poseLandmarks, ...faceLandmarks]
        .some((point) => Math.hypot(point.x - clicked.x, point.y - clicked.y) <= 96);
      if (contrast.standardDeviation < 3.4 && contrast.meanGradient < 1.2 && !nearBodyOrFace) {
        throw new AutoVfxPipelineError(
          'texture',
          'Insuficiente textura o contraste alrededor del objetivo en ' + sampleTime.toFixed(2) + ' s. El seguimiento no tiene rasgos visuales fiables.',
          startTime,
          Math.min(endTime, startTime + 0.4),
          'Elige una zona con más detalle o añade un keyframe manual en ese intervalo.',
        );
      }
      anchor = createOpticalSurfaceAnchor(image, clicked.x, clicked.y, mark.vfx, 48);
      if (!anchor) {
        throw new AutoVfxPipelineError(
          'texture',
          'No se pudo inicializar la malla de seguimiento en ' + sampleTime.toFixed(2) + ' s.',
          startTime,
          Math.min(endTime, startTime + 0.4),
          'Coloca el efecto sobre una zona visible y con detalle, o corrige el ancla manualmente.',
        );
      }
    }
    if (!opticalState && anchor) opticalState = createInitialOpticalSurfaceState(anchor, sampleTime);
    if (!poseBinding && poseLandmarks.length > 0) poseBinding = createPoseSurfaceBinding(lastTarget, poseLandmarks, mapLandmark);
    if (!faceBinding && faceLandmarks.length > 0) faceBinding = createFaceSurfaceBinding(lastTarget, faceLandmarks, mapLandmark);

    const assistedTarget = selectAssistedTarget(mark, poseBinding, poseLandmarks, faceBinding, faceLandmarks, mapLandmark);
    let opticalReliable = false;
    if (anchor && opticalState) {
      const previousState = opticalState;
      const nextState = trackOpticalSurface(createSurfaceLumaPyramid(image), anchor, previousState, sampleTime);
      opticalState = nextState;
      opticalReliable = nextState.misses === 0 && nextState.target.confidence >= MIN_TRACK_CONFIDENCE;
      if (opticalReliable) {
        let opticalTarget = nextState.target;
        if (assistedTarget) {
          const disagreement = Math.hypot(opticalTarget.x - assistedTarget.x, opticalTarget.y - assistedTarget.y);
          // Anatomy receives more weight when the patch tracker has latched on
          // to nearby background texture instead of the actor's surface.
          const anatomyWeight = disagreement > 84 ? 0.82 : 0.16;
          opticalTarget = smoothTarget(opticalTarget, assistedTarget, anatomyWeight);
        }
        const elapsed = Math.max(1 / 60, sampleTime - lastReliableTime);
        velocityX = Math.max(-MAX_EXTRAPOLATION_SPEED, Math.min(MAX_EXTRAPOLATION_SPEED, (opticalTarget.x - lastReliableTarget.x) / elapsed));
        velocityY = Math.max(-MAX_EXTRAPOLATION_SPEED, Math.min(MAX_EXTRAPOLATION_SPEED, (opticalTarget.y - lastReliableTarget.y) / elapsed));
        lastReliableTarget = opticalTarget;
        lastReliableTime = sampleTime;
        lastTarget = opticalTarget;
        opticalState = { ...nextState, target: opticalTarget };
      }
    }

    if (!opticalReliable) {
      const elapsedSinceReliable = Math.max(0, sampleTime - lastReliableTime);
      const fallback = assistedTarget
        ? smoothTarget(lastTarget, assistedTarget, 0.58)
        : {
            ...lastReliableTarget,
            x: lastReliableTarget.x + velocityX * Math.min(MAX_EXTRAPOLATION_SECONDS, elapsedSinceReliable),
            y: lastReliableTarget.y + velocityY * Math.min(MAX_EXTRAPOLATION_SECONDS, elapsedSinceReliable),
            confidence: 0.18,
          };
      lastTarget = fallback;
      if (opticalState) opticalState = translateTrackerState(opticalState, fallback, sampleTime, opticalState.misses);
    }

    kalmanState = kalmanState
      ? updateKalmanState(kalmanState, lastTarget, sampleTime, lastTarget.confidence < MIN_TRACK_CONFIDENCE ? 18 : 1.8)
      : createKalmanState(lastTarget, sampleTime);
    const filteredX = kalmanState.x;
    const filteredY = kalmanState.y;
    const meshSpanX = mark.vfx === 'pngOverlay'
      ? Math.max(anchor?.spanX ?? 0, (mark.pngOverlay?.width ?? 48) * baseTransform.scale)
      : (anchor?.spanX ?? 0) * 2.5;
    const meshSpanY = mark.vfx === 'pngOverlay'
      ? Math.max(anchor?.spanY ?? 0, (mark.pngOverlay?.height ?? 48) * baseTransform.scale)
      : (anchor?.spanY ?? 0) * 2.5;
    const mesh = anchor
      ? buildPlanarMesh4x4(
          lastTarget.homography ?? opticalState?.target.homography ?? [1, 0, 0, 0, 1, 0, 0, 0],
          anchor.centerX,
          anchor.centerY,
          meshSpanX,
          meshSpanY,
        )
      : undefined;
    if (mesh && anchor) {
      const homography = lastTarget.homography ?? opticalState?.target.homography ?? [1, 0, 0, 0, 1, 0, 0, 0];
      const offsetX = filteredX - (anchor.centerX + homography[2]);
      const offsetY = filteredY - (anchor.centerY + homography[5]);
      mesh.points = mesh.points.map(([x, y]) => [x + offsetX, y + offsetY]);
    }
    keyframes.push({
      time: sampleTime,
      x: filteredX,
      y: filteredY,
      scale: Math.max(0.2, Math.min(4, baseTransform.scale * lastTarget.scale)),
      rotation: baseTransform.rotation + lastTarget.rotation * 180 / Math.PI,
      affine: residualSurfaceAffine(lastTarget),
      confidence: lastTarget.confidence,
      ...(mesh ? { mesh } : {}),
    });
    onProgress?.(Math.round((index + 1) / sampleTimes.length * 100));
  }

  if (keyframes.length === 0) throw new Error('No video frames were available for motion tracking.');
  const minimumLostDuration = Math.min(0.4, Math.max(0.001, (endTime - startTime) * 0.25));
  const lostRange = findLostTargetRange(keyframes, MIN_TRACK_CONFIDENCE, minimumLostDuration);
  if (lostRange) {
    throw new AutoVfxPipelineError(
      'target-lost',
      'El objetivo se perdió entre ' + lostRange.startTime.toFixed(2) + ' s y ' + lostRange.endTime.toFixed(2) + ' s. Añade o corrige keyframes manuales en ese intervalo.',
      lostRange.startTime,
      lostRange.endTime,
    );
  }
  // Pose and face models are intentionally passed in from the app's local
  // FilesetResolver loaders, which use bundled WASM and task files only.
  return keyframes;
}

export async function bakeOcclusionMasks(options: OcclusionBakeOptions): Promise<VfxKeyframe[]> {
  const { video, keyframes, captureFrame, captureOcclusionMask, signal, onProgress } = options;
  const baked: VfxKeyframe[] = [];
  for (let index = 0; index < keyframes.length; index += 1) {
    assertNotAborted(signal);
    const keyframe = keyframes[index];
    if (!keyframe) continue;
    await seekAndCaptureVideoFrame(video, keyframe.time, captureFrame, signal);
    assertNotAborted(signal);
    try {
      const occlusionMask = await captureOcclusionMask(keyframe, signal);
      if (!occlusionMask || occlusionMask.width <= 0 || occlusionMask.height <= 0 || occlusionMask.data.length !== occlusionMask.width * occlusionMask.height) {
        throw new Error('The local segmenter returned no valid confidence mask.');
      }
      baked.push({ ...keyframe, occlusionMask });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') throw error;
      throw new AutoVfxPipelineError(
        'occlusion',
        'La máscara de oclusión IA falló en ' + keyframe.time.toFixed(2) + ' s: ' + (error instanceof Error ? error.message : 'resultado de máscara no válido') + '.',
        keyframe.time,
        keyframe.time,
        'Corrige el objetivo con un keyframe manual y vuelve a ejecutar AUTO VFX.',
      );
    }
    onProgress?.(Math.round((index + 1) / keyframes.length * 100));
  }
  return baked;
}
