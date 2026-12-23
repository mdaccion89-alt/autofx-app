import { useCallback, useEffect, useRef, useState } from 'react';
import { FaceLandmarker, FilesetResolver, ImageSegmenter, PoseLandmarker } from '@mediapipe/tasks-vision';
import { AlertTriangle, Download, FolderOpen, Loader2, X, Plus, Trash2, Film, Music2, Image as ImageIcon, Check, RefreshCw, Maximize2, Minimize2, StepBack, StepForward, Pause, Play, Keyboard, ChevronLeft, ChevronRight } from 'lucide-react';
import Header from './components/Header';
import EffectsPanel, { type EffectsPanelTab } from './components/EffectsPanel';
import { getAfterEffectsToolForShortcut, type AfterEffectsToolId } from './components/AfterEffectsToolsToolbar';
import PlayerControls from './components/PlayerControls';
import Timeline, { type TimelineAudioTrack, type TimelineEffectClip, type VideoSegment } from './components/Timeline';
import UploadZone from './components/UploadZone';
import ViewerToolsBar from './components/ViewerToolsBar';
import FilmoraProPanel from './components/FilmoraProPanel';
import AutoWeaponPanel from './components/AutoWeaponPanel';
import BodyTrackerPanel from './components/BodyTrackerPanel';
import {
  BodyTracker,
  DEFAULT_BODY_TRACKER_SETTINGS,
  getBodyTrackerClips,
  isBodyTrackerActiveAtTime,
  type BodyTrackerSettings,
  type BodyTrackerStatus,
} from './fx/BodyTracker';
import {
  createFilmoraBuffers,
  DEFAULT_FILMORA_STATE,
  getFilmoraSignature,
  isFilmoraStateActive,
  renderFilmoraCinemaPass,
  type FilmoraCinemaState,
  type FilmoraRuntimeBuffers,
} from './fx/filmoraCinemaSuite';
import {
  loadSavedTurboMode,
  saveTurboMode,
  TurboEngine,
  type TurboMode,
  type TurboStats,
} from './fx/turboEngine';
import {
  DEFAULT_GPU_COLOR_GRADE,
  getPreviewQualityScale,
  hasActiveGpuAdjustments,
  loadSavedTurboRenderConfig,
  normalizeTurboRenderConfig,
  saveTurboRenderConfig,
  TurboRenderEngine,
  type GpuBlendMode,
  type PreviewQuality,
  type TurboRenderCapabilities,
  type TurboRenderConfig,
} from './fx/TurboRenderEngine';
import {
  TimelineClipboard,
  duplicateVfxMark,
  findNonOverlappingStart,
  getTimelineActionShortcut,
  runSafeTimelineAction,
  safeDeepClone,
} from './fx/TimelineActions';
import {
  DEFAULT_HORROR_EYE_COLOR,
  drawHorrorEyeColorOverlay,
  normalizeHorrorEyeColor,
  type HorrorEyeColorSettings,
} from './fx/horrorEyeColor';
import {
  createLevitationBuffers,
  DEFAULT_LEVITATION,
  drawSuperpowerLevitation,
  normalizeLevitation,
  type LevitationBuffers,
  type LevitationSettings,
} from './fx/levitation';
import {
  bindPendingFirePin,
  createFireHandsState,
  createFirePinAtPoint,
  DEFAULT_FIRE_HANDS,
  drawFireHandsOverlay,
  getFirePinPosition,
  isFireHandsActiveAtTime,
  normalizeFireHands,
  reanchorFirePinAtPoint,
  type FireHandsSettings,
  type FireHandsState,
} from './fx/fireHands';
import {
  bindPendingBulletWound,
  createBulletBloodState,
  createBulletWoundAtPoint,
  createPresetBulletWound,
  DEFAULT_BULLET_BLOOD,
  drawBulletBloodOverlay,
  getBulletWoundPosition,
  isBulletBloodActiveAtTime,
  normalizeBulletBlood,
  reanchorBulletWoundAtPoint,
  type BulletBloodState,
  type BulletBloodSettings,
  type BulletBloodWound,
} from './fx/bulletBlood';
import {
  createTeleportBuffers,
  DEFAULT_TELEPORT,
  drawTeleportOverlay,
  normalizeTeleport,
  type TeleportBuffers,
  type TeleportSettings,
} from './fx/teleport';
import {
  createHorrorFxBuffers,
  DEFAULT_HORROR_FX,
  drawHorrorFxOverlay,
  normalizeHorrorFx,
  type HorrorFxBuffers,
  type HorrorFxSettings,
} from './fx/horrorFx';
import {
  createAutoWeaponRuntimeState,
  DEFAULT_AUTO_WEAPON,
  drawAutoWeaponOverlay,
  getAutoWeaponClips,
  isAutoWeaponActiveAtTime,
  normalizeAutoWeapon,
  queueManualShellEject,
  queueManualWeaponFire,
  type AutoWeaponRuntimeState,
  type AutoWeaponSettings,
} from './fx/autoWeaponTracker';
import { isTimedEffectActiveAtTime } from './fx/effectTiming';
import { createFxLayers, resizeFxLayers, applyFilter, drawOverlay, computeCameraTransform } from './fx/engine';
import type { FilterId, OverlayId } from './fx/definitions';
import {
  captureMotionTemplate,
  captureTelekinesisPatch,
  applyChromaKey,
  applyObjectRemovalMask,
  BODY_SEGMENT_LABELS_ES,
  createBodyAnchorForZone,
  createBodyVfxAnchor,
  createFaceVfxAnchor,
  createMotionLuma,
  createInitialOpticalSurfaceState,
  createOpticalSurfaceAnchor,
  createSurfaceLumaPyramid,
  drawVfxMarks,
  findTrackedBodyPose,
  isBodyAnchorLive,
  mirrorBodyAnchor,
  prepareStaticSurfaceWound,
  retainStaticSurfaceWounds,
  captureMotionEchoFrame,
  createMotionEchoBuffer,
  findScaleMotionMatch,
  findTrackedFace,
  getVfxSelectionGeometry,
  getVfxDefaultDuration,
  getVfxMarkDuration,
  isVfxMarkActiveAtTime,
  isBodyTrackableVfx,
  isOpticalSurfaceVfx,
  isOpticalSurfaceTrackableVfx,
  isStaticLockedWoundVfx,
  hasVfxMotionKeyframes,
  normalizeVfxMarkKeyframes,
  getVfxMarkTransformAtTime,
  replaceVfxMarkKeyframes,
  resolveBodyVfxAnchor,
  getVfxCamera,
  getHollywoodVfxPreset,
  getVfxPresetForMark,
  isFaceVfx,
  isMotionTrackableVfx,
  normalizeFiringAngle,
  normalizeWeaponId,
  playVfxSound,
  preparePngOverlay,
  sampleChromaColor,
  smoothPoseLandmarks,
  trackOpticalSurface,
  upsertVfxMarkKeyframe,
  type BodyVfxTarget,
  type ChromaKeyConfig,
  type FaceLandmarkPoint,
  type FaceVfxTarget,
  type OpticalSurfaceAnchor,
  type OpticalSurfaceTrackerState,
  type PoseLandmarkPoint,
  type VfxSurfaceTarget,
  type MotionEchoBuffer,
  type FiringAngle,
  type HollywoodVfxPreset,
  type VfxId,
  type VfxKeyframe,
  type VfxMark,
  type VfxTelekinesisSource,
  type ObjectRemovalSelection,
  type VfxTitle,
  type ArmPosePoint,
  type BodyZoneId,
  type EyeVfxMode,
  type VfxBlendMode,
  type VfxLayerOrder,
  type VfxPaintStroke,
} from './fx/vfx';
import { getMuzzlePresetById, type MuzzlePreset500 } from './fx/muzzlePresets';
import {
  DEFAULT_BACKGROUND_CHANGER,
  DEFAULT_QUALITY_ENHANCER,
  type BackgroundChangerSettings,
  type QualityEnhancerSettings,
} from './fx/postProcessor';
import { playActionPack50Sound, playMuzzleCategorySound } from './fx/sound';
import { ensureRealVfxAssetsLoaded, onRealVfxAssetsUpdate } from './fx/realVfxAssets';
import {
  disposeMochaSession,
  getLoadedOpenCv,
  initMochaOpenCvSession,
  interpolateMochaQuad,
  orderQuadCorners,
  quadBounds,
  stepMochaOpenCvSession,
  warpEffectCanvasByQuad,
  warpEffectFallbackQuad,
  type MochaOpenCvSession,
  type MochaPoint,
  type MochaQuad,
  type MochaTrackRecord,
} from './fx/mochaOpenCvTracker';
import {
  createAfterEffectsTrackScript,
  createMochaExchangeDocument,
  mapMochaTrackToCanvas,
  mapTransformKeyframesToCanvas,
  parseMochaTrackingData,
} from './fx/mochaExchange';
import type { ActionPack50Preset } from './fx/actionPack50';
import { bakeOcclusionMasks, generateSmartMotionTrack } from './fx/tracker';
import {
  createCinemaCompositorState,
  renderCinemaCompositeFrame,
  type CinemaCompositorState,
} from './fx/cinemaCompositor';
import {
  DEFAULT_CINEMA_PACKS,
  normalizeCinemaPacks,
  type CinemaPackId,
  type CinemaPacksState,
} from './fx/cinemaPacks';
import {
  captureVideoThumbnail,
  createProjectId,
  deleteProjectPersistent,
  getElectronVideoPath,
  isElectronProjectsAvailable,
  listProjectsPersistent,
  loadProjectPersistent,
  pickVideoElectron,
  relinkProjectVideoPersistent,
  saveProjectPersistent,
  type PersistentProjectSummary,
} from './utils/projectStorage';
import { AutoVfxPipelineError, formatTimeRange } from './fx/leoEngine.mjs';
import {
  connectMediaElementAudio,
  createSoundRecordingDestination,
  disconnectMediaElementAudio,
  getMasterAudioLevel,
  releaseSoundRecordingDestination,
  resumeSoundAudioContext,
  setMediaElementAudioVolume,
  applyStudioAudioSettings,
  DEFAULT_STUDIO_AUDIO_SETTINGS,
  normalizeStudioAudioSettings,
  STUDIO_AUDIO_PRESETS,
  type StudioAudioEngineId,
  type StudioAudioPresetId,
  type StudioAudioSettings,
  type WeaponBurstMode,
} from './fx/sound';
import type { WeaponId } from './fx/sound';
import { extensionFor, pickVideoMimeType } from './utils/media';

const MAX_SHAKE_PX = 9;
type ExportResolution = '720p' | '1080p' | '4k';
type ProjectAspectRatio = '16:9' | '9:16' | '1:1' | '4:5';
type ProjectMediaKind = 'video' | 'audio' | 'image';
type AutoEditStyle = 'action' | 'zombie' | 'scifi';
type WorkspaceTab = 'media' | 'weapons' | 'bodytrack' | 'filmora' | 'audio' | 'titles' | 'filters' | 'vfx' | 'chroma' | 'tools';
type AutoVfxStage = 'idle' | 'models' | 'tracking' | 'occlusion' | 'baking' | 'complete' | 'error';

interface AutoVfxErrorState {
  message: string;
  range: string;
  suggestion: string;
  startTime: number;
  markId: number;
}

interface ProjectMediaItem {
  id: number;
  file: File;
  kind: ProjectMediaKind;
  url: string;
}

const PROJECT_FORMATS: Array<{ ratio: ProjectAspectRatio; title: string; subtitle: string }> = [
  { ratio: '16:9', title: 'YouTube / Cine', subtitle: 'Panorámico · 16:9' },
  { ratio: '9:16', title: 'TikTok / Reels', subtitle: 'Vertical · 9:16' },
  { ratio: '1:1', title: 'Instagram Post', subtitle: 'Cuadrado · 1:1' },
  { ratio: '4:5', title: 'Instagram Vertical', subtitle: 'Retrato · 4:5' },
];

const PROJECT_CANVAS_SIZES: Record<ProjectAspectRatio, { width: number; height: number }> = {
  '16:9': { width: 1280, height: 720 },
  '9:16': { width: 720, height: 1280 },
  '1:1': { width: 1080, height: 1080 },
  '4:5': { width: 1024, height: 1280 },
};

function getExportDimensions(resolution: ExportResolution, ratio: ProjectAspectRatio): { width: number; height: number } {
  const dimensions = resolution === '720p'
    ? { short: 720, long: 1280 }
    : resolution === '1080p'
      ? { short: 1080, long: 1920 }
      : { short: 2160, long: 3840 };
  if (ratio === '16:9') return { width: dimensions.long, height: dimensions.short };
  if (ratio === '9:16') return { width: dimensions.short, height: dimensions.long };
  if (ratio === '1:1') return { width: dimensions.short, height: dimensions.short };
  return { width: dimensions.short, height: Math.round(dimensions.short * 1.25) };
}

function getMediaKind(file: File): ProjectMediaKind | null {
  const type = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  if (type.startsWith('video/') || /\.(mp4|webm|mov|m4v|avi|mkv)$/.test(name)) return 'video';
  if (type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|aac|flac)$/.test(name)) return 'audio';
  if (type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|avif)$/.test(name)) return 'image';
  return null;
}

function formatMediaSize(bytes: number): string {
  if (bytes >= 1_000_000_000) return `${(bytes / 1_000_000_000).toFixed(1)} GB`;
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1_000))} KB`;
}

type ExportFrameRate = 24 | 30 | 60;
type ExportQuality = 'good' | 'better' | 'best';

const EXPORT_QUALITY_BITRATES: Record<ExportQuality, number> = {
  good: 12_000_000,
  better: 30_000_000,
  best: 60_000_000,
};

interface ExportWritableStream {
  write: (chunk: Blob) => Promise<void>;
  close: () => Promise<void>;
  abort?: (reason?: unknown) => Promise<void>;
}

interface ExportFileHandle {
  name: string;
  createWritable: () => Promise<ExportWritableStream>;
}

interface SavePickerOptions {
  suggestedName?: string;
  types?: Array<{ description: string; accept: Record<string, string[]> }>;
  excludeAcceptAllOption?: boolean;
}

type WindowWithSavePicker = Window & {
  showSaveFilePicker?: (options?: SavePickerOptions) => Promise<ExportFileHandle>;
};

function formatEstimatedSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  return bytes >= 1_000_000_000
    ? `${(bytes / 1_000_000_000).toFixed(2)} GB`
    : `${(bytes / 1_000_000).toFixed(0)} MB`;
}

function safeExportFileName(name: string, mime: string): string {
  const extension = extensionFor(mime);
  const baseName = name.trim().replace(/[\\/:*?"<>|]/g, '_').replace(/\.(mp4|webm)$/i, '') || 'autofx-export';
  return `${baseName}.${extension}`;
}

interface ExportState {
  recorder: MediaRecorder;
  chunks: Blob[];
  stream: MediaStream;
  audioDestination: MediaStreamAudioDestinationNode | null;
  canvas: HTMLCanvasElement;
  writer: ExportWritableStream | null;
  writeChain: Promise<void>;
  writeError: unknown | null;
  mime: string;
  fileName: string;
}

interface MotionTrackerState {
  template: Uint8Array;
  x: number;
  y: number;
  lastVideoTime: number;
  scale?: number;
  velocityX?: number;
  velocityY?: number;
  misses?: number;
  confidence?: number;
}

interface DraggingMark {
  id: number;
  pointerId: number;
  mode: 'move' | 'resize' | 'rotate';
  pointerStartX: number;
  pointerStartY: number;
  markStartX: number;
  markStartY: number;
  markStartScale: number;
  pointerStartDistance: number;
  markStartRotation: number;
  rotationPointerStartAngle: number;
  faceOffsetStartX: number;
  faceOffsetStartY: number;
  bodyOffsetStartX: number;
  bodyOffsetStartY: number;
}

interface DraggingStudioEffect {
  id: string;
  pointerId: number;
  mode: 'move' | 'resize' | 'rotate';
  offsetX: number;
  offsetY: number;
  startPointerX: number;
  startPointerY: number;
  startPointerDist: number;
  startPointerAngle: number;
  centerX: number;
  centerY: number;
  startScale: number;
  startOffsetX: number;
  startOffsetY: number;
  startRotationDeg: number;
}

interface ObjectRemovalDraft {
  pointerId: number;
  selection: ObjectRemovalSelection;
  startPoint: { x: number; y: number };
}

interface PaintStrokeDraft {
  pointerId: number;
  stroke: VfxPaintStroke;
}

function usesMotionTracking(mark: VfxMark): boolean {
  return !hasVfxMotionKeyframes(mark) && !isStaticLockedWoundVfx(mark.vfx)
    && !isOpticalSurfaceVfx(mark.vfx) && isMotionTrackableVfx(mark.vfx) && (mark.motionTrack ?? false);
}

function isPointInPolygon(x: number, y: number, points: Array<{ x: number; y: number }>): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const a = points[i];
    const b = points[j];
    const crosses = (a.y > y) !== (b.y > y)
      && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y || Number.EPSILON) + a.x;
    if (crosses) inside = !inside;
  }
  return inside;
}

function getAfterEffectsMaskMode(tool: AfterEffectsToolId): ObjectRemovalSelection['mode'] | null {
  if (tool === 'rectangleMask') return 'rectangle';
  if (tool === 'roundedRectangleMask') return 'roundedRectangle';
  if (tool === 'ellipseMask') return 'ellipse';
  if (tool === 'polygonMask' || tool === 'pen') return 'polygon';
  if (tool === 'starMask') return 'star';
  return null;
}

function createMaskShapePoints(
  mode: Exclude<ObjectRemovalSelection['mode'], 'brush'>,
  start: { x: number; y: number },
  end: { x: number; y: number },
): Array<{ x: number; y: number }> {
  const left = Math.min(start.x, end.x);
  const right = Math.max(start.x, end.x);
  const top = Math.min(start.y, end.y);
  const bottom = Math.max(start.y, end.y);
  const centerX = (left + right) / 2;
  const centerY = (top + bottom) / 2;
  const width = Math.max(1, right - left);
  const height = Math.max(1, bottom - top);
  if (mode === 'rectangle') return [{ x: left, y: top }, { x: right, y: bottom }];
  if (mode === 'ellipse') {
    return Array.from({ length: 36 }, (_, index) => {
      const angle = index / 36 * Math.PI * 2;
      return { x: centerX + Math.cos(angle) * width / 2, y: centerY + Math.sin(angle) * height / 2 };
    });
  }
  if (mode === 'roundedRectangle') {
    const radius = Math.min(width, height) * 0.18;
    const corners = [
      { x: right - radius, y: top + radius, start: -Math.PI / 2 },
      { x: right - radius, y: bottom - radius, start: 0 },
      { x: left + radius, y: bottom - radius, start: Math.PI / 2 },
      { x: left + radius, y: top + radius, start: Math.PI },
    ];
    return corners.flatMap((corner) => Array.from({ length: 6 }, (_, index) => {
      const angle = corner.start + index / 5 * Math.PI / 2;
      return { x: corner.x + Math.cos(angle) * radius, y: corner.y + Math.sin(angle) * radius };
    }));
  }
  const vertexCount = mode === 'star' ? 10 : 6;
  return Array.from({ length: vertexCount }, (_, index) => {
    const angle = -Math.PI / 2 + index / vertexCount * Math.PI * 2;
    const inner = mode === 'star' && index % 2 === 1 ? 0.46 : 1;
    return { x: centerX + Math.cos(angle) * width / 2 * inner, y: centerY + Math.sin(angle) * height / 2 * inner };
  });
}

function createShapeOverlay(tool: AfterEffectsToolId): VfxMark['pngOverlay'] | null {
  const width = 200;
  const height = 150;
  const shape = tool === 'roundedRectangle'
    ? '<rect x="4" y="4" width="192" height="142" rx="28" />'
    : tool === 'ellipse'
      ? '<ellipse cx="100" cy="75" rx="94" ry="69" />'
      : tool === 'polygon'
        ? '<polygon points="100,4 190,54 156,146 44,146 10,54" />'
        : tool === 'star'
          ? '<polygon points="100,4 122,52 174,58 136,94 146,146 100,120 54,146 64,94 26,58 78,52" />'
          : '<rect x="4" y="4" width="192" height="142" />';
  const styledShape = shape.replace(/\s\/>$/, ' fill="#22d3ee" fill-opacity="0.16" stroke="#67e8f9" stroke-width="5" stroke-linejoin="round"/>');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${styledShape}</svg>`;
  return { dataUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, width, height, name: `Shape: ${tool}` };
}

function mapVideoPointToRender(x: number, y: number, transform: DOMMatrix): { x: number; y: number } {
  const point = new DOMPoint(x, y).matrixTransform(transform);
  return { x: point.x, y: point.y };
}

function mapRenderPointToVideo(x: number, y: number, transform: DOMMatrix): { x: number; y: number } {
  const point = new DOMPoint(x, y).matrixTransform(transform.inverse());
  return { x: point.x, y: point.y };
}

interface EditHistorySnapshot {
  segments: VideoSegment[];
  audioTrack: TimelineAudioTrack | null;
  vfxMarks: VfxMark[];
  fireHands: FireHandsSettings;
  bulletBlood: BulletBloodSettings;
  motionTrackers: Map<number, MotionTrackerState>;
  trackedPositions: Map<number, { x: number; y: number }>;
  faceTrackers: Map<number, { faceX: number; faceY: number; landmarkIndex: number }>;
}

function getSegmentSpeed(segment: VideoSegment): number {
  return Math.max(0.1, Math.min(8, Number.isFinite(segment.speed) ? segment.speed! : 1));
}

function getSegmentEditDuration(segment: VideoSegment): number {
  return (segment.end - segment.start) / getSegmentSpeed(segment);
}

function getSegmentEntrySourceTime(segment: VideoSegment, direction: 1 | -1): number {
  const entersAtSourceEnd = direction > 0 ? !!segment.reverse : !segment.reverse;
  return entersAtSourceEnd ? Math.max(segment.start, segment.end - 0.001) : segment.start;
}

function getEditElapsed(sourceTime: number, segments: VideoSegment[]): number {
  let elapsed = 0;
  for (const segment of segments) {
    const speed = getSegmentSpeed(segment);
    const segmentDuration = getSegmentEditDuration(segment);
    if (segment.reverse) {
      if (sourceTime > segment.end) {
        elapsed += segmentDuration;
        continue;
      }
      if (sourceTime >= segment.start) return elapsed + (segment.end - sourceTime) / speed;
      elapsed += segmentDuration;
      continue;
    }
    if (sourceTime >= segment.end) {
      elapsed += segmentDuration;
      continue;
    }
    if (sourceTime >= segment.start) return elapsed + (sourceTime - segment.start) / speed;
    return elapsed;
  }
  return elapsed;
}

function getSourceTimeFromEdit(editTime: number, segments: VideoSegment[]): number {
  if (segments.length === 0) return Math.max(0, editTime);
  let remaining = Math.max(0, editTime);
  for (const segment of segments) {
    const speed = getSegmentSpeed(segment);
    const segmentDuration = getSegmentEditDuration(segment);
    if (remaining <= segmentDuration) {
      const sourceTime = segment.reverse ? segment.end - remaining * speed : segment.start + remaining * speed;
      return Math.max(segment.start, Math.min(segment.end, sourceTime));
    }
    remaining -= segmentDuration;
  }
  const last = segments[segments.length - 1];
  return last.reverse ? last.start : last.end;
}

function drawExportFrame(source: HTMLCanvasElement, target: HTMLCanvasElement): void {
  const context = target.getContext('2d');
  if (!context || source.width <= 0 || source.height <= 0) return;
  const scale = Math.min(target.width / source.width, target.height / source.height);
  const width = source.width * scale;
  const height = source.height * scale;
  context.fillStyle = '#000000';
  context.fillRect(0, 0, target.width, target.height);
  context.drawImage(source, (target.width - width) / 2, (target.height - height) / 2, width, height);
}

function drawVideoCoverFrame(context: CanvasRenderingContext2D, video: HTMLVideoElement, width: number, height: number): void {
  const sourceWidth = video.videoWidth || width;
  const sourceHeight = video.videoHeight || height;
  const sourceAspect = sourceWidth / Math.max(1, sourceHeight);
  const targetAspect = width / Math.max(1, height);
  let sx = 0;
  let sy = 0;
  let sw = sourceWidth;
  let sh = sourceHeight;
  if (sourceAspect > targetAspect) {
    sw = sourceHeight * targetAspect;
    sx = (sourceWidth - sw) / 2;
  } else if (sourceAspect < targetAspect) {
    sh = sourceWidth / targetAspect;
    sy = (sourceHeight - sh) / 2;
  }
  context.drawImage(video, sx, sy, sw, sh, 0, 0, width, height);
}

function mapPointToCoverFrame(
  point: FaceLandmarkPoint,
  sourceWidth: number,
  sourceHeight: number,
  targetWidth: number,
  targetHeight: number,
): FaceLandmarkPoint {
  const sourceAspect = sourceWidth / Math.max(1, sourceHeight);
  const targetAspect = targetWidth / Math.max(1, targetHeight);
  if (sourceAspect > targetAspect) {
    const visibleWidth = targetAspect / sourceAspect;
    return { ...point, x: (point.x - (1 - visibleWidth) / 2) / visibleWidth };
  }
  if (sourceAspect < targetAspect) {
    const visibleHeight = sourceAspect / targetAspect;
    return { ...point, y: (point.y - (1 - visibleHeight) / 2) / visibleHeight };
  }
  return { ...point };
}

function drawCoverBackground(
  ctx: CanvasRenderingContext2D,
  media: HTMLImageElement | HTMLVideoElement,
  width: number,
  height: number,
): void {
  let sourceWidth: number;
  let sourceHeight: number;
  if ('videoWidth' in media) {
    if (media.readyState < 2) return;
    sourceWidth = media.videoWidth;
    sourceHeight = media.videoHeight;
  } else {
    if (!media.complete) return;
    sourceWidth = media.naturalWidth;
    sourceHeight = media.naturalHeight;
  }
  if (!sourceWidth || !sourceHeight) return;

  const scale = Math.max(width / sourceWidth, height / sourceHeight);
  const drawWidth = sourceWidth * scale;
  const drawHeight = sourceHeight * scale;
  ctx.drawImage(media, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
}

interface MotionAnalysisFrame {
  time: number;
  energy: number;
  x: number;
  y: number;
  faces: FaceLandmarkPoint[][];
  person?: { faceX: number; faceY: number; torsoX: number; torsoY: number };
}

interface TimedPeak {
  time: number;
  strength: number;
}

interface ProjectAsset {
  name: string;
  type: string;
  lastModified: number;
  dataUrl: string;
}

type SavedTelekinesis = Omit<NonNullable<VfxMark['telekinesis']>, 'sprite'> & { spriteDataUrl: string };
type SavedVfxMark = Omit<VfxMark, 'telekinesis'> & { telekinesis?: SavedTelekinesis };

interface AutoFxProject {
  format: 'autofx-project';
  version: 1;
  video: ProjectAsset & { duration: number };
  state: {
    currentTime: number;
    activeFilter: FilterId;
    activeOverlay: OverlayId;
    shakeIntensity: number;
    activeVfx: VfxId | null;
    activeWeapon: WeaponId;
    activeBurstMode?: WeaponBurstMode;
    activeFiringAngle?: FiringAngle;
    activePresetId?: string;
    muzzleRelightingEnabled?: boolean;
    selectedMuzzlePresetId?: string | null;
    activeEyeVfxMode?: EyeVfxMode;
    horrorEyeColor?: HorrorEyeColorSettings;
    levitation?: LevitationSettings;
    fireHands?: FireHandsSettings;
    bulletBlood?: BulletBloodSettings;
    teleport?: TeleportSettings;
    horrorFx?: HorrorFxSettings;
    backgroundChanger?: BackgroundChangerSettings;
    qualityEnhancer?: QualityEnhancerSettings;
    cinemaPacks?: CinemaPacksState;
    studioAudioSettings?: StudioAudioSettings;
    projectAspectRatio?: ProjectAspectRatio;
    motionTrackEnabled: boolean;
    chromaEnabled: boolean;
    chromaKeyColor: string;
    chromaPreset: 'green' | 'blue' | 'custom';
    chromaSimilarity: number;
    chromaEdgeSmoothness: number;
    chromaBackgroundName: string;
    chromaBackground?: ProjectAsset;
    chromaEyedropperActive: boolean;
    exportResolution: ExportResolution;
    exportFrameRate?: ExportFrameRate;
    exportQuality?: ExportQuality;
    exportFileName?: string;
    vfxMarks: SavedVfxMark[];
    segments: VideoSegment[];
    selectedSegmentId: number | null;
    selectedAudioClipId?: number | null;
    selectedVfxMarkId: number | null;
    audioTrack: TimelineAudioTrack | null;
    audio?: ProjectAsset;
    motionTrackers: Array<[number, { template: number[]; x: number; y: number; lastVideoTime: number; scale?: number }]>;
    trackedPositions: Array<[number, { x: number; y: number }]>;
    faceTrackers: Array<[number, { faceX: number; faceY: number; landmarkIndex: number }]>;
    pendingTelekinesis?: Omit<VfxTelekinesisSource, 'sprite' | 'motionTemplate'> & {
      spriteDataUrl: string;
      motionTemplate?: number[];
    };
  };
}

interface PendingProjectRestore {
  project: AutoFxProject;
  video: File | null;
  audio: File | null;
  chromaBackground: File | null;
}

interface AutoSaveSnapshot {
  project: AutoFxProject;
  video: File;
  audio: File | null;
  chromaBackground: File | null;
  savedAt: number;
}

function openAutoSaveDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('autofx-editor', 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains('autosave')) request.result.createObjectStore('autosave');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Autosave storage could not be opened.'));
  });
}

async function readAutoSave(): Promise<AutoSaveSnapshot | null> {
  const database = await openAutoSaveDatabase();
  const snapshot = await new Promise<AutoSaveSnapshot | null>((resolve, reject) => {
    const request = database.transaction('autosave', 'readonly').objectStore('autosave').get('latest');
    request.onsuccess = () => resolve((request.result as AutoSaveSnapshot | undefined) ?? null);
    request.onerror = () => reject(request.error ?? new Error('Autosave could not be read.'));
  });
  database.close();
  return snapshot;
}

function fileToProjectAsset(file: File): Promise<ProjectAsset> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error ?? new Error(`Could not read ${file.name}`));
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error(`Could not encode ${file.name}`));
        return;
      }
      resolve({ name: file.name, type: file.type, lastModified: file.lastModified, dataUrl: reader.result });
    };
    reader.readAsDataURL(file);
  });
}

async function projectAssetToFile(asset: ProjectAsset): Promise<File> {
  const blob = await fetch(asset.dataUrl).then((response) => {
    if (!response.ok) throw new Error(`Could not restore ${asset.name}`);
    return response.blob();
  });
  return new File([blob], asset.name, {
    type: asset.type || blob.type,
    lastModified: asset.lastModified || Date.now(),
  });
}

async function dataUrlToCanvas(dataUrl: string): Promise<HTMLCanvasElement> {
  const image = new Image();
  image.src = dataUrl;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not restore an effect image');
  context.drawImage(image, 0, 0);
  return canvas;
}

function isAutoFxProject(value: unknown): value is AutoFxProject {
  if (!value || typeof value !== 'object') return false;
  const project = value as Partial<AutoFxProject>;
  const video = project.video;
  const state = project.state;
  return project.format === 'autofx-project' && project.version === 1 &&
    !!video && typeof video.name === 'string' && typeof video.type === 'string' && typeof video.dataUrl === 'string' && Number.isFinite(video.duration) &&
    !!state && Array.isArray(state.segments) && Array.isArray(state.vfxMarks) && Array.isArray(state.motionTrackers) &&
    Array.isArray(state.trackedPositions) && Array.isArray(state.faceTrackers);
}

function measureFrameMotion(previous: ImageData | null, current: ImageData): { energy: number; x: number; y: number } {
  if (!previous || previous.width !== current.width || previous.height !== current.height) {
    return { energy: 0, x: current.width / 2, y: current.height / 2 };
  }

  let totalDifference = 0;
  let weightedX = 0;
  let weightedY = 0;
  let weightTotal = 0;
  let sampleCount = 0;
  for (let y = 1; y < current.height; y += 2) {
    for (let x = 1; x < current.width; x += 2) {
      const index = (y * current.width + x) * 4;
      const before = (previous.data[index] * 77 + previous.data[index + 1] * 150 + previous.data[index + 2] * 29) >> 8;
      const after = (current.data[index] * 77 + current.data[index + 1] * 150 + current.data[index + 2] * 29) >> 8;
      const difference = Math.abs(after - before);
      const weight = Math.max(0, difference - 18);
      totalDifference += difference;
      weightTotal += weight;
      weightedX += x * weight;
      weightedY += y * weight;
      sampleCount += 1;
    }
  }

  return {
    energy: sampleCount > 0 ? totalDifference / sampleCount / 255 : 0,
    x: weightTotal > 0 ? weightedX / weightTotal : current.width / 2,
    y: weightTotal > 0 ? weightedY / weightTotal : current.height / 2,
  };
}

function pickTimedPeaks(values: TimedPeak[], threshold: number, minimumSpacing: number, limit: number): TimedPeak[] {
  const selected: TimedPeak[] = [];
  for (const candidate of [...values].filter((peak) => peak.strength >= threshold).sort((a, b) => b.strength - a.strength)) {
    if (selected.every((peak) => Math.abs(peak.time - candidate.time) >= minimumSpacing)) selected.push(candidate);
    if (selected.length >= limit) break;
  }
  return selected.sort((a, b) => a.time - b.time);
}

function buildFallbackActionIntervals(segments: VideoSegment[], duration: number): TimedPeak[] {
  const intervals: TimedPeak[] = [];
  const activeSegments = segments.length > 0 ? segments : [{ id: 0, start: 0, end: duration }];
  const totalLength = activeSegments.reduce((sum, segment) => sum + Math.max(0, segment.end - segment.start), 0);
  const step = Math.max(1.15, Math.min(4.2, totalLength / 4));
  for (const segment of activeSegments) {
    const length = Math.max(0, segment.end - segment.start);
    if (length <= 0) continue;
    if (length < 0.7) {
      intervals.push({ time: segment.start + length / 2, strength: 0.003 });
      continue;
    }
    const inset = Math.min(0.28, length * 0.16);
    for (let time = segment.start + inset; time < segment.end - inset * 0.5; time += step) {
      intervals.push({ time, strength: 0.003 });
      if (intervals.length >= 8) return intervals;
    }
    if (intervals.every((event) => event.time < segment.start || event.time >= segment.end)) {
      intervals.push({ time: segment.start + length * 0.5, strength: 0.003 });
    }
  }
  return intervals.sort((a, b) => a.time - b.time).slice(0, 8);
}

function copyFaceLandmarks(faces: FaceLandmarkPoint[][]): FaceLandmarkPoint[][] {
  return faces.map((face) => face.map((point) => ({ ...point })));
}

function interpolateFaceLandmarks(
  output: FaceLandmarkPoint[][],
  from: FaceLandmarkPoint[][],
  to: FaceLandmarkPoint[][],
  progress: number,
): FaceLandmarkPoint[][] {
  if (from.length !== to.length || to.some((face, index) => face.length !== from[index]?.length)) {
    return copyFaceLandmarks(to);
  }
  while (output.length > to.length) output.pop();
  for (let faceIndex = 0; faceIndex < to.length; faceIndex += 1) {
    const targetFace = to[faceIndex];
    const fromFace = from[faceIndex];
    const currentFace = output[faceIndex] ?? (output[faceIndex] = []);
    while (currentFace.length > targetFace.length) currentFace.pop();
    for (let pointIndex = 0; pointIndex < targetFace.length; pointIndex += 1) {
      const a = fromFace[pointIndex];
      const b = targetFace[pointIndex];
      const point = currentFace[pointIndex] ?? (currentFace[pointIndex] = { x: 0, y: 0 });
      point.x = a.x + (b.x - a.x) * progress;
      point.y = a.y + (b.y - a.y) * progress;
      if (a.z !== undefined || b.z !== undefined) point.z = (a.z ?? 0) + ((b.z ?? 0) - (a.z ?? 0)) * progress;
      else delete point.z;
    }
  }
  return output;
}

function estimateSkinAnchors(frame: ImageData): MotionAnalysisFrame['person'] {
  const { data, width, height } = frame;
  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  let count = 0;
  let weightedX = 0;
  let weightedY = 0;
  for (let y = 0; y < height; y += 2) {
    for (let x = 0; x < width; x += 2) {
      const offset = (y * width + x) * 4;
      const red = data[offset] ?? 0;
      const green = data[offset + 1] ?? 0;
      const blue = data[offset + 2] ?? 0;
      const skinLike = red > 58 && green > 30 && blue > 14 && red - green > 8 && green - blue > 4 && red / Math.max(1, green) < 1.72;
      if (!skinLike) continue;
      count += 1;
      weightedX += x;
      weightedY += y;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }
  if (count < 12) return undefined;
  const centerX = weightedX / count;
  const centerY = weightedY / count;
  const regionHeight = Math.max(8, maxY - minY);
  return {
    faceX: centerX,
    faceY: minY + regionHeight * 0.24,
    torsoX: centerX,
    torsoY: Math.min(height - 1, Math.max(centerY + regionHeight * 0.48, minY + regionHeight * 0.72)),
  };
}

async function analyzeAudioPeaks(file: File, videoUrl: string, duration: number): Promise<TimedPeak[]> {
  if (typeof window === 'undefined' || typeof window.AudioContext === 'undefined') return [];
  // Decoding a video blob into RAM is expensive and usually fails; sample its audio track as media instead.
  if (!file.type.startsWith('audio/') || file.size > 64 * 1024 * 1024) {
    return analyzeMediaElementAudioPeaks(videoUrl, duration);
  }
  const context = new window.AudioContext();
  try {
    const buffer = await context.decodeAudioData(await file.arrayBuffer());
    const windowSize = Math.max(512, Math.floor(buffer.sampleRate * 0.08));
    const energies: TimedPeak[] = [];
    let energySum = 0;
    let sampleCount = 0;
    for (let start = 0; start < buffer.length; start += windowSize) {
      const end = Math.min(buffer.length, start + windowSize);
      let sumSquares = 0;
      let count = 0;
      for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
        const samples = buffer.getChannelData(channel);
        for (let index = start; index < end; index += 1) {
          sumSquares += samples[index] * samples[index];
          count += 1;
        }
      }
      const rms = count > 0 ? Math.sqrt(sumSquares / count) : 0;
      energies.push({ time: start / buffer.sampleRate, strength: rms });
      energySum += rms;
      sampleCount += 1;
    }

    const average = sampleCount > 0 ? energySum / sampleCount : 0;
    const threshold = Math.max(0.08, average * 2.1);
    const localPeaks = energies.filter((peak, index) =>
      peak.strength >= threshold &&
      peak.strength >= (energies[index - 1]?.strength ?? 0) &&
      peak.strength >= (energies[index + 1]?.strength ?? 0));
    const peaks = pickTimedPeaks(localPeaks, threshold, 0.42, 8);
    return peaks.length > 0 ? peaks : pickTimedPeaks(energies, 0.045, 0.65, 3);
  } catch {
    // Some video containers cannot be decoded as buffers, so analyze their live audio track below.
  } finally {
    void context.close();
  }
  return analyzeMediaElementAudioPeaks(videoUrl, duration);
}

function waitForVideoMetadata(video: HTMLVideoElement): Promise<void> {
  if (video.readyState >= 1) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => reject(new Error('Video metadata timed out.')), 10000);
    video.addEventListener('loadedmetadata', () => {
      window.clearTimeout(timeout);
      resolve();
    }, { once: true });
    video.addEventListener('error', () => {
      window.clearTimeout(timeout);
      reject(new Error('Video metadata could not be loaded.'));
    }, { once: true });
  });
}

function seekVideoTo(video: HTMLVideoElement, time: number): Promise<void> {
  if (video.readyState >= 2 && Math.abs(video.currentTime - time) < 0.003) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => reject(new Error('Video frame seek timed out.')), 5000);
    video.addEventListener('seeked', () => {
      window.clearTimeout(timeout);
      resolve();
    }, { once: true });
    video.currentTime = time;
  });
}

function seekVideoFrameNonBlocking(video: HTMLVideoElement, time: number, signal: AbortSignal, timeoutMs = 650): Promise<void> {
  if (signal.aborted) return Promise.resolve();
  if (video.readyState >= 2 && Math.abs(video.currentTime - time) < 0.004) return Promise.resolve();
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      video.removeEventListener('seeked', done);
      signal.removeEventListener('abort', done);
      resolve();
    };
    const timeout = window.setTimeout(done, timeoutMs);
    video.addEventListener('seeked', done, { once: true });
    signal.addEventListener('abort', done, { once: true });
    try {
      video.currentTime = time;
    } catch {
      done();
    }
  });
}

async function analyzeMediaElementAudioPeaks(videoUrl: string, duration: number): Promise<TimedPeak[]> {
  if (typeof window === 'undefined' || typeof window.AudioContext === 'undefined' || !videoUrl) return [];
  const context = new window.AudioContext();
  const video = document.createElement('video');
  let source: MediaElementAudioSourceNode | null = null;
  try {
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    const silence = context.createGain();
    silence.gain.value = 0;
    video.preload = 'auto';
    video.muted = false;
    video.volume = 1;
    video.playbackRate = 4;
    video.playsInline = true;
    video.crossOrigin = 'anonymous';
    video.src = videoUrl;
    video.load();
    source = context.createMediaElementSource(video);
    source.connect(analyser);
    analyser.connect(silence);
    silence.connect(context.destination);
    await waitForVideoMetadata(video);
    await context.resume();
    await video.play();

    const samples = new Float32Array(analyser.fftSize);
    const windowPeaks = new Map<number, number>();
    while (!video.ended && video.currentTime < duration) {
      analyser.getFloatTimeDomainData(samples);
      let sumSquares = 0;
      for (const value of samples) sumSquares += value * value;
      const rms = Math.sqrt(sumSquares / samples.length);
      const bucketIndex = Math.floor(video.currentTime / 0.08);
      windowPeaks.set(bucketIndex, Math.max(windowPeaks.get(bucketIndex) ?? 0, rms));
      await new Promise((resolve) => window.setTimeout(resolve, 30));
    }

    const energies = [...windowPeaks.entries()].map(([window, strength]) => ({ time: window * 0.08, strength }));
    const average = energies.reduce((sum, peak) => sum + peak.strength, 0) / Math.max(1, energies.length);
    const threshold = Math.max(0.055, average * 2.1);
    const localPeaks = energies.filter((peak, index) =>
      peak.strength >= threshold &&
      peak.strength >= (energies[index - 1]?.strength ?? 0) &&
      peak.strength >= (energies[index + 1]?.strength ?? 0));
    return pickTimedPeaks(localPeaks, threshold, 0.42, 8);
  } catch {
    return [];
  } finally {
    video.pause();
    video.removeAttribute('src');
    video.load();
    source?.disconnect();
    void context.close();
  }
}

export default function App() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewStageRef = useRef<HTMLDivElement | null>(null);
  const canvasAspectRef = useRef<{ w: number; h: number }>({ w: 1280, h: 720 });
  const [previewDisplaySize, setPreviewDisplaySize] = useState<{ width: number; height: number } | null>(null);
  const renderTransformRef = useRef(new DOMMatrix());
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaBinInputRef = useRef<HTMLInputElement | null>(null);
  const projectFileInputRef = useRef<HTMLInputElement | null>(null);
  const relinkFileInputRef = useRef<HTMLInputElement | null>(null);
  const relinkTargetIdRef = useRef<string | null>(null);
  const sourceFileRef = useRef<File | null>(null);
  const videoPathRef = useRef<string>('');
  const currentProjectIdRef = useRef<string>('');
  const currentProjectNameRef = useRef<string>('');
  const videoBlobDirtyRef = useRef<boolean>(false);
  const isSavingPersistentRef = useRef<boolean>(false);
  const persistProjectRef = useRef<((options?: { forceVideoBlob?: boolean; isManual?: boolean }) => Promise<void>) | null>(null);
  const videoUrlRef = useRef<string | null>(null);
  const audioFileRef = useRef<File | null>(null);
  const chromaBackgroundFileRef = useRef<File | null>(null);
  const pendingProjectRestoreRef = useRef<PendingProjectRestore | null>(null);
  const restoreProjectRef = useRef<((video: HTMLVideoElement, pending: PendingProjectRestore) => Promise<void>) | null>(null);
  const layersRef = useRef(createFxLayers(1280, 720));
  const chromaForegroundCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const chromaBackgroundMediaRef = useRef<HTMLImageElement | HTMLVideoElement | null>(null);
  const chromaBackgroundUrlRef = useRef<string | null>(null);
  const faceLandmarkerRef = useRef<FaceLandmarker | null>(null);
  const faceLandmarkerPromiseRef = useRef<Promise<FaceLandmarker> | null>(null);
  const poseLandmarkerRef = useRef<PoseLandmarker | null>(null);
  const poseLandmarkerPromiseRef = useRef<Promise<PoseLandmarker> | null>(null);
  const imageSegmenterRef = useRef<ImageSegmenter | null>(null);
  const imageSegmenterPromiseRef = useRef<Promise<ImageSegmenter> | null>(null);
  const subjectMaskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const subjectMaskFromRef = useRef<Float32Array | null>(null);
  const subjectMaskToRef = useRef<Float32Array | null>(null);
  const subjectMaskWidthRef = useRef(0);
  const subjectMaskHeightRef = useRef(0);
  const subjectMaskLabelIndexRef = useRef(-1);
  const subjectMaskStepRef = useRef(0);
  const subjectMaskImageDataRef = useRef<ImageData | null>(null);
  const subjectInferenceFrameRef = useRef(0);
  const lastSubjectInferenceTimeRef = useRef<number | null>(null);
  const motionEchoBufferRef = useRef<MotionEchoBuffer | null>(null);
  const cinemaCompositorRef = useRef<CinemaCompositorState | null>(null);
  const previousSurfaceTargetsRef = useRef(new Map<number, { x: number; y: number; time: number }>());
  const markVelocitiesRef = useRef(new Map<number, { x: number; y: number }>());
  const faceLandmarksRef = useRef<FaceLandmarkPoint[][]>([]);
  const lastFaceDetectionTimeRef = useRef<number | null>(null);
  const lastFaceVideoFrameTimeRef = useRef<number | null>(null);
  const faceVideoFrameCountRef = useRef(0);
  const faceInterpolationFromRef = useRef<FaceLandmarkPoint[][]>([]);
  const faceInterpolationToRef = useRef<FaceLandmarkPoint[][]>([]);
  const faceInterpolationStepRef = useRef(0);
  const opticalSurfaceAnchorsRef = useRef(new Map<number, OpticalSurfaceAnchor>());
  const opticalSurfaceTrackersRef = useRef(new Map<number, OpticalSurfaceTrackerState>());
  const cleanVideoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const surfaceTargetsRef = useRef(new Map<number, VfxSurfaceTarget>());
  const faceTrackersRef = useRef(new Map<number, { faceX: number; faceY: number; landmarkIndex: number }>());
  const latestFaceTargetsRef = useRef(new Map<number, FaceVfxTarget>());
  const objectRemovalDraftRef = useRef<ObjectRemovalDraft | null>(null);
  const paintStrokeDraftRef = useRef<PaintStrokeDraft | null>(null);
  const cloneStampSourceRef = useRef<{ x: number; y: number } | null>(null);
  const pendingPuppetPinKindRef = useRef<NonNullable<VfxMark['puppetPin']>['kind']>('position');
  const pendingRotoToolRef = useRef<NonNullable<VfxMark['rotoMode']> | null>(null);
  const panBehindDragRef = useRef<{ id: number; pointerId: number; startX: number; startY: number; offsetX: number; offsetY: number } | null>(null);
  const previewToolGestureRef = useRef<{
    pointerId: number;
    tool: AfterEffectsToolId;
    clientX: number;
    clientY: number;
    initialViewport: { x: number; y: number; zoom: number; rotation: number };
  } | null>(null);
  const titlePlacementArmedRef = useRef(false);
  const pendingTitleRef = useRef<VfxTitle | null>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const exportFileHandleRef = useRef<ExportFileHandle | null>(null);
  const rafRef = useRef<number>(0);
  const renderDirtyRef = useRef(true);
  const startTimeRef = useRef<number>(0);
  const exportStateRef = useRef<ExportState | null>(null);
  const projectMediaRef = useRef<ProjectMediaItem[]>([]);
  const projectMediaIdRef = useRef(0);
  const playbackActiveRef = useRef(false);
  const playbackDirectionRef = useRef<1 | -1>(1);
  const playbackShuttleMultiplierRef = useRef(1);
  const playbackSegmentIdRef = useRef<number | null>(null);
  const playbackFrameTimestampRef = useRef<number | null>(null);
  const reverseSeekingRef = useRef(false);
  const editHistoryRef = useRef<{
    past: EditHistorySnapshot[];
    future: EditHistorySnapshot[];
    current: EditHistorySnapshot | null;
    restoring: boolean;
  }>({ past: [], future: [], current: null, restoring: false });

  const [hasVideo, setHasVideo] = useState(false);
  const [editHistoryAvailability, setEditHistoryAvailability] = useState({ canUndo: false, canRedo: false });
  const [updateReady, setUpdateReady] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<AutoFxUpdateStatus>({ state: 'idle', progress: 0 });
  const [updateModalDismissed, setUpdateModalDismissed] = useState(false);
  const [projectAspectRatio, setProjectAspectRatio] = useState<ProjectAspectRatio>('16:9');
  const [isAspectRatioModalOpen, setIsAspectRatioModalOpen] = useState(true);
  const [hasSelectedProjectFormat, setHasSelectedProjectFormat] = useState(false);
  const [projectMedia, setProjectMedia] = useState<ProjectMediaItem[]>([]);
  const [isMediaBinDragOver, setIsMediaBinDragOver] = useState(false);
  const [isPreviewDragOver, setIsPreviewDragOver] = useState(false);
  const [isMediaBinCollapsed, setIsMediaBinCollapsed] = useState(false);
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('media');
  const [mediaBinMessage, setMediaBinMessage] = useState('');
  const [videoName, setVideoName] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [inPoint, setInPoint] = useState<number | null>(null);
  const [outPoint, setOutPoint] = useState<number | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [activeFilter, setActiveFilter] = useState<FilterId>('none');
  const [activeOverlay, setActiveOverlay] = useState<OverlayId>('none');
  const [shakeIntensity, setShakeIntensity] = useState(MAX_SHAKE_PX);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgressPct, setExportProgressPct] = useState(0);
  const exportLoopAbortRef = useRef<(() => void) | null>(null);
  const timelineClipboardRef = useRef<TimelineClipboard>(new TimelineClipboard());
  const [canPasteTimelineItem, setCanPasteTimelineItem] = useState(false);
  const timelineActionHandlersRef = useRef<{
    split: () => void;
    cut: () => void;
    copy: () => void;
    paste: () => void;
    duplicate: () => void;
  }>({
    split: () => {},
    cut: () => {},
    copy: () => {},
    paste: () => {},
    duplicate: () => {},
  });
  const [isExportSettingsOpen, setIsExportSettingsOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [language, setLanguage] = useState<'es' | 'en'>(() => window.localStorage.getItem('autofx-language') === 'en' ? 'en' : 'es');
  const [turboRenderConfig, setTurboRenderConfig] = useState<TurboRenderConfig>(() => loadSavedTurboRenderConfig());
  const turboRenderConfigRef = useRef<TurboRenderConfig>(turboRenderConfig);
  turboRenderConfigRef.current = turboRenderConfig;
  const turboRenderEngineRef = useRef<TurboRenderEngine | null>(null);
  const [turboRenderCaps, setTurboRenderCaps] = useState<TurboRenderCapabilities>({
    webgl2: false,
    webcodecs: false,
    hardwareEncode: false,
    gpuRenderer: 'Inicializando…',
  });
  useEffect(() => {
    try {
      const engine = new TurboRenderEngine();
      turboRenderEngineRef.current = engine;
      setTurboRenderCaps(engine.getCapabilities());
      const timer = window.setTimeout(() => {
        if (turboRenderEngineRef.current) setTurboRenderCaps(turboRenderEngineRef.current.getCapabilities());
      }, 650);
      return () => {
        window.clearTimeout(timer);
        engine.dispose();
        turboRenderEngineRef.current = null;
      };
    } catch {
      return undefined;
    }
  }, []);
  useEffect(() => {
    saveTurboRenderConfig(turboRenderConfig);
  }, [turboRenderConfig]);
  const updateTurboRenderConfig = useCallback((patch: Partial<TurboRenderConfig>) => {
    setTurboRenderConfig((prev) => normalizeTurboRenderConfig({
      ...prev,
      ...patch,
      colorGrade: patch.colorGrade ? { ...prev.colorGrade, ...patch.colorGrade } : prev.colorGrade,
    }));
    renderDirtyRef.current = true;
  }, []);
  const previewPlaybackQuality: PreviewQuality = turboRenderConfig.previewQuality;
  const setPreviewPlaybackQuality = useCallback((quality: PreviewQuality) => {
    updateTurboRenderConfig({ previewQuality: quality });
  }, [updateTurboRenderConfig]);
  const turboEngineRef = useRef<TurboEngine | null>(null);
  if (!turboEngineRef.current) {
    turboEngineRef.current = new TurboEngine(loadSavedTurboMode());
  }
  const [turboStats, setTurboStats] = useState<TurboStats>(() => turboEngineRef.current!.getStats(0));
  useEffect(() => {
    const engine = turboEngineRef.current;
    if (!engine) return undefined;
    return engine.subscribe((stats) => setTurboStats(stats));
  }, []);
  const handleTurboModeChange = useCallback((mode: TurboMode) => {
    saveTurboMode(mode);
    turboEngineRef.current?.setMode(mode);
    renderDirtyRef.current = true;
  }, []);
  const handleClearTurboCache = useCallback(() => {
    turboEngineRef.current?.clearAll();
    renderDirtyRef.current = true;
  }, []);
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(() => window.localStorage.getItem('autofx-auto-save') !== 'false');
  const [autoSaveAvailable, setAutoSaveAvailable] = useState(false);
  const [autoSaveTimestamp, setAutoSaveTimestamp] = useState<number | null>(null);
  const [recentProjects, setRecentProjects] = useState<PersistentProjectSummary[]>([]);
  const [recentProjectsLoading, setRecentProjectsLoading] = useState(true);
  const [missingVideoState, setMissingVideoState] = useState<{
    projectId: string;
    projectName: string;
    previousVideoName: string;
    project: AutoFxProject;
  } | null>(null);
  const autoSaveSnapshotRef = useRef<AutoSaveSnapshot | null>(null);
  const isElectronMode = isElectronProjectsAvailable();
  const [exportFrameRate, setExportFrameRate] = useState<ExportFrameRate>(30);
  const [exportQuality, setExportQuality] = useState<ExportQuality>('better');
  const [exportFileName, setExportFileName] = useState('autofx-export');
  const [exportDestinationName, setExportDestinationName] = useState('Descargas del navegador');
  const [isOpeningProject, setIsOpeningProject] = useState(false);
  const [isSavingProject, setIsSavingProject] = useState(false);
  const [projectError, setProjectError] = useState<string | null>(null);
  const [isAutoEditing, setIsAutoEditing] = useState(false);
  const [autoEditMessage, setAutoEditMessage] = useState('');
  const [autoEditProgress, setAutoEditProgress] = useState(0);
  const [autoTrackBusy, setAutoTrackBusy] = useState(false);
  const [autoTrackProgress, setAutoTrackProgress] = useState(0);
  const [autoVfxStage, setAutoVfxStage] = useState<AutoVfxStage>('idle');
  const [autoVfxMessage, setAutoVfxMessage] = useState('');
  const [autoVfxError, setAutoVfxError] = useState<AutoVfxErrorState | null>(null);
  const [autoEditToast, setAutoEditToast] = useState('');
  const [autoEditStyle, setAutoEditStyle] = useState<AutoEditStyle>('action');
  const [faceTrackingStatus, setFaceTrackingStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [faceTrackingError, setFaceTrackingError] = useState<string | null>(null);
  const [exportResolution, setExportResolution] = useState<ExportResolution>(() => {
    const value = window.localStorage.getItem('autofx-export-resolution');
    return value === '720p' || value === '4k' ? value : '1080p';
  });
  const [exportError, setExportError] = useState<string | null>(null);
  const [activeVfx, setActiveVfx] = useState<VfxId | null>(null);
  const [activeEditorTool, setActiveEditorTool] = useState<AfterEffectsToolId>('selection');
  const [automaticEffectIntegration, setAutomaticEffectIntegration] = useState(true);
  const [muzzleRelightingEnabled, setMuzzleRelightingEnabled] = useState(true);
  const [titlePlacementArmed, setTitlePlacementArmed] = useState(false);
  const [objectRemovalMode, setObjectRemovalMode] = useState<'brush' | 'rectangle'>('brush');
  const [objectRemovalBrushSize, setObjectRemovalBrushSize] = useState(34);
  const [objectRemovalDraft, setObjectRemovalDraft] = useState<ObjectRemovalDraft | null>(null);
  const [activeWeapon, setActiveWeapon] = useState<WeaponId>('pistol9mm');
  const [activeBurstMode, setActiveBurstMode] = useState<WeaponBurstMode>('single');
  const [activeFiringAngle, setActiveFiringAngle] = useState<FiringAngle>('right');
  const [activeHollywoodPreset, setActiveHollywoodPreset] = useState<HollywoodVfxPreset | null>(null);
  const [selectedMuzzlePresetId, setSelectedMuzzlePresetId] = useState<string | null>(null);
  const [selectedAction50Preset, setSelectedAction50Preset] = useState<ActionPack50Preset | null>(null);
  const selectedAction50Ref = useRef<ActionPack50Preset | null>(null);
  selectedAction50Ref.current = selectedAction50Preset;
  const mochaOpenCvStatus: 'idle' | 'loading' | 'ready' | 'error' = getLoadedOpenCv() ? 'ready' : 'idle';
  const [mochaDrawMode, setMochaDrawMode] = useState(false);
  const [mochaDraftCorners, setMochaDraftCorners] = useState<MochaPoint[]>([]);
  const [mochaTrackingMarkId, setMochaTrackingMarkId] = useState<number | null>(null);
  const [mochaStatusMessage, setMochaStatusMessage] = useState('');
  const mochaDrawModeRef = useRef(false);
  mochaDrawModeRef.current = mochaDrawMode;
  const mochaDraftCornersRef = useRef<MochaPoint[]>([]);
  mochaDraftCornersRef.current = mochaDraftCorners;
  const mochaCursorPointRef = useRef<MochaPoint | null>(null);
  const mochaTrackingMarkIdRef = useRef<number | null>(null);
  mochaTrackingMarkIdRef.current = mochaTrackingMarkId;
  const mochaSessionsRef = useRef<Map<number, MochaOpenCvSession>>(new Map());
  const mochaEffectCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mochaWarpCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mochaLastUiSyncRef = useRef(0);
  const mochaTrackAbortRef = useRef<AbortController | null>(null);
  const mochaDraggingCornerRef = useRef<{ markId: number; cornerIndex: number; pointerId: number } | null>(null);
  const [bodyLockBusy, setBodyLockBusy] = useState(false);
  const [bodyLockStatus, setBodyLockStatus] = useState('');
  const [showBodySkeletonOverlay, setShowBodySkeletonOverlay] = useState(false);
  const showBodySkeletonOverlayRef = useRef(false);
  showBodySkeletonOverlayRef.current = showBodySkeletonOverlay;
  const bodyTrackersRef = useRef<Map<number, { centerX: number; centerY: number }>>(new Map());
  const latestBodyTargetsRef = useRef<Map<number, BodyVfxTarget>>(new Map());
  const smoothedBodyTargetsRef = useRef<Map<number, BodyVfxTarget>>(new Map());
  const lastValidBodyTargetsRef = useRef<Map<number, { target: BodyVfxTarget; time: number }>>(new Map());
  const bodyBakeAbortRef = useRef<AbortController | null>(null);
  const [bodyBakeBusy, setBodyBakeBusy] = useState(false);
  const [activeEyeVfxMode, setActiveEyeVfxMode] = useState<EyeVfxMode>('fire');
  const [horrorEyeColor, setHorrorEyeColor] = useState<HorrorEyeColorSettings>(() => {
    try {
      const raw = window.localStorage.getItem('autofx-horror-eye-color');
      return raw ? normalizeHorrorEyeColor(JSON.parse(raw) as Partial<HorrorEyeColorSettings>) : DEFAULT_HORROR_EYE_COLOR;
    } catch {
      return DEFAULT_HORROR_EYE_COLOR;
    }
  });
  const horrorEyeColorRef = useRef<HorrorEyeColorSettings>(horrorEyeColor);
  horrorEyeColorRef.current = horrorEyeColor;
  useEffect(() => {
    try {
      window.localStorage.setItem('autofx-horror-eye-color', JSON.stringify(horrorEyeColor));
    } catch {
      // ignore storage quota errors
    }
  }, [horrorEyeColor]);
  const [viewerZoom, setViewerZoom] = useState(1);
  const viewerZoomRef = useRef(1);
  viewerZoomRef.current = viewerZoom;
  const [viewerPan, setViewerPan] = useState({ x: 0, y: 0 });
  const viewerPanRef = useRef({ x: 0, y: 0 });
  viewerPanRef.current = viewerPan;
  const [viewerRotation, setViewerRotation] = useState(0);
  const [viewerPanMode, setViewerPanMode] = useState(false);
  const viewerPanModeRef = useRef(false);
  viewerPanModeRef.current = viewerPanMode;
  const viewerPanDragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startPanX: number;
    startPanY: number;
  } | null>(null);
  const [onionSkinEnabled, setOnionSkinEnabled] = useState(false);
  const onionSkinEnabledRef = useRef(false);
  onionSkinEnabledRef.current = onionSkinEnabled;
  const [onionSkinOpacity, setOnionSkinOpacity] = useState(0.38);
  const onionSkinOpacityRef = useRef(0.38);
  onionSkinOpacityRef.current = onionSkinOpacity;
  const [traceTranslucent, setTraceTranslucent] = useState(false);
  const traceTranslucentRef = useRef(false);
  traceTranslucentRef.current = traceTranslucent;
  const [autoAdvanceFrames, setAutoAdvanceFrames] = useState<0 | 1 | 2 | 3>(0);
  const autoAdvanceFramesRef = useRef<0 | 1 | 2 | 3>(0);
  autoAdvanceFramesRef.current = autoAdvanceFrames;
  const onionPrevFrameCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const onionPrevMarkPosRef = useRef<{ x: number; y: number } | null>(null);
  const lastValidFaceRef = useRef<{ landmarks: FaceLandmarkPoint[][]; time: number } | null>(null);
  const [hasDetectedEyes, setHasDetectedEyes] = useState(false);
  const hasDetectedEyesRef = useRef(false);
  const clampViewerPan = useCallback((zoom: number, pan: { x: number; y: number }) => {
    if (zoom <= 1.01) return { x: 0, y: 0 };
    const size = previewDisplaySize;
    const maxPanX = size ? (size.width * (zoom - 1)) / 2 : 600;
    const maxPanY = size ? (size.height * (zoom - 1)) / 2 : 400;
    return {
      x: Math.max(-maxPanX, Math.min(maxPanX, pan.x)),
      y: Math.max(-maxPanY, Math.min(maxPanY, pan.y)),
    };
  }, [previewDisplaySize]);
  const handleViewerZoomChange = useCallback((nextZoom: number) => {
    const clampedZoom = Math.max(1, Math.min(5, Number(nextZoom.toFixed(2))));
    setViewerZoom(clampedZoom);
    if (clampedZoom <= 1.01) {
      setViewerPan({ x: 0, y: 0 });
      setViewerPanMode(false);
    } else {
      const ratio = viewerZoomRef.current > 0 ? clampedZoom / viewerZoomRef.current : 1;
      setViewerPan((prev) => clampViewerPan(clampedZoom, { x: prev.x * ratio, y: prev.y * ratio }));
    }
  }, [clampViewerPan]);
  const handleResetViewerView = useCallback(() => {
    setViewerZoom(1);
    setViewerPan({ x: 0, y: 0 });
    setViewerRotation(0);
    setViewerPanMode(false);
  }, []);
  const captureOnionFrame = useCallback(() => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || video.videoWidth <= 0 || video.videoHeight <= 0) return;
    let snap = onionPrevFrameCanvasRef.current;
    if (!snap) {
      snap = document.createElement('canvas');
      onionPrevFrameCanvasRef.current = snap;
    }
    const maxW = 960;
    const scale = Math.min(1, maxW / Math.max(1, video.videoWidth));
    const sw = Math.max(1, Math.round(video.videoWidth * scale));
    const sh = Math.max(1, Math.round(video.videoHeight * scale));
    if (snap.width !== sw || snap.height !== sh) {
      snap.width = sw;
      snap.height = sh;
    }
    const snapCtx = snap.getContext('2d');
    if (snapCtx) {
      snapCtx.clearRect(0, 0, sw, sh);
      drawVideoCoverFrame(snapCtx, video, sw, sh);
    }
    const selId = selectedVfxMarkIdRef.current;
    const baseCanvas = canvasRef.current;
    if (selId !== null && baseCanvas && baseCanvas.width > 0 && baseCanvas.height > 0) {
      const selMark = marksRef.current.find((m) => m.id === selId);
      if (selMark) {
        const tf = getVfxMarkTransformAtTime(selMark, video.currentTime);
        onionPrevMarkPosRef.current = { x: tf.x / baseCanvas.width, y: tf.y / baseCanvas.height };
      } else {
        onionPrevMarkPosRef.current = null;
      }
    } else {
      onionPrevMarkPosRef.current = null;
    }
  }, []);
  const [levitation, setLevitation] = useState<LevitationSettings>(() => {
    try {
      const raw = window.localStorage.getItem('autofx-levitation');
      return raw ? normalizeLevitation(JSON.parse(raw) as Partial<LevitationSettings>) : DEFAULT_LEVITATION;
    } catch {
      return DEFAULT_LEVITATION;
    }
  });
  const levitationRef = useRef<LevitationSettings>(levitation);
  levitationRef.current = levitation;
  const levitationBuffersRef = useRef<LevitationBuffers | null>(null);
  const [subjectAiStatus, setSubjectAiStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  useEffect(() => {
    try {
      window.localStorage.setItem('autofx-levitation', JSON.stringify(levitation));
    } catch {
      // ignore storage quota errors
    }
  }, [levitation]);
  const [fireHands, setFireHands] = useState<FireHandsSettings>(() => {
    try {
      const raw = window.localStorage.getItem('autofx-fire-hands');
      return raw ? normalizeFireHands(JSON.parse(raw) as Partial<FireHandsSettings>) : DEFAULT_FIRE_HANDS;
    } catch {
      return DEFAULT_FIRE_HANDS;
    }
  });
  const fireHandsRef = useRef<FireHandsSettings>(fireHands);
  fireHandsRef.current = fireHands;
  const fireHandsStateRef = useRef<FireHandsState | null>(null);
  const [poseAiStatus, setPoseAiStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  useEffect(() => {
    try {
      window.localStorage.setItem('autofx-fire-hands', JSON.stringify(fireHands));
    } catch {
      // ignore storage quota errors
    }
  }, [fireHands]);
  const [firePinArmed, setFirePinArmed] = useState(false);
  const firePinArmedRef = useRef(false);
  firePinArmedRef.current = firePinArmed;

  const [bulletBlood, setBulletBlood] = useState<BulletBloodSettings>(() => {
    try {
      const raw = window.localStorage.getItem('autofx-bullet-blood');
      return raw ? normalizeBulletBlood(JSON.parse(raw) as Partial<BulletBloodSettings>) : DEFAULT_BULLET_BLOOD;
    } catch {
      return DEFAULT_BULLET_BLOOD;
    }
  });
  const bulletBloodRef = useRef<BulletBloodSettings>(bulletBlood);
  bulletBloodRef.current = bulletBlood;
  const bulletBloodStateRef = useRef<BulletBloodState | null>(null);
  const [bulletBloodArmed, setBulletBloodArmed] = useState(false);
  const bulletBloodArmedRef = useRef(false);
  bulletBloodArmedRef.current = bulletBloodArmed;
  useEffect(() => {
    try {
      window.localStorage.setItem('autofx-bullet-blood', JSON.stringify(bulletBlood));
    } catch {
      // ignore storage quota errors
    }
  }, [bulletBlood]);

  const [teleport, setTeleport] = useState<TeleportSettings>(() => {
    try {
      const raw = window.localStorage.getItem('autofx-teleport');
      return raw ? normalizeTeleport(JSON.parse(raw) as Partial<TeleportSettings>) : DEFAULT_TELEPORT;
    } catch {
      return DEFAULT_TELEPORT;
    }
  });
  const teleportRef = useRef<TeleportSettings>(teleport);
  teleportRef.current = teleport;
  const teleportBuffersRef = useRef<TeleportBuffers | null>(null);
  useEffect(() => {
    try {
      window.localStorage.setItem('autofx-teleport', JSON.stringify(teleport));
    } catch {
      // ignore storage quota errors
    }
  }, [teleport]);

  const [horrorFx, setHorrorFx] = useState<HorrorFxSettings>(() => {
    try {
      const raw = window.localStorage.getItem('autofx-horror-fx');
      return raw ? normalizeHorrorFx(JSON.parse(raw) as Partial<HorrorFxSettings>) : DEFAULT_HORROR_FX;
    } catch {
      return DEFAULT_HORROR_FX;
    }
  });
  const horrorFxRef = useRef<HorrorFxSettings>(horrorFx);
  horrorFxRef.current = horrorFx;
  const horrorFxBuffersRef = useRef<HorrorFxBuffers | null>(null);
  useEffect(() => {
    try {
      window.localStorage.setItem('autofx-horror-fx', JSON.stringify(horrorFx));
    } catch {
      // ignore storage quota errors
    }
  }, [horrorFx]);
  const [autoWeapon, setAutoWeapon] = useState<AutoWeaponSettings>(() => {
    try {
      const raw = window.localStorage.getItem('autofx-auto-weapon');
      return raw ? normalizeAutoWeapon(JSON.parse(raw) as Partial<AutoWeaponSettings>) : DEFAULT_AUTO_WEAPON;
    } catch {
      return DEFAULT_AUTO_WEAPON;
    }
  });
  const autoWeaponRef = useRef<AutoWeaponSettings>(autoWeapon);
  autoWeaponRef.current = autoWeapon;
  const autoWeaponRuntimeRef = useRef<AutoWeaponRuntimeState | null>(null);
  useEffect(() => {
    try {
      window.localStorage.setItem('autofx-auto-weapon', JSON.stringify(autoWeapon));
    } catch {
      // ignore storage quota errors
    }
  }, [autoWeapon]);
  const handleAutoWeaponFireNow = useCallback(() => {
    autoWeaponRuntimeRef.current ??= createAutoWeaponRuntimeState();
    queueManualWeaponFire(autoWeaponRuntimeRef.current, autoWeaponRef.current.fireMode === 'burst' ? 3 : 1);
    lastPoseInferenceTimeRef.current = Number.NaN;
    renderDirtyRef.current = true;
  }, []);
  const handleAutoWeaponEjectCasingsNow = useCallback(() => {
    autoWeaponRuntimeRef.current ??= createAutoWeaponRuntimeState();
    const cnt = Math.max(1, Math.min(4, Math.round(autoWeaponRef.current.shellCountPerShot ?? 2)));
    queueManualShellEject(autoWeaponRuntimeRef.current, Math.max(2, cnt));
    renderDirtyRef.current = true;
  }, []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) return;
      if (event.code === 'KeyF' && autoWeaponRef.current.enabled) {
        event.preventDefault();
        handleAutoWeaponFireNow();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleAutoWeaponFireNow]);
  const [bodyTrackerSettings, setBodyTrackerSettings] = useState<BodyTrackerSettings>(DEFAULT_BODY_TRACKER_SETTINGS);
  const bodyTrackerSettingsRef = useRef<BodyTrackerSettings>(bodyTrackerSettings);
  bodyTrackerSettingsRef.current = bodyTrackerSettings;
  const bodyTrackerRef = useRef<BodyTracker | null>(null);
  const bodyTrackerLastAnchorRef = useRef<{ x: number; y: number; radius: number } | null>(null);
  const [bodyTrackerStatus, setBodyTrackerStatus] = useState<BodyTrackerStatus>('idle');
  const [bodyTrackerError, setBodyTrackerError] = useState<string | null>(null);
  const [bodyTrackerDelegate, setBodyTrackerDelegate] = useState<'GPU' | 'CPU' | null>(null);
  useEffect(() => () => {
    try {
      bodyTrackerRef.current?.dispose();
    } catch {
      // ignore cleanup errors
    }
    bodyTrackerRef.current = null;
  }, []);
  const handleBodyTrackerChange = useCallback((patch: Partial<BodyTrackerSettings>) => {
    setBodyTrackerSettings((prev) => {
      const next = { ...prev, ...patch };
      if (!prev.enabled && next.enabled) {
        const videoDur = Number.isFinite(videoRef.current?.duration) ? (videoRef.current?.duration ?? 0) : 0;
        if (next.startTime === undefined) next.startTime = 0;
        if (!next.duration || next.duration <= 0.2) next.duration = Math.max(6, videoDur);
        try {
          bodyTrackerRef.current ??= new BodyTracker();
          setBodyTrackerStatus('loading');
          setBodyTrackerError(null);
          void bodyTrackerRef.current.initialize().then((ok) => {
            const tracker = bodyTrackerRef.current;
            if (!tracker) return;
            setBodyTrackerStatus(ok ? 'ready' : 'error');
            setBodyTrackerError(tracker.getError());
            setBodyTrackerDelegate(tracker.getDelegate());
            renderDirtyRef.current = true;
          }).catch((err) => {
            setBodyTrackerStatus('error');
            setBodyTrackerError(err instanceof Error ? err.message : 'Error al iniciar BodyTracker');
          });
        } catch (err) {
          setBodyTrackerStatus('error');
          setBodyTrackerError(err instanceof Error ? err.message : 'Error al iniciar BodyTracker');
        }
        setSelectedStudioEffectId('body-track:0');
        setSelectedVfxMarkId(null);
        setSelectedSegmentId(null);
        setSelectedAudioClipId(null);
      }
      return next;
    });
    renderDirtyRef.current = true;
  }, []);
  const handleBodyTrackerOverlayFile = useCallback((file: File | null) => {
    try {
      bodyTrackerRef.current ??= new BodyTracker();
      bodyTrackerRef.current.setCustomOverlayFile(file);
      renderDirtyRef.current = true;
    } catch (err) {
      setBodyTrackerError(err instanceof Error ? err.message : 'No se pudo cargar el overlay.');
    }
  }, []);
  const [filmoraState, setFilmoraState] = useState<FilmoraCinemaState>(DEFAULT_FILMORA_STATE);
  const filmoraStateRef = useRef<FilmoraCinemaState>(filmoraState);
  filmoraStateRef.current = filmoraState;
  const filmoraBuffersRef = useRef<FilmoraRuntimeBuffers | null>(null);
  const handleFilmoraChange = useCallback((patch: Partial<FilmoraCinemaState>) => {
    setFilmoraState((prev) => ({ ...prev, ...patch }));
    renderDirtyRef.current = true;
  }, []);
  const handleFilmoraReset = useCallback(() => {
    setFilmoraState(DEFAULT_FILMORA_STATE);
    renderDirtyRef.current = true;
  }, []);
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (filmoraState.freezeFrame) {
      if (!v.paused) {
        v.pause();
        setIsPlaying(false);
      }
      return;
    }
    const clampedRate = Math.max(0.25, Math.min(4, filmoraState.playbackSpeed || 1));
    if (Math.abs(v.playbackRate - clampedRate) > 0.01) {
      v.playbackRate = clampedRate;
    }
  }, [filmoraState.playbackSpeed, filmoraState.freezeFrame]);
  const [backgroundChanger, setBackgroundChanger] = useState<BackgroundChangerSettings>(DEFAULT_BACKGROUND_CHANGER);
  const [qualityEnhancer, setQualityEnhancer] = useState<QualityEnhancerSettings>(DEFAULT_QUALITY_ENHANCER);
  const [cinemaPacks, setCinemaPacks] = useState<CinemaPacksState>(() => normalizeCinemaPacks(DEFAULT_CINEMA_PACKS));
  const [motionTrackEnabled, setMotionTrackEnabled] = useState(false);
  const [chromaEnabled, setChromaEnabled] = useState(false);
  const [chromaKeyColor, setChromaKeyColor] = useState('#00ff00');
  const [chromaPreset, setChromaPreset] = useState<'green' | 'blue' | 'custom'>('green');
  const [chromaSimilarity, setChromaSimilarity] = useState(40);
  const [chromaEdgeSmoothness, setChromaEdgeSmoothness] = useState(18);
  const [chromaEyedropperActive, setChromaEyedropperActive] = useState(false);
  const [chromaBackgroundName, setChromaBackgroundName] = useState('');
  const [vfxMarks, setVfxMarks] = useState<VfxMark[]>([]);
  const autoTrackBusyRef = useRef(false);
  const autoTrackAbortControllerRef = useRef<AbortController | null>(null);
  const pendingPngOverlayRef = useRef<VfxMark['pngOverlay'] | null>(null);
  const [segments, setSegments] = useState<VideoSegment[]>([]);
  const [selectedSegmentId, setSelectedSegmentId] = useState<number | null>(null);
  const [selectedAudioClipId, setSelectedAudioClipId] = useState<number | null>(null);
  const [videoVolume, setVideoVolume] = useState(100);
  const videoVolumeBeforeMuteRef = useRef(100);
  const [masterAudioLevel, setMasterAudioLevel] = useState(0);
  const [studioAudioSettings, setStudioAudioSettingsState] = useState<StudioAudioSettings>(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem('autofx-studio-audio') || 'null') as Partial<StudioAudioSettings> | null;
      return normalizeStudioAudioSettings(saved);
    } catch {
      return normalizeStudioAudioSettings(DEFAULT_STUDIO_AUDIO_SETTINGS);
    }
  });
  const [audioTrack, setAudioTrack] = useState<TimelineAudioTrack | null>(null);
  const [selectedVfxMarkId, setSelectedVfxMarkId] = useState<number | null>(null);
  const [selectedStudioEffectId, setSelectedStudioEffectId] = useState<string | null>(null);
  const [pendingKeyframePathMarkId, setPendingKeyframePathMarkId] = useState<number | null>(null);
  titlePlacementArmedRef.current = titlePlacementArmed;
  const [pendingTelekinesis, setPendingTelekinesis] = useState<VfxTelekinesisSource | null>(null);
  const vfxIdCounter = useRef(0);
  const autoEditToastTimerRef = useRef<number | null>(null);
  const segmentIdCounter = useRef(0);
  const audioClipIdCounter = useRef(0);
  const segmentsRef = useRef(segments);
  segmentsRef.current = segments;
  const audioTrackRef = useRef(audioTrack);
  audioTrackRef.current = audioTrack;
  const activeVfxRef = useRef(activeVfx);
  activeVfxRef.current = activeVfx;
  const projectAspectRatioRef = useRef(projectAspectRatio);
  projectAspectRatioRef.current = projectAspectRatio;

  const createEditSnapshot = useCallback((): EditHistorySnapshot => ({
    segments: segments.map((segment) => ({ ...segment })),
    audioTrack: audioTrack ? { ...audioTrack, clips: audioTrack.clips?.map((clip) => ({ ...clip })) } : null,
    vfxMarks: [...vfxMarks],
    fireHands: { ...fireHands, pins: fireHands.pins.map((pin) => ({ ...pin })), bodyClips: fireHands.bodyClips?.map((clip) => ({ ...clip })) },
    bulletBlood: { ...bulletBlood, wounds: bulletBlood.wounds.map((wound) => ({ ...wound })) },
    motionTrackers: new Map(Array.from(motionTrackersRef.current, ([id, tracker]) => [id, { ...tracker, template: new Uint8Array(tracker.template) } as MotionTrackerState])),
    trackedPositions: new Map(Array.from(trackedPositionsRef.current, ([id, position]) => [id, { ...position }])),
    faceTrackers: new Map(Array.from(faceTrackersRef.current, ([id, tracker]) => [id, { ...tracker }])),
  }), [audioTrack, bulletBlood, fireHands, segments, vfxMarks]);

  const refreshEditHistoryAvailability = useCallback(() => {
    const history = editHistoryRef.current;
    const canUndo = history.past.length > 0;
    const canRedo = history.future.length > 0;
    setEditHistoryAvailability((previous) => previous.canUndo === canUndo && previous.canRedo === canRedo
      ? previous
      : { canUndo, canRedo });
  }, []);

  useEffect(() => {
    const history = editHistoryRef.current;
    const next = createEditSnapshot();
    if (history.restoring) {
      history.current = next;
      history.restoring = false;
      refreshEditHistoryAvailability();
      return;
    }
    if (!history.current) {
      history.current = next;
      refreshEditHistoryAvailability();
      return;
    }
    history.past.push(history.current);
    if (history.past.length > 100) history.past.shift();
    history.current = next;
    history.future = [];
    refreshEditHistoryAvailability();
  }, [createEditSnapshot, refreshEditHistoryAvailability]);

  useEffect(() => {
    const stage = previewStageRef.current;
    if (!stage) return;
    const onFullscreenChange = () => setIsFullscreen(document.fullscreenElement === stage);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const recomputePreviewDisplaySize = useCallback((sourceW?: number, sourceH?: number) => {
    const stage = previewStageRef.current;
    if (!stage) return;
    const w = sourceW ?? canvasAspectRef.current.w;
    const h = sourceH ?? canvasAspectRef.current.h;
    if (w <= 0 || h <= 0) return;
    const padX = isFullscreen ? 48 : 8;
    const padY = isFullscreen ? 48 : 8;
    const availW = Math.max(120, stage.clientWidth - padX);
    const availH = Math.max(90, stage.clientHeight - padY);
    const ratio = w / h;
    let displayW = availW;
    let displayH = displayW / ratio;
    if (displayH > availH) {
      displayH = availH;
      displayW = displayH * ratio;
    }
    const nextW = Math.floor(displayW);
    const nextH = Math.floor(displayH);
    setPreviewDisplaySize((prev) => (prev && prev.width === nextW && prev.height === nextH ? prev : { width: nextW, height: nextH }));
  }, [isFullscreen]);

  useEffect(() => {
    const stage = previewStageRef.current;
    if (!stage) return;
    recomputePreviewDisplaySize();
    const observer = new ResizeObserver(() => recomputePreviewDisplaySize());
    observer.observe(stage);
    return () => observer.disconnect();
  }, [isMediaBinCollapsed, isFullscreen, hasVideo, recomputePreviewDisplaySize]);

  useEffect(() => {
    window.localStorage.setItem('autofx-language', language);
    window.localStorage.setItem('autofx-preview-quality', previewPlaybackQuality);
    window.localStorage.setItem('autofx-export-resolution', exportResolution);
    window.localStorage.setItem('autofx-auto-save', String(autoSaveEnabled));
  }, [autoSaveEnabled, exportResolution, language, previewPlaybackQuality]);

  useEffect(() => {
    applyStudioAudioSettings(studioAudioSettings);
    window.localStorage.setItem('autofx-studio-audio', JSON.stringify(studioAudioSettings));
  }, [studioAudioSettings]);

  useEffect(() => {
    const splashWindow = window as Window & {
      __afxUpdateSplash?: (value: number) => void;
      __afxFinishSplash?: () => void;
    };
    let active = true;
    const splashLogo = document.getElementById('afx-splash-logo') as HTMLImageElement | null;
    splashWindow.__afxUpdateSplash?.(28);
    const logoReady = new Promise<void>((resolve) => {
      if (!splashLogo || splashLogo.complete) {
        resolve();
        return;
      }
      splashLogo.addEventListener('load', () => resolve(), { once: true });
      splashLogo.addEventListener('error', () => resolve(), { once: true });
    });
    const fontsReady = Promise.resolve(document.fonts?.ready).then(() => undefined).catch(() => undefined);

    void (async () => {
      await logoReady;
      if (!active) return;
      splashWindow.__afxUpdateSplash?.(66);
      await Promise.race([fontsReady, new Promise<void>((resolve) => window.setTimeout(resolve, 1400))]);
      if (!active) return;
      splashWindow.__afxUpdateSplash?.(92);
      await new Promise<void>((resolve) => window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve())));
      if (!active) return;
      splashWindow.__afxUpdateSplash?.(100);
      window.setTimeout(() => {
        if (active) splashWindow.__afxFinishSplash?.();
      }, 180);
    })();

    return () => { active = false; };
  }, []);

  useEffect(() => {
    const updater = window.autoFxUpdater;
    const applyStatus = (status: AutoFxUpdateStatus) => {
      setUpdateStatus(status);
      setUpdateReady(status.state === 'ready');
      if (status.state === 'checking' || status.state === 'ready') setUpdateModalDismissed(false);
    };
    const unsubscribe = updater?.onUpdateState(applyStatus);
    void updater?.getUpdateStatus().then((status) => {
      if (status) applyStatus(status);
    }).catch(() => {});
    return () => unsubscribe?.();
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setMasterAudioLevel(getMasterAudioLevel()), 90);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (video && hasVideo) connectMediaElementAudio(video, videoVolume / 100);
  }, [hasVideo, videoVolume]);

  useEffect(() => {
    let mounted = true;
    void readAutoSave().then((snapshot) => {
      if (!mounted || !snapshot?.video || !snapshot.project) return;
      autoSaveSnapshotRef.current = snapshot;
      setAutoSaveAvailable(true);
      setAutoSaveTimestamp(snapshot.savedAt);
    }).catch(() => {});
    return () => { mounted = false; };
  }, []);

  const refreshRecentProjects = useCallback(async () => {
    try {
      const entries = await listProjectsPersistent();
      setRecentProjects(entries);
    } catch {
      // Keep current list on transient read failure.
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    void listProjectsPersistent().then((entries) => {
      if (mounted) setRecentProjects(entries);
    }).catch(() => {}).finally(() => {
      if (mounted) setRecentProjectsLoading(false);
    });
    return () => { mounted = false; };
  }, []);

  // Estado en refs para el loop de animación sin reiniciarlo
  const filterRef = useRef(activeFilter);
  const overlayRef = useRef(activeOverlay);
  const shakeRef = useRef(shakeIntensity);
  filterRef.current = activeFilter;
  overlayRef.current = activeOverlay;
  shakeRef.current = shakeIntensity;
  const marksRef = useRef(vfxMarks);
  marksRef.current = vfxMarks;
  const pendingTelekinesisRef = useRef(pendingTelekinesis);
  pendingTelekinesisRef.current = pendingTelekinesis;
  const pendingKeyframePathRef = useRef<{ markId: number; startX: number; startY: number; startTime: number } | null>(null);
  const motionTrackEnabledRef = useRef(motionTrackEnabled);
  motionTrackEnabledRef.current = motionTrackEnabled;
  const automaticEffectIntegrationRef = useRef(automaticEffectIntegration);
  automaticEffectIntegrationRef.current = automaticEffectIntegration;
  const muzzleRelightingEnabledRef = useRef(muzzleRelightingEnabled);
  muzzleRelightingEnabledRef.current = muzzleRelightingEnabled;
  const backgroundChangerRef = useRef<BackgroundChangerSettings>(backgroundChanger);
  backgroundChangerRef.current = backgroundChanger;
  const qualityEnhancerRef = useRef<QualityEnhancerSettings>(qualityEnhancer);
  qualityEnhancerRef.current = qualityEnhancer;
  const cinemaPacksRef = useRef<CinemaPacksState>(cinemaPacks);
  cinemaPacksRef.current = cinemaPacks;
  const poseLandmarksRef = useRef<ArmPosePoint[][]>([]);
  const bodyPoseLandmarksRef = useRef<PoseLandmarkPoint[][]>([]);
  const previousBodyTargetsRef = useRef(new Map<number, { x: number; y: number; time: number }>());
  const lastPoseInferenceTimeRef = useRef(Number.NaN);
  const poseInferenceFrameRef = useRef(0);
  const nextPoseTimestampMsRef = useRef(0);
  const nextFaceTimestampMsRef = useRef(0);
  const nextSegmenterTimestampMsRef = useRef(0);
  const chromaEnabledRef = useRef(chromaEnabled);
  chromaEnabledRef.current = chromaEnabled;
  const chromaEyedropperActiveRef = useRef(chromaEyedropperActive);
  chromaEyedropperActiveRef.current = chromaEyedropperActive;
  const chromaConfigRef = useRef<ChromaKeyConfig>({
    keyColor: chromaKeyColor,
    similarity: chromaSimilarity,
    edgeSmoothness: chromaEdgeSmoothness,
  });
  chromaConfigRef.current = {
    keyColor: chromaKeyColor,
    similarity: chromaSimilarity,
    edgeSmoothness: chromaEdgeSmoothness,
  };
  const latestPreKeyFrameRef = useRef<{ image: ImageData; time: number } | null>(null);
  const selectedVfxMarkIdRef = useRef(selectedVfxMarkId);
  selectedVfxMarkIdRef.current = selectedVfxMarkId;
  const selectedStudioEffectIdRef = useRef(selectedStudioEffectId);
  selectedStudioEffectIdRef.current = selectedStudioEffectId;
  useEffect(() => {
    const pending = pendingKeyframePathRef.current;
    if (pending && pending.markId !== selectedVfxMarkId) {
      pendingKeyframePathRef.current = null;
      setPendingKeyframePathMarkId(null);
    }
  }, [selectedVfxMarkId]);
  useEffect(() => {
    if (selectedVfxMarkId === null) return;
    const selected = marksRef.current.find((mark) => mark.id === selectedVfxMarkId);
    if (selected) setAutomaticEffectIntegration(selected.realisticBlend ?? true);
  }, [selectedVfxMarkId, vfxMarks]);
  const isExportingRef = useRef(isExporting);
  isExportingRef.current = isExporting;
  const latestTrackingFrameRef = useRef<{ image: ImageData; time: number } | null>(null);
  const recalibrateTrackersRef = useRef(false);
  const motionTrackersRef = useRef(new Map<number, MotionTrackerState>());
  const trackedPositionsRef = useRef(new Map<number, { x: number; y: number }>());
  const draggingMarkRef = useRef<DraggingMark | null>(null);
  const draggingStudioEffectRef = useRef<DraggingStudioEffect | null>(null);
  const suppressCanvasClickRef = useRef(false);
  const lastSoundTimeRef = useRef<number | null>(null);
  const soundedMarkIdsRef = useRef(new Set<number>());

  useEffect(() => () => {
    autoTrackAbortControllerRef.current?.abort();
    mochaTrackAbortRef.current?.abort();
    if (autoEditToastTimerRef.current !== null) window.clearTimeout(autoEditToastTimerRef.current);
    if (videoUrlRef.current) URL.revokeObjectURL(videoUrlRef.current);
    projectMediaRef.current.forEach((item) => URL.revokeObjectURL(item.url));
    const media = chromaBackgroundMediaRef.current;
    if (media && 'pause' in media) {
      media.pause();
      media.removeAttribute('src');
      media.load();
    }
    if (chromaBackgroundUrlRef.current) URL.revokeObjectURL(chromaBackgroundUrlRef.current);
    const audio = audioElementRef.current;
    if (audio) {
      audio.pause();
      disconnectMediaElementAudio(audio);
      audio.removeAttribute('src');
      audio.load();
    }
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    faceLandmarkerRef.current?.close();
    poseLandmarkerRef.current?.close();
    imageSegmenterRef.current?.close();
  }, []);

  const ensureFaceLandmarker = useCallback(async (): Promise<FaceLandmarker> => {
    if (faceLandmarkerRef.current) return faceLandmarkerRef.current;
    if (faceLandmarkerPromiseRef.current) return faceLandmarkerPromiseRef.current;

    setFaceTrackingStatus('loading');
    setFaceTrackingError(null);
    const loading = (async () => {
      const appRoot = new URL(import.meta.env.BASE_URL, window.location.href);
      const wasmRoot = new URL('mediapipe/wasm/', appRoot).href;
      const modelUrl = new URL('models/face_landmarker.task', appRoot).href;
      const vision = await FilesetResolver.forVisionTasks(wasmRoot);
      const modelResponse = await fetch(modelUrl);
      if (!modelResponse.ok) {
        throw new Error(`El modelo facial local respondió HTTP ${modelResponse.status}.`);
      }
      const modelAssetBuffer = new Uint8Array(await modelResponse.arrayBuffer());
      if (modelAssetBuffer.byteLength === 0) {
        throw new Error('El archivo local face_landmarker.task está vacío.');
      }
      const options = {
        baseOptions: { modelAssetBuffer, delegate: 'GPU' as const },
        runningMode: 'VIDEO' as const,
        numFaces: 4,
        minFaceDetectionConfidence: 0.25,
        minFacePresenceConfidence: 0.25,
        minTrackingConfidence: 0.25,
      };
      try {
        return await FaceLandmarker.createFromOptions(vision, options);
      } catch {
        return FaceLandmarker.createFromOptions(vision, {
          ...options,
          baseOptions: { ...options.baseOptions, delegate: 'CPU' },
        });
      }
    })();
    faceLandmarkerPromiseRef.current = loading;
    try {
      const landmarker = await loading;
      faceLandmarkerRef.current = landmarker;
      setFaceTrackingStatus('ready');
      return landmarker;
    } catch (error) {
      faceLandmarkerPromiseRef.current = null;
      setFaceTrackingStatus('error');
      setFaceTrackingError(error instanceof Error ? error.message : 'No se pudo cargar el modelo facial local.');
      throw error;
    }
  }, []);

  const ensurePoseLandmarker = useCallback(async (): Promise<PoseLandmarker> => {
    if (poseLandmarkerRef.current) {
      setPoseAiStatus('ready');
      return poseLandmarkerRef.current;
    }
    if (poseLandmarkerPromiseRef.current) return poseLandmarkerPromiseRef.current;
    setPoseAiStatus('loading');
    const loading = (async () => {
      const appRoot = new URL(import.meta.env.BASE_URL, window.location.href);
      const wasmRoot = new URL('mediapipe/wasm/', appRoot).href;
      const modelUrl = new URL('models/pose_landmarker_lite.task', appRoot).href;
      const vision = await FilesetResolver.forVisionTasks(wasmRoot);
      const modelResponse = await fetch(modelUrl);
      if (!modelResponse.ok) throw new Error(`The local pose model returned HTTP ${modelResponse.status}.`);
      const modelAssetBuffer = new Uint8Array(await modelResponse.arrayBuffer());
      if (modelAssetBuffer.byteLength === 0) throw new Error('The local pose_landmarker_lite.task file is empty.');
      const options = {
        baseOptions: { modelAssetBuffer, delegate: 'GPU' as const },
        runningMode: 'VIDEO' as const,
        numPoses: 4,
        minPoseDetectionConfidence: 0.25,
        minPosePresenceConfidence: 0.25,
        minTrackingConfidence: 0.25,
      };
      try {
        return await PoseLandmarker.createFromOptions(vision, options);
      } catch {
        return PoseLandmarker.createFromOptions(vision, {
          ...options,
          baseOptions: { ...options.baseOptions, delegate: 'CPU' },
        });
      }
    })();
    poseLandmarkerPromiseRef.current = loading;
    try {
      const landmarker = await loading;
      poseLandmarkerRef.current = landmarker;
      setPoseAiStatus('ready');
      return landmarker;
    } catch (error) {
      poseLandmarkerPromiseRef.current = null;
      setPoseAiStatus('error');
      throw error;
    }
  }, []);

  const ensureImageSegmenter = useCallback(async (): Promise<ImageSegmenter> => {
    if (imageSegmenterRef.current) {
      setSubjectAiStatus('ready');
      return imageSegmenterRef.current;
    }
    if (imageSegmenterPromiseRef.current) return imageSegmenterPromiseRef.current;
    setSubjectAiStatus('loading');
    const loading = (async () => {
      const appRoot = new URL(import.meta.env.BASE_URL, window.location.href);
      const wasmRoot = new URL('mediapipe/wasm/', appRoot).href;
      const modelUrl = new URL('models/selfie_segmenter.tflite', appRoot).href;
      const vision = await FilesetResolver.forVisionTasks(wasmRoot);
      const modelResponse = await fetch(modelUrl);
      if (!modelResponse.ok) throw new Error(`El modelo de segmentación local respondió HTTP ${modelResponse.status}.`);
      const modelAssetBuffer = new Uint8Array(await modelResponse.arrayBuffer());
      const options = {
        baseOptions: { modelAssetBuffer, delegate: 'GPU' as const },
        runningMode: 'VIDEO' as const,
        outputConfidenceMasks: true,
        outputCategoryMask: true,
      };
      try {
        return await ImageSegmenter.createFromOptions(vision, options);
      } catch {
        return ImageSegmenter.createFromOptions(vision, { ...options, baseOptions: { ...options.baseOptions, delegate: 'CPU' } });
      }
    })();
    imageSegmenterPromiseRef.current = loading;
    try {
      const segmenter = await loading;
      subjectMaskLabelIndexRef.current = segmenter.getLabels().findIndex((label) => /person|foreground/i.test(label));
      imageSegmenterRef.current = segmenter;
      setSubjectAiStatus('ready');
      return segmenter;
    } catch (error) {
      imageSegmenterPromiseRef.current = null;
      setSubjectAiStatus('error');
      throw error;
    }
  }, []);

  useEffect(() => {
    const hasFaceEffects = activeVfx === 'zombieEyes' || activeVfx === 'eyeVfx'
      || horrorEyeColor.enabled
      || bulletBlood.enabled
      || horrorFx.enabled
      || (fireHands.enabled && (fireHands.faceLight || fireHands.coverage === 'head' || fireHands.pins.length > 0))
      || (muzzleRelightingEnabled && (activeVfx === 'muzzle' || vfxMarks.some((mark) => mark.vfx === 'muzzle')))
      || vfxMarks.some((mark) => mark.vfx === 'zombieEyes' || mark.vfx === 'eyeVfx');
    if (hasFaceEffects) {
      void ensureFaceLandmarker()
        .then(() => {
          lastFaceVideoFrameTimeRef.current = null;
          renderDirtyRef.current = true;
        })
        .catch(() => {});
    }
  }, [activeVfx, bulletBlood.enabled, ensureFaceLandmarker, fireHands.coverage, fireHands.enabled, fireHands.faceLight, fireHands.pins.length, horrorEyeColor.enabled, horrorFx.enabled, muzzleRelightingEnabled, vfxMarks]);

  const handleFocusEyes = useCallback(() => {
    const applyFocus = (faces: FaceLandmarkPoint[][]) => {
      const face = faces[0];
      if (!face || face.length < 270) return false;
      const leftPt = face[468] ?? face[33];
      const rightPt = face[473] ?? face[263];
      if (!leftPt || !rightPt) return false;
      const nx = (leftPt.x + rightPt.x) * 0.5;
      const ny = (leftPt.y + rightPt.y) * 0.5;
      const targetZoom = 3;
      const stageW = previewDisplaySize?.width ?? previewCanvasRef.current?.clientWidth ?? 960;
      const stageH = previewDisplaySize?.height ?? previewCanvasRef.current?.clientHeight ?? 540;
      setViewerZoom(targetZoom);
      setViewerPanMode(false);
      setViewerPan(clampViewerPan(targetZoom, {
        x: -(nx - 0.5) * stageW * targetZoom,
        y: -(ny - 0.5) * stageH * targetZoom,
      }));
      return true;
    };
    if (applyFocus(faceLandmarksRef.current)) return;
    void ensureFaceLandmarker()
      .then(() => {
        const video = videoRef.current;
        const landmarker = faceLandmarkerRef.current;
        const canvasEl = canvasRef.current;
        if (!video || !landmarker || !canvasEl || video.readyState < 2) return;
        const ts = Math.max(Math.floor(performance.now()), nextFaceTimestampMsRef.current + 1);
        nextFaceTimestampMsRef.current = ts;
        const result = landmarker.detectForVideo(video, ts);
        const mapped = result.faceLandmarks.map((f) => f.map((pt) => mapPointToCoverFrame(
          { x: pt.x, y: pt.y, z: pt.z },
          video.videoWidth,
          video.videoHeight,
          canvasEl.width,
          canvasEl.height,
        )));
        if (mapped.length > 0) {
          faceLandmarksRef.current = mapped;
          lastValidFaceRef.current = { landmarks: copyFaceLandmarks(mapped), time: video.currentTime };
          if (!hasDetectedEyesRef.current) {
            hasDetectedEyesRef.current = true;
            setHasDetectedEyes(true);
          }
          renderDirtyRef.current = true;
          applyFocus(mapped);
        }
      })
      .catch(() => {});
  }, [clampViewerPan, ensureFaceLandmarker, previewDisplaySize]);

  useEffect(() => {
    const needsPose = hasVideo
      || fireHands.enabled
      || bulletBlood.enabled
      || teleport.enabled
      || horrorFx.enabled
      || autoWeapon.enabled
      || showBodySkeletonOverlay
      || isBodyTrackableVfx(activeVfx)
      || vfxMarks.some((mark) => !!mark.bodyAnchor || isBodyTrackableVfx(mark.vfx));
    if (needsPose) {
      void ensurePoseLandmarker()
        .then(() => {
          lastPoseInferenceTimeRef.current = Number.NaN;
          renderDirtyRef.current = true;
        })
        .catch(() => {});
    }
  }, [activeVfx, autoWeapon.enabled, bulletBlood.enabled, ensurePoseLandmarker, fireHands.enabled, hasVideo, horrorFx.enabled, showBodySkeletonOverlay, teleport.enabled, vfxMarks]);

  useEffect(() => {
    ensureRealVfxAssetsLoaded();
    return onRealVfxAssetsUpdate(() => {
      renderDirtyRef.current = true;
    });
  }, []);

  useEffect(() => {
    retainStaticSurfaceWounds(vfxMarks);
    const canvas = canvasRef.current;
    if (!canvas) return;
    for (const mark of vfxMarks) prepareStaticSurfaceWound(mark, canvas.width, canvas.height);
  }, [vfxMarks]);

  useEffect(() => {
    const cinemaSubjectEffects = new Set<VfxId>([
      'cinemaBokeh', 'cloneScene', 'aura', 'fireSparks', 'volumetricSmoke', 'explosion',
      'bodyElectricity', 'lightning', 'energyBlade', 'laserBeam', 'embers',
      'blood', 'squibHit', 'arterialPump', 'muzzle', 'bulletHole',
      'pumpedBlood', 'opticalInvisibility', 'armFireWrap',
    ]);
    const hasSubjectEffects = backgroundChanger.enabled
      || levitation.enabled
      || fireHands.enabled
      || teleport.enabled
      || horrorFx.enabled
      || (activeVfx !== null && cinemaSubjectEffects.has(activeVfx))
      || vfxMarks.some((mark) => cinemaSubjectEffects.has(mark.vfx));
    if (hasSubjectEffects) {
      void ensureImageSegmenter()
        .then(() => {
          lastSubjectInferenceTimeRef.current = Number.NaN;
          renderDirtyRef.current = true;
        })
        .catch(() => {});
    }
  }, [activeVfx, backgroundChanger.enabled, ensureImageSegmenter, fireHands.enabled, horrorFx.enabled, levitation.enabled, teleport.enabled, vfxMarks]);

  const stopTimelinePlayback = () => {
    playbackActiveRef.current = false;
    playbackFrameTimestampRef.current = null;
    reverseSeekingRef.current = false;
    playbackDirectionRef.current = 1;
    playbackShuttleMultiplierRef.current = 1;
    playbackSegmentIdRef.current = null;
    videoRef.current?.pause();
    if (videoRef.current) videoRef.current.muted = false;
    const audio = audioElementRef.current;
    if (audio && !audio.paused) audio.pause();
    setIsPlaying(false);
    const recorder = exportStateRef.current?.recorder;
    if (recorder?.state === 'recording') recorder.stop();
  };

  const startTimelinePlayback = (direction: 1 | -1 = 1, shuttleMultiplier = 1) => {
    const video = videoRef.current;
    const currentSegments = segmentsRef.current;
    if (!video || !video.src || currentSegments.length === 0) return;
    let time = video.currentTime;
    let segment = currentSegments.find((item) => time >= item.start && time < item.end);
    if (!segment) {
      const adjacentSegment = direction > 0
        ? currentSegments.find((item) => item.start >= time) ?? currentSegments[0]
        : [...currentSegments].reverse().find((item) => item.end <= time);
      if (!adjacentSegment) return;
      segment = adjacentSegment;
      time = getSegmentEntrySourceTime(segment, direction);
      video.currentTime = time;
      setCurrentTime(time);
    }
    playbackDirectionRef.current = direction;
    playbackShuttleMultiplierRef.current = shuttleMultiplier;
    playbackSegmentIdRef.current = segment.id;
    playbackFrameTimestampRef.current = null;
    reverseSeekingRef.current = false;
    playbackActiveRef.current = true;
    setIsPlaying(true);
    void resumeSoundAudioContext();
    const sourceDirection = (segment.reverse ? -1 : 1) * direction;
    video.muted = sourceDirection < 0;
    if (sourceDirection > 0) {
      video.playbackRate = getSegmentSpeed(segment) * shuttleMultiplier;
      void video.play().catch(() => stopTimelinePlayback());
    } else {
      video.pause();
    }
  };

  /* ---------- Render loop sobre canvas ---------- */
  useEffect(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let lastRenderedVideoTime = Number.NaN;

    const render = () => {
      rafRef.current = requestAnimationFrame(render);
      if (video.readyState < 2) return;
      const frameTime = video.currentTime;
      const livePreviewFx = isTimedEffectActiveAtTime(levitationRef.current, frameTime)
        || isFireHandsActiveAtTime(fireHandsRef.current, frameTime)
        || firePinArmedRef.current
        || bulletBloodArmedRef.current
        || isTimedEffectActiveAtTime(teleportRef.current, frameTime)
        || isTimedEffectActiveAtTime(horrorFxRef.current, frameTime)
        || isBulletBloodActiveAtTime(bulletBloodRef.current, frameTime)
        || isAutoWeaponActiveAtTime(autoWeaponRef.current, frameTime)
        || bodyTrackerSettingsRef.current.enabled
        || isFilmoraStateActive(filmoraStateRef.current, frameTime) && (
          filmoraStateRef.current.fxId !== 'none'
          || filmoraStateRef.current.kenBurns !== 'none'
          || filmoraStateRef.current.beatPulse
          || (filmoraStateRef.current.transitionType !== 'none'
            && frameTime >= filmoraStateRef.current.transitionStartTime
            && frameTime <= filmoraStateRef.current.transitionStartTime + filmoraStateRef.current.transitionDuration)
        )
        || (isTimedEffectActiveAtTime(horrorEyeColorRef.current, frameTime)
          && horrorEyeColorRef.current.lensPattern !== 'none'
          && Math.abs(horrorEyeColorRef.current.lensRotationSpeed) > 0.02);
      const renderContinuously = !video.paused || playbackActiveRef.current || isExportingRef.current || livePreviewFx;
      if (!renderDirtyRef.current && !renderContinuously && Math.abs(frameTime - lastRenderedVideoTime) < 0.001) return;
      renderDirtyRef.current = false;
      lastRenderedVideoTime = frameTime;

      const projectCanvasSize = PROJECT_CANVAS_SIZES[projectAspectRatioRef.current];
      if (canvas.width !== projectCanvasSize.width || canvas.height !== projectCanvasSize.height) {
        canvas.width = projectCanvasSize.width;
        canvas.height = projectCanvasSize.height;
        resizeFxLayers(layersRef.current, canvas.width, canvas.height);
      }
      const w = canvas.width;
      const h = canvas.height;
      const frameRenderStartMs = performance.now();
      const turbo = turboEngineRef.current!;

      let time = video.currentTime;
      const activeSegments = segmentsRef.current;
      if (playbackActiveRef.current && activeSegments.length > 0) {
        const direction = playbackDirectionRef.current;
        let segmentIndex = activeSegments.findIndex((segment) => time >= segment.start && time < segment.end);
        const switchToSegment = (index: number, timestamp: number) => {
          const next = activeSegments[index];
          if (!next) {
            const terminalSegment = direction > 0 ? activeSegments[activeSegments.length - 1] : activeSegments[0];
            time = direction > 0
              ? (terminalSegment.reverse ? terminalSegment.start : terminalSegment.end)
              : (terminalSegment.reverse ? terminalSegment.end : terminalSegment.start);
            video.currentTime = time;
            setCurrentTime(time);
            playbackActiveRef.current = false;
            playbackFrameTimestampRef.current = null;
            reverseSeekingRef.current = false;
            playbackSegmentIdRef.current = null;
            video.pause();
            video.muted = false;
            setIsPlaying(false);
            const recorder = exportStateRef.current?.recorder;
            if (recorder?.state === 'recording') recorder.stop();
            return;
          }
          time = getSegmentEntrySourceTime(next, direction);
          playbackSegmentIdRef.current = next.id;
          video.currentTime = time;
          playbackFrameTimestampRef.current = timestamp;
          reverseSeekingRef.current = true;
          const sourceDirection = (next.reverse ? -1 : 1) * direction;
          video.muted = sourceDirection < 0;
          if (sourceDirection > 0) {
            video.playbackRate = getSegmentSpeed(next) * playbackShuttleMultiplierRef.current;
            if (video.paused) void video.play().catch(() => stopTimelinePlayback());
          } else if (!video.paused) {
            video.pause();
          }
        };

        if (segmentIndex < 0) {
          const previousIndex = activeSegments.findIndex((segment) => segment.id === playbackSegmentIdRef.current);
          if (previousIndex >= 0) {
            segmentIndex = previousIndex + direction;
          } else {
            segmentIndex = direction > 0
              ? activeSegments.findIndex((segment) => segment.start >= time)
              : activeSegments.map((segment) => segment.end <= time).lastIndexOf(true);
          }
          if (segmentIndex < 0) {
            switchToSegment(-1, performance.now());
          } else {
            switchToSegment(segmentIndex, performance.now());
          }
        } else {
          const segment = activeSegments[segmentIndex];
          const sourceDirection = (segment.reverse ? -1 : 1) * direction;
          if (sourceDirection > 0) {
            video.muted = false;
            video.playbackRate = getSegmentSpeed(segment) * playbackShuttleMultiplierRef.current;
            playbackFrameTimestampRef.current = null;
            if (video.paused) void video.play().catch(() => stopTimelinePlayback());
          } else {
            video.muted = true;
            if (!video.paused) video.pause();
            const timestamp = performance.now();
            const previousTimestamp = playbackFrameTimestampRef.current;
            if (!video.seeking && !reverseSeekingRef.current && previousTimestamp !== null) {
              const delta = Math.min(0.1, Math.max(0, (timestamp - previousTimestamp) / 1000));
              const nextTime = time + sourceDirection * delta * getSegmentSpeed(segment) * playbackShuttleMultiplierRef.current;
              const crossedBoundary = sourceDirection > 0 ? nextTime >= segment.end : nextTime <= segment.start;
              if (crossedBoundary) {
                switchToSegment(segmentIndex + direction, timestamp);
              } else {
                playbackFrameTimestampRef.current = timestamp;
                video.currentTime = nextTime;
                reverseSeekingRef.current = true;
                time = nextTime;
              }
            } else if (!video.seeking && !reverseSeekingRef.current && previousTimestamp === null) {
              playbackFrameTimestampRef.current = timestamp;
            }
          }
        }
      }
      const editTime = getEditElapsed(time, activeSegments);
      const fireHandsActiveAtTime = isFireHandsActiveAtTime(fireHandsRef.current, time);
      const bulletBloodActiveAtTime = isBulletBloodActiveAtTime(bulletBloodRef.current, time);
      const horrorEyeActiveAtTime = isTimedEffectActiveAtTime(horrorEyeColorRef.current, time);
      const levitationActiveAtTime = isTimedEffectActiveAtTime(levitationRef.current, time);
      const teleportActiveAtTime = isTimedEffectActiveAtTime(teleportRef.current, time);
      const horrorFxActiveAtTime = isTimedEffectActiveAtTime(horrorFxRef.current, time);
      const autoWeaponActiveAtTime = isAutoWeaponActiveAtTime(autoWeaponRef.current, time);
      const isPlayingNow = !video.paused || playbackActiveRef.current;
      const activeDuration = Number.isFinite(video.duration) ? video.duration : 0;
      turbo.setMediaSignature(`${video.currentSrc}|${Math.round(activeDuration * 100)}`);
      const marksSig = marksRef.current.length === 0
        ? ''
        : marksRef.current.map((m) => `${m.id}:${Math.round(m.x)}:${Math.round(m.y)}:${Math.round((m.scale ?? 1) * 100)}:${Math.round((m.rotation ?? 0) * 10)}:${Math.round(m.time * 100)}:${m.weapon ?? ''}:${m.firingAngle ?? ''}:${m.vfx}`).join(';');
      const fh = fireHandsRef.current;
      const bb = bulletBloodRef.current;
      const he = horrorEyeColorRef.current;
      const lv = levitationRef.current;
      const tp = teleportRef.current;
      const hx = horrorFxRef.current;
      const aw = autoWeaponRef.current;
      const bg = backgroundChangerRef.current;
      const sceneSig = [
        projectAspectRatioRef.current,
        filterRef.current,
        overlayRef.current,
        Math.round(shakeRef.current),
        chromaEnabledRef.current ? `c1:${chromaConfigRef.current.keyColor}:${chromaConfigRef.current.similarity}` : 'c0',
        fh.enabled ? `fh:${fh.placementMode}:${fh.style}:${fh.coverage}:${fh.target}:${fh.intensity}:${fh.flameSize}:${fh.faceLight}:${fh.pins.length}:${fh.startTime}:${fh.duration}` : 'fh0',
        bb.enabled ? `bb:${bb.wounds.length}:${bb.intensity}:${bb.scale}` : 'bb0',
        he.enabled ? `he:${he.color}:${he.intensity}:${he.startTime}:${he.duration}` : 'he0',
        lv.enabled ? `lv:${lv.mode}:${lv.height}:${lv.auraIntensity}:${lv.startTime}:${lv.duration}` : 'lv0',
        tp.enabled ? `tp:${tp.mode}:${tp.startTime}:${tp.duration}` : 'tp0',
        hx.enabled ? `hx:${hx.preset}:${hx.intensity}:${hx.startTime}:${hx.duration}` : 'hx0',
        aw.enabled ? `aw:${aw.weaponSelection}:${aw.fireMode}:${aw.fireRateRpm}:${Math.round(aw.muzzleScale * 100)}:${Math.round((aw.offsetX ?? 0) * 100)}:${Math.round((aw.offsetY ?? 0) * 100)}:${Math.round(aw.rotationOffsetDeg ?? 0)}:${aw.shellCasings ? 1 : 0}:${aw.showLockReticle ? 1 : 0}` : 'aw0',
        bg.enabled ? `bg:${bg.mode}` : 'bg0',
        `fm:${getFilmoraSignature(filmoraStateRef.current)}`,
        marksSig,
      ].join('|');
      turbo.syncSceneSignature(sceneSig);

      const turboScale = turbo.getRenderScale(isPlayingNow, isExportingRef.current);
      const effectivePreviewScale = isExportingRef.current
        ? 1.0
        : Math.min(getPreviewQualityScale(previewPlaybackQuality, false), turboScale);
      const aiSkip = turbo.getAiSkip(isPlayingNow, isExportingRef.current);
      const canUseRamPreviewCache = !isExportingRef.current
        && !autoWeaponActiveAtTime
        && !bodyTrackerSettingsRef.current.enabled
        && !chromaEyedropperActiveRef.current
        && !objectRemovalDraftRef.current
        && !mochaDrawModeRef.current
        && !mochaDraggingCornerRef.current
        && mochaTrackingMarkIdRef.current === null
        && !draggingMarkRef.current
        && !draggingStudioEffectRef.current
        && !firePinArmedRef.current
        && !bulletBloodArmedRef.current
        && selectedVfxMarkIdRef.current === null
        && !showBodySkeletonOverlayRef.current
        && !onionSkinEnabledRef.current
        && !traceTranslucentRef.current;

      // Instant RAM Preview Cache Hit (After Effects-style green bar playback in <0.3ms!)
      if (canUseRamPreviewCache && isPlayingNow && previewCanvasRef.current) {
        const cachedFrame = turbo.getCachedFrame(time, effectivePreviewScale * 0.85);
        if (cachedFrame) {
          const preview = previewCanvasRef.current;
          const previewWidth = Math.max(1, Math.round(w * effectivePreviewScale));
          const previewHeight = Math.max(1, Math.round(h * effectivePreviewScale));
          if (preview.width !== previewWidth || preview.height !== previewHeight) {
            preview.width = previewWidth;
            preview.height = previewHeight;
          }
          if (canvasAspectRef.current.w !== w || canvasAspectRef.current.h !== h) {
            canvasAspectRef.current = { w, h };
            recomputePreviewDisplaySize(w, h);
          }
          const previewContext = preview.getContext('2d');
          if (previewContext) {
            previewContext.imageSmoothingEnabled = true;
            previewContext.imageSmoothingQuality = 'low';
            previewContext.clearRect(0, 0, previewWidth, previewHeight);
            previewContext.drawImage(cachedFrame, 0, 0, previewWidth, previewHeight);
            turbo.recordFrameTiming(performance.now() - frameRenderStartMs, activeDuration, isPlayingNow, true);
            return;
          }
        }
      }

      const cachedAi = turbo.getAiEntry(time);
      const faceDetectionNeeded = activeVfxRef.current === 'zombieEyes' || activeVfxRef.current === 'eyeVfx'
        || horrorEyeActiveAtTime
        || bulletBloodArmedRef.current
        || firePinArmedRef.current
        || bulletBloodActiveAtTime
        || horrorFxActiveAtTime
        || (fireHandsActiveAtTime && (fireHandsRef.current.faceLight || fireHandsRef.current.coverage === 'head' || fireHandsRef.current.pins.length > 0))
        || (muzzleRelightingEnabledRef.current && activeVfxRef.current === 'muzzle')
        || marksRef.current.some((mark) => (mark.vfx === 'zombieEyes' || mark.vfx === 'eyeVfx' || (muzzleRelightingEnabledRef.current && mark.vfx === 'muzzle')) && isVfxMarkActiveAtTime(mark, time));
      if (!autoTrackBusyRef.current && !mochaTrackAbortRef.current && !mochaDrawModeRef.current && !mochaDraggingCornerRef.current && faceDetectionNeeded && faceLandmarkerRef.current && time !== lastFaceVideoFrameTimeRef.current) {
        lastFaceVideoFrameTimeRef.current = time;
        faceVideoFrameCountRef.current += 1;
        const everyFrameForEyes = horrorEyeActiveAtTime
          || bulletBloodArmedRef.current
          || firePinArmedRef.current
          || bulletBloodActiveAtTime
          || horrorFxActiveAtTime
          || (fireHandsActiveAtTime && (fireHandsRef.current.faceLight || fireHandsRef.current.coverage === 'head' || fireHandsRef.current.pins.length > 0));
        const faceCadence = everyFrameForEyes ? aiSkip : Math.max(3, aiSkip + 1);
        const hasCachedFace = Boolean(cachedAi?.faceLandmarks && !firePinArmedRef.current && !bulletBloodArmedRef.current);
        const shouldInferFace = !hasCachedFace && ((faceVideoFrameCountRef.current - 1) % faceCadence === 0);
        if (hasCachedFace && cachedAi?.faceLandmarks) {
          faceInterpolationToRef.current = cachedAi.faceLandmarks;
          faceLandmarksRef.current = cachedAi.faceLandmarks;
          lastFaceDetectionTimeRef.current = time;
        } else if (shouldInferFace) {
          faceInterpolationFromRef.current = copyFaceLandmarks(
            faceInterpolationToRef.current.length > 0 ? faceInterpolationToRef.current : faceLandmarksRef.current,
          );
          try {
            const faceTs = Math.max(Math.floor(performance.now()), nextFaceTimestampMsRef.current + 1);
            nextFaceTimestampMsRef.current = faceTs;
            const result = faceLandmarkerRef.current.detectForVideo(video, faceTs);
            faceInterpolationToRef.current = result.faceLandmarks.map((face) => face.map((point) => mapPointToCoverFrame(
              { x: point.x, y: point.y, z: point.z },
              video.videoWidth,
              video.videoHeight,
              w,
              h,
            )));
            turbo.storeFaceLandmarks(time, faceInterpolationToRef.current);
            faceInterpolationStepRef.current = 0;
            lastFaceDetectionTimeRef.current = time;
          } catch {
            faceInterpolationToRef.current = [];
            faceInterpolationStepRef.current = 0;
            lastFaceDetectionTimeRef.current = time;
          }
        }
        if (faceInterpolationToRef.current.length > 0) {
          if (everyFrameForEyes) {
            faceLandmarksRef.current = faceInterpolationToRef.current;
          } else {
            faceInterpolationStepRef.current = Math.min(3, faceInterpolationStepRef.current + 1);
            faceLandmarksRef.current = interpolateFaceLandmarks(
              faceLandmarksRef.current,
              faceInterpolationFromRef.current,
              faceInterpolationToRef.current,
              faceInterpolationStepRef.current / 3,
            );
          }
          lastValidFaceRef.current = { landmarks: copyFaceLandmarks(faceLandmarksRef.current), time };
        } else if (shouldInferFace) {
          const lastValid = lastValidFaceRef.current;
          if (everyFrameForEyes && lastValid && Math.abs(time - lastValid.time) <= 0.55) {
            faceLandmarksRef.current = lastValid.landmarks;
          } else {
            faceLandmarksRef.current = [];
          }
        }
        const detected = faceLandmarksRef.current.length > 0;
        if (detected !== hasDetectedEyesRef.current) {
          hasDetectedEyesRef.current = detected;
          setHasDetectedEyes(detected);
        }
      }
      const poseDetectionNeeded = fireHandsActiveAtTime
        || bulletBloodArmedRef.current
        || firePinArmedRef.current
        || bulletBloodActiveAtTime
        || teleportActiveAtTime
        || horrorFxActiveAtTime
        || autoWeaponActiveAtTime
        || isBodyTrackableVfx(activeVfxRef.current)
        || showBodySkeletonOverlayRef.current
        || marksRef.current.some((mark) => (!!mark.bodyAnchor || isBodyTrackableVfx(mark.vfx)) && isVfxMarkActiveAtTime(mark, time));
      if (!autoTrackBusyRef.current && !mochaTrackAbortRef.current && !mochaDrawModeRef.current && !mochaDraggingCornerRef.current && poseDetectionNeeded && poseLandmarkerRef.current && time !== lastPoseInferenceTimeRef.current) {
        lastPoseInferenceTimeRef.current = time;
        poseInferenceFrameRef.current += 1;
        const hasPendingAnchors = fireHandsRef.current.pins.some((pin) => pin.pendingBodyAnchor)
          || bulletBloodRef.current.wounds.some((wound) => wound.pendingBodyAnchor);
        const hasCachedPose = Boolean(cachedAi?.poseLandmarks && cachedAi.poseLandmarks.length > 0 && !hasPendingAnchors);
        const shouldInferPose = !hasCachedPose && (hasPendingAnchors || ((poseInferenceFrameRef.current - 1) % aiSkip === 0));
        if (hasCachedPose && cachedAi?.poseLandmarks) {
          poseLandmarksRef.current = cachedAi.poseLandmarks;
          const pixelPoses: PoseLandmarkPoint[][] = cachedAi.poseLandmarks.map((body) => body.map((pt) => ({
            x: pt.x * w,
            y: pt.y * h,
            z: pt.z,
            visibility: pt.visibility,
          })));
          bodyPoseLandmarksRef.current = smoothPoseLandmarks(bodyPoseLandmarksRef.current, pixelPoses, 0.88);
        } else if (shouldInferPose) {
          try {
            const poseTs = Math.max(Math.floor(performance.now()), nextPoseTimestampMsRef.current + 1);
            nextPoseTimestampMsRef.current = poseTs;
            const poseResult = poseLandmarkerRef.current.detectForVideo(video, poseTs);
            const normalizedPoses: ArmPosePoint[][] = poseResult.landmarks.map((body) => body.map((pt) => {
              const mapped = mapPointToCoverFrame({ x: pt.x, y: pt.y, z: pt.z }, video.videoWidth, video.videoHeight, w, h);
              return { ...mapped, visibility: pt.visibility };
            }));
            if (normalizedPoses.length > 0) {
              turbo.storePoseLandmarks(time, normalizedPoses);
              poseLandmarksRef.current = normalizedPoses;
              const pixelPoses: PoseLandmarkPoint[][] = normalizedPoses.map((body) => body.map((pt) => ({
                x: pt.x * w,
                y: pt.y * h,
                z: pt.z,
                visibility: pt.visibility,
              })));
            bodyPoseLandmarksRef.current = smoothPoseLandmarks(bodyPoseLandmarksRef.current, pixelPoses, 0.86);
            const fireSettings = fireHandsRef.current;
            if (fireSettings.pins.some((pin) => pin.pendingBodyAnchor)) {
              const nextPins = fireSettings.pins.map((pin) => bindPendingFirePin(
                pin,
                faceLandmarksRef.current,
                normalizedPoses,
                w,
                h,
                time,
              ));
              if (nextPins.some((pin, index) => pin !== fireSettings.pins[index])) {
                fireHandsRef.current = { ...fireSettings, pins: nextPins };
                setFireHands((previous) => ({
                  ...previous,
                  pins: previous.pins.map((pin) => nextPins.find((nextPin) => nextPin.id === pin.id) ?? pin),
                }));
              }
            }
            const bloodSettings = bulletBloodRef.current;
            if (bloodSettings.wounds.some((wound) => wound.pendingBodyAnchor)) {
              const nextWounds = bloodSettings.wounds.map((wound) => bindPendingBulletWound(
                wound,
                faceLandmarksRef.current,
                normalizedPoses,
                w,
                h,
                time,
              ));
              if (nextWounds.some((wound, index) => wound !== bloodSettings.wounds[index])) {
                bulletBloodRef.current = { ...bloodSettings, wounds: nextWounds };
                setBulletBlood((previous) => ({
                  ...previous,
                  wounds: previous.wounds.map((wound) => nextWounds.find((nextWound) => nextWound.id === wound.id) ?? wound),
                }));
              }
            }
          }
          } catch {
            // Keep last valid pose frame on transient decode errors
          }
        }
      }
      const isSubjectPipelineEffect = (id: VfxId | null) => id === 'cinemaBokeh'
        || id === 'cloneScene' || id === 'aura' || id === 'fireSparks'
        || id === 'volumetricSmoke' || id === 'explosion' || id === 'bodyElectricity'
        || id === 'lightning' || id === 'energyBlade' || id === 'laserBeam'
        || id === 'embers' || id === 'blood' || id === 'squibHit' || id === 'arterialPump'
        || id === 'muzzle' || id === 'bulletHole'
        || id === 'pumpedBlood' || id === 'opticalInvisibility' || id === 'armFireWrap';
      const subjectEffectNeeded = backgroundChangerRef.current.enabled
        || levitationActiveAtTime
        || fireHandsActiveAtTime
        || teleportActiveAtTime
        || horrorFxActiveAtTime
        || isSubjectPipelineEffect(activeVfxRef.current)
        || marksRef.current.some((mark) => isSubjectPipelineEffect(mark.vfx) && isVfxMarkActiveAtTime(mark, time));
      if (!mochaTrackAbortRef.current && !mochaDrawModeRef.current && !mochaDraggingCornerRef.current && subjectEffectNeeded && imageSegmenterRef.current && time !== lastSubjectInferenceTimeRef.current) {
        lastSubjectInferenceTimeRef.current = time;
        subjectInferenceFrameRef.current += 1;
        const hasCachedMask = Boolean(cachedAi?.subjectMask && cachedAi.subjectMaskWidth && cachedAi.subjectMaskHeight);
        const maskCadence = (levitationActiveAtTime || fireHandsActiveAtTime || teleportActiveAtTime || horrorFxActiveAtTime)
          ? aiSkip
          : Math.max(3, aiSkip + 1);
        const shouldInferSubject = !hasCachedMask && ((subjectInferenceFrameRef.current - 1) % maskCadence === 0);
        if (hasCachedMask && cachedAi?.subjectMask && cachedAi.subjectMaskWidth && cachedAi.subjectMaskHeight) {
          subjectMaskWidthRef.current = cachedAi.subjectMaskWidth;
          subjectMaskHeightRef.current = cachedAi.subjectMaskHeight;
          subjectMaskFromRef.current = cachedAi.subjectMask;
          subjectMaskToRef.current = cachedAi.subjectMask;
          subjectMaskStepRef.current = 3;
        } else if (shouldInferSubject) {
          try {
            const inferenceTimestamp = Math.max(Math.floor(performance.now()), nextSegmenterTimestampMsRef.current + 1);
            nextSegmenterTimestampMsRef.current = inferenceTimestamp;
            imageSegmenterRef.current.segmentForVideo(video, inferenceTimestamp, (result) => {
              const confidenceMasks = result.confidenceMasks;
              const confidenceIndex = subjectMaskLabelIndexRef.current >= 0
                ? subjectMaskLabelIndexRef.current
                : confidenceMasks && confidenceMasks.length > 1 ? 1 : 0;
              const mask = confidenceMasks?.[confidenceIndex];
              let nextMask: Float32Array | null = null;
              let maskWidth = 0;
              let maskHeight = 0;
              if (mask) {
                nextMask = new Float32Array(mask.getAsFloat32Array());
                maskWidth = mask.width;
                maskHeight = mask.height;
              } else if (result.categoryMask) {
                const category = result.categoryMask;
                nextMask = Float32Array.from(category.getAsUint8Array(), (value) => value === 0 ? 0 : 1);
                maskWidth = category.width;
                maskHeight = category.height;
              }
              if (nextMask) {
                const currentMask = subjectMaskToRef.current;
                subjectMaskWidthRef.current = maskWidth;
                subjectMaskHeightRef.current = maskHeight;
                subjectMaskFromRef.current = currentMask && currentMask.length === nextMask.length ? currentMask : new Float32Array(nextMask);
                subjectMaskToRef.current = nextMask;
                subjectMaskStepRef.current = 0;
                turbo.storeSubjectMask(time, nextMask, maskWidth, maskHeight);
              }
              result.close();
            });
          } catch {
            subjectMaskToRef.current = null;
            subjectMaskFromRef.current = null;
          }
        }
        const targetMask = subjectMaskToRef.current;
        if (targetMask) {
          subjectMaskStepRef.current = Math.min(3, subjectMaskStepRef.current + 1);
          const blend = subjectMaskStepRef.current / 3;
          const fromMask = subjectMaskFromRef.current;
          const maskWidth = subjectMaskWidthRef.current;
          const maskHeight = subjectMaskHeightRef.current;
          let maskCanvas = subjectMaskCanvasRef.current;
          if (!maskCanvas) {
            maskCanvas = document.createElement('canvas');
            subjectMaskCanvasRef.current = maskCanvas;
          }
          if (maskCanvas.width !== maskWidth || maskCanvas.height !== maskHeight) {
            maskCanvas.width = maskWidth;
            maskCanvas.height = maskHeight;
            subjectMaskImageDataRef.current = null;
          }
          const maskContext = maskCanvas.getContext('2d');
          if (maskContext) {
            let image = subjectMaskImageDataRef.current;
            if (!image || image.width !== maskWidth || image.height !== maskHeight) {
              image = maskContext.createImageData(maskWidth, maskHeight);
              subjectMaskImageDataRef.current = image;
            }
            for (let i = 0; i < targetMask.length; i += 1) {
              const confidence = Math.max(0, Math.min(1, (fromMask?.[i] ?? targetMask[i]) * (1 - blend) + targetMask[i] * blend));
              const pixel = i * 4;
              image.data[pixel] = 255;
              image.data[pixel + 1] = 255;
              image.data[pixel + 2] = 255;
              image.data[pixel + 3] = Math.round(confidence * 255);
            }
            maskContext.putImageData(image, 0, 0);
          }
        }
      }
      const currentAudioTrack = audioTrackRef.current;
      const audioElement = audioElementRef.current;
      if (audioElement && currentAudioTrack) {
        const clips = currentAudioTrack.clips;
        const activeClip = clips?.find((clip) => editTime >= clip.start && editTime < clip.end);
        const legacyClipActive = !clips?.length && editTime >= currentAudioTrack.startOffset && editTime < currentAudioTrack.startOffset + currentAudioTrack.duration;
        const audioTime = activeClip
          ? activeClip.sourceStart + editTime - activeClip.start
          : legacyClipActive ? editTime - currentAudioTrack.startOffset : -1;
        if (!playbackActiveRef.current || audioTime < 0 || audioTime >= currentAudioTrack.duration) {
          if (!audioElement.paused) audioElement.pause();
        } else {
          if (Math.abs(audioElement.currentTime - audioTime) > 0.18) audioElement.currentTime = audioTime;
          if (audioElement.paused) void audioElement.play().catch(() => {});
        }
      }
      const previousSoundTime = lastSoundTimeRef.current;
      const rewound = previousSoundTime !== null && time < previousSoundTime - 0.05;
      if (previousSoundTime !== null && time > previousSoundTime + 0.2) {
        recalibrateTrackersRef.current = true;
      }
      if (rewound) {
        soundedMarkIdsRef.current.clear();
        for (const mark of marksRef.current) {
          if (!usesMotionTracking(mark)) continue;
          const tracker = motionTrackersRef.current.get(mark.id);
          if (!tracker) continue;
          tracker.lastVideoTime = time;
          if (time < mark.time) {
            const origin = mark.vfx === 'objectRemoval'
              ? mapVideoPointToRender(mark.x, mark.y, renderTransformRef.current)
              : { x: mark.x, y: mark.y };
            tracker.x = origin.x;
            tracker.y = origin.y;
            tracker.scale = 1;
            tracker.velocityX = 0;
            tracker.velocityY = 0;
            tracker.misses = 0;
            tracker.confidence = 1;
            trackedPositionsRef.current.set(mark.id, { x: mark.x, y: mark.y });
          }
        }
      }

      if (playbackActiveRef.current && playbackDirectionRef.current > 0) {
        const crossingStart = rewound
          ? time - 0.05
          : previousSoundTime ?? time - 0.05;
        for (const mark of marksRef.current) {
          if (
            !soundedMarkIdsRef.current.has(mark.id) &&
            activeSegments.some((segment) => mark.time >= segment.start && mark.time < segment.end) &&
            mark.time >= crossingStart &&
            mark.time <= time
          ) {
            const soundPreset = getVfxPresetForMark(mark);
            playVfxSound(mark.vfx, mark.weapon, soundPreset?.seed ?? 0, soundPreset?.family ?? '', mark.burstMode);
            soundedMarkIdsRef.current.add(mark.id);
          }
        }
      }
      lastSoundTimeRef.current = time;

      const frameMarks = marksRef.current.map((mark) => {
        const position = usesMotionTracking(mark) ? trackedPositionsRef.current.get(mark.id) : undefined;
        const trackingScale = usesMotionTracking(mark) ? motionTrackersRef.current.get(mark.id)?.scale ?? 1 : 1;
        if (!position && trackingScale === 1) return mark;
        const x = position?.x ?? mark.x;
        const y = position?.y ?? mark.y;
        const deltaX = x - mark.x;
        const deltaY = y - mark.y;
        return {
          ...mark,
          x,
          y,
          ...(usesMotionTracking(mark) ? { scale: Math.max(0.2, Math.min(5, (mark.scale ?? 1) * trackingScale)) } : {}),
          ...(mark.telekinesis
            ? {
                telekinesis: {
                  ...mark.telekinesis,
                  targetX: mark.telekinesis.targetX + deltaX,
                  targetY: mark.telekinesis.targetY + deltaY,
                },
              }
            : {}),
          ...(mark.objectRemoval
            ? {
                objectRemoval: {
                  ...mark.objectRemoval,
                  points: mark.objectRemoval.points.map((point) => ({ x: point.x + deltaX, y: point.y + deltaY })),
                },
              }
            : {}),
        };
      });

      const cam = computeCameraTransform(overlayRef.current, time, shakeRef.current);
      const vfxCam = getVfxCamera(frameMarks, time);
      const previousRenderTransform = renderTransformRef.current;
      const renderTransform = new DOMMatrix()
        .translate(w / 2 + cam.offsetX + vfxCam.shakeX, h / 2 + cam.offsetY + vfxCam.shakeY)
        .scale(cam.scale * vfxCam.zoom, cam.scale * vfxCam.zoom)
        .translate(-w / 2, -h / 2);
      for (const mark of marksRef.current) {
        if (mark.vfx !== 'objectRemoval') continue;
        const tracker = motionTrackersRef.current.get(mark.id);
        if (!tracker) continue;
        const videoPosition = mapRenderPointToVideo(tracker.x, tracker.y, previousRenderTransform);
        const renderPosition = mapVideoPointToRender(videoPosition.x, videoPosition.y, renderTransform);
        tracker.x = renderPosition.x;
        tracker.y = renderPosition.y;
      }
      renderTransformRef.current = renderTransform;

      const chromaActive = chromaEnabledRef.current || chromaEyedropperActiveRef.current;
      let foregroundCanvas: HTMLCanvasElement | null = null;
      let renderCtx = ctx;
      if (chromaActive) {
        foregroundCanvas = chromaForegroundCanvasRef.current ?? document.createElement('canvas');
        chromaForegroundCanvasRef.current = foregroundCanvas;
        if (foregroundCanvas.width !== w || foregroundCanvas.height !== h) {
          foregroundCanvas.width = w;
          foregroundCanvas.height = h;
        }
        const foregroundCtx = foregroundCanvas.getContext('2d');
        if (!foregroundCtx) return;
        renderCtx = foregroundCtx;
      }

      renderCtx.save();
      renderCtx.clearRect(0, 0, w, h);
      renderCtx.translate(w / 2 + cam.offsetX + vfxCam.shakeX, h / 2 + cam.offsetY + vfxCam.shakeY);
      renderCtx.scale(cam.scale * vfxCam.zoom, cam.scale * vfxCam.zoom);
      renderCtx.translate(-w / 2, -h / 2);

      applyFilter({ ctx: renderCtx, video, width: w, height: h, time, shakeIntensity: shakeRef.current }, filterRef.current);
      drawOverlay(
        { ctx: renderCtx, video, width: w, height: h, time, shakeIntensity: shakeRef.current },
        overlayRef.current,
        layersRef.current,
      );
      renderCtx.restore();

      if (chromaActive && foregroundCanvas) {
        const preKeyImage = renderCtx.getImageData(0, 0, w, h);
        latestPreKeyFrameRef.current = { image: preKeyImage, time };
        if (chromaEnabledRef.current) applyChromaKey(renderCtx, w, h, chromaConfigRef.current);

        ctx.save();
        ctx.clearRect(0, 0, w, h);
        if (chromaEnabledRef.current && chromaBackgroundMediaRef.current) {
          drawCoverBackground(ctx, chromaBackgroundMediaRef.current, w, h);
        }
        ctx.drawImage(foregroundCanvas, 0, 0);
        ctx.restore();
      }

      const captureCleanCanvas = (): HTMLCanvasElement | null => {
        if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return null;
        let cleanCanvas = cleanVideoCanvasRef.current;
        if (!cleanCanvas) {
          cleanCanvas = document.createElement('canvas');
          cleanVideoCanvasRef.current = cleanCanvas;
        }
        if (cleanCanvas.width !== w || cleanCanvas.height !== h) {
          cleanCanvas.width = w;
          cleanCanvas.height = h;
        }
        const cleanCtx = cleanCanvas.getContext('2d');
        if (!cleanCtx) return null;
        cleanCtx.setTransform(1, 0, 0, 1, 0, 0);
        cleanCtx.clearRect(0, 0, w, h);
        drawVideoCoverFrame(cleanCtx, video, w, h);
        return cleanCanvas;
      };

      // Step Mocha Pro planar tracking only if NOT driven by the deterministic non-blocking stepper
      const activeMochaId = mochaTrackingMarkIdRef.current;
      if (activeMochaId !== null && !mochaTrackAbortRef.current && !isExportingRef.current) {
        const cv = getLoadedOpenCv();
        const session = mochaSessionsRef.current.get(activeMochaId);
        const clipEnd = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
        const reachedEnd = video.ended || (clipEnd > 0 && time >= clipEnd - 0.04);
        if (session && reachedEnd) {
          video.pause();
          setIsPlaying(false);
          const liveMark = marksRef.current.find((candidate) => candidate.id === activeMochaId);
          const finalRecord = liveMark?.mochaTrack ? { ...liveMark.mochaTrack, status: 'paused' as const } : undefined;
          disposeMochaSession(session);
          mochaSessionsRef.current.delete(activeMochaId);
          mochaTrackingMarkIdRef.current = null;
          setMochaTrackingMarkId(null);
          if (finalRecord) {
            setVfxMarks((previous) => previous.map((candidate) => (
              candidate.id === activeMochaId ? { ...candidate, mochaTrack: finalRecord } : candidate
            )));
            setMochaStatusMessage(`Tracking completado (${finalRecord.keyframes.length} frames · ${finalRecord.engine === 'opencv' ? 'OpenCV.js' : 'JS Planar'}).`);
          }
          renderDirtyRef.current = true;
        } else {
          const cleanCanvas = captureCleanCanvas();
          if (session && cleanCanvas && Math.abs(time - session.lastTime) >= 0.008) {
            const step = stepMochaOpenCvSession(cv, cleanCanvas, session, time);
            const liveMark = marksRef.current.find((candidate) => candidate.id === activeMochaId);
            if (step.lost) {
              video.pause();
              setIsPlaying(false);
              disposeMochaSession(session);
              mochaSessionsRef.current.delete(activeMochaId);
              mochaTrackingMarkIdRef.current = null;
              setMochaTrackingMarkId(null);
              const lostReason = step.reason ?? 'Se perdieron los puntos de tracking. Vuelve a dibujar el cuadro.';
              setMochaStatusMessage(lostReason);
              if (liveMark?.mochaTrack) {
                const updated: MochaTrackRecord = {
                  ...liveMark.mochaTrack,
                  status: 'lost',
                  trackedPoints: step.trackedPoints,
                  lastPoints: step.points,
                  lostReason,
                  engine: step.engine,
                };
                liveMark.mochaTrack = updated;
                setVfxMarks((previous) => previous.map((candidate) => (
                  candidate.id === activeMochaId ? { ...candidate, mochaTrack: updated } : candidate
                )));
              }
              renderDirtyRef.current = true;
            } else if (liveMark?.mochaTrack) {
              const newKf = {
                time,
                quad: step.quad.map((p) => ({ x: p.x, y: p.y })) as MochaQuad,
                trackedPoints: step.trackedPoints,
              };
              const filtered = liveMark.mochaTrack.keyframes.filter((kf) => Math.abs(kf.time - time) >= 0.015);
              filtered.push(newKf);
              filtered.sort((a, b) => a.time - b.time);
              liveMark.mochaTrack = {
                ...liveMark.mochaTrack,
                status: 'tracking',
                trackedPoints: step.trackedPoints,
                lastPoints: step.points,
                lostReason: undefined,
                engine: step.engine,
                keyframes: filtered,
              };
              // Throttle React state updates (~4 Hz) so video stays silky smooth during tracking
              const nowMs = performance.now();
              if (nowMs - mochaLastUiSyncRef.current > 260) {
                mochaLastUiSyncRef.current = nowMs;
                const snapshot = liveMark.mochaTrack;
                setMochaStatusMessage(
                  `Tracking ${step.engine === 'opencv' ? 'OpenCV.js' : 'JS Planar'} activo · ${step.trackedPoints} puntos · ${snapshot.keyframes.length} frames`,
                );
                setVfxMarks((previous) => previous.map((candidate) => (
                  candidate.id === activeMochaId ? { ...candidate, mochaTrack: snapshot } : candidate
                )));
              }
            }
          }
        }
      }

      const activeSurfaceMarks = marksRef.current.filter((mark) => !mark.mochaTrack && !hasVfxMotionKeyframes(mark) && isOpticalSurfaceTrackableVfx(mark.vfx)
        && isVfxMarkActiveAtTime(mark, time));
      const surfaceTargets = new Map<number, VfxSurfaceTarget>();
      for (const mark of activeSurfaceMarks) {
        const target = surfaceTargetsRef.current.get(mark.id);
        if (target) surfaceTargets.set(mark.id, target);
      }
      const shouldTrack = !autoTrackBusyRef.current && !mochaTrackAbortRef.current && !mochaDrawModeRef.current && !mochaDraggingCornerRef.current && marksRef.current.some(
        (mark) => !mark.mochaTrack && (usesMotionTracking(mark) || (!hasVfxMotionKeyframes(mark) && isOpticalSurfaceTrackableVfx(mark.vfx)))
          && isVfxMarkActiveAtTime(mark, time),
      );
      let trackingFrame = latestTrackingFrameRef.current;
      const hasUninitializedSurface = activeSurfaceMarks.some((mark) =>
        !mark.surfaceTrack && !opticalSurfaceAnchorsRef.current.has(mark.id)
        || !opticalSurfaceTrackersRef.current.has(mark.id));
      if (shouldTrack && ((!trackingFrame || trackingFrame.time !== time) || hasUninitializedSurface)) {
        // Always capture from the clean raw <video> frame so camera shake, recoil, zoom, LUTs, and VFX never poison tracking!
        const cleanCanvas = captureCleanCanvas();
        const cleanCtx = cleanCanvas?.getContext('2d') ?? null;
        const image = cleanCtx
          ? cleanCtx.getImageData(0, 0, w, h)
          : chromaActive && latestPreKeyFrameRef.current?.time === time
            ? latestPreKeyFrameRef.current.image
            : ctx.getImageData(0, 0, w, h);
        trackingFrame = { image, time };
        latestTrackingFrameRef.current = trackingFrame;

        if (activeSurfaceMarks.length > 0 && cinemaPacksRef.current.mochaPowerMesh.enabled) {
          const pyramid = createSurfaceLumaPyramid(image);
          for (const mark of activeSurfaceMarks) {
            let anchor = mark.surfaceTrack ?? opticalSurfaceAnchorsRef.current.get(mark.id);
            if (!anchor) {
              // Avoid fabricating a surface anchor on a later timestamp for an already body-locked mark
              if (mark.bodyAnchor && Math.abs(time - mark.time) >= 0.08) continue;
              anchor = createOpticalSurfaceAnchor(image, mark.x, mark.y, mark.vfx) ?? undefined;
              if (anchor) {
                opticalSurfaceAnchorsRef.current.set(mark.id, anchor);
                setVfxMarks((previous) => previous.map((candidate) => candidate.id === mark.id && !candidate.surfaceTrack
                  ? { ...candidate, surfaceTrack: anchor }
                  : candidate));
              }
            } else if (!opticalSurfaceAnchorsRef.current.has(mark.id)) {
              opticalSurfaceAnchorsRef.current.set(mark.id, anchor);
            }
            if (!anchor) continue;
            let tracker = opticalSurfaceTrackersRef.current.get(mark.id);
            if (!tracker || Math.abs(time - mark.time) < 0.025) {
              // Returning to the placement frame resets lock cleanly to the exact clicked pixels.
              tracker = createInitialOpticalSurfaceState(anchor, mark.time);
              opticalSurfaceTrackersRef.current.set(mark.id, tracker);
            } else if (Math.abs(time - tracker.lastVideoTime) >= 0.0001) {
              const forceWideSearch = Math.abs(time - tracker.lastVideoTime) > 0.18;
              tracker = trackOpticalSurface(pyramid, anchor, tracker, time, forceWideSearch);
              opticalSurfaceTrackersRef.current.set(mark.id, tracker);
            }
            surfaceTargets.set(mark.id, tracker.target);
          }
        }
        surfaceTargetsRef.current = new Map(surfaceTargets);

        for (const mark of marksRef.current) {
          if (!usesMotionTracking(mark) || motionTrackersRef.current.has(mark.id) || !isVfxMarkActiveAtTime(mark, time)) continue;
          const point = mark.vfx === 'objectRemoval'
            ? mapVideoPointToRender(mark.x, mark.y, renderTransform)
            : { x: mark.x, y: mark.y };
          const template = captureMotionTemplate(image, point.x, point.y);
          if (!template) continue;
          motionTrackersRef.current.set(mark.id, {
            template,
            x: point.x,
            y: point.y,
            lastVideoTime: time,
            scale: 1,
            velocityX: 0,
            velocityY: 0,
            misses: 0,
            confidence: 1,
          });
          trackedPositionsRef.current.set(mark.id, { x: mark.x, y: mark.y });
        }

        if (recalibrateTrackersRef.current) {
          for (const mark of marksRef.current) {
            const tracker = motionTrackersRef.current.get(mark.id);
            if (!usesMotionTracking(mark) || !tracker || !isVfxMarkActiveAtTime(mark, time)) continue;
            tracker.template = captureMotionTemplate(image, tracker.x, tracker.y) ?? tracker.template;
            tracker.scale = 1;
            tracker.velocityX = 0;
            tracker.velocityY = 0;
            tracker.misses = 0;
            tracker.confidence = 1;
          }
          recalibrateTrackersRef.current = false;
        }

        if (playbackActiveRef.current && motionTrackersRef.current.size > 0) {
          const luma = createMotionLuma(image);
          for (const mark of marksRef.current) {
            if (!usesMotionTracking(mark)) continue;
            const tracker = motionTrackersRef.current.get(mark.id);
            if (!tracker || draggingMarkRef.current?.id === mark.id) continue;
            if (time < mark.time) {
              const origin = mark.vfx === 'objectRemoval'
                ? mapVideoPointToRender(mark.x, mark.y, renderTransform)
                : { x: mark.x, y: mark.y };
              tracker.x = origin.x;
              tracker.y = origin.y;
              tracker.scale = 1;
              tracker.velocityX = 0;
              tracker.velocityY = 0;
              tracker.misses = 0;
              tracker.confidence = 1;
              tracker.lastVideoTime = time;
              trackedPositionsRef.current.set(mark.id, { x: mark.x, y: mark.y });
              continue;
            }
            if (!isVfxMarkActiveAtTime(mark, time)) continue;
            if (Math.abs(time - tracker.lastVideoTime) <= 0.0001) continue;

            const deltaFrames = Math.max(1, Math.min(6, Math.round(Math.abs(time - tracker.lastVideoTime) * 30)));
            const previousMisses = tracker.misses ?? 0;
            const predictedX = tracker.x + (tracker.velocityX ?? 0) * deltaFrames;
            const predictedY = tracker.y + (tracker.velocityY ?? 0) * deltaFrames;
            let match = findScaleMotionMatch(luma, w, h, tracker.template, predictedX, predictedY, tracker.scale ?? 1, 64);
            if ((!match || match.sad > 64) && previousMisses > 0) {
              // Confidence recovery searches again around the last known surface point.
              match = findScaleMotionMatch(luma, w, h, tracker.template, tracker.x, tracker.y, tracker.scale ?? 1, 64);
            }
            const confidenceThreshold = previousMisses >= 2 ? 74 : 66;
            if (match && match.sad <= confidenceThreshold) {
              const previousX = tracker.x;
              const previousY = tracker.y;
              tracker.x = match.x;
              tracker.y = match.y;
              tracker.velocityX = (tracker.velocityX ?? 0) * 0.42 + ((match.x - previousX) / Math.max(1, deltaFrames)) * 0.58;
              tracker.velocityY = (tracker.velocityY ?? 0) * 0.42 + ((match.y - previousY) / Math.max(1, deltaFrames)) * 0.58;
              tracker.scale = Math.max(0.55, Math.min(2, (tracker.scale ?? 1) * 0.62 + match.scale * 0.38));
              tracker.misses = 0;
              tracker.confidence = Math.max(0, Math.min(1, (tracker.confidence ?? 0.5) * 0.35 + (1 - match.sad / 100) * 0.65));
              if (match.sad < 38) {
                const refreshed = captureMotionTemplate(image, match.x, match.y);
                if (refreshed) {
                  for (let pixel = 0; pixel < tracker.template.length; pixel += 1) {
                    tracker.template[pixel] = Math.round(tracker.template[pixel] * 0.82 + refreshed[pixel] * 0.18);
                  }
                }
              }
              const position = mark.vfx === 'objectRemoval'
                ? mapRenderPointToVideo(match.x, match.y, renderTransform)
                : { x: match.x, y: match.y };
              trackedPositionsRef.current.set(mark.id, position);
            } else {
              tracker.misses = previousMisses + 1;
              tracker.confidence = Math.max(0, (tracker.confidence ?? 0.5) * 0.72);
            }
            tracker.lastVideoTime = time;
          }
        }
      }

      for (const mark of marksRef.current) {
        if (mark.vfx !== 'objectRemoval' || !mark.objectRemoval) continue;
        if (!isVfxMarkActiveAtTime(mark, time)) continue;
        const position = mark.motionTrack ? trackedPositionsRef.current.get(mark.id) : undefined;
        applyObjectRemovalMask(
          ctx,
          mark,
          renderTransform,
          (position?.x ?? mark.x) - mark.x,
          (position?.y ?? mark.y) - mark.y,
        );
      }

      // Marcas VFX se dibujan sin la transformación de cámara, en coordenadas del video
      const faceTargets = new Map<number, FaceVfxTarget>();
      for (const mark of frameMarks) {
        if (!isFaceVfx(mark.vfx) || hasVfxMotionKeyframes(mark) || isOpticalSurfaceVfx(mark.vfx) || !isVfxMarkActiveAtTime(mark, time) || faceLandmarksRef.current.length === 0) continue;
        const anchor = mark.faceAnchor ?? createFaceVfxAnchor(faceLandmarksRef.current, mark.x, mark.y, w, h);
        let tracker = faceTrackersRef.current.get(mark.id);
        if (!tracker) {
          tracker = { faceX: anchor.faceX, faceY: anchor.faceY, landmarkIndex: anchor.landmarkIndex };
          faceTrackersRef.current.set(mark.id, tracker);
        }
        const face = findTrackedFace(faceLandmarksRef.current, tracker.faceX, tracker.faceY, w, h);
        if (!face) continue;
        if (tracker.landmarkIndex < 0) {
          let nearestDistance = Number.POSITIVE_INFINITY;
          face.landmarks.forEach((point, index) => {
            const dx = (point.x - anchor.clickX) * w;
            const dy = (point.y - anchor.clickY) * h;
            const distance = dx * dx + dy * dy;
            if (distance < nearestDistance) {
              nearestDistance = distance;
              tracker!.landmarkIndex = index;
            }
          });
        }
        tracker.faceX = face.centerX;
        tracker.faceY = face.centerY;
        faceTargets.set(mark.id, { landmarks: face.landmarks, landmarkIndex: tracker.landmarkIndex });
      }
      latestFaceTargetsRef.current = faceTargets;

      const bodyTargets = new Map<number, BodyVfxTarget>();
      const hybridSnapLimit = Math.max(22, Math.min(w, h) * 0.048);
      for (const mark of frameMarks) {
        if (!isBodyAnchorLive(mark) || !isVfxMarkActiveAtTime(mark, time) || !mark.bodyAnchor) continue;
        let resolved: BodyVfxTarget | null = null;
        if (bodyPoseLandmarksRef.current.length > 0) {
          let tracker = bodyTrackersRef.current.get(mark.id);
          if (!tracker) {
            tracker = { centerX: mark.bodyAnchor.poseCenterX, centerY: mark.bodyAnchor.poseCenterY };
            bodyTrackersRef.current.set(mark.id, tracker);
          }
          const pose = findTrackedBodyPose(bodyPoseLandmarksRef.current, tracker.centerX, tracker.centerY, w, h);
          if (pose) {
            tracker.centerX = pose.centerX;
            tracker.centerY = pose.centerY;
            resolved = resolveBodyVfxAnchor(pose.landmarks, mark.bodyAnchor);
          }
        }
        // Hold last valid body target across brief pose drops/occlusions (up to 0.45s) instead of snapping to frame-0!
        if (!resolved) {
          const cached = lastValidBodyTargetsRef.current.get(mark.id);
          if (cached && Math.abs(time - cached.time) <= 0.45) {
            resolved = cached.target;
          }
        }
        if (!resolved) continue;
        // Hybrid AI-Body + Optical-Pixel Lock (toggleable per mark)
        const allowHybrid = mark.hybridPixelLock !== false;
        const surface = allowHybrid ? surfaceTargets.get(mark.id) : undefined;
        let rawTarget: BodyVfxTarget = resolved;
        if (surface && surface.confidence >= 0.58) {
          const dist = Math.hypot(surface.x - resolved.x, surface.y - resolved.y);
          if (dist <= hybridSnapLimit) {
            const weight = 0.78 * Math.min(1, (surface.confidence - 0.5) / 0.35);
            rawTarget = {
              ...resolved,
              x: resolved.x + (surface.x - resolved.x) * weight,
              y: resolved.y + (surface.y - resolved.y) * weight,
            };
          }
        }
        // Per-mark EMA stabilizer to kill handheld jitter
        const smoothing = Math.max(0, Math.min(0.92, mark.bodySmoothing ?? 0));
        let finalTarget = rawTarget;
        if (smoothing > 0.01) {
          const prevSmooth = smoothedBodyTargetsRef.current.get(mark.id);
          if (prevSmooth) {
            const alpha = 1 - smoothing;
            const rotDelta = Math.atan2(
              Math.sin(rawTarget.rotation - prevSmooth.rotation),
              Math.cos(rawTarget.rotation - prevSmooth.rotation),
            );
            const smoothedAffine: [number, number, number, number] | undefined = rawTarget.affine && prevSmooth.affine
              ? [
                  prevSmooth.affine[0] + (rawTarget.affine[0] - prevSmooth.affine[0]) * alpha,
                  prevSmooth.affine[1] + (rawTarget.affine[1] - prevSmooth.affine[1]) * alpha,
                  prevSmooth.affine[2] + (rawTarget.affine[2] - prevSmooth.affine[2]) * alpha,
                  prevSmooth.affine[3] + (rawTarget.affine[3] - prevSmooth.affine[3]) * alpha,
                ]
              : rawTarget.affine;
            finalTarget = {
              ...rawTarget,
              x: prevSmooth.x + (rawTarget.x - prevSmooth.x) * alpha,
              y: prevSmooth.y + (rawTarget.y - prevSmooth.y) * alpha,
              rotation: prevSmooth.rotation + rotDelta * alpha,
              scale: prevSmooth.scale + (rawTarget.scale - prevSmooth.scale) * alpha,
              affine: smoothedAffine,
            };
          }
        }
        smoothedBodyTargetsRef.current.set(mark.id, finalTarget);
        lastValidBodyTargetsRef.current.set(mark.id, { target: rawTarget, time });
        // Apply persistent manual pixel offset relative to the tracked bone/torso
        const offsetX = mark.bodyOffsetX ?? 0;
        const offsetY = mark.bodyOffsetY ?? 0;
        bodyTargets.set(mark.id, offsetX !== 0 || offsetY !== 0
          ? { ...finalTarget, x: finalTarget.x + offsetX, y: finalTarget.y + offsetY }
          : finalTarget);
      }
      latestBodyTargetsRef.current = bodyTargets;

      const speedEchoActive = frameMarks.some((mark) => mark.vfx === 'speedEcho' && isVfxMarkActiveAtTime(mark, time));
      if (speedEchoActive) {
        motionEchoBufferRef.current ??= createMotionEchoBuffer();
        captureMotionEchoFrame(motionEchoBufferRef.current, ctx.canvas, time);
      }
      const frameVelocities = markVelocitiesRef.current;
      frameVelocities.clear();
      for (const mark of frameMarks) {
        if (hasVfxMotionKeyframes(mark)) continue;
        const body = bodyTargets.get(mark.id);
        if (body) {
          const prev = previousBodyTargetsRef.current.get(mark.id);
          if (prev && Math.abs(time - prev.time) > 0.001 && Math.abs(time - prev.time) < 0.25) {
            const dt = time - prev.time;
            frameVelocities.set(mark.id, {
              x: Math.max(-1400, Math.min(1400, (body.x - prev.x) / dt)),
              y: Math.max(-1400, Math.min(1400, (body.y - prev.y) / dt)),
            });
          }
          previousBodyTargetsRef.current.set(mark.id, { x: body.x, y: body.y, time });
          continue;
        }
        const surface = surfaceTargets.get(mark.id);
        if (surface) {
          const prev = previousSurfaceTargetsRef.current.get(mark.id);
          if (prev && Math.abs(time - prev.time) > 0.001 && Math.abs(time - prev.time) < 0.25) {
            const dt = time - prev.time;
            frameVelocities.set(mark.id, {
              x: Math.max(-1400, Math.min(1400, (surface.x - prev.x) / dt)),
              y: Math.max(-1400, Math.min(1400, (surface.y - prev.y) / dt)),
            });
          }
          previousSurfaceTargetsRef.current.set(mark.id, { x: surface.x, y: surface.y, time });
          continue;
        }
        const tracker = motionTrackersRef.current.get(mark.id);
        if (tracker && usesMotionTracking(mark)) {
          frameVelocities.set(mark.id, {
            x: (tracker.velocityX ?? 0) * 30,
            y: (tracker.velocityY ?? 0) * 30,
          });
        }
      }

      const mochaMarks = frameMarks.filter((mark) => !!mark.mochaTrack);
      const skipMochaIds = mochaMarks.length > 0 ? new Set(mochaMarks.map((mark) => mark.id)) : undefined;

      cinemaCompositorRef.current ??= createCinemaCompositorState(w, h);
      renderCinemaCompositeFrame(cinemaCompositorRef.current, {
        ctx,
        width: w,
        height: h,
        marks: frameMarks.map((mark) => {
          const anchor = opticalSurfaceAnchorsRef.current.get(mark.id);
          const anchoredMark = anchor && !mark.surfaceTrack ? { ...mark, surfaceTrack: anchor } : mark;
          const position = usesMotionTracking(anchoredMark) ? trackedPositionsRef.current.get(anchoredMark.id) : undefined;
          if (!position || (position.x === anchoredMark.x && position.y === anchoredMark.y)) return anchoredMark;
          const deltaX = position.x - anchoredMark.x;
          const deltaY = position.y - anchoredMark.y;
          return {
            ...anchoredMark,
            x: position.x,
            y: position.y,
            ...(anchoredMark.telekinesis
              ? {
                  telekinesis: {
                    ...anchoredMark.telekinesis,
                    targetX: anchoredMark.telekinesis.targetX + deltaX,
                    targetY: anchoredMark.telekinesis.targetY + deltaY,
                  },
                }
              : {}),
          };
        }),
        faceTargets,
        bodyTargets,
        surfaceTargets,
        velocities: frameVelocities,
        videoTime: time,
        pendingTelekinesis: pendingTelekinesisRef.current,
        selectedMarkId: selectedVfxMarkIdRef.current,
        showSelection: !isExportingRef.current,
        selectionTransform: renderTransform,
        automaticEffectIntegration: automaticEffectIntegrationRef.current,
        subjectMask: subjectMaskCanvasRef.current,
        motionEchoBuffer: motionEchoBufferRef.current,
        faceLandmarks: faceLandmarksRef.current,
        poseLandmarks: poseLandmarksRef.current,
        muzzleRelightingEnabled: muzzleRelightingEnabledRef.current,
        backgroundChanger: backgroundChangerRef.current,
        backgroundMedia: chromaBackgroundMediaRef.current,
        qualityEnhancer: qualityEnhancerRef.current,
        cinemaPacks: cinemaPacksRef.current,
        skipMochaIds,
        invalidate: () => { renderDirtyRef.current = true; },
      });

      // Composite Mocha Pro 4-corner perspective effects (skipped only during active background tracking for maximum UI responsiveness)
      if (mochaMarks.length > 0 && !mochaTrackAbortRef.current) {
        let effectCanvas = mochaEffectCanvasRef.current;
        if (!effectCanvas) {
          effectCanvas = document.createElement('canvas');
          mochaEffectCanvasRef.current = effectCanvas;
        }
        if (effectCanvas.width !== w || effectCanvas.height !== h) {
          effectCanvas.width = w;
          effectCanvas.height = h;
        }
        let warpCanvas = mochaWarpCanvasRef.current;
        if (!warpCanvas) {
          warpCanvas = document.createElement('canvas');
          mochaWarpCanvasRef.current = warpCanvas;
        }
        if (warpCanvas.width !== w || warpCanvas.height !== h) {
          warpCanvas.width = w;
          warpCanvas.height = h;
        }
        const effectCtx = effectCanvas.getContext('2d');
        const cv = getLoadedOpenCv();
        if (effectCtx) {
          for (const mark of mochaMarks) {
            const record = mark.mochaTrack;
            if (!record) continue;
            const rawElapsed = time - mark.time;
            const maxDur = getVfxMarkDuration(mark);
            if (rawElapsed < 0 || rawElapsed > maxDur) continue;
            const bounds = quadBounds(record.initialQuad);
            const baseTransform = getVfxMarkTransformAtTime(mark, time);
            const dx = bounds.cx - mark.x;
            const dy = bounds.cy - mark.y;
            // Clear keyframes/keyframePath so drawVfxMarks renders right inside initialQuad instead of pulling back to old click coordinates
            const centeredMark: VfxMark = {
              ...mark,
              x: bounds.cx,
              y: bounds.cy,
              scale: baseTransform.scale,
              rotation: baseTransform.rotation,
              keyframes: undefined,
              keyframeMode: false,
              keyframePath: undefined,
              mochaTrack: undefined,
              ...(mark.burstX !== undefined ? { burstX: mark.burstX + dx } : {}),
              ...(mark.burstY !== undefined ? { burstY: mark.burstY + dy } : {}),
              ...(mark.floorX !== undefined ? { floorX: mark.floorX + dx } : {}),
              ...(mark.floorY !== undefined ? { floorY: mark.floorY + dy } : {}),
            };
            effectCtx.setTransform(1, 0, 0, 1, 0, 0);
            effectCtx.clearRect(0, 0, w, h);
            drawVfxMarks({
              ctx: effectCtx,
              width: w,
              height: h,
              marks: [centeredMark],
              videoTime: time,
              showSelection: false,
              automaticEffectIntegration: automaticEffectIntegrationRef.current,
              subjectMask: subjectMaskCanvasRef.current,
              faceLandmarks: faceLandmarksRef.current,
              poseLandmarks: poseLandmarksRef.current,
              muzzleRelightingEnabled: muzzleRelightingEnabledRef.current,
            });
            const dstQuad = interpolateMochaQuad(record, time);
            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            const maxWarpW = isExportingRef.current ? 0 : 720;
            const maxCropDim = isExportingRef.current ? 1024 : 512;
            if (cv && warpEffectCanvasByQuad(cv, effectCanvas, warpCanvas, record.initialQuad, dstQuad, maxWarpW)) {
              ctx.imageSmoothingEnabled = true;
              ctx.imageSmoothingQuality = 'high';
              ctx.drawImage(warpCanvas, 0, 0, w, h);
            } else {
              warpEffectFallbackQuad(ctx, effectCanvas, record.initialQuad, dstQuad, maxCropDim);
            }
            ctx.restore();
          }
        }
      }

      const liveFxTime = time;

      // Paint horror contact lenses BEFORE levitation so the glowing eyes lift and tilt locked with the floating face
      if (horrorEyeActiveAtTime && faceLandmarksRef.current.length > 0) {
        drawHorrorEyeColorOverlay(ctx, faceLandmarksRef.current, w, h, horrorEyeColorRef.current, liveFxTime);
      }

      let liftTransform = null;
      if (levitationActiveAtTime && subjectMaskCanvasRef.current) {
        levitationBuffersRef.current ??= createLevitationBuffers();
        liftTransform = drawSuperpowerLevitation(ctx, w, h, subjectMaskCanvasRef.current, levitationRef.current, liveFxTime, levitationBuffersRef.current);
      }

      // Draw multi-layer real horror effects (face veins clipped strictly inside oval, blood tears, tendrils, ghost double, aura, flicker)
      if (horrorFxActiveAtTime) {
        horrorFxBuffersRef.current ??= createHorrorFxBuffers();
        drawHorrorFxOverlay(
          ctx,
          w,
          h,
          horrorFxRef.current,
          liveFxTime,
          horrorFxBuffersRef.current,
          faceLandmarksRef.current,
          poseLandmarksRef.current,
          subjectMaskCanvasRef.current,
          liftTransform,
        );
      }

      // Draw blazing fire hands, arms, head crown & pinned face/body fire AFTER levitation using exact lift transform
      if (isFireHandsActiveAtTime(fireHandsRef.current, liveFxTime)) {
        fireHandsStateRef.current ??= createFireHandsState();
        drawFireHandsOverlay(
          ctx,
          poseLandmarksRef.current,
          w,
          h,
          fireHandsRef.current,
          liveFxTime,
          fireHandsStateRef.current,
          liftTransform,
          subjectMaskCanvasRef.current,
          faceLandmarksRef.current,
        );
      }

      // Draw live bullet impact sprays & gravity-pulled bleeding wounds locked to face/body & levitation
      if (isBulletBloodActiveAtTime(bulletBloodRef.current, liveFxTime)) {
        bulletBloodStateRef.current ??= createBulletBloodState();
        drawBulletBloodOverlay(
          ctx,
          bulletBloodRef.current,
          faceLandmarksRef.current,
          poseLandmarksRef.current,
          w,
          h,
          liveFxTime,
          liftTransform,
          bulletBloodStateRef.current,
        );
      }

      let autoWeaponRecoilX = 0;
      let autoWeaponRecoilY = 0;
      // Draw automatic weapon detection, real muzzle flash plates, tracer streaks, smoke & tumbling brass shell casings locked to moving weapon barrel
      if (autoWeaponActiveAtTime) {
        autoWeaponRuntimeRef.current ??= createAutoWeaponRuntimeState();
        const recoil = drawAutoWeaponOverlay(
          ctx,
          video,
          poseLandmarksRef.current,
          w,
          h,
          liveFxTime,
          isExportingRef.current ? { ...autoWeaponRef.current, showLockReticle: false } : autoWeaponRef.current,
          autoWeaponRuntimeRef.current,
          isPlayingNow,
          isExportingRef.current,
        );
        autoWeaponRecoilX = recoil.recoilX;
        autoWeaponRecoilY = recoil.recoilY;
      }

      // Apply real silhouette-tracked teleportation LAST so the person vanishes/portals/glitches out with all active effects!
      if (teleportActiveAtTime) {
        teleportBuffersRef.current ??= createTeleportBuffers();
        drawTeleportOverlay(
          ctx,
          w,
          h,
          subjectMaskCanvasRef.current,
          poseLandmarksRef.current,
          teleportRef.current,
          liveFxTime,
          teleportBuffersRef.current,
          liftTransform,
        );
      }

      // Isolated optional BodyTracker module (MediaPipe Pose Lite + Face Web/GPU)
      const btCfg = bodyTrackerSettingsRef.current;
      const bodyTrackerActiveAtTime = isBodyTrackerActiveAtTime(btCfg, liveFxTime);
      if (bodyTrackerActiveAtTime && bodyTrackerRef.current) {
        try {
          const btAnchor = bodyTrackerRef.current.detectZone(video, w, h, btCfg, liveFxTime);
          if (btAnchor) {
            bodyTrackerLastAnchorRef.current = {
              x: btAnchor.x * w,
              y: btAnchor.y * h,
              radius: Math.max(32, Math.min(w, h) * 0.11 * btCfg.scale),
            };
            bodyTrackerRef.current.renderOverlay(ctx, w, h, btAnchor, btCfg, liveFxTime, isExportingRef.current);
            const activeMarkId = selectedVfxMarkIdRef.current;
            if (btCfg.syncSelectedMark && activeMarkId !== null) {
              const targetMark = marksRef.current.find((m) => m.id === activeMarkId);
              if (targetMark) {
                targetMark.x = btAnchor.x * w;
                targetMark.y = btAnchor.y * h;
              }
            }
          }
        } catch {
          // Isolated try/catch guarantees BodyTracker never disrupts playback or export
        }
      }

      // Apply Filmora & Cinema Pro Suite (1,200+ live LUTs, optical VFX, transitions, masks, split-screen, color grading & transforms)
      if (isFilmoraStateActive(filmoraStateRef.current, liveFxTime)) {
        filmoraBuffersRef.current ??= createFilmoraBuffers();
        renderFilmoraCinemaPass(
          ctx,
          w,
          h,
          filmoraStateRef.current,
          liveFxTime,
          filmoraBuffersRef.current,
          isPlayingNow && !isExportingRef.current,
        );
      }

      const exportState = exportStateRef.current;
      const gpuCfg = turboRenderConfigRef.current;
      if (exportState) {
        try {
          if (gpuCfg.enabled && hasActiveGpuAdjustments(gpuCfg) && turboRenderEngineRef.current?.isWebGL2Ready()) {
            const expCtx = exportState.canvas.getContext('2d');
            if (expCtx) {
              turboRenderEngineRef.current.renderToContext2D(
                canvas,
                expCtx,
                0,
                0,
                exportState.canvas.width,
                exportState.canvas.height,
                gpuCfg,
              );
            } else {
              drawExportFrame(canvas, exportState.canvas);
            }
          } else {
            drawExportFrame(canvas, exportState.canvas);
          }
        } catch {
          drawExportFrame(canvas, exportState.canvas);
        }
      }
      const preview = previewCanvasRef.current;
      const previewScale = effectivePreviewScale;
      if (preview) {
        const previewWidth = Math.max(1, Math.round(w * previewScale));
        const previewHeight = Math.max(1, Math.round(h * previewScale));
        if (preview.width !== previewWidth || preview.height !== previewHeight) {
          preview.width = previewWidth;
          preview.height = previewHeight;
        }
        if (canvasAspectRef.current.w !== w || canvasAspectRef.current.h !== h) {
          canvasAspectRef.current = { w, h };
          recomputePreviewDisplaySize(w, h);
        }
        const previewContext = preview.getContext('2d');
        if (previewContext) {
          previewContext.imageSmoothingEnabled = true;
          previewContext.imageSmoothingQuality = isPlayingNow && !isExportingRef.current ? 'low' : 'high';
          previewContext.clearRect(0, 0, previewWidth, previewHeight);
          const rx = autoWeaponRecoilX * previewScale;
          const ry = autoWeaponRecoilY * previewScale;
          const zoomPad = Math.hypot(rx, ry) > 0.35 ? 1.03 : 1;
          const drawX = zoomPad > 1 ? (previewWidth - previewWidth * zoomPad) * 0.5 + rx : 0;
          const drawY = zoomPad > 1 ? (previewHeight - previewHeight * zoomPad) * 0.5 + ry : 0;
          const drawW = zoomPad > 1 ? previewWidth * zoomPad : previewWidth;
          const drawH = zoomPad > 1 ? previewHeight * zoomPad : previewHeight;
          try {
            if (!isExportingRef.current && gpuCfg.enabled && turboRenderEngineRef.current?.isWebGL2Ready()) {
              turboRenderEngineRef.current.renderToContext2D(canvas, previewContext, drawX, drawY, drawW, drawH, gpuCfg);
            } else {
              previewContext.drawImage(canvas, drawX, drawY, drawW, drawH);
            }
          } catch {
            previewContext.drawImage(canvas, drawX, drawY, drawW, drawH);
          }
          if (canUseRamPreviewCache && !isExportingRef.current) {
            turbo.storeCachedFrame(time, canvas, previewScale);
          }
          if (!isExportingRef.current) {
            if (traceTranslucentRef.current && !playbackActiveRef.current && video.readyState >= 2) {
              previewContext.save();
              previewContext.globalAlpha = 0.45;
              drawVideoCoverFrame(previewContext, video, previewWidth, previewHeight);
              previewContext.restore();
            }
            if (onionSkinEnabledRef.current) {
              const prevSnap = onionPrevFrameCanvasRef.current;
              if (prevSnap && prevSnap.width > 0 && prevSnap.height > 0) {
                previewContext.save();
                previewContext.globalAlpha = onionSkinOpacityRef.current;
                previewContext.drawImage(prevSnap, 0, 0, previewWidth, previewHeight);
                previewContext.restore();
              }
              const ghost = onionPrevMarkPosRef.current;
              if (ghost) {
                const gx = ghost.x * previewWidth;
                const gy = ghost.y * previewHeight;
                previewContext.save();
                previewContext.strokeStyle = 'rgba(34, 211, 238, 0.85)';
                previewContext.lineWidth = Math.max(1.5, previewWidth * 0.002);
                previewContext.setLineDash([5, 4]);
                previewContext.beginPath();
                previewContext.arc(gx, gy, Math.max(10, previewWidth * 0.014), 0, Math.PI * 2);
                previewContext.stroke();
                previewContext.setLineDash([]);
                previewContext.beginPath();
                previewContext.moveTo(gx - 12, gy);
                previewContext.lineTo(gx + 12, gy);
                previewContext.moveTo(gx, gy - 12);
                previewContext.lineTo(gx, gy + 12);
                previewContext.stroke();
                previewContext.restore();
              }
            }
          }
          if (!isExportingRef.current && selectedStudioEffectIdRef.current) {
            const selectedPosition = getStudioEffectPosition(selectedStudioEffectIdRef.current, canvas);
            if (selectedPosition) {
              const hitRadius = selectedPosition.hitRadius;
              const resizeOffset = hitRadius * 0.72;
              const resizeX = selectedPosition.x + resizeOffset;
              const resizeY = selectedPosition.y + resizeOffset;
              const handleSize = Math.max(10, previewWidth * 0.011);
              previewContext.save();
              previewContext.scale(previewScale, previewScale);
              previewContext.strokeStyle = '#fbbf24';
              previewContext.fillStyle = 'rgba(251,191,36,0.10)';
              previewContext.lineWidth = Math.max(1.8, previewWidth * 0.002);
              previewContext.setLineDash([6, 4]);
              previewContext.beginPath();
              previewContext.arc(selectedPosition.x, selectedPosition.y, hitRadius, 0, Math.PI * 2);
              previewContext.fill();
              previewContext.stroke();
              previewContext.setLineDash([]);
              // Center move crosshair
              previewContext.beginPath();
              previewContext.moveTo(selectedPosition.x - 9, selectedPosition.y);
              previewContext.lineTo(selectedPosition.x + 9, selectedPosition.y);
              previewContext.moveTo(selectedPosition.x, selectedPosition.y - 9);
              previewContext.lineTo(selectedPosition.x, selectedPosition.y + 9);
              previewContext.stroke();
              // Bottom-right resize handle (enlarge / shrink directly on video)
              previewContext.fillStyle = '#fbbf24';
              previewContext.strokeStyle = '#111827';
              previewContext.lineWidth = Math.max(1.5, previewWidth * 0.0016);
              previewContext.beginPath();
              previewContext.rect(resizeX - handleSize * 0.5, resizeY - handleSize * 0.5, handleSize, handleSize);
              previewContext.fill();
              previewContext.stroke();
              // Optional top rotation handle (Auto-Weapon muzzle angle)
              if (selectedPosition.canRotate) {
                const rotStem = Math.max(24, canvas.height * 0.04);
                const rotX = selectedPosition.x;
                const rotY = selectedPosition.y - hitRadius - rotStem;
                previewContext.strokeStyle = '#22d3ee';
                previewContext.lineWidth = Math.max(1.6, previewWidth * 0.0018);
                previewContext.beginPath();
                previewContext.moveTo(selectedPosition.x, selectedPosition.y - hitRadius);
                previewContext.lineTo(rotX, rotY);
                previewContext.stroke();
                previewContext.fillStyle = '#22d3ee';
                previewContext.strokeStyle = '#0f172a';
                previewContext.beginPath();
                previewContext.arc(rotX, rotY, handleSize * 0.56, 0, Math.PI * 2);
                previewContext.fill();
                previewContext.stroke();
              }
              // Compact live edit badge
              const badgeFont = Math.max(11, Math.round(canvas.height * 0.017));
              previewContext.font = `700 ${badgeFont}px sans-serif`;
              const badgeText = `${selectedPosition.label} · ${Math.round(selectedPosition.scale * 100)}%`;
              const textW = previewContext.measureText(badgeText).width;
              const bx = selectedPosition.x - textW * 0.5 - 8;
              const by = selectedPosition.y + hitRadius + 8;
              previewContext.fillStyle = 'rgba(15, 23, 42, 0.85)';
              previewContext.fillRect(bx, by, textW + 16, badgeFont + 10);
              previewContext.strokeStyle = 'rgba(251, 191, 36, 0.8)';
              previewContext.lineWidth = 1.2;
              previewContext.strokeRect(bx, by, textW + 16, badgeFont + 10);
              previewContext.fillStyle = '#fef3c7';
              previewContext.fillText(badgeText, bx + 8, by + badgeFont + 2);
              previewContext.restore();
            }
          }
          const draft = objectRemovalDraftRef.current;
          if (draft && !isExportingRef.current) {
            const previewTransform = new DOMMatrix([
              previewScale * renderTransform.a,
              previewScale * renderTransform.b,
              previewScale * renderTransform.c,
              previewScale * renderTransform.d,
              previewScale * renderTransform.e,
              previewScale * renderTransform.f,
            ]);
            previewContext.save();
            previewContext.setTransform(previewTransform);
            previewContext.strokeStyle = '#34d399';
            previewContext.fillStyle = 'rgba(52,211,153,0.12)';
            previewContext.lineWidth = 2;
            previewContext.setLineDash([8, 5]);
            previewContext.beginPath();
            if (draft.selection.mode === 'rectangle' && draft.selection.points.length >= 2) {
              const first = draft.selection.points[0];
              const second = draft.selection.points[1];
              previewContext.rect(first.x, first.y, second.x - first.x, second.y - first.y);
            } else {
              previewContext.lineWidth = draft.selection.radius * 2;
              previewContext.lineCap = 'round';
              previewContext.lineJoin = 'round';
              previewContext.moveTo(draft.selection.points[0].x, draft.selection.points[0].y);
              if (draft.selection.points.length === 1) {
                previewContext.arc(draft.selection.points[0].x, draft.selection.points[0].y, draft.selection.radius, 0, Math.PI * 2);
                previewContext.fill();
              } else {
                for (let index = 1; index < draft.selection.points.length; index += 1) {
                  previewContext.lineTo(draft.selection.points[index].x, draft.selection.points[index].y);
                }
                previewContext.stroke();
              }
            }
            previewContext.setLineDash([]);
            previewContext.strokeStyle = '#d1fae5';
            previewContext.lineWidth = 2;
            previewContext.stroke();
            previewContext.restore();
          }

          // Preview-only Mocha Pro 4-corner planar quad overlay (never baked into exported video)
          if (!isExportingRef.current) {
            const drawQuadOverlay = (
              quad: MochaPoint[],
              color: string,
              fillColor: string,
              dashed: boolean,
              labelPrefix?: string,
            ) => {
              if (quad.length === 0) return;
              previewContext.save();
              previewContext.scale(previewScale, previewScale);
              previewContext.strokeStyle = color;
              previewContext.fillStyle = fillColor;
              previewContext.lineWidth = 2;
              if (dashed) previewContext.setLineDash([7, 5]);
              previewContext.beginPath();
              previewContext.moveTo(quad[0]!.x, quad[0]!.y);
              for (let i = 1; i < quad.length; i += 1) {
                previewContext.lineTo(quad[i]!.x, quad[i]!.y);
              }
              if (quad.length === 4) {
                previewContext.closePath();
                previewContext.fill();
              } else if (quad.length < 4 && mochaCursorPointRef.current) {
                previewContext.lineTo(mochaCursorPointRef.current.x, mochaCursorPointRef.current.y);
              }
              previewContext.stroke();
              previewContext.setLineDash([]);
              const cornerNames = ['TL', 'TR', 'BR', 'BL'];
              quad.forEach((pt, idx) => {
                previewContext.beginPath();
                previewContext.arc(pt.x, pt.y, 6, 0, Math.PI * 2);
                previewContext.fillStyle = '#0f172a';
                previewContext.fill();
                previewContext.lineWidth = 2;
                previewContext.strokeStyle = color;
                previewContext.stroke();
                previewContext.font = 'bold 10px ui-monospace, SFMono-Regular, monospace';
                previewContext.fillStyle = '#ffffff';
                previewContext.fillText(labelPrefix ?? cornerNames[idx] ?? `${idx + 1}`, pt.x + 9, pt.y - 7);
              });
              previewContext.restore();
            };

            if (mochaDrawModeRef.current) {
              const draftQuad = mochaDraftCornersRef.current;
              const cornerNames = ['TL', 'TR', 'BR', 'BL'];
              const nextIdx = Math.min(3, draftQuad.length);
              const cursor = mochaCursorPointRef.current;

              // Always show a live HUD banner & crosshair so the user knows 4-corner mode is armed even at 0/4 corners
              previewContext.save();
              previewContext.scale(previewScale, previewScale);
              const bannerText = draftQuad.length < 4
                ? `MOCHA 4 ESQUINAS · Clic ${draftQuad.length + 1}/4 (${cornerNames[nextIdx]}) · Esc cancelar`
                : 'MOCHA · Procesando plano…';
              previewContext.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
              const tw = previewContext.measureText(bannerText).width;
              const bx = Math.max(12, (w - tw - 20) * 0.5);
              const by = 14;
              previewContext.fillStyle = 'rgba(7, 12, 22, 0.88)';
              previewContext.fillRect(bx, by, tw + 20, 26);
              previewContext.strokeStyle = '#22d3ee';
              previewContext.lineWidth = 1.25;
              previewContext.strokeRect(bx, by, tw + 20, 26);
              previewContext.fillStyle = '#cffafe';
              previewContext.fillText(bannerText, bx + 10, by + 17);

              if (cursor) {
                previewContext.strokeStyle = 'rgba(34, 211, 238, 0.72)';
                previewContext.lineWidth = 1;
                previewContext.beginPath();
                previewContext.moveTo(cursor.x - 16, cursor.y);
                previewContext.lineTo(cursor.x + 16, cursor.y);
                previewContext.moveTo(cursor.x, cursor.y - 16);
                previewContext.lineTo(cursor.x, cursor.y + 16);
                previewContext.stroke();
              }

              // Closing dashed guide line from cursor back to corner 1 when drawing 3rd/4th edges
              if (draftQuad.length >= 2 && cursor) {
                previewContext.setLineDash([5, 5]);
                previewContext.strokeStyle = 'rgba(34, 211, 238, 0.55)';
                previewContext.lineWidth = 1.5;
                previewContext.beginPath();
                previewContext.moveTo(cursor.x, cursor.y);
                previewContext.lineTo(draftQuad[0]!.x, draftQuad[0]!.y);
                previewContext.stroke();
                previewContext.setLineDash([]);
              }
              previewContext.restore();

              drawQuadOverlay(
                draftQuad,
                '#22d3ee',
                'rgba(34, 211, 238, 0.14)',
                true,
              );
            } else {
              const selId = selectedVfxMarkIdRef.current;
              const selMark = selId !== null ? marksRef.current.find((m) => m.id === selId) : undefined;
              if (selMark?.mochaTrack) {
                const liveQuad = interpolateMochaQuad(selMark.mochaTrack, time);
                const isLost = selMark.mochaTrack.status === 'lost';
                drawQuadOverlay(
                  liveQuad,
                  isLost ? '#f59e0b' : '#a78bfa',
                  isLost ? 'rgba(245, 158, 11, 0.12)' : 'rgba(167, 139, 250, 0.10)',
                  isLost,
                );
                // Show live tracked feature points inside the Mocha plane
                const pts = selMark.mochaTrack.lastPoints;
                if (pts && pts.length > 0 && !isLost) {
                  previewContext.save();
                  previewContext.scale(previewScale, previewScale);
                  previewContext.fillStyle = 'rgba(52, 211, 153, 0.85)';
                  for (let i = 0; i < Math.min(80, pts.length); i += 1) {
                    const p = pts[i]!;
                    previewContext.beginPath();
                    previewContext.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
                    previewContext.fill();
                  }
                  previewContext.restore();
                }
              }
            }

            // Preview-only 33-point AI body skeleton overlay (never baked into exported video)
            if (!isExportingRef.current && showBodySkeletonOverlayRef.current && bodyPoseLandmarksRef.current.length > 0) {
              const selId = selectedVfxMarkIdRef.current;
              const selMark = selId !== null ? marksRef.current.find((m) => m.id === selId) : undefined;
              const hasLockedBody = !!selMark?.bodyAnchor;
              const torsoConnections: Array<[number, number]> = [[11, 12], [11, 23], [12, 24], [23, 24]];
              const limbConnections: Array<[number, number]> = [
                [11, 13], [13, 15], [12, 14], [14, 16],
                [23, 25], [25, 27], [24, 26], [26, 28],
              ];
              previewContext.save();
              previewContext.scale(previewScale, previewScale);
              previewContext.lineCap = 'round';
              for (const pose of bodyPoseLandmarksRef.current) {
                const isVis = (pt: PoseLandmarkPoint | undefined): pt is PoseLandmarkPoint =>
                  !!pt && (pt.visibility ?? 1) >= 0.2;
                previewContext.lineWidth = 2.4;
                previewContext.strokeStyle = hasLockedBody ? 'rgba(52, 211, 153, 0.92)' : 'rgba(34, 211, 238, 0.85)';
                for (const [aIdx, bIdx] of torsoConnections) {
                  const a = pose[aIdx];
                  const b = pose[bIdx];
                  if (!isVis(a) || !isVis(b)) continue;
                  previewContext.beginPath();
                  previewContext.moveTo(a.x, a.y);
                  previewContext.lineTo(b.x, b.y);
                  previewContext.stroke();
                }
                previewContext.lineWidth = 1.9;
                previewContext.strokeStyle = 'rgba(34, 211, 238, 0.72)';
                for (const [aIdx, bIdx] of limbConnections) {
                  const a = pose[aIdx];
                  const b = pose[bIdx];
                  if (!isVis(a) || !isVis(b)) continue;
                  previewContext.beginPath();
                  previewContext.moveTo(a.x, a.y);
                  previewContext.lineTo(b.x, b.y);
                  previewContext.stroke();
                }
                const keyJoints = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
                for (const jIdx of keyJoints) {
                  const pt = pose[jIdx];
                  if (!isVis(pt)) continue;
                  previewContext.beginPath();
                  previewContext.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
                  previewContext.fillStyle = hasLockedBody && (jIdx === 11 || jIdx === 12 || jIdx === 23 || jIdx === 24)
                    ? '#34d399'
                    : '#22d3ee';
                  previewContext.fill();
                  previewContext.lineWidth = 1.2;
                  previewContext.strokeStyle = '#0f172a';
                  previewContext.stroke();
                }
              }
              previewContext.restore();
            }
          }
        }
      }
      turbo.recordFrameTiming(performance.now() - frameRenderStartMs, activeDuration, isPlayingNow, false);
    };

    rafRef.current = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafRef.current);
  }, [hasVideo]);

  /* ---------- Eventos del elemento de video ---------- */
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onLoaded = () => {
      playbackActiveRef.current = false;
      playbackFrameTimestampRef.current = null;
      reverseSeekingRef.current = false;
      playbackDirectionRef.current = 1;
      video.playbackRate = 1;
      video.muted = false;
      setDuration(video.duration || 0);
      setCurrentTime(0);
      connectMediaElementAudio(video, videoVolume / 100);
      const pendingRestore = pendingProjectRestoreRef.current;
      if (pendingRestore) {
        void restoreProjectRef.current?.(video, pendingRestore);
        return;
      }
      const end = video.duration || 0;
      const initialSegment = { id: ++segmentIdCounter.current, start: 0, end, speed: 1, reverse: false };
      setSegments(end > 0 ? [initialSegment] : []);
      setSelectedSegmentId(end > 0 ? initialSegment.id : null);
    };
    const onTime = () => setCurrentTime(video.currentTime);
    const onSeeked = () => { reverseSeekingRef.current = false; };
    const onPlay = () => {
      setIsPlaying(true);
      void resumeSoundAudioContext();
    };
    const onPause = () => {
      if (!playbackActiveRef.current) {
        setIsPlaying(false);
        const audio = audioElementRef.current;
        if (audio && !audio.paused) audio.pause();
      }
    };
    const onEnded = () => {
      playbackActiveRef.current = false;
      playbackFrameTimestampRef.current = null;
      reverseSeekingRef.current = false;
      video.muted = false;
      setIsPlaying(false);
    };
    const onError = () => {
      if (!pendingProjectRestoreRef.current) return;
      pendingProjectRestoreRef.current = null;
      setIsOpeningProject(false);
      setProjectError('No se pudo cargar el video incluido en el proyecto.');
    };

    video.addEventListener('loadedmetadata', onLoaded);
    video.addEventListener('timeupdate', onTime);
    video.addEventListener('seeked', onSeeked);
    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    video.addEventListener('ended', onEnded);
    video.addEventListener('error', onError);
    return () => {
      video.removeEventListener('loadedmetadata', onLoaded);
      video.removeEventListener('timeupdate', onTime);
      video.removeEventListener('seeked', onSeeked);
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('ended', onEnded);
      video.removeEventListener('error', onError);
    };
  }, [hasVideo, previewPlaybackQuality, videoVolume]);

  /* ---------- Subida de archivo ---------- */
  const addMediaFiles = useCallback((files: FileList | File[]) => {
    const incoming = Array.from(files);
    const known = new Set(projectMediaRef.current.map((item) => `${item.file.name}:${item.file.size}:${item.file.lastModified}`));
    const added: ProjectMediaItem[] = [];
    for (const file of incoming) {
      const kind = getMediaKind(file);
      const key = `${file.name}:${file.size}:${file.lastModified}`;
      if (!kind || known.has(key)) continue;
      known.add(key);
      added.push({ id: ++projectMediaIdRef.current, file, kind, url: URL.createObjectURL(file) });
    }
    if (added.length === 0) return;
    projectMediaRef.current = [...projectMediaRef.current, ...added];
    setProjectMedia(projectMediaRef.current);
  }, []);

  const removeMediaItem = (id: number) => {
    const item = projectMediaRef.current.find((media) => media.id === id);
    if (!item) return;
    URL.revokeObjectURL(item.url);
    projectMediaRef.current = projectMediaRef.current.filter((media) => media.id !== id);
    setProjectMedia(projectMediaRef.current);
  };

  const handleMediaBinDrop = (event: React.DragEvent<HTMLElement>) => {
    event.preventDefault();
    setIsMediaBinDragOver(false);
    if (event.dataTransfer.files.length > 0) addMediaFiles(event.dataTransfer.files);
  };

  const resetEditorForNewVideo = useCallback(() => {
    fireHandsStateRef.current = createFireHandsState();
    bulletBloodStateRef.current = createBulletBloodState();
    playbackActiveRef.current = false;
    playbackFrameTimestampRef.current = null;
    reverseSeekingRef.current = false;
    playbackDirectionRef.current = 1;
    editHistoryRef.current = { past: [], future: [], current: null, restoring: false };
    setEditHistoryAvailability({ canUndo: false, canRedo: false });
    setAutomaticEffectIntegration(true);
    subjectMaskFromRef.current = null;
    subjectMaskToRef.current = null;
    subjectMaskStepRef.current = 0;
    subjectInferenceFrameRef.current = 0;
    lastSubjectInferenceTimeRef.current = null;
    motionEchoBufferRef.current = null;
    setExportError(null);
    setAutoEditMessage('');
    setProjectError(null);
    setMissingVideoState(null);
    setActiveFilter('none');
    setActiveOverlay('none');
    setMuzzleRelightingEnabled(true);
    setVfxMarks([]);
    setPendingKeyframePathMarkId(null);
    pendingKeyframePathRef.current = null;
    opticalSurfaceAnchorsRef.current.clear();
    opticalSurfaceTrackersRef.current.clear();
    surfaceTargetsRef.current.clear();
    setSegments([]);
    setSelectedSegmentId(null);
    setSelectedAudioClipId(null);
    setSelectedVfxMarkId(null);
    setSelectedStudioEffectId(null);
    setPendingTelekinesis(null);
    motionTrackersRef.current.clear();
    trackedPositionsRef.current.clear();
    faceTrackersRef.current.clear();
    bodyTrackersRef.current.clear();
    previousBodyTargetsRef.current.clear();
    smoothedBodyTargetsRef.current.clear();
    lastValidBodyTargetsRef.current.clear();
    renderTransformRef.current = new DOMMatrix();
    faceLandmarksRef.current = [];
    poseLandmarksRef.current = [];
    bodyPoseLandmarksRef.current = [];
    faceInterpolationFromRef.current = [];
    faceInterpolationToRef.current = [];
    faceInterpolationStepRef.current = 0;
    faceVideoFrameCountRef.current = 0;
    lastFaceVideoFrameTimeRef.current = null;
    lastFaceDetectionTimeRef.current = null;
    latestTrackingFrameRef.current = null;
    latestPreKeyFrameRef.current = null;
    onionPrevFrameCanvasRef.current = null;
    onionPrevMarkPosRef.current = null;
    lastValidFaceRef.current = null;
    hasDetectedEyesRef.current = false;
    setHasDetectedEyes(false);
    setViewerZoom(1);
    setViewerPan({ x: 0, y: 0 });
    setViewerPanMode(false);
    recalibrateTrackersRef.current = false;
    draggingMarkRef.current = null;
  }, []);

  const handleFile = useCallback((
    file: File,
    projectRestore: PendingProjectRestore | null = null,
    options?: { videoPath?: string; preserveProjectId?: boolean },
  ) => {
    resetEditorForNewVideo();
    addMediaFiles([file]);
    const capturedPath = options?.videoPath ?? getElectronVideoPath(file);
    videoPathRef.current = capturedPath;
    videoBlobDirtyRef.current = true;
    if (!projectRestore && !options?.preserveProjectId) {
      const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|]/g, '_') || 'project';
      currentProjectIdRef.current = createProjectId(baseName);
      currentProjectNameRef.current = baseName;
    }
    pendingProjectRestoreRef.current = projectRestore;
    sourceFileRef.current = file;
    const url = URL.createObjectURL(file);
    const previousVideoUrl = videoUrlRef.current;
    videoUrlRef.current = url;
    setVideoName(file.name);
    setHasVideo(true);
    requestAnimationFrame(() => {
      const video = videoRef.current;
      if (video) {
        video.pause();
        video.src = url;
        video.load();
      }
      if (previousVideoUrl && previousVideoUrl.startsWith('blob:')) URL.revokeObjectURL(previousVideoUrl);
    });
  }, [addMediaFiles, resetEditorForNewVideo]);

  const handleMediaUrl = useCallback((
    mediaUrl: string,
    filePath: string,
    name: string,
    projectRestore: PendingProjectRestore | null = null,
    options?: { preserveProjectId?: boolean },
  ) => {
    resetEditorForNewVideo();
    sourceFileRef.current = null;
    videoPathRef.current = filePath;
    videoBlobDirtyRef.current = false;
    if (!projectRestore && !options?.preserveProjectId) {
      const baseName = name.replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|]/g, '_') || 'project';
      currentProjectIdRef.current = createProjectId(baseName);
      currentProjectNameRef.current = baseName;
    }
    pendingProjectRestoreRef.current = projectRestore;
    const previousVideoUrl = videoUrlRef.current;
    videoUrlRef.current = mediaUrl;
    setVideoName(name);
    setHasVideo(true);
    requestAnimationFrame(() => {
      const video = videoRef.current;
      if (video) {
        video.pause();
        video.src = mediaUrl;
        video.load();
      }
      if (previousVideoUrl && previousVideoUrl.startsWith('blob:')) URL.revokeObjectURL(previousVideoUrl);
    });
  }, [resetEditorForNewVideo]);

  const handleVideoUploadClick = useCallback(async () => {
    if (isElectronProjectsAvailable()) {
      try {
        const picked = await pickVideoElectron();
        if (!picked) {
          fileInputRef.current?.click();
          return;
        }
        if (picked.canceled || !picked.filePath || !picked.mediaUrl) return;
        handleMediaUrl(picked.mediaUrl, picked.filePath, picked.name);
        return;
      } catch {
        fileInputRef.current?.click();
        return;
      }
    }
    fileInputRef.current?.click();
  }, [handleMediaUrl]);

  const onFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = '';
  };

  const onMediaInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) addMediaFiles(event.target.files);
    event.target.value = '';
  };

  /* ---------- Controles ---------- */
  const togglePlay = () => {
    if (playbackActiveRef.current) stopTimelinePlayback();
    else startTimelinePlayback(1);
  };

  const stepFrame = (direction: 1 | -1) => {
    if (playbackActiveRef.current) stopTimelinePlayback();
    captureOnionFrame();
    const frameDuration = 1 / 30;
    seek((videoRef.current?.currentTime ?? currentTime) + direction * frameDuration);
  };

  const changeSegmentSpeed = (id: number, speed: number) => {
    const safeSpeed = Math.max(0.1, Math.min(8, speed));
    setSegments((previous) => previous.map((segment) => segment.id === id ? { ...segment, speed: safeSpeed } : segment));
  };

  const changeSegmentReverse = (id: number, reverse: boolean) => {
    setSegments((previous) => previous.map((segment) => segment.id === id ? { ...segment, reverse } : segment));
    playbackFrameTimestampRef.current = null;
  };

  const seek = (time: number) => {
    const video = videoRef.current;
    if (!video || !Number.isFinite(time)) return;
    const clamped = Math.max(0, Math.min(duration || 0, time));
    const currentSegments = segmentsRef.current;
    const inside = currentSegments.some((segment) => clamped >= segment.start && clamped <= segment.end);
    const next = currentSegments.find((segment) => segment.start >= clamped);
    const previous = [...currentSegments].reverse().find((segment) => segment.end <= clamped);
    const normalized = inside ? clamped : next?.start ?? previous?.end ?? clamped;
    video.currentTime = normalized;
    setCurrentTime(normalized);
  };

  const seekFromTimeline = (time: number) => {
    if (playbackActiveRef.current) stopTimelinePlayback();
    seek(time);
  };

  const seekFromEditTimeline = (editTime: number) => {
    seekFromTimeline(getSourceTimeFromEdit(editTime, segmentsRef.current));
  };

  const splitAtPlayhead = () => {
    runSafeTimelineAction('Dividir FX', () => {
      const time = videoRef.current?.currentTime ?? currentTime;
      const minLen = 0.04;

      // 1) Try splitting the explicitly selected EFFECT first (never video/audio clips)
      if (selectedStudioEffectId !== null) {
        const [kind, rawId] = selectedStudioEffectId.split(':');
        const id = Number(rawId);
        if (Number.isFinite(id)) {
          if (kind === 'fire-pin') {
            const pin = fireHandsRef.current.pins.find((item) => item.id === id);
            const start = pin?.triggerTime ?? 0;
            const end = Math.min(duration, start + (pin?.duration ?? fireHandsRef.current.duration));
            if (pin && time > start + minLen && time < end - minLen) {
              const nextId = Math.max(Date.now(), ...fireHandsRef.current.pins.map((item) => item.id)) + 1;
              setFireHands((previous) => ({
                ...previous,
                pins: previous.pins.flatMap((item) => item.id === id
                  ? [{ ...item, duration: time - start }, { ...item, id: nextId, triggerTime: time, duration: end - time }]
                  : [item]),
              }));
              setSelectedStudioEffectId(`fire-pin:${nextId}`);
              renderDirtyRef.current = true;
              return;
            }
          }
          if (kind === 'blood-wound') {
            const wound = bulletBloodRef.current.wounds.find((item) => item.id === id);
            const start = wound?.triggerTime ?? 0;
            const end = Math.min(duration, start + (wound?.duration ?? bulletBloodRef.current.duration));
            if (wound && time > start + minLen && time < end - minLen) {
              const nextId = Math.max(Date.now(), ...bulletBloodRef.current.wounds.map((item) => item.id)) + 1;
              setBulletBlood((previous) => ({
                ...previous,
                wounds: previous.wounds.flatMap((item) => item.id === id
                  ? [{ ...item, duration: time - start }, { ...item, id: nextId, triggerTime: time, duration: end - time }]
                  : [item]),
              }));
              setSelectedStudioEffectId(`blood-wound:${nextId}`);
              renderDirtyRef.current = true;
              return;
            }
          }
          if (kind === 'fire-body') {
            const current = fireHandsRef.current;
            const clips = current.bodyClips?.length
              ? current.bodyClips
              : [{ id: 0, startTime: current.startTime, duration: current.duration }];
            const clip = clips.find((item) => item.id === id);
            const end = clip ? Math.min(duration, clip.startTime + clip.duration) : 0;
            if (clip && time > clip.startTime + minLen && time < end - minLen) {
              const nextId = Math.max(Date.now(), ...clips.map((item) => item.id)) + 1;
              const nextClips = clips.flatMap((item) => item.id === id
                ? [{ ...item, duration: time - item.startTime }, { id: nextId, startTime: time, duration: end - time }]
                : [item]);
              const primary = nextClips[0];
              setFireHands((previous) => normalizeFireHands({
                ...previous,
                bodyClips: nextClips,
                ...(primary ? { startTime: primary.startTime, duration: primary.duration } : {}),
              }));
              setSelectedStudioEffectId(`fire-body:${nextId}`);
              renderDirtyRef.current = true;
              return;
            }
          }
          if (kind === 'auto-weapon') {
            const clips = getAutoWeaponClips(autoWeaponRef.current);
            const clip = clips.find((item) => item.id === id);
            const end = clip ? Math.min(duration, clip.startTime + clip.duration) : 0;
            if (clip && time > clip.startTime + minLen && time < end - minLen) {
              const nextId = Math.max(Date.now(), ...clips.map((item) => item.id)) + 1;
              const nextClips = clips.flatMap((item) => item.id === id
                ? [{ ...item, duration: time - item.startTime }, { id: nextId, startTime: time, duration: end - time }]
                : [item]);
              const primary = nextClips[0];
              setAutoWeapon((previous) => normalizeAutoWeapon({
                ...previous,
                clips: nextClips,
                ...(primary ? { startTime: primary.startTime, duration: primary.duration } : {}),
              }));
              setSelectedStudioEffectId(`auto-weapon:${nextId}`);
              renderDirtyRef.current = true;
              return;
            }
          }
          if (kind === 'body-track') {
            const clips = getBodyTrackerClips(bodyTrackerSettingsRef.current, duration || 6);
            const clip = clips.find((item) => item.id === id);
            const end = clip ? Math.min(duration, clip.startTime + clip.duration) : 0;
            if (clip && time > clip.startTime + minLen && time < end - minLen) {
              const nextId = Math.max(Date.now(), ...clips.map((item) => item.id)) + 1;
              const nextClips = clips.flatMap((item) => item.id === id
                ? [{ ...item, duration: time - item.startTime }, { id: nextId, startTime: time, duration: end - time }]
                : [item]);
              const primary = nextClips[0];
              setBodyTrackerSettings((previous) => ({
                ...previous,
                clips: nextClips,
                ...(primary ? { startTime: primary.startTime, duration: primary.duration } : {}),
              }));
              setSelectedStudioEffectId(`body-track:${nextId}`);
              renderDirtyRef.current = true;
              return;
            }
          }
        }
      }

      if (selectedVfxMarkId !== null) {
        const mark = vfxMarks.find((item) => item.id === selectedVfxMarkId);
        if (mark) {
          const markDuration = getVfxMarkDuration(mark);
          const end = Math.min(duration, mark.time + markDuration);
          if (time > mark.time + minLen && time < end - minLen) {
            const transform = getVfxMarkTransformAtTime(mark, time);
            const pivot = { time, x: transform.x, y: transform.y, scale: transform.scale, rotation: transform.rotation };
            const leftDuration = time - mark.time;
            const rightDuration = end - time;
            const leftKeyframes = mark.keyframes?.length
              ? [...mark.keyframes.filter((frame) => frame.time < time), pivot]
              : undefined;
            const rightKeyframes = mark.keyframes?.length
              ? [pivot, ...mark.keyframes.filter((frame) => frame.time > time)]
              : undefined;
            const rightId = ++vfxIdCounter.current;
            const leftMark = {
              ...mark,
              duration: leftDuration,
              ...(mark.title ? { title: { ...mark.title, duration: leftDuration } } : {}),
              ...(leftKeyframes ? { keyframes: leftKeyframes } : {}),
            };
            const rightMark: VfxMark = {
              ...mark,
              id: rightId,
              time,
              x: transform.x,
              y: transform.y,
              scale: transform.scale,
              duration: rightDuration,
              ...(mark.title ? { title: { ...mark.title, duration: rightDuration } } : {}),
              ...(rightKeyframes ? { keyframes: rightKeyframes } : {}),
            };
            setVfxMarks((previous) => previous.flatMap((item) => item.id === mark.id ? [leftMark, rightMark] : [item]));
            setSelectedVfxMarkId(rightId);
            renderDirtyRef.current = true;
            return;
          }
        }
      }

      // 2) Fallback when no effect is selected (or selected effect does not cross playhead): split ALL active EFFECTS crossing playhead (never video/audio clips)
      const crossingMarks = marksRef.current.filter((mark) => {
        const end = Math.min(duration, mark.time + getVfxMarkDuration(mark));
        return time > mark.time + minLen && time < end - minLen;
      });
      if (crossingMarks.length > 0) {
        const splitMap = new Map<number, [VfxMark, VfxMark]>();
        for (const mark of crossingMarks) {
          const end = Math.min(duration, mark.time + getVfxMarkDuration(mark));
          const transform = getVfxMarkTransformAtTime(mark, time);
          const pivot = { time, x: transform.x, y: transform.y, scale: transform.scale, rotation: transform.rotation };
          const leftDuration = time - mark.time;
          const rightDuration = end - time;
          const rightId = ++vfxIdCounter.current;
          splitMap.set(mark.id, [
            {
              ...mark,
              duration: leftDuration,
              ...(mark.title ? { title: { ...mark.title, duration: leftDuration } } : {}),
              ...(mark.keyframes?.length ? { keyframes: [...mark.keyframes.filter((f) => f.time < time), pivot] } : {}),
            },
            {
              ...mark,
              id: rightId,
              time,
              x: transform.x,
              y: transform.y,
              scale: transform.scale,
              duration: rightDuration,
              ...(mark.title ? { title: { ...mark.title, duration: rightDuration } } : {}),
              ...(mark.keyframes?.length ? { keyframes: [pivot, ...mark.keyframes.filter((f) => f.time > time)] } : {}),
            },
          ]);
        }
        setVfxMarks((previous) => previous.flatMap((item) => splitMap.get(item.id) ?? [item]));
      }

      const currentFire = fireHandsRef.current;
      const bodyClips = currentFire.bodyClips?.length
        ? currentFire.bodyClips
        : (currentFire.enabled && currentFire.placementMode === 'body'
            ? [{ id: 0, startTime: currentFire.startTime, duration: currentFire.duration }]
            : []);
      const pinCross = currentFire.pins.some((pin) => {
        const start = pin.triggerTime ?? 0;
        const end = Math.min(duration, start + (pin.duration ?? currentFire.duration));
        return time > start + minLen && time < end - minLen;
      });
      const bodyCross = bodyClips.some((clip) => {
        const end = Math.min(duration, clip.startTime + clip.duration);
        return time > clip.startTime + minLen && time < end - minLen;
      });
      if (pinCross || bodyCross) {
        let seed = Math.max(
          Date.now(),
          ...currentFire.pins.map((item) => item.id),
          ...bodyClips.map((item) => item.id),
        );
        setFireHands((previous) => {
          const nextPins = previous.pins.flatMap((item) => {
            const start = item.triggerTime ?? 0;
            const end = Math.min(duration, start + (item.duration ?? previous.duration));
            if (time <= start + minLen || time >= end - minLen) return [item];
            seed += 1;
            return [{ ...item, duration: time - start }, { ...item, id: seed, triggerTime: time, duration: end - time }];
          });
          const srcBody = previous.bodyClips?.length
            ? previous.bodyClips
            : (previous.enabled && previous.placementMode === 'body'
                ? [{ id: 0, startTime: previous.startTime, duration: previous.duration }]
                : []);
          const nextBody = srcBody.flatMap((clip) => {
            const end = Math.min(duration, clip.startTime + clip.duration);
            if (time <= clip.startTime + minLen || time >= end - minLen) return [clip];
            seed += 1;
            return [{ ...clip, duration: time - clip.startTime }, { id: seed, startTime: time, duration: end - time }];
          });
          const primary = nextBody[0];
          return normalizeFireHands({
            ...previous,
            pins: nextPins,
            ...(bodyCross ? { bodyClips: nextBody, ...(primary ? { startTime: primary.startTime, duration: primary.duration } : {}) } : {}),
          });
        });
      }

      if (bulletBloodRef.current.wounds.some((w) => {
        const end = Math.min(duration, w.triggerTime + (w.duration ?? bulletBloodRef.current.duration));
        return time > w.triggerTime + minLen && time < end - minLen;
      })) {
        let seed = Math.max(Date.now(), ...bulletBloodRef.current.wounds.map((item) => item.id));
        setBulletBlood((previous) => ({
          ...previous,
          wounds: previous.wounds.flatMap((item) => {
            const end = Math.min(duration, item.triggerTime + (item.duration ?? previous.duration));
            if (time <= item.triggerTime + minLen || time >= end - minLen) return [item];
            seed += 1;
            return [{ ...item, duration: time - item.triggerTime }, { ...item, id: seed, triggerTime: time, duration: end - time }];
          }),
        }));
      }

      if (autoWeaponRef.current.enabled) {
        const awClips = getAutoWeaponClips(autoWeaponRef.current);
        if (awClips.some((clip) => {
          const end = Math.min(duration, clip.startTime + clip.duration);
          return time > clip.startTime + minLen && time < end - minLen;
        })) {
          let seed = Math.max(Date.now(), ...awClips.map((item) => item.id));
          setAutoWeapon((previous) => {
            const nextClips = getAutoWeaponClips(previous).flatMap((clip) => {
              const end = Math.min(duration, clip.startTime + clip.duration);
              if (time <= clip.startTime + minLen || time >= end - minLen) return [clip];
              seed += 1;
              return [{ ...clip, duration: time - clip.startTime }, { id: seed, startTime: time, duration: end - time }];
            });
            const primary = nextClips[0];
            return normalizeAutoWeapon({
              ...previous,
              clips: nextClips,
              ...(primary ? { startTime: primary.startTime, duration: primary.duration } : {}),
            });
          });
        }
      }

      if (bodyTrackerSettingsRef.current.enabled) {
        const btClips = getBodyTrackerClips(bodyTrackerSettingsRef.current, duration || 6);
        if (btClips.some((clip) => {
          const end = Math.min(duration, clip.startTime + clip.duration);
          return time > clip.startTime + minLen && time < end - minLen;
        })) {
          let seed = Math.max(Date.now(), ...btClips.map((item) => item.id));
          setBodyTrackerSettings((previous) => {
            const nextClips = getBodyTrackerClips(previous, duration || 6).flatMap((clip) => {
              const end = Math.min(duration, clip.startTime + clip.duration);
              if (time <= clip.startTime + minLen || time >= end - minLen) return [clip];
              seed += 1;
              return [{ ...clip, duration: time - clip.startTime }, { id: seed, startTime: time, duration: end - time }];
            });
            const primary = nextClips[0];
            return {
              ...previous,
              clips: nextClips,
              ...(primary ? { startTime: primary.startTime, duration: primary.duration } : {}),
            };
          });
        }
      }

      renderDirtyRef.current = true;
    }, (msg) => setExportError(msg));
  };

  const copySelectedTimelineItem = (): boolean => {
    let copied = false;
    runSafeTimelineAction('Copiar FX', () => {
      // Strictly operate on EFFECTS (studio effects, VFX marks, titles) — never video or audio clips
      if (selectedStudioEffectId !== null) {
        const [kind, rawId] = selectedStudioEffectId.split(':');
        const id = Number(rawId);
        if (kind === 'fire-pin' && Number.isFinite(id)) {
          const pin = fireHandsRef.current.pins.find((item) => item.id === id);
          if (pin) {
            timelineClipboardRef.current.set({
              kind: 'studio',
              studioKind: 'fire-pin',
              sourceId: selectedStudioEffectId,
              data: safeDeepClone(pin) as unknown as Record<string, unknown>,
              duration: pin.duration ?? fireHandsRef.current.duration,
            });
            copied = true;
          }
        } else if (kind === 'blood-wound' && Number.isFinite(id)) {
          const wound = bulletBloodRef.current.wounds.find((item) => item.id === id);
          if (wound) {
            timelineClipboardRef.current.set({
              kind: 'studio',
              studioKind: 'blood-wound',
              sourceId: selectedStudioEffectId,
              data: safeDeepClone(wound) as unknown as Record<string, unknown>,
              duration: wound.duration ?? bulletBloodRef.current.duration,
            });
            copied = true;
          }
        } else if (kind === 'fire-body' && Number.isFinite(id)) {
          const current = fireHandsRef.current;
          const clips = current.bodyClips?.length
            ? current.bodyClips
            : [{ id: 0, startTime: current.startTime, duration: current.duration }];
          const clip = clips.find((item) => item.id === id);
          if (clip) {
            timelineClipboardRef.current.set({
              kind: 'studio',
              studioKind: 'fire-body',
              sourceId: selectedStudioEffectId,
              data: safeDeepClone(clip) as unknown as Record<string, unknown>,
              duration: clip.duration,
            });
            copied = true;
          }
        } else if (kind === 'auto-weapon' && Number.isFinite(id)) {
          const clips = getAutoWeaponClips(autoWeaponRef.current);
          const clip = clips.find((item) => item.id === id) ?? clips[0];
          timelineClipboardRef.current.set({
            kind: 'studio',
            studioKind: 'auto-weapon',
            sourceId: selectedStudioEffectId,
            data: safeDeepClone({ ...autoWeaponRef.current, ...(clip ? { startTime: clip.startTime, duration: clip.duration } : {}) }) as unknown as Record<string, unknown>,
            duration: clip?.duration ?? autoWeaponRef.current.duration,
          });
          copied = true;
        } else if (kind === 'body-track' && Number.isFinite(id)) {
          const clips = getBodyTrackerClips(bodyTrackerSettingsRef.current, duration || 6);
          const clip = clips.find((item) => item.id === id) ?? clips[0];
          timelineClipboardRef.current.set({
            kind: 'studio',
            studioKind: 'body-track',
            sourceId: selectedStudioEffectId,
            data: safeDeepClone({ ...bodyTrackerSettingsRef.current, ...(clip ? { startTime: clip.startTime, duration: clip.duration } : {}) }) as unknown as Record<string, unknown>,
            duration: clip?.duration ?? bodyTrackerSettingsRef.current.duration ?? Math.max(3, duration),
          });
          copied = true;
        }
      } else if (selectedVfxMarkId !== null) {
        const mark = marksRef.current.find((item) => item.id === selectedVfxMarkId);
        if (mark) {
          timelineClipboardRef.current.set({
            kind: mark.title ? 'title' : 'vfx',
            data: safeDeepClone(mark),
            duration: getVfxMarkDuration(mark),
          });
          copied = true;
        }
      }
      if (copied) setCanPasteTimelineItem(true);
    }, (msg) => setExportError(msg));
    return copied;
  };

  const cutSelectedTimelineItem = () => {
    runSafeTimelineAction('Cortar FX', () => {
      if (copySelectedTimelineItem()) {
        deleteSelectedItem();
      }
    }, (msg) => setExportError(msg));
  };

  const pasteTimelineItemAtPlayhead = () => {
    runSafeTimelineAction('Pegar FX', () => {
      const entry = timelineClipboardRef.current.get();
      if (!entry || entry.kind === 'video' || entry.kind === 'audio') return;
      const time = videoRef.current?.currentTime ?? currentTime;

      if (entry.kind === 'vfx' || entry.kind === 'title') {
        const newId = ++vfxIdCounter.current;
        const pasted = duplicateVfxMark(entry.data, newId, time, entry.duration, duration);
        setVfxMarks((prev) => [...prev, pasted]);
        setSelectedVfxMarkId(newId);
        setSelectedSegmentId(null);
        setSelectedAudioClipId(null);
        setSelectedStudioEffectId(null);
      } else if (entry.kind === 'studio') {
        if (entry.studioKind === 'fire-pin') {
          const nextId = Math.max(Date.now(), ...fireHandsRef.current.pins.map((item) => item.id)) + 1;
          const pin = { ...(entry.data as unknown as FireHandsSettings['pins'][number]), id: nextId, triggerTime: time, duration: entry.duration };
          setFireHands((prev) => ({ ...prev, enabled: true, pins: [...prev.pins, pin] }));
          setSelectedStudioEffectId(`fire-pin:${nextId}`);
        } else if (entry.studioKind === 'blood-wound') {
          const nextId = Math.max(Date.now(), ...bulletBloodRef.current.wounds.map((item) => item.id)) + 1;
          const wound = { ...(entry.data as unknown as BulletBloodWound), id: nextId, triggerTime: time, duration: entry.duration };
          setBulletBlood((prev) => ({ ...prev, enabled: true, wounds: [...prev.wounds, wound] }));
          setSelectedStudioEffectId(`blood-wound:${nextId}`);
        } else if (entry.studioKind === 'fire-body') {
          const current = fireHandsRef.current;
          const existing = current.bodyClips?.length ? current.bodyClips : [];
          const start = findNonOverlappingStart(
            existing.map((c) => ({ start: c.startTime, end: c.startTime + c.duration })),
            time,
            entry.duration,
            duration,
          );
          const nextId = Math.max(Date.now(), ...existing.map((item) => item.id)) + 1;
          setFireHands((prev) => normalizeFireHands({
            ...prev,
            enabled: true,
            placementMode: 'body',
            bodyClips: [...(prev.bodyClips ?? []), { id: nextId, startTime: start, duration: entry.duration }],
          }));
          setSelectedStudioEffectId(`fire-body:${nextId}`);
        } else if (entry.studioKind === 'auto-weapon') {
          const existing = getAutoWeaponClips(autoWeaponRef.current);
          const start = findNonOverlappingStart(
            existing.map((c) => ({ start: c.startTime, end: c.startTime + c.duration })),
            time,
            entry.duration,
            duration,
          );
          const nextId = Math.max(Date.now(), ...existing.map((item) => item.id)) + 1;
          const nextClips = [...existing, { id: nextId, startTime: start, duration: Math.max(0.2, entry.duration) }];
          setAutoWeapon((prev) => normalizeAutoWeapon({
            ...(entry.data as unknown as AutoWeaponSettings),
            ...prev,
            enabled: true,
            clips: nextClips,
          }));
          setSelectedStudioEffectId(`auto-weapon:${nextId}`);
        } else if (entry.studioKind === 'body-track') {
          const existing = getBodyTrackerClips(bodyTrackerSettingsRef.current, duration || 6);
          const start = findNonOverlappingStart(
            existing.map((c) => ({ start: c.startTime, end: c.startTime + c.duration })),
            time,
            entry.duration,
            duration,
          );
          const nextId = Math.max(Date.now(), ...existing.map((item) => item.id)) + 1;
          const nextClips = [...existing, { id: nextId, startTime: start, duration: Math.max(0.2, entry.duration) }];
          setBodyTrackerSettings((prev) => ({
            ...(entry.data as unknown as BodyTrackerSettings),
            ...prev,
            enabled: true,
            clips: nextClips,
          }));
          setSelectedStudioEffectId(`body-track:${nextId}`);
        }
        setSelectedSegmentId(null);
        setSelectedVfxMarkId(null);
        setSelectedAudioClipId(null);
      }
      renderDirtyRef.current = true;
    }, (msg) => setExportError(msg));
  };

  const duplicateSelectedTimelineItem = () => {
    runSafeTimelineAction('Duplicar FX', () => {
      // Strictly operate on EFFECTS (studio effects, VFX marks, titles) — never video or audio clips
      if (selectedStudioEffectId !== null) {
        const [kind, rawId] = selectedStudioEffectId.split(':');
        const id = Number(rawId);
        if (kind === 'fire-pin' && Number.isFinite(id)) {
          const pin = fireHandsRef.current.pins.find((item) => item.id === id);
          if (!pin) return;
          const dur = pin.duration ?? fireHandsRef.current.duration;
          const preferred = (pin.triggerTime ?? 0) + dur;
          const start = findNonOverlappingStart(
            fireHandsRef.current.pins.map((p) => ({ start: p.triggerTime ?? 0, end: (p.triggerTime ?? 0) + (p.duration ?? fireHandsRef.current.duration) })),
            preferred,
            dur,
            duration,
          );
          const nextId = Math.max(Date.now(), ...fireHandsRef.current.pins.map((item) => item.id)) + 1;
          setFireHands((prev) => ({ ...prev, enabled: true, pins: [...prev.pins, { ...safeDeepClone(pin), id: nextId, triggerTime: start, duration: dur }] }));
          setSelectedStudioEffectId(`fire-pin:${nextId}`);
        } else if (kind === 'blood-wound' && Number.isFinite(id)) {
          const wound = bulletBloodRef.current.wounds.find((item) => item.id === id);
          if (!wound) return;
          const dur = wound.duration ?? bulletBloodRef.current.duration;
          const preferred = wound.triggerTime + dur;
          const start = findNonOverlappingStart(
            bulletBloodRef.current.wounds.map((w) => ({ start: w.triggerTime, end: w.triggerTime + (w.duration ?? bulletBloodRef.current.duration) })),
            preferred,
            dur,
            duration,
          );
          const nextId = Math.max(Date.now(), ...bulletBloodRef.current.wounds.map((item) => item.id)) + 1;
          setBulletBlood((prev) => ({ ...prev, enabled: true, wounds: [...prev.wounds, { ...safeDeepClone(wound), id: nextId, triggerTime: start, duration: dur }] }));
          setSelectedStudioEffectId(`blood-wound:${nextId}`);
        } else if (kind === 'fire-body' && Number.isFinite(id)) {
          const current = fireHandsRef.current;
          const existing = current.bodyClips?.length
            ? current.bodyClips
            : [{ id: 0, startTime: current.startTime, duration: current.duration }];
          const clip = existing.find((item) => item.id === id);
          if (!clip) return;
          const start = findNonOverlappingStart(
            existing.map((c) => ({ start: c.startTime, end: c.startTime + c.duration })),
            clip.startTime + clip.duration,
            clip.duration,
            duration,
          );
          const nextId = Math.max(Date.now(), ...existing.map((item) => item.id)) + 1;
          setFireHands((prev) => normalizeFireHands({
            ...prev,
            enabled: true,
            placementMode: 'body',
            bodyClips: [...existing, { id: nextId, startTime: start, duration: clip.duration }],
          }));
          setSelectedStudioEffectId(`fire-body:${nextId}`);
        } else if (kind === 'auto-weapon' && Number.isFinite(id)) {
          const existing = getAutoWeaponClips(autoWeaponRef.current);
          const clip = existing.find((item) => item.id === id) ?? existing[0];
          if (!clip) return;
          const start = findNonOverlappingStart(
            existing.map((c) => ({ start: c.startTime, end: c.startTime + c.duration })),
            clip.startTime + clip.duration,
            clip.duration,
            duration,
          );
          const nextId = Math.max(Date.now(), ...existing.map((item) => item.id)) + 1;
          const nextClips = [...existing, { id: nextId, startTime: start, duration: clip.duration }];
          setAutoWeapon((prev) => normalizeAutoWeapon({ ...prev, enabled: true, clips: nextClips }));
          setSelectedStudioEffectId(`auto-weapon:${nextId}`);
        } else if (kind === 'body-track' && Number.isFinite(id)) {
          const existing = getBodyTrackerClips(bodyTrackerSettingsRef.current, duration || 6);
          const clip = existing.find((item) => item.id === id) ?? existing[0];
          if (!clip) return;
          const start = findNonOverlappingStart(
            existing.map((c) => ({ start: c.startTime, end: c.startTime + c.duration })),
            clip.startTime + clip.duration,
            clip.duration,
            duration,
          );
          const nextId = Math.max(Date.now(), ...existing.map((item) => item.id)) + 1;
          const nextClips = [...existing, { id: nextId, startTime: start, duration: clip.duration }];
          setBodyTrackerSettings((prev) => ({ ...prev, enabled: true, clips: nextClips }));
          setSelectedStudioEffectId(`body-track:${nextId}`);
        }
      } else if (selectedVfxMarkId !== null) {
        const mark = marksRef.current.find((item) => item.id === selectedVfxMarkId);
        if (!mark) return;
        const dur = getVfxMarkDuration(mark);
        const start = Math.min(Math.max(0, duration - dur), mark.time + dur);
        const newId = ++vfxIdCounter.current;
        const duplicated = duplicateVfxMark(mark, newId, start, dur, duration);
        setVfxMarks((prev) => [...prev, duplicated]);
        setSelectedVfxMarkId(newId);
      }
      renderDirtyRef.current = true;
    }, (msg) => setExportError(msg));
  };

  timelineActionHandlersRef.current = {
    split: splitAtPlayhead,
    cut: cutSelectedTimelineItem,
    copy: () => {
      copySelectedTimelineItem();
    },
    paste: pasteTimelineItemAtPlayhead,
    duplicate: duplicateSelectedTimelineItem,
  };

  const deleteSelectedSegment = () => {
    if (selectedAudioClipId !== null) {
      const clips = audioTrackRef.current?.clips ?? [];
      const remaining = clips.filter((clip) => clip.id !== selectedAudioClipId);
      setAudioTrack((track) => track ? { ...track, clips: remaining } : track);
      setSelectedAudioClipId(remaining[0]?.id ?? null);
      return;
    }
    if (selectedSegmentId === null) return;
    const remaining = segmentsRef.current.filter((segment) => segment.id !== selectedSegmentId);
    setSegments(remaining);
    setSelectedSegmentId(remaining[0]?.id ?? null);
  };

  const deleteSelectedItem = () => {
    if (selectedStudioEffectId !== null) {
      const [kind, rawId] = selectedStudioEffectId.split(':');
      const id = Number(rawId);
      if (kind === 'fire-pin' && Number.isFinite(id)) {
        setFireHands((previous) => {
          const pins = previous.pins.filter((pin) => pin.id !== id);
          const hasActiveSource = previous.placementMode === 'body' || pins.length > 0;
          return { ...previous, pins, enabled: previous.enabled && hasActiveSource };
        });
      } else if (kind === 'blood-wound' && Number.isFinite(id)) {
        setBulletBlood((previous) => {
          const wounds = previous.wounds.filter((wound) => wound.id !== id);
          return { ...previous, wounds, enabled: previous.enabled && wounds.length > 0 };
        });
      } else if (kind === 'fire-body' && Number.isFinite(id)) {
        setFireHands((previous) => {
          if (!previous.bodyClips?.length) {
            return { ...previous, placementMode: 'pins', enabled: previous.enabled && previous.pins.length > 0 };
          }
          const bodyClips = previous.bodyClips.filter((clip) => clip.id !== id);
          const primary = bodyClips[0];
          if (bodyClips.length === 0) {
            return { ...previous, bodyClips: [], placementMode: 'pins', enabled: previous.enabled && previous.pins.length > 0 };
          }
          return { ...previous, bodyClips, ...(primary ? { startTime: primary.startTime, duration: primary.duration } : {}) };
        });
      } else if (kind === 'auto-weapon' && Number.isFinite(id)) {
        setAutoWeapon((previous) => {
          const clips = getAutoWeaponClips(previous).filter((clip) => clip.id !== id);
          if (clips.length === 0) {
            return normalizeAutoWeapon({ ...previous, enabled: false, clips: [] });
          }
          const primary = clips[0]!;
          return normalizeAutoWeapon({ ...previous, clips, startTime: primary.startTime, duration: primary.duration });
        });
      } else if (kind === 'body-track' && Number.isFinite(id)) {
        setBodyTrackerSettings((previous) => {
          const clips = getBodyTrackerClips(previous, duration || 6).filter((clip) => clip.id !== id);
          if (clips.length === 0) {
            return { ...previous, enabled: false, clips: [] };
          }
          const primary = clips[0]!;
          return { ...previous, clips, startTime: primary.startTime, duration: primary.duration };
        });
      }
      setSelectedStudioEffectId(null);
      renderDirtyRef.current = true;
      return;
    }
    const markId = selectedVfxMarkId;
    if (markId !== null && vfxMarks.some((mark) => mark.id === markId)) {
      if (pendingKeyframePathRef.current?.markId === markId) {
        pendingKeyframePathRef.current = null;
        setPendingKeyframePathMarkId(null);
      }
      setVfxMarks((previous) => previous.filter((mark) => mark.id !== markId));
      motionTrackersRef.current.delete(markId);
      trackedPositionsRef.current.delete(markId);
      faceTrackersRef.current.delete(markId);
      bodyTrackersRef.current.delete(markId);
      previousBodyTargetsRef.current.delete(markId);
      smoothedBodyTargetsRef.current.delete(markId);
      lastValidBodyTargetsRef.current.delete(markId);
      opticalSurfaceAnchorsRef.current.delete(markId);
      opticalSurfaceTrackersRef.current.delete(markId);
      surfaceTargetsRef.current.delete(markId);
      setSelectedVfxMarkId(null);
      return;
    }
    if (selectedAudioClipId !== null || selectedSegmentId !== null) deleteSelectedSegment();
  };

  const restoreEditSnapshot = (snapshot: EditHistorySnapshot) => {
    editHistoryRef.current.restoring = true;
    setSegments(snapshot.segments.map((segment) => ({ ...segment })));
    setAudioTrack(snapshot.audioTrack ? { ...snapshot.audioTrack, clips: snapshot.audioTrack.clips?.map((clip) => ({ ...clip })) } : null);
    setVfxMarks([...snapshot.vfxMarks]);
    setFireHands(normalizeFireHands({ ...snapshot.fireHands, pins: snapshot.fireHands.pins.map((pin) => ({ ...pin })), bodyClips: snapshot.fireHands.bodyClips?.map((clip) => ({ ...clip })) }));
    setBulletBlood(normalizeBulletBlood({ ...snapshot.bulletBlood, wounds: snapshot.bulletBlood.wounds.map((wound) => ({ ...wound })) }));
    fireHandsStateRef.current?.pinTransforms.clear();
    bulletBloodStateRef.current?.positions.clear();
    const trackedMarkIds = new Set(snapshot.vfxMarks.filter(usesMotionTracking).map((mark) => mark.id));
    const faceTrackedMarkIds = new Set(snapshot.vfxMarks.filter((mark) => isFaceVfx(mark.vfx) && !hasVfxMotionKeyframes(mark) && !isOpticalSurfaceVfx(mark.vfx)).map((mark) => mark.id));
    motionTrackersRef.current = new Map(Array.from(snapshot.motionTrackers)
      .filter(([id]) => trackedMarkIds.has(id))
      .map(([id, tracker]) => [id, { ...tracker, template: new Uint8Array(tracker.template) }]));
    opticalSurfaceAnchorsRef.current.clear();
    opticalSurfaceTrackersRef.current.clear();
    surfaceTargetsRef.current.clear();
    for (const mark of snapshot.vfxMarks) {
      if (isOpticalSurfaceTrackableVfx(mark.vfx) && !hasVfxMotionKeyframes(mark) && mark.surfaceTrack) {
        opticalSurfaceAnchorsRef.current.set(mark.id, mark.surfaceTrack);
        const tracker = createInitialOpticalSurfaceState(mark.surfaceTrack, mark.time);
        opticalSurfaceTrackersRef.current.set(mark.id, tracker);
        surfaceTargetsRef.current.set(mark.id, tracker.target);
      }
    }
    trackedPositionsRef.current = new Map(Array.from(snapshot.trackedPositions)
      .filter(([id]) => trackedMarkIds.has(id))
      .map(([id, position]) => [id, { ...position }]));
    faceTrackersRef.current = new Map(Array.from(snapshot.faceTrackers)
      .filter(([id]) => faceTrackedMarkIds.has(id))
      .map(([id, tracker]) => [id, { ...tracker }]));
    if (selectedSegmentId !== null && !snapshot.segments.some((segment) => segment.id === selectedSegmentId)) setSelectedSegmentId(snapshot.segments[0]?.id ?? null);
    if (selectedAudioClipId !== null && !snapshot.audioTrack?.clips?.some((clip) => clip.id === selectedAudioClipId)) setSelectedAudioClipId(null);
    if (selectedVfxMarkId !== null && !snapshot.vfxMarks.some((mark) => mark.id === selectedVfxMarkId)) setSelectedVfxMarkId(null);
    if (selectedStudioEffectIdRef.current !== null) {
      const [kind, rawId] = selectedStudioEffectIdRef.current.split(':');
      const id = Number(rawId);
      const stillExists = kind === 'fire-pin'
        ? snapshot.fireHands.pins.some((pin) => pin.id === id)
        : kind === 'blood-wound'
          ? snapshot.bulletBlood.wounds.some((wound) => wound.id === id)
          : kind === 'fire-body'
            ? (snapshot.fireHands.bodyClips?.length
              ? snapshot.fireHands.bodyClips.some((clip) => clip.id === id)
              : id === 0 && snapshot.fireHands.enabled && snapshot.fireHands.placementMode === 'body')
            : kind === 'auto-weapon'
              ? autoWeaponRef.current.enabled
              : kind === 'body-track'
                ? bodyTrackerSettingsRef.current.enabled
                : false;
      if (!stillExists) setSelectedStudioEffectId(null);
    }
  };

  const undoEdit = () => {
    const history = editHistoryRef.current;
    if (history.past.length === 0) return;
    if (history.current) history.future.push(history.current);
    const previous = history.past.pop();
    if (!previous) return;
    restoreEditSnapshot(previous);
    refreshEditHistoryAvailability();
  };

  const redoEdit = () => {
    const history = editHistoryRef.current;
    const next = history.future.pop();
    if (!next) return;
    if (history.current) history.past.push(history.current);
    restoreEditSnapshot(next);
    refreshEditHistoryAvailability();
  };

  const moveAudioClip = (id: number, requestedStart: number) => {
    const track = audioTrackRef.current;
    const clip = track?.clips?.find((item) => item.id === id);
    if (!track || !clip) return;
    const clipLength = clip.end - clip.start;
    const start = Math.max(0, Math.min(Math.max(0, editDuration - clipLength), requestedStart));
    const delta = start - clip.start;
    if (Math.abs(delta) < 0.0001) return;
    setAudioTrack((previous) => previous ? {
      ...previous,
      startOffset: id === previous.clips?.[0]?.id ? start : previous.startOffset,
      clips: previous.clips?.map((item) => item.id === id ? { ...item, start: item.start + delta, end: item.end + delta } : item),
    } : previous);
  };

  const trimAudioClip = (id: number, edge: 'start' | 'end', time: number) => {
    const track = audioTrackRef.current;
    const clip = track?.clips?.find((item) => item.id === id);
    if (!track || !clip) return;
    const minimumLength = 0.08;
    const updated = edge === 'start'
      ? { ...clip, start: Math.max(0, Math.min(clip.end - minimumLength, time)), sourceStart: clip.sourceStart + Math.max(0, Math.min(clip.end - minimumLength, time)) - clip.start }
      : { ...clip, end: Math.min(editDuration, Math.max(clip.start + minimumLength, time)) };
    setAudioTrack((previous) => previous ? {
      ...previous,
      startOffset: id === previous.clips?.[0]?.id ? updated.start : previous.startOffset,
      clips: previous.clips?.map((item) => item.id === id ? updated : item),
    } : previous);
  };

  const trimSegment = (id: number, edge: 'start' | 'end', time: number) => {
    const current = segmentsRef.current;
    const index = current.findIndex((segment) => segment.id === id);
    if (index < 0) return;
    const segment = current[index];
    const minimumLength = 0.08;
    const previousEnd = index > 0 ? current[index - 1].end : 0;
    const nextStart = index < current.length - 1 ? current[index + 1].start : duration;
    const updated = edge === 'start'
      ? { ...segment, start: Math.max(previousEnd, Math.min(segment.end - minimumLength, time)) }
      : { ...segment, end: Math.min(nextStart, Math.max(segment.start + minimumLength, time)) };
    setSegments((items) => items.map((item) => item.id === id ? updated : item));
  };

  const moveSegment = (id: number, requestedStart: number) => {
    const segment = segmentsRef.current.find((item) => item.id === id);
    if (!segment) return;
    const start = Math.max(0, Math.min(duration, requestedStart));
    const delta = start - segment.start;
    if (Math.abs(delta) < 0.0001) return;
    setSegments((previous) => previous
      .map((item) => item.id === id ? { ...item, start: item.start + delta, end: item.end + delta } : item)
      .sort((a, b) => a.start - b.start));
  };

  const moveVfxMark = (id: number, time: number) => {
    setVfxMarks((previous) => previous.map((mark) => {
      if (mark.id !== id) return mark;
      const markDuration = getVfxMarkDuration(mark);
      const nextTime = Math.max(0, Math.min(Math.max(0, duration - markDuration), time));
      return { ...mark, time: nextTime };
    }));
  };

  const trimVfxMark = (id: number, edge: 'start' | 'end', time: number) => {
    setVfxMarks((previous) => previous.map((mark) => {
      if (mark.id !== id || mark.vfx === 'title') return mark;
      const oldDuration = getVfxMarkDuration(mark);
      const oldEnd = Math.min(duration, mark.time + oldDuration);
      if (edge === 'start') {
        const nextTime = Math.max(0, Math.min(oldEnd - 0.2, time));
        return { ...mark, time: nextTime, duration: oldEnd - nextTime };
      }
      const nextEnd = Math.max(mark.time + 0.2, Math.min(duration, time));
      return { ...mark, duration: nextEnd - mark.time };
    }));
  };

  const moveStudioEffect = (studioId: string, requestedStart: number) => {
    const [kind, rawId] = studioId.split(':');
    const id = Number(rawId);
    if (!Number.isFinite(id)) return;
    if (kind === 'fire-pin') {
      setFireHands((previous) => normalizeFireHands({
        ...previous,
        pins: previous.pins.map((pin) => {
          if (pin.id !== id) return pin;
          const pinDuration = pin.duration ?? previous.duration;
          return { ...pin, triggerTime: Math.max(0, Math.min(Math.max(0, duration - pinDuration), requestedStart)) };
        }),
      }));
    } else if (kind === 'blood-wound') {
      setBulletBlood((previous) => normalizeBulletBlood({
        ...previous,
        wounds: previous.wounds.map((wound) => {
          if (wound.id !== id) return wound;
          const woundDuration = wound.duration ?? previous.duration;
          return { ...wound, triggerTime: Math.max(0, Math.min(Math.max(0, duration - woundDuration), requestedStart)) };
        }),
      }));
    } else if (kind === 'fire-body') {
      setFireHands((previous) => {
        const clips = previous.bodyClips?.length
          ? previous.bodyClips
          : [{ id: 0, startTime: previous.startTime, duration: previous.duration }];
        const nextClips = clips.map((clip) => clip.id !== id ? clip : {
          ...clip,
          startTime: Math.max(0, Math.min(Math.max(0, duration - clip.duration), requestedStart)),
        });
        const primary = nextClips[0];
        return normalizeFireHands({ ...previous, bodyClips: nextClips, ...(primary ? { startTime: primary.startTime, duration: primary.duration } : {}) });
      });
    } else if (kind === 'auto-weapon') {
      setAutoWeapon((previous) => {
        const clips = getAutoWeaponClips(previous);
        const nextClips = clips.map((clip) => clip.id !== id ? clip : {
          ...clip,
          startTime: Math.max(0, Math.min(Math.max(0, duration - clip.duration), requestedStart)),
        });
        const primary = nextClips[0];
        return normalizeAutoWeapon({
          ...previous,
          clips: nextClips,
          ...(primary ? { startTime: primary.startTime, duration: primary.duration } : {}),
        });
      });
    } else if (kind === 'body-track') {
      setBodyTrackerSettings((previous) => {
        const clips = getBodyTrackerClips(previous, duration || 6);
        const nextClips = clips.map((clip) => clip.id !== id ? clip : {
          ...clip,
          startTime: Math.max(0, Math.min(Math.max(0, duration - clip.duration), requestedStart)),
        });
        const primary = nextClips[0];
        return {
          ...previous,
          clips: nextClips,
          ...(primary ? { startTime: primary.startTime, duration: primary.duration } : {}),
        };
      });
    }
    renderDirtyRef.current = true;
  };

  const trimStudioEffect = (studioId: string, edge: 'start' | 'end', requestedTime: number) => {
    const [kind, rawId] = studioId.split(':');
    const id = Number(rawId);
    if (!Number.isFinite(id)) return;
    const trimRange = (start: number, end: number) => {
      const minLength = 0.2;
      if (edge === 'start') {
        const nextStart = Math.max(0, Math.min(end - minLength, requestedTime));
        return { start: nextStart, end };
      }
      return { start, end: Math.min(duration, Math.max(start + minLength, requestedTime)) };
    };
    if (kind === 'fire-pin') {
      setFireHands((previous) => normalizeFireHands({
        ...previous,
        pins: previous.pins.map((pin) => {
          if (pin.id !== id) return pin;
          const start = pin.triggerTime ?? 0;
          const range = trimRange(start, start + (pin.duration ?? previous.duration));
          return { ...pin, triggerTime: range.start, duration: range.end - range.start };
        }),
      }));
    } else if (kind === 'blood-wound') {
      setBulletBlood((previous) => normalizeBulletBlood({
        ...previous,
        wounds: previous.wounds.map((wound) => {
          if (wound.id !== id) return wound;
          const range = trimRange(wound.triggerTime, wound.triggerTime + (wound.duration ?? previous.duration));
          return { ...wound, triggerTime: range.start, duration: range.end - range.start };
        }),
      }));
    } else if (kind === 'fire-body') {
      setFireHands((previous) => {
        const clips = previous.bodyClips?.length
          ? previous.bodyClips
          : [{ id: 0, startTime: previous.startTime, duration: previous.duration }];
        const nextClips = clips.map((clip) => {
          if (clip.id !== id) return clip;
          const range = trimRange(clip.startTime, clip.startTime + clip.duration);
          return { ...clip, startTime: range.start, duration: range.end - range.start };
        });
        const primary = nextClips[0];
        return normalizeFireHands({ ...previous, bodyClips: nextClips, ...(primary ? { startTime: primary.startTime, duration: primary.duration } : {}) });
      });
    } else if (kind === 'auto-weapon') {
      setAutoWeapon((previous) => {
        const clips = getAutoWeaponClips(previous);
        const nextClips = clips.map((clip) => {
          if (clip.id !== id) return clip;
          const range = trimRange(clip.startTime, clip.startTime + clip.duration);
          return { ...clip, startTime: range.start, duration: range.end - range.start };
        });
        const primary = nextClips[0];
        return normalizeAutoWeapon({
          ...previous,
          clips: nextClips,
          ...(primary ? { startTime: primary.startTime, duration: primary.duration } : {}),
        });
      });
    } else if (kind === 'body-track') {
      setBodyTrackerSettings((previous) => {
        const clips = getBodyTrackerClips(previous, duration || 6);
        const nextClips = clips.map((clip) => {
          if (clip.id !== id) return clip;
          const range = trimRange(clip.startTime, clip.startTime + clip.duration);
          return { ...clip, startTime: range.start, duration: range.end - range.start };
        });
        const primary = nextClips[0];
        return {
          ...previous,
          clips: nextClips,
          ...(primary ? { startTime: primary.startTime, duration: primary.duration } : {}),
        };
      });
    }
    renderDirtyRef.current = true;
  };

  const moveTitleMark = (id: number, time: number) => {
    setVfxMarks((previous) => previous.map((mark) => {
      if (mark.id !== id || mark.vfx !== 'title' || !mark.title) return mark;
      const nextTime = Math.max(0, Math.min(Math.max(0, duration - 0.2), time));
      return { ...mark, time: nextTime, title: { ...mark.title, duration: Math.min(mark.title.duration, Math.max(0.2, duration - nextTime)) } };
    }));
  };

  const trimTitleMark = (id: number, edge: 'start' | 'end', time: number) => {
    setVfxMarks((previous) => previous.map((mark) => {
      if (mark.id !== id || mark.vfx !== 'title' || !mark.title) return mark;
      const oldEnd = mark.time + mark.title.duration;
      if (edge === 'start') {
        const nextTime = Math.max(0, Math.min(oldEnd - 0.2, time));
        return { ...mark, time: nextTime, title: { ...mark.title, duration: oldEnd - nextTime } };
      }
      const nextEnd = Math.max(mark.time + 0.2, Math.min(duration, time));
      return { ...mark, title: { ...mark.title, duration: nextEnd - mark.time } };
    }));
  };

  const handleAudioSelect = (file: File) => {
    addMediaFiles([file]);
    const previous = audioElementRef.current;
    if (previous) {
      previous.pause();
      disconnectMediaElementAudio(previous);
      previous.removeAttribute('src');
      previous.load();
    }
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    audioFileRef.current = file;
    const url = URL.createObjectURL(file);
    audioUrlRef.current = url;
    const audio = document.createElement('audio');
    audio.preload = 'auto';
    audio.src = url;
    audio.addEventListener('loadedmetadata', () => {
      if (audioElementRef.current === audio) {
        setAudioTrack((track) => track ? { ...track, duration: audio.duration || 0 } : track);
      }
    });
    audioElementRef.current = audio;
    const clipId = ++audioClipIdCounter.current;
    audio.addEventListener('loadedmetadata', () => {
      if (audioElementRef.current !== audio) return;
      let selectionId = clipId;
      setAudioTrack((track) => {
        if (!track) return track;
        const clips = track.clips?.length ? track.clips : [{ id: clipId, start: track.startOffset, end: track.startOffset + (audio.duration || 0), sourceStart: 0 }];
        selectionId = clips[0]?.id ?? clipId;
        audioClipIdCounter.current = Math.max(audioClipIdCounter.current, ...clips.map((clip) => clip.id));
        return { ...track, duration: audio.duration || 0, clips };
      });
      window.setTimeout(() => setSelectedAudioClipId(selectionId), 0);
    }, { once: true });
    connectMediaElementAudio(audio, 0.8);
    setAudioTrack({ name: file.name, volume: 80, startOffset: 0, duration: 0, clips: [] });
    audio.load();
  };

  const removeAudioTrack = () => {
    const audio = audioElementRef.current;
    if (audio) {
      audio.pause();
      disconnectMediaElementAudio(audio);
      audio.removeAttribute('src');
      audio.load();
    }
    audioElementRef.current = null;
    audioFileRef.current = null;
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    audioUrlRef.current = null;
    setAudioTrack(null);
    setSelectedAudioClipId(null);
  };

  const changeAudioVolume = (volume: number) => {
    const safeVolume = Math.max(0, Math.min(200, volume));
    setAudioTrack((track) => track ? { ...track, volume: safeVolume } : track);
    if (audioElementRef.current) setMediaElementAudioVolume(audioElementRef.current, safeVolume / 100);
  };

  const changeStudioAudioEngine = (engine: StudioAudioEngineId, enabled: boolean) => {
    setStudioAudioSettingsState((current) => ({ ...current, [engine]: enabled, preset: 'custom' }));
  };

  const changeStudioAudioStrength = (engine: StudioAudioEngineId, strength: number) => {
    const safeStrength = Math.max(0, Math.min(1, strength));
    setStudioAudioSettingsState((current) => ({
      ...current,
      [engine]: true,
      strengths: { ...current.strengths, [engine]: safeStrength },
      preset: 'custom',
    }));
  };

  const enableAllStudioAudioPacks = () => {
    setStudioAudioSettingsState(normalizeStudioAudioSettings(DEFAULT_STUDIO_AUDIO_SETTINGS));
  };

  const changeStudioAudioPreset = (preset: StudioAudioPresetId) => {
    if (preset === 'custom') return;
    const presetConfig = STUDIO_AUDIO_PRESETS[preset];
    setStudioAudioSettingsState(normalizeStudioAudioSettings({
      preset,
      ...presetConfig,
      strengths: { ...presetConfig.strengths },
    }));
  };

  const changeStudioAudioSettings = (patch: Partial<StudioAudioSettings>) => {
    setStudioAudioSettingsState((current) => normalizeStudioAudioSettings({
      ...current,
      ...patch,
      strengths: patch.strengths ? { ...current.strengths, ...patch.strengths } : current.strengths,
    }));
  };

  const changeAudioOffset = (startOffset: number) => {
    if (!Number.isFinite(startOffset)) return;
    const maxOffset = Math.max(0, segmentsRef.current.reduce((sum, segment) => sum + segment.end - segment.start, 0));
    setAudioTrack((track) => {
      if (!track) return track;
      const first = track.clips?.[0];
      const firstLength = first ? first.end - first.start : 0;
      const nextOffset = Math.max(0, Math.min(Math.max(0, maxOffset - firstLength), startOffset));
      const delta = first ? nextOffset - first.start : 0;
      return {
        ...track,
        startOffset: nextOffset,
        ...(first && track.clips ? { clips: track.clips.map((clip) => clip.id === first.id ? { ...clip, start: nextOffset, end: clip.end + delta } : clip) } : {}),
      };
    });
  };

  const changeVideoVolume = (volume: number) => {
    const safeVolume = Math.max(0, Math.min(200, volume));
    if (safeVolume > 0) videoVolumeBeforeMuteRef.current = safeVolume;
    setVideoVolume(safeVolume);
    if (videoRef.current) setMediaElementAudioVolume(videoRef.current, safeVolume / 100);
  };

  const toggleVideoMute = () => {
    if (videoVolume > 0) {
      videoVolumeBeforeMuteRef.current = videoVolume;
      changeVideoVolume(0);
    } else {
      changeVideoVolume(videoVolumeBeforeMuteRef.current || 100);
    }
  };

  const handleAutoEdit = useCallback(async () => {
    const sourceVideo = videoRef.current;
    const sourceFile = sourceFileRef.current;
    const currentCanvas = canvasRef.current;
    const sourceDuration = duration;
    if (!sourceVideo || !sourceVideo.src || !sourceFile || !currentCanvas || sourceDuration <= 0 || isAutoEditing) return;

    setIsAutoEditing(true);
    setAutoEditProgress(2);
    setAutoEditToast('');
    if (autoEditToastTimerRef.current !== null) window.clearTimeout(autoEditToastTimerRef.current);
    setAutoEditMessage('Preparando el análisis de movimiento, rostro y audio…');
    const audioPeaksPromise = analyzeAudioPeaks(sourceFile, sourceVideo.currentSrc || sourceVideo.src, sourceDuration);
    let scanner: HTMLVideoElement | null = null;
    try {
      let landmarker: FaceLandmarker | null = null;
      try {
        landmarker = await ensureFaceLandmarker();
        setAutoEditProgress(12);
      } catch {
        setAutoEditProgress(8);
        setAutoEditMessage('Análisis facial no disponible; analizando movimiento, acción y audio…');
      }

      scanner = document.createElement('video');
      scanner.preload = 'auto';
      scanner.muted = true;
      scanner.playsInline = true;
      scanner.crossOrigin = 'anonymous';
      scanner.src = sourceVideo.currentSrc || sourceVideo.src;
      scanner.load();
      await waitForVideoMetadata(scanner);
      if (scanner.readyState < 2) {
        await new Promise<void>((resolve, reject) => {
          const timeout = window.setTimeout(() => reject(new Error('Video frame timed out.')), 10000);
          scanner!.addEventListener('loadeddata', () => {
            window.clearTimeout(timeout);
            resolve();
          }, { once: true });
          scanner!.addEventListener('error', () => {
            window.clearTimeout(timeout);
            reject(new Error('Video frame could not be loaded.'));
          }, { once: true });
        });
      }

      const scanWidth = 192;
      const scanHeight = Math.max(72, Math.round(scanWidth * (currentCanvas.height / Math.max(1, currentCanvas.width))));
      const scanCanvas = document.createElement('canvas');
      scanCanvas.width = scanWidth;
      scanCanvas.height = scanHeight;
      const scanContext = scanCanvas.getContext('2d', { willReadFrequently: true });
      if (!scanContext) throw new Error('Could not create analysis canvas.');
      const validTimelineSegments = segmentsRef.current.filter((segment) =>
        Number.isFinite(segment.start) && Number.isFinite(segment.end) && segment.start >= 0 && segment.end > segment.start);
      const includedSegments = validTimelineSegments.length > 0
        ? validTimelineSegments
        : [{ id: 0, start: 0, end: sourceDuration }];
      const includedDuration = includedSegments.reduce((sum, segment) => sum + segment.end - segment.start, 0);
      const sampleInterval = Math.max(0.35, includedDuration / 150);
      const scanTimes: number[] = [];
      for (const segment of includedSegments) {
        for (let time = segment.start; time < segment.end; time += sampleInterval) scanTimes.push(time);
        if (segment.end > segment.start && (scanTimes.length === 0 || scanTimes[scanTimes.length - 1] < segment.end - 0.04)) {
          scanTimes.push(Math.max(segment.start, segment.end - 0.04));
        }
      }

      const samples: MotionAnalysisFrame[] = [];
      let previousFrame: ImageData | null = null;
      for (let index = 0; index < scanTimes.length; index += 1) {
        const time = scanTimes[index];
        if (samples.length > 0 && time - samples[samples.length - 1].time > sampleInterval * 1.75) previousFrame = null;
        await seekVideoTo(scanner, Math.min(Math.max(0, sourceDuration - 0.02), time));
        drawVideoCoverFrame(scanContext, scanner, scanWidth, scanHeight);
        const frame = scanContext.getImageData(0, 0, scanWidth, scanHeight);
        const motion = measureFrameMotion(previousFrame, frame);
        previousFrame = frame;
        const scanFaceTs = Math.max(Math.floor(performance.now()), nextFaceTimestampMsRef.current + 1);
        nextFaceTimestampMsRef.current = scanFaceTs;
        const faceResult = landmarker?.detectForVideo(scanner, scanFaceTs);
        const faces = faceResult?.faceLandmarks.map((face) => face.map((point) => mapPointToCoverFrame(
          { x: point.x, y: point.y, z: point.z },
          scanner!.videoWidth,
          scanner!.videoHeight,
          scanWidth,
          scanHeight,
        ))) ?? [];
        samples.push({ time, energy: motion.energy, x: motion.x, y: motion.y, faces, person: estimateSkinAnchors(frame) });
        if (index % 5 === 0 || index === scanTimes.length - 1) {
          setAutoEditProgress(12 + ((index + 1) / Math.max(1, scanTimes.length)) * 66);
          setAutoEditMessage(`Analizando pose, movimiento y rostros: ${index + 1}/${scanTimes.length} fotogramas`);
          await new Promise((resolve) => window.setTimeout(resolve, 0));
        }
      }

      const audioPeaks = (await audioPeaksPromise).filter((peak) =>
        includedSegments.some((segment) => peak.time >= segment.start && peak.time < segment.end));
      setAutoEditProgress(82);
      const averageMotion = samples.reduce((sum, sample) => sum + sample.energy, 0) / Math.max(1, samples.length);
      const motionThreshold = Math.max(0.003, averageMotion * 1.35);
      const motionPeaks = pickTimedPeaks(
        samples.map((sample) => ({ time: sample.time, strength: sample.energy })),
        motionThreshold,
        0.65,
        8,
      );
      const actionEvents: TimedPeak[] = [];
      for (const peak of audioPeaks) {
        const nearbyMotion = samples.reduce<MotionAnalysisFrame | null>((nearest, sample) =>
          !nearest || Math.abs(sample.time - peak.time) < Math.abs(nearest.time - peak.time) ? sample : nearest, null);
        actionEvents.push({ time: peak.time, strength: peak.strength + (nearbyMotion?.energy ?? 0) * 1.8 });
      }
      for (const peak of motionPeaks) {
        if (actionEvents.some((event) => Math.abs(event.time - peak.time) < 0.42)) continue;
        actionEvents.push({ time: peak.time, strength: peak.strength * 2 });
      }
      const targetMomentCount = includedDuration >= 16 ? 5 : includedDuration >= 10 ? 4 : includedDuration >= 2 ? 3 : 1;
      const minimumMomentSpacing = Math.max(0.45, Math.min(2.4, includedDuration / (targetMomentCount + 1) * 0.7));
      let selectedEvents = pickTimedPeaks(actionEvents, 0, minimumMomentSpacing, targetMomentCount);
      let fallbackIntervalCount = 0;
      if (selectedEvents.length < targetMomentCount) {
        const fallbackIntervals = buildFallbackActionIntervals(includedSegments, includedDuration);
        for (const fallback of fallbackIntervals) {
          if (selectedEvents.every((event) => Math.abs(event.time - fallback.time) >= minimumMomentSpacing * 0.7)) {
            selectedEvents.push(fallback);
            fallbackIntervalCount += 1;
          }
          if (selectedEvents.length >= targetMomentCount) break;
        }
        selectedEvents = selectedEvents.sort((a, b) => a.time - b.time).slice(0, targetMomentCount);
      }
      if (selectedEvents.length === 0) {
        selectedEvents = buildFallbackActionIntervals(includedSegments, includedDuration).slice(0, targetMomentCount);
        fallbackIntervalCount = selectedEvents.length;
      }
      if (selectedEvents.length === 0 && includedSegments.length > 0) {
        const firstSegment = includedSegments[0];
        selectedEvents = [{ time: firstSegment.start + (firstSegment.end - firstSegment.start) / 2, strength: 0.003 }];
        fallbackIntervalCount = 1;
      }
      const generatedMarks: VfxMark[] = [];
      const addAutomaticMark = (
        vfx: VfxId,
        time: number,
        x: number,
        y: number,
        faceAnchor?: VfxMark['faceAnchor'],
      ) => {
        const mark: VfxMark = {
          id: ++vfxIdCounter.current,
          vfx,
          x: Math.max(0, Math.min(currentCanvas.width, x)),
          y: Math.max(0, Math.min(currentCanvas.height, y)),
          time,
          keyframes: [{
            time,
            x: Math.max(0, Math.min(currentCanvas.width, x)),
            y: Math.max(0, Math.min(currentCanvas.height, y)),
            scale: 1,
            rotation: 0,
          }],
          ...(vfx === 'muzzle' ? { weapon: activeWeapon, firingAngle: activeFiringAngle, burstMode: activeBurstMode } : {}),
          motionTrack: automaticEffectIntegrationRef.current && !isOpticalSurfaceVfx(vfx) && isMotionTrackableVfx(vfx),
          realisticBlend: automaticEffectIntegrationRef.current,
          duration: getVfxDefaultDuration(vfx, Math.max(0.2, duration - time)),
          ...(vfx === 'squibHit'
            ? {
                burstX: Math.max(0, Math.min(currentCanvas.width, x)),
                burstY: Math.max(0, Math.min(currentCanvas.height, y)),
              }
            : {}),
          ...(vfx === 'blood'
            ? {
                burstX: Math.max(0, Math.min(currentCanvas.width, x)),
                burstY: Math.max(0, Math.min(currentCanvas.height, y)),
              }
            : {}),
          ...(faceAnchor ? { faceAnchor } : {}),
        };
        generatedMarks.push(mark);
        if (faceAnchor) {
          faceTrackersRef.current.set(mark.id, {
            faceX: faceAnchor.faceX,
            faceY: faceAnchor.faceY,
            landmarkIndex: faceAnchor.landmarkIndex,
          });
        }
        return mark;
      };

      let muzzleCount = 0;
      let bloodCount = 0;
      let bulletHoleCount = 0;
      let squibHitCount = 0;
      let lightningCount = 0;
      let shockwaveCount = 0;
      let cameraShakeCount = 0;
      const sciFiEventEffects: VfxId[] = ['teleport', 'lightning', 'shockwave', 'energyBlade', 'explosion'];
      for (const [index, event] of selectedEvents.entries()) {
        setAutoEditProgress(84 + ((index + 1) / selectedEvents.length) * 12);
        const sample = samples.reduce((nearest, candidate) =>
          Math.abs(candidate.time - event.time) < Math.abs(nearest.time - event.time) ? candidate : nearest, samples[0]);
        if (!sample) continue;
        const x = sample.x * currentCanvas.width / scanWidth;
        const y = sample.y * currentCanvas.height / scanHeight;
        if (autoEditStyle === 'action') {
          addAutomaticMark('muzzle', event.time, x, y);
          muzzleCount += 1;
        } else if (autoEditStyle === 'zombie') {
          const face = sample.faces[0];
          let bodyX = sample.person ? sample.person.torsoX * currentCanvas.width / scanWidth : x;
          let bodyY = sample.person ? sample.person.torsoY * currentCanvas.height / scanHeight : Math.min(currentCanvas.height - 8, y + currentCanvas.height * 0.12);
          if (face && face.length > 0) {
            const minX = Math.min(...face.map((point) => point.x));
            const maxX = Math.max(...face.map((point) => point.x));
            const maxY = Math.max(...face.map((point) => point.y));
            bodyX = ((minX + maxX) / 2) * currentCanvas.width;
            bodyY = Math.min(currentCanvas.height - 8, (maxY + Math.max(0.12, (maxY - Math.min(...face.map((point) => point.y)) ) * 1.6)) * currentCanvas.height);
          }
          addAutomaticMark('squibHit', event.time, bodyX, bodyY);
          squibHitCount += 1;
        } else {
          const effect = sciFiEventEffects[index % sciFiEventEffects.length];
          addAutomaticMark(effect, event.time, x, y);
          if (effect === 'lightning') lightningCount += 1;
          if (effect === 'shockwave') shockwaveCount += 1;
        }
      }

      const strongestEvent = selectedEvents.reduce<TimedPeak | null>(
        (best, event) => !best || event.strength > best.strength ? event : best,
        null,
      );
      const strongestSample = strongestEvent
        ? samples.reduce((nearest, candidate) =>
            Math.abs(candidate.time - strongestEvent.time) < Math.abs(nearest.time - strongestEvent.time) ? candidate : nearest,
            samples[0],
          )
        : undefined;
      if (autoEditStyle === 'action' && strongestEvent && strongestSample) {
        const x = strongestSample.x * currentCanvas.width / scanWidth;
        const y = strongestSample.y * currentCanvas.height / scanHeight;
        addAutomaticMark('blood', strongestEvent.time, x, y);
        bloodCount += 1;
        if (selectedEvents.length >= 3) {
          addAutomaticMark('bulletHole', strongestEvent.time, x + currentCanvas.width * 0.035, y - currentCanvas.height * 0.025);
          bulletHoleCount += 1;
        }
      } else if (autoEditStyle === 'scifi' && strongestEvent && strongestSample) {
        addAutomaticMark(
          'cameraShake',
          strongestEvent.time,
          strongestSample.x * currentCanvas.width / scanWidth,
          strongestSample.y * currentCanvas.height / scanHeight,
        );
        cameraShakeCount += 1;
      }

      const faceSample = [...samples]
        .filter((sample) => sample.faces.length > 0)
        .sort((a, b) => (b.energy + (audioPeaks.some((peak) => Math.abs(peak.time - b.time) < 0.25) ? 0.2 : 0)) -
          (a.energy + (audioPeaks.some((peak) => Math.abs(peak.time - a.time) < 0.25) ? 0.2 : 0)))[0];
      let faceEffectCount = 0;
      let faceFallbackUsed = false;
      if (autoEditStyle === 'zombie' && faceSample) {
        const anchor = createFaceVfxAnchor(faceSample.faces, scanWidth / 2, scanHeight / 2, scanWidth, scanHeight);
        const faceX = anchor.faceX * currentCanvas.width;
        const faceY = anchor.faceY * currentCanvas.height;
        const faceAnchor = { ...anchor, landmarkIndex: -1 };
        addAutomaticMark('zombieEyes', faceSample.time, faceX, faceY, faceAnchor);
        addAutomaticMark('greenVeins', faceSample.time, faceX, faceY, faceAnchor);
        faceEffectCount += 2;

        const violentSample = [...samples]
          .filter((sample) => sample.faces.length > 0)
          .sort((a, b) => b.energy - a.energy)[0];
        if (violentSample) {
          const woundAnchor = createFaceVfxAnchor(violentSample.faces, violentSample.x, violentSample.y, scanWidth, scanHeight);
          addAutomaticMark(
            'faceWound',
            violentSample.time,
            violentSample.x * currentCanvas.width / scanWidth,
            violentSample.y * currentCanvas.height / scanHeight,
            woundAnchor,
          );
          faceEffectCount += 1;
        }
      } else if (autoEditStyle === 'zombie') {
        // Skin-color bounds are a cheap fallback when FaceLandmarker cannot see a low-contrast face.
        const estimatedFaceSample = [...samples]
          .filter((sample) => sample.person)
          .sort((a, b) => b.energy - a.energy)[0] ?? samples[Math.floor(samples.length / 2)];
        if (estimatedFaceSample) {
          const headX = (estimatedFaceSample.person?.faceX ?? estimatedFaceSample.x) * currentCanvas.width / scanWidth;
          const headY = Math.max(16, ((estimatedFaceSample.person?.faceY ?? estimatedFaceSample.y - scanHeight * 0.18) * currentCanvas.height) / scanHeight);
          addAutomaticMark('zombieEyes', estimatedFaceSample.time, headX, headY);
          addAutomaticMark('greenVeins', estimatedFaceSample.time, headX, headY);
          addAutomaticMark('faceWound', estimatedFaceSample.time, headX + currentCanvas.width * 0.055, headY + currentCanvas.height * 0.035);
          faceEffectCount += 3;
          faceFallbackUsed = true;
        }
      }

      if (generatedMarks.length === 0) {
        setAutoEditMessage(language === 'es' ? 'No se encontraron fotogramas válidos para analizar.' : 'No valid video frames were available to analyze.');
        setAutoEditProgress(0);
        return;
      }
      if (sourceFileRef.current !== sourceFile) return;
      setAutoEditProgress(97);

      const applySlowMotionMoment = (time: number): boolean => {
        const active = segmentsRef.current.length > 0 ? segmentsRef.current : includedSegments;
        const target = active.find((segment) => time >= segment.start && time < segment.end);
        if (!target) return false;
        const length = target.end - target.start;
        if (length < 0.16) return false;
        const windowLength = Math.min(1.25, length);
        const slowStart = Math.max(target.start, Math.min(target.end - windowLength, time - windowLength / 2));
        const slowEnd = slowStart + windowLength;
        const nextSegments = active.flatMap((segment) => {
          if (segment.id !== target.id) return [segment];
          const parts: VideoSegment[] = [];
          if (slowStart - segment.start > 0.08) parts.push({ ...segment, id: ++segmentIdCounter.current, end: slowStart });
          parts.push({ ...segment, start: slowStart, end: slowEnd, speed: 0.5 });
          if (segment.end - slowEnd > 0.08) parts.push({ ...segment, id: ++segmentIdCounter.current, start: slowEnd });
          return parts;
        }).sort((a, b) => a.start - b.start);
        segmentsRef.current = nextSegments;
        setSegments(nextSegments);
        return true;
      };
      const slowMotionCount = strongestEvent ? Number(applySlowMotionMoment(strongestEvent.time)) : 0;
      setVfxMarks((previous) => [...previous, ...generatedMarks]);
      setSelectedVfxMarkId(null);
      soundedMarkIdsRef.current.clear();
      lastSoundTimeRef.current = null;
      const summary = language === 'es'
        ? `Editor listo: ${generatedMarks.length} efectos (${muzzleCount} fogonazos, ${squibHitCount} impactos de cuerpo, ${bloodCount} salpicaduras, ${faceEffectCount} efectos faciales, ${cameraShakeCount} temblores), ${slowMotionCount} momento(s) a 0.5x${fallbackIntervalCount > 0 ? ` · ${fallbackIntervalCount} intervalos de respaldo` : ''}${faceFallbackUsed ? ' · rostro estimado y seguido por movimiento' : ''}.`
        : `Auto Edit complete: ${generatedMarks.length} effects (${muzzleCount} muzzle flashes, ${squibHitCount} body hits, ${bloodCount} blood splatters, ${faceEffectCount} face effects, ${cameraShakeCount} shakes), ${slowMotionCount} 0.5x moment(s)${fallbackIntervalCount > 0 ? ` · ${fallbackIntervalCount} fallback intervals` : ''}${faceFallbackUsed ? ' · estimated face tracked by motion' : ''}.`;
      setAutoEditMessage(summary);
      setAutoEditToast(summary);
      setAutoEditProgress(100);
      autoEditToastTimerRef.current = window.setTimeout(() => setAutoEditToast(''), 9000);
    } catch {
      setAutoEditMessage(language === 'es' ? 'No se pudo analizar este video. Revisa el archivo e inténtalo de nuevo.' : 'Could not analyze this video. Check the file and try again.');
      setAutoEditProgress(0);
    } finally {
      if (scanner) {
        scanner.pause();
        scanner.removeAttribute('src');
        scanner.load();
      }
      setIsAutoEditing(false);
    }
  }, [activeBurstMode, activeFiringAngle, activeWeapon, autoEditStyle, duration, ensureFaceLandmarker, isAutoEditing, language]);

  /* ---------- Marcas VFX ---------- */
  const changeAutomaticEffectIntegration = useCallback((enabled: boolean) => {
    setAutomaticEffectIntegration(enabled);
    if (!enabled) setMotionTrackEnabled(false);
    const selectedId = selectedVfxMarkIdRef.current;
    if (selectedId === null) return;
    const mark = marksRef.current.find((candidate) => candidate.id === selectedId);
    if (!mark) return;
    const shouldTrack = enabled && !hasVfxMotionKeyframes(mark) && !isStaticLockedWoundVfx(mark.vfx)
      && !isOpticalSurfaceVfx(mark.vfx) && isMotionTrackableVfx(mark.vfx);
    setVfxMarks((previous) => previous.map((candidate) => candidate.id === mark.id
      ? { ...candidate, realisticBlend: enabled, motionTrack: shouldTrack }
      : candidate));
    if (!shouldTrack) {
      motionTrackersRef.current.delete(mark.id);
      trackedPositionsRef.current.delete(mark.id);
      return;
    }
    if (motionTrackersRef.current.has(mark.id)) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    let image = latestTrackingFrameRef.current?.time === video.currentTime
      ? latestTrackingFrameRef.current.image
      : undefined;
    if (!image) {
      try {
        image = canvas.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height);
      } catch {
        image = undefined;
      }
    }
    const point = mark.vfx === 'objectRemoval'
      ? mapVideoPointToRender(mark.x, mark.y, renderTransformRef.current)
      : { x: mark.x, y: mark.y };
    const template = image ? captureMotionTemplate(image, point.x, point.y) : null;
    if (!template) return;
    motionTrackersRef.current.set(mark.id, {
      template,
      x: point.x,
      y: point.y,
      lastVideoTime: video.currentTime,
      scale: 1,
      velocityX: 0,
      velocityY: 0,
      misses: 0,
      confidence: 1,
    });
    trackedPositionsRef.current.set(mark.id, { x: mark.x, y: mark.y });
    latestTrackingFrameRef.current = null;
  }, []);

  const addVfxMark = useCallback(
    async (x: number, y: number, objectRemoval?: ObjectRemovalSelection) => {
      const video = videoRef.current;
      if (!video || !video.src || !activeVfx) return;
      if (activeVfx === 'objectRemoval' && !objectRemoval) return;
      if (activeVfx === 'title') return;
      const pngOverlay = activeVfx === 'pngOverlay' ? pendingPngOverlayRef.current : null;
      if (activeVfx === 'pngOverlay' && !pngOverlay) return;
      const rect = previewCanvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      const canvas = canvasRef.current!;
      const placementTime = video.currentTime;
      // Convertir de píxeles mostrados a píxeles reales del canvas
      const cx = ((x - rect.left) / rect.width) * canvas.width;
      const cy = ((y - rect.top) / rect.height) * canvas.height;
      const normalizedX = Math.max(0, Math.min(canvas.width, cx));
      const normalizedY = Math.max(0, Math.min(canvas.height, cy));
      const active50 = selectedAction50Ref.current;
      const initialScale = pngOverlay
        ? Math.min(1, 280 / Math.max(pngOverlay.width, pngOverlay.height))
        : active50 && active50.vfx === activeVfx
          ? active50.scale
          : 1;
      const shouldSurfaceTrack = cinemaPacksRef.current.mochaPowerMesh.enabled && isOpticalSurfaceTrackableVfx(activeVfx);
      const shouldMotionTrack = (!shouldSurfaceTrack && automaticEffectIntegration && isMotionTrackableVfx(activeVfx))
        || (activeVfx === 'objectRemoval' && motionTrackEnabled && isMotionTrackableVfx(activeVfx));
      let trackingFrame = (chromaEnabledRef.current || chromaEyedropperActiveRef.current)
        ? latestPreKeyFrameRef.current?.time === video.currentTime ? latestPreKeyFrameRef.current.image : undefined
        : latestTrackingFrameRef.current?.time === video.currentTime ? latestTrackingFrameRef.current.image : undefined;
      trackingFrame ??= latestTrackingFrameRef.current?.time === video.currentTime
        ? latestTrackingFrameRef.current.image
        : undefined;
      if ((shouldMotionTrack || shouldSurfaceTrack) && !trackingFrame) {
        try {
          // Capture clean raw <video> pixels (never dirty canvas with VFX glows or cyan selection boxes).
          let cleanCanvas = cleanVideoCanvasRef.current;
          if (!cleanCanvas) {
            cleanCanvas = document.createElement('canvas');
            cleanVideoCanvasRef.current = cleanCanvas;
          }
          if (cleanCanvas.width !== canvas.width || cleanCanvas.height !== canvas.height) {
            cleanCanvas.width = canvas.width;
            cleanCanvas.height = canvas.height;
          }
          const cleanCtx = cleanCanvas.getContext('2d');
          if (cleanCtx && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
            cleanCtx.clearRect(0, 0, canvas.width, canvas.height);
            drawVideoCoverFrame(cleanCtx, video, canvas.width, canvas.height);
            trackingFrame = cleanCtx.getImageData(0, 0, canvas.width, canvas.height);
          } else {
            trackingFrame = canvas.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height);
          }
        } catch {
          trackingFrame = undefined;
        }
      }
      const motionTemplate = shouldMotionTrack && trackingFrame
        ? (() => {
            const templatePoint = activeVfx === 'objectRemoval'
              ? mapVideoPointToRender(normalizedX, normalizedY, renderTransformRef.current)
              : { x: normalizedX, y: normalizedY };
            return captureMotionTemplate(trackingFrame, templatePoint.x, templatePoint.y);
          })()
        : null;

      if (activeVfx === 'telekinesis' && !pendingTelekinesis) {
        const context = canvas.getContext('2d');
        if (!context) return;
        const radius = Math.max(24, Math.min(canvas.width, canvas.height) * 0.075);
        setPendingTelekinesis({
          x: normalizedX,
          y: normalizedY,
          radius,
          time: video.currentTime,
          sprite: captureTelekinesisPatch(context, normalizedX, normalizedY, radius),
          ...(motionTemplate ? { motionTemplate } : {}),
        });
        setSelectedVfxMarkId(null);
        setSelectedStudioEffectId(null);
        setSelectedSegmentId(null);
        setSelectedAudioClipId(null);
        return;
      }

      const telekinesisSource = activeVfx === 'telekinesis' ? pendingTelekinesis : null;
      const markMotionTemplate = telekinesisSource?.motionTemplate ?? motionTemplate;
      const faceAnchor = activeVfx === 'zombieEyes'
        ? createFaceVfxAnchor(faceLandmarksRef.current, normalizedX, normalizedY, canvas.width, canvas.height)
        : undefined;
      let bodyAnchor = undefined;
      if (isBodyTrackableVfx(activeVfx) && !isFaceVfx(activeVfx)) {
        if (bodyPoseLandmarksRef.current.length === 0 && poseLandmarkerRef.current && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
          try {
            const poseTs = Math.max(Math.floor(performance.now()), nextPoseTimestampMsRef.current + 1);
            nextPoseTimestampMsRef.current = poseTs;
            const poseResult = poseLandmarkerRef.current.detectForVideo(video, poseTs);
            const normalizedPoses: ArmPosePoint[][] = poseResult.landmarks.map((body) => body.map((pt) => {
              const mapped = mapPointToCoverFrame({ x: pt.x, y: pt.y, z: pt.z }, video.videoWidth, video.videoHeight, canvas.width, canvas.height);
              return { ...mapped, visibility: pt.visibility };
            }));
            poseLandmarksRef.current = normalizedPoses;
            bodyPoseLandmarksRef.current = normalizedPoses.map((body) => body.map((pt) => ({
              x: pt.x * canvas.width,
              y: pt.y * canvas.height,
              z: pt.z,
              visibility: pt.visibility,
            })));
            lastPoseInferenceTimeRef.current = placementTime;
          } catch {
            // Leave empty if current frame cannot run pose detection
          }
        }
        if (bodyPoseLandmarksRef.current.length > 0) {
          bodyAnchor = createBodyVfxAnchor(bodyPoseLandmarksRef.current, normalizedX, normalizedY, canvas.width, canvas.height) ?? undefined;
        }
      }
      const surfaceTrack = shouldSurfaceTrack && trackingFrame
        ? createOpticalSurfaceAnchor(trackingFrame, normalizedX, normalizedY, activeVfx) ?? undefined
        : undefined;
      const maxRemaining = Math.max(0.2, duration - placementTime);
      const markDuration = active50 && active50.vfx === activeVfx
        ? Math.min(maxRemaining, active50.duration)
        : getVfxDefaultDuration(activeVfx, maxRemaining);
      const mark: VfxMark = {
        id: ++vfxIdCounter.current,
        vfx: activeVfx,
        x: telekinesisSource?.x ?? normalizedX,
        y: telekinesisSource?.y ?? normalizedY,
        time: placementTime,
        keyframes: [{
          time: placementTime,
          x: telekinesisSource?.x ?? normalizedX,
          y: telekinesisSource?.y ?? normalizedY,
          scale: initialScale,
          rotation: 0,
        }],
        scale: initialScale,
        duration: markDuration,
        ...(activeVfx === 'muzzle' ? { weapon: activeWeapon, burstMode: activeBurstMode, firingAngle: activeFiringAngle, ...(selectedMuzzlePresetId ? { muzzlePresetId: selectedMuzzlePresetId } : {}) } : {}),
        ...(activeVfx === 'eyeVfx' ? { eyeVfxMode: activeEyeVfxMode } : {}),
        ...(activeHollywoodPreset ? { presetId: activeHollywoodPreset.id } : {}),
        ...(activeVfx === 'squibHit' || activeVfx === 'arterialPump' || activeVfx === 'pumpedBlood' || activeVfx === 'blood' ? { burstX: normalizedX, burstY: normalizedY } : {}),
        ...(objectRemoval ? { objectRemoval } : {}),
        ...(pngOverlay ? { pngOverlay } : {}),
        ...(activeVfx === 'cloneScene' && pendingRotoToolRef.current
          ? { rotoMode: pendingRotoToolRef.current, rotoAnchorX: normalizedX, rotoAnchorY: normalizedY }
          : {}),
        motionTrack: shouldMotionTrack && !bodyAnchor,
        realisticBlend: automaticEffectIntegration,
        ...(faceAnchor ? { faceAnchor } : {}),
        ...(bodyAnchor ? { bodyAnchor } : {}),
        ...(surfaceTrack ? { surfaceTrack } : {}),
        ...(activeVfx === 'arterialPump' || activeVfx === 'pumpedBlood'
          ? {
              floorX: normalizedX,
              floorY: canvas.height * 0.84,
            }
          : {}),
        ...(telekinesisSource
          ? {
              telekinesis: {
                targetX: normalizedX,
                targetY: normalizedY,
                radius: telekinesisSource.radius,
                sprite: telekinesisSource.sprite,
              },
            }
          : {}),
      };
      prepareStaticSurfaceWound(mark, canvas.width, canvas.height);
      setVfxMarks((prev) => [...prev, mark]);
      setSelectedVfxMarkId(mark.id);
      setSelectedStudioEffectId(null);
      setSelectedSegmentId(null);
      setSelectedAudioClipId(null);
      if (faceAnchor) {
        faceTrackersRef.current.set(mark.id, {
          faceX: faceAnchor.faceX,
          faceY: faceAnchor.faceY,
          landmarkIndex: faceAnchor.landmarkIndex,
        });
      }
      if (bodyAnchor) {
        bodyTrackersRef.current.set(mark.id, {
          centerX: bodyAnchor.poseCenterX,
          centerY: bodyAnchor.poseCenterY,
        });
        setBodyLockStatus(`Auto-fijado a ${BODY_SEGMENT_LABELS_ES[bodyAnchor.segment]} (IA 33 pts). Reproduce o exporta.`);
      } else if (isBodyTrackableVfx(activeVfx) && !isFaceVfx(activeVfx)) {
        setBodyLockStatus('');
      }
      if (surfaceTrack) {
        opticalSurfaceAnchorsRef.current.set(mark.id, surfaceTrack);
        const initialSurfaceState = createInitialOpticalSurfaceState(surfaceTrack, placementTime);
        opticalSurfaceTrackersRef.current.set(mark.id, initialSurfaceState);
        surfaceTargetsRef.current.set(mark.id, initialSurfaceState.target);
      }
      if (markMotionTemplate && shouldMotionTrack) {
        const trackerPoint = activeVfx === 'objectRemoval'
          ? mapVideoPointToRender(mark.x, mark.y, renderTransformRef.current)
          : { x: mark.x, y: mark.y };
        motionTrackersRef.current.set(mark.id, {
          template: markMotionTemplate,
          x: trackerPoint.x,
          y: trackerPoint.y,
          lastVideoTime: video.currentTime,
          scale: 1,
          velocityX: 0,
          velocityY: 0,
          misses: 0,
          confidence: 1,
        });
        trackedPositionsRef.current.set(mark.id, { x: mark.x, y: mark.y });
      }
      if (selectedAction50Ref.current && selectedAction50Ref.current.vfx === mark.vfx) {
        const a50 = selectedAction50Ref.current;
        playActionPack50Sound({ soundType: a50.soundType, weapon: a50.weapon, burstMode: a50.burstMode, seed: a50.seed, tag: a50.tag });
      } else if (mark.vfx === 'muzzle' && mark.muzzlePresetId) {
        const mp = getMuzzlePresetById(mark.muzzlePresetId);
        if (mp) playMuzzleCategorySound(mp.category, mp.weapon, mp.seed, mark.burstMode);
        else playVfxSound(mark.vfx, mark.weapon, activeHollywoodPreset?.seed ?? 0, activeHollywoodPreset?.family ?? '', mark.burstMode);
      } else {
        playVfxSound(mark.vfx, mark.weapon, activeHollywoodPreset?.seed ?? 0, activeHollywoodPreset?.family ?? (mark.vfx === 'eyeVfx' ? mark.eyeVfxMode ?? 'fire' : ''), mark.burstMode);
      }
      soundedMarkIdsRef.current.add(mark.id);
      if (telekinesisSource) setPendingTelekinesis(null);
      if (pngOverlay) {
        pendingPngOverlayRef.current = null;
        setActiveVfx(null);
      }
      if (pendingRotoToolRef.current) pendingRotoToolRef.current = null;
    },
    [activeBurstMode, activeEyeVfxMode, activeFiringAngle, activeHollywoodPreset, activeVfx, activeWeapon, automaticEffectIntegration, duration, motionTrackEnabled, pendingTelekinesis, selectedMuzzlePresetId],
  );

  const clearVfxMarks = () => {
    mochaTrackAbortRef.current?.abort();
    mochaTrackAbortRef.current = null;
    mochaSessionsRef.current.forEach((session) => disposeMochaSession(session));
    mochaSessionsRef.current.clear();
    mochaTrackingMarkIdRef.current = null;
    setMochaTrackingMarkId(null);
    setMochaDrawMode(false);
    setMochaDraftCorners([]);
    setMochaStatusMessage('');
    setVfxMarks([]);
    setSelectedVfxMarkId(null);
    setPendingKeyframePathMarkId(null);
    pendingKeyframePathRef.current = null;
    setPendingTelekinesis(null);
    motionTrackersRef.current.clear();
    trackedPositionsRef.current.clear();
    faceTrackersRef.current.clear();
    bodyTrackersRef.current.clear();
    previousBodyTargetsRef.current.clear();
    smoothedBodyTargetsRef.current.clear();
    lastValidBodyTargetsRef.current.clear();
    opticalSurfaceAnchorsRef.current.clear();
    opticalSurfaceTrackersRef.current.clear();
    surfaceTargetsRef.current.clear();
    setBodyLockStatus('');
  };

  const captureCleanFrameCanvasNow = useCallback((): HTMLCanvasElement | null => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return null;
    let cleanCanvas = cleanVideoCanvasRef.current;
    if (!cleanCanvas) {
      cleanCanvas = document.createElement('canvas');
      cleanVideoCanvasRef.current = cleanCanvas;
    }
    if (cleanCanvas.width !== canvas.width || cleanCanvas.height !== canvas.height) {
      cleanCanvas.width = canvas.width;
      cleanCanvas.height = canvas.height;
    }
    const cleanCtx = cleanCanvas.getContext('2d');
    if (!cleanCtx) return null;
    cleanCtx.setTransform(1, 0, 0, 1, 0, 0);
    cleanCtx.clearRect(0, 0, canvas.width, canvas.height);
    drawVideoCoverFrame(cleanCtx, video, canvas.width, canvas.height);
    return cleanCanvas;
  }, []);

  const startMochaDrawQuad = useCallback(() => {
    if (selectedVfxMarkIdRef.current === null) {
      setMochaStatusMessage('Primero selecciona un efecto en el video o la línea de tiempo.');
      return;
    }
    const video = videoRef.current;
    if (video) {
      video.pause();
      setIsPlaying(false);
    }
    mochaTrackAbortRef.current?.abort();
    mochaTrackAbortRef.current = null;
    suppressCanvasClickRef.current = false;
    mochaDraftCornersRef.current = [];
    mochaDrawModeRef.current = true;
    mochaCursorPointRef.current = null;
    setMochaDraftCorners([]);
    setMochaDrawMode(true);
    setMochaStatusMessage('Haz clic en 4 esquinas sobre la superficie (TL → TR → BR → BL).');
    renderDirtyRef.current = true;
  }, []);

  const cancelMochaDrawQuad = useCallback(() => {
    mochaDrawModeRef.current = false;
    mochaDraftCornersRef.current = [];
    mochaCursorPointRef.current = null;
    setMochaDrawMode(false);
    setMochaDraftCorners([]);
    setMochaStatusMessage('');
    renderDirtyRef.current = true;
  }, []);

  const handleMochaCanvasCornerClick = useCallback(async (clientX: number, clientY: number): Promise<boolean> => {
    if (!mochaDrawModeRef.current) return false;
    const selectedId = selectedVfxMarkIdRef.current;
    const video = videoRef.current;
    if (selectedId === null || !video) {
      setMochaStatusMessage('Selecciona un efecto primero para crear el plano.');
      return false;
    }
    const point = canvasPoint(clientX, clientY);
    if (!point) return true;
    const prevCorners = mochaDraftCornersRef.current;
    if (prevCorners.length > 0) {
      const last = prevCorners[prevCorners.length - 1]!;
      if (Math.hypot(point.x - last.x, point.y - last.y) < 6) {
        setMochaStatusMessage(`Esquina demasiado cerca de la anterior. Elige otro punto (${prevCorners.length}/4).`);
        return true;
      }
    }
    const nextCorners = [...prevCorners, point];
    // Update ref synchronously so rapid clicks or rAF never drop/overwrite a corner
    mochaDraftCornersRef.current = nextCorners;
    setMochaDraftCorners(nextCorners);
    renderDirtyRef.current = true;
    if (nextCorners.length < 4) {
      setMochaStatusMessage(`Esquina ${nextCorners.length}/4 colocada. Faltan ${4 - nextCorners.length}.`);
      return true;
    }

    const ordered = orderQuadCorners(nextCorners);
    const bounds = quadBounds(ordered);
    const anchorTime = video.currentTime;
    const cleanCanvas = captureCleanFrameCanvasNow();
    if (!cleanCanvas) {
      mochaDraftCornersRef.current = [];
      setMochaDraftCorners([]);
      setMochaStatusMessage('El video todavía no tiene un frame cargado. Avanza un instante y vuelve a dibujar las 4 esquinas.');
      renderDirtyRef.current = true;
      return true;
    }

    // Save the quad IMMEDIATELY using OpenCV.js if ready or built-in pure-JS planar engine (never discard the user's drawing!)
    const prevSession = mochaSessionsRef.current.get(selectedId);
    if (prevSession) disposeMochaSession(prevSession);
    const cvNow = getLoadedOpenCv();
    const init = initMochaOpenCvSession(cvNow, cleanCanvas, ordered, anchorTime);
    if (!init.session) {
      mochaDraftCornersRef.current = [];
      setMochaDraftCorners([]);
      setMochaStatusMessage(init.error ?? 'Cuadro inválido. Dibuja 4 esquinas más separadas sobre la superficie.');
      renderDirtyRef.current = true;
      return true;
    }

    mochaDrawModeRef.current = false;
    mochaDraftCornersRef.current = [];
    mochaCursorPointRef.current = null;
    setMochaDrawMode(false);
    setMochaDraftCorners([]);

    // Clear conflicting trackers so Mocha Pro takes clean immediate control of the effect
    opticalSurfaceAnchorsRef.current.delete(selectedId);
    opticalSurfaceTrackersRef.current.delete(selectedId);
    surfaceTargetsRef.current.delete(selectedId);
    bodyTrackersRef.current.delete(selectedId);
    previousBodyTargetsRef.current.delete(selectedId);
    smoothedBodyTargetsRef.current.delete(selectedId);
    lastValidBodyTargetsRef.current.delete(selectedId);
    motionTrackersRef.current.delete(selectedId);
    trackedPositionsRef.current.delete(selectedId);

    mochaSessionsRef.current.set(selectedId, init.session);
    const record: MochaTrackRecord = {
      initialQuad: ordered,
      anchorTime,
      status: 'ready',
      trackedPoints: init.pointCount,
      engine: init.engine,
      lastPoints: init.session.prevPts.map((p) => ({ x: p.x / init.session!.scaleX, y: p.y / init.session!.scaleY })),
      keyframes: [{ time: anchorTime, quad: ordered, trackedPoints: init.pointCount }],
    };
    const updateMark = (candidate: VfxMark): VfxMark => (
      candidate.id === selectedId
        ? {
            ...candidate,
            x: bounds.cx,
            y: bounds.cy,
            mochaTrack: record,
            bodyAnchor: undefined,
            surfaceTrack: undefined,
            motionTrack: false,
            keyframeMode: false,
            keyframePath: undefined,
          }
        : candidate
    );
    marksRef.current = marksRef.current.map(updateMark);
    setVfxMarks((previous) => previous.map(updateMark));
    setMochaStatusMessage(
      init.engine === 'opencv'
        ? `Plano listo con ${init.pointCount} puntos (OpenCV.js). Pulsa Track.`
        : `Plano listo con ${init.pointCount} puntos (Planar instantáneo). Pulsa Track.`,
    );
    renderDirtyRef.current = true;
    return true;
  }, [captureCleanFrameCanvasNow]);

  const startMochaTrack = useCallback(async (markIdOverride?: number, markOverride?: VfxMark) => {
    if (mochaTrackAbortRef.current) {
      mochaTrackAbortRef.current.abort();
      return;
    }
    const selectedId = markIdOverride ?? selectedVfxMarkIdRef.current;
    const video = videoRef.current;
    if (selectedId === null || !video) return;
    const mark = markOverride ?? marksRef.current.find((candidate) => candidate.id === selectedId);
    if (!mark?.mochaTrack) return;

    const clipEnd = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : Math.max(duration || 0, mark.time + 1);
    const maxDur = Math.min(Math.max(0.2, clipEnd - mark.time), getVfxMarkDuration(mark));
    const markEndTime = Math.min(clipEnd - 0.02, Math.max(mark.time + 0.15, mark.time + maxDur));
    // If playhead is parked at the end, rewind to anchorTime automatically so Track always runs cleanly
    let startTime = video.currentTime;
    if (startTime >= markEndTime - 0.06 || startTime >= clipEnd - 0.08) {
      startTime = Math.max(0, Math.min(markEndTime - 0.08, mark.mochaTrack.anchorTime));
    }

    const controller = new AbortController();
    mochaTrackAbortRef.current = controller;
    mochaTrackingMarkIdRef.current = selectedId;
    setMochaTrackingMarkId(selectedId);
    setMochaStatusMessage('Preparando tracking planar…');
    video.pause();
    setIsPlaying(false);

    try {
      await seekVideoFrameNonBlocking(video, startTime, controller.signal, 400);
      if (controller.signal.aborted) return;

      const cleanCanvas = captureCleanFrameCanvasNow();
      if (!cleanCanvas) {
        setMochaStatusMessage('No hay frame de video disponible para iniciar el tracking.');
        return;
      }

      // Use built-in fast pure-JS planar engine immediately (never block downloading 10.4 MB WASM!)
      const cv = getLoadedOpenCv();

      let session = mochaSessionsRef.current.get(selectedId);
      const engineMismatch = !!session && !!cv && session.engine !== 'opencv';
      if (!session || engineMismatch || Math.abs(session.lastTime - startTime) > 0.12) {
        if (session) disposeMochaSession(session);
        const baseQuad = interpolateMochaQuad(mark.mochaTrack, startTime);
        const init = initMochaOpenCvSession(cv, cleanCanvas, baseQuad, startTime);
        if (!init.session) {
          setMochaStatusMessage(init.error ?? 'No se encontraron puntos suficientes para rastrear.');
          setVfxMarks((previous) => previous.map((candidate) => (
            candidate.id === selectedId && candidate.mochaTrack
              ? { ...candidate, mochaTrack: { ...candidate.mochaTrack, status: 'lost', trackedPoints: init.pointCount, lostReason: init.error } }
              : candidate
          )));
          return;
        }
        session = init.session;
        mochaSessionsRef.current.set(selectedId, session);
      }

      const engineLabel = session.engine === 'opencv' ? 'OpenCV.js' : 'JS Planar';
      mochaLastUiSyncRef.current = performance.now();

      // Build sorted keyframe array once without sorting on every frame
      const baseRecord = mark.mochaTrack;
      const keyframes = baseRecord.keyframes
        .filter((kf) => kf.time < startTime - 0.015)
        .sort((a, b) => a.time - b.time);
      const anchorQuad = session.currentQuad.map((p) => ({
        x: p.x / session!.scaleX,
        y: p.y / session!.scaleY,
      })) as MochaQuad;
      keyframes.push({
        time: startTime,
        quad: anchorQuad,
        trackedPoints: session.prevPts.length,
      });

      const writeLiveRecord = (status: MochaTrackRecord['status'], trackedPoints: number, lastPoints?: MochaPoint[], lostReason?: string) => {
        const nextRecord: MochaTrackRecord = {
          ...baseRecord,
          status,
          trackedPoints,
          engine: session!.engine,
          lastPoints,
          lostReason,
          keyframes: keyframes.slice(),
        };
        const live = marksRef.current.find((c) => c.id === selectedId);
        if (live) live.mochaTrack = nextRecord;
        return nextRecord;
      };

      const commitRecord = (status: MochaTrackRecord['status'], trackedPoints: number, lastPoints?: MochaPoint[], lostReason?: string) => {
        const nextRecord = writeLiveRecord(status, trackedPoints, lastPoints, lostReason);
        setVfxMarks((previous) => previous.map((candidate) => (
          candidate.id === selectedId ? { ...candidate, mochaTrack: nextRecord } : candidate
        )));
        return nextRecord;
      };

      writeLiveRecord('tracking', session.prevPts.length);
      setMochaStatusMessage(`Tracking ${engineLabel} · 0% · ${session.prevPts.length} puntos`);

      // Adaptive deterministic stepping keeps long videos fast & prevents skipped frames or UI freezes
      const endTime = Math.max(startTime + 1 / 15, Math.min(clipEnd - 0.02, markEndTime));
      const totalDuration = Math.max(0.05, endTime - startTime);
      const stepSec = totalDuration <= 15 ? 1 / 15 : totalDuration <= 40 ? 1 / 10 : 1 / 6;
      let lost = false;
      let lostReason = '';
      let lastPoints: MochaPoint[] = [];
      let lastCount = session.prevPts.length;
      let prevSampleTime = startTime;
      let stuckSeeks = 0;

      for (let t = startTime + stepSec; t <= endTime + 0.001; t += stepSec) {
        if (controller.signal.aborted) break;
        const clampedT = Math.min(endTime, t);
        if (clampedT <= prevSampleTime + 0.004) break;
        prevSampleTime = clampedT;

        const seekStart = performance.now();
        await seekVideoFrameNonBlocking(video, clampedT, controller.signal, 280);
        if (controller.signal.aborted) break;
        if (performance.now() - seekStart >= 270 && Math.abs(video.currentTime - clampedT) > 0.25) {
          stuckSeeks += 1;
          if (stuckSeeks >= 5) {
            lost = true;
            lostReason = 'El navegador no respondió al avanzar el video. Detén y vuelve a intentar en un tramo más corto.';
            break;
          }
        } else {
          stuckSeeks = 0;
        }

        const frameCanvas = captureCleanFrameCanvasNow();
        if (!frameCanvas) continue;

        const liveCv = getLoadedOpenCv();
        const step = stepMochaOpenCvSession(liveCv, frameCanvas, session, clampedT);
        lastCount = step.trackedPoints;
        lastPoints = step.points;

        if (step.lost) {
          lost = true;
          lostReason = step.reason ?? 'Se perdieron los puntos de tracking. Vuelve a dibujar el cuadro.';
          break;
        }

        const newQuad = step.quad.map((p) => ({ x: p.x, y: p.y })) as MochaQuad;
        const tail = keyframes[keyframes.length - 1];
        if (tail && Math.abs(tail.time - clampedT) < 0.012) {
          keyframes[keyframes.length - 1] = { time: clampedT, quad: newQuad, trackedPoints: step.trackedPoints };
        } else {
          keyframes.push({ time: clampedT, quad: newQuad, trackedPoints: step.trackedPoints });
        }

        const nowMs = performance.now();
        if (nowMs - mochaLastUiSyncRef.current > 180) {
          mochaLastUiSyncRef.current = nowMs;
          const pct = Math.min(99, Math.round(((clampedT - startTime) / totalDuration) * 100));
          // Update ref directly during tracking so editHistory doesn't clone 100 snapshots per track!
          writeLiveRecord('tracking', step.trackedPoints, step.points);
          setMochaStatusMessage(
            `Tracking ${step.engine === 'opencv' ? 'OpenCV.js' : 'JS Planar'} · ${pct}% · ${step.trackedPoints} puntos · ${keyframes.length} frames`,
          );
          renderDirtyRef.current = true;
        }

        // Yield to the browser event loop every frame so Stop button and UI never freeze!
        await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
      }

      if (controller.signal.aborted) {
        const finalRec = commitRecord('paused', lastCount, lastPoints);
        setMochaStatusMessage(`Tracking detenido (${finalRec.keyframes.length} frames guardados).`);
      } else if (lost) {
        commitRecord('lost', lastCount, lastPoints, lostReason);
        setMochaStatusMessage(lostReason);
      } else {
        const finalRec = commitRecord('paused', lastCount, lastPoints);
        setCurrentTime(Math.min(endTime, prevSampleTime));
        setMochaStatusMessage(
          `Tracking completado (${finalRec.keyframes.length} frames · ${finalRec.engine === 'opencv' ? 'OpenCV.js' : 'JS Planar'}).`,
        );
      }
      renderDirtyRef.current = true;
    } finally {
      if (mochaTrackAbortRef.current === controller) {
        mochaTrackAbortRef.current = null;
      }
      if (mochaTrackingMarkIdRef.current === selectedId) {
        mochaTrackingMarkIdRef.current = null;
        setMochaTrackingMarkId(null);
      }
      const existingSession = mochaSessionsRef.current.get(selectedId);
      if (existingSession) {
        disposeMochaSession(existingSession);
        mochaSessionsRef.current.delete(selectedId);
      }
      renderDirtyRef.current = true;
    }
  }, [captureCleanFrameCanvasNow, duration]);

  const startMochaAutoOneClick = useCallback(async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) {
      setMochaStatusMessage('Primero carga un video.');
      return;
    }
    if (mochaTrackAbortRef.current) {
      mochaTrackAbortRef.current.abort();
      mochaTrackAbortRef.current = null;
    }
    // Cancel manual 4-corner draw mode cleanly if it was open
    mochaDrawModeRef.current = false;
    mochaDraftCornersRef.current = [];
    mochaCursorPointRef.current = null;
    setMochaDrawMode(false);
    setMochaDraftCorners([]);

    // Pick selected mark, or automatically pick a visible/latest mark so 1-click never fails on selection
    let targetMark = marksRef.current.find((candidate) => candidate.id === selectedVfxMarkIdRef.current);
    if (!targetMark) {
      const nowTime = video.currentTime;
      targetMark = marksRef.current.find(
        (candidate) => isVfxMarkActiveAtTime(candidate, nowTime),
      ) ?? marksRef.current[marksRef.current.length - 1];
      if (!targetMark) {
        setMochaStatusMessage('Primero coloca un efecto en el video y luego pulsa Seguir automático.');
        return;
      }
      selectedVfxMarkIdRef.current = targetMark.id;
      setSelectedVfxMarkId(targetMark.id);
    }

    video.pause();
    setIsPlaying(false);

    const clipEnd = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : Math.max(duration || 0, targetMark.time + 1);
    const maxDur = Math.min(Math.max(0.2, clipEnd - targetMark.time), getVfxMarkDuration(targetMark));
    const markEndTime = Math.min(clipEnd - 0.02, Math.max(targetMark.time + 0.15, targetMark.time + maxDur));
    let anchorTime = video.currentTime;
    if (anchorTime < targetMark.time || anchorTime >= markEndTime - 0.06 || anchorTime >= clipEnd - 0.08) {
      anchorTime = Math.max(0, Math.min(markEndTime - 0.08, targetMark.time));
    }

    const seekAbort = new AbortController();
    await seekVideoFrameNonBlocking(video, anchorTime, seekAbort.signal, 450);

    const cleanCanvas = captureCleanFrameCanvasNow();
    if (!cleanCanvas) {
      setMochaStatusMessage('El video aún no está listo. Reproduce un segundo, pausa y pulsa Seguir automático.');
      return;
    }

    // Center the automatic 4-corner quad directly on the effect's live tracked or transformed position
    const liveBody = latestBodyTargetsRef.current.get(targetMark.id);
    const liveSurface = surfaceTargetsRef.current.get(targetMark.id);
    const transform = getVfxMarkTransformAtTime(targetMark, anchorTime);
    const w = cleanCanvas.width;
    const h = cleanCanvas.height;
    const rawCx = liveBody?.x ?? liveSurface?.x ?? transform.x;
    const rawCy = liveBody?.y ?? liveSurface?.y ?? transform.y;
    const scaleFactor = Math.max(0.5, Math.min(4.5, transform.scale || 1));
    const baseHalf = Math.min(w, h) * 0.14 * scaleFactor;
    const halfW = Math.max(52, Math.min(w * 0.28, baseHalf));
    const halfH = Math.max(52, Math.min(h * 0.28, baseHalf));
    const cx = Math.max(halfW + 8, Math.min(w - halfW - 8, Number.isFinite(rawCx) ? rawCx : w * 0.5));
    const cy = Math.max(halfH + 8, Math.min(h - halfH - 8, Number.isFinite(rawCy) ? rawCy : h * 0.5));

    const autoQuad: MochaQuad = orderQuadCorners([
      { x: cx - halfW, y: cy - halfH },
      { x: cx + halfW, y: cy - halfH },
      { x: cx + halfW, y: cy + halfH },
      { x: cx - halfW, y: cy + halfH },
    ]);

    const prevSession = mochaSessionsRef.current.get(targetMark.id);
    if (prevSession) disposeMochaSession(prevSession);

    const cvNow = getLoadedOpenCv();
    const init = initMochaOpenCvSession(cvNow, cleanCanvas, autoQuad, anchorTime);
    if (!init.session) {
      setMochaStatusMessage(init.error ?? 'No se pudo iniciar el seguimiento automático en este fotograma.');
      return;
    }

    // Clear conflicting trackers so Mocha owns the effect cleanly
    opticalSurfaceAnchorsRef.current.delete(targetMark.id);
    opticalSurfaceTrackersRef.current.delete(targetMark.id);
    surfaceTargetsRef.current.delete(targetMark.id);
    bodyTrackersRef.current.delete(targetMark.id);
    previousBodyTargetsRef.current.delete(targetMark.id);
    smoothedBodyTargetsRef.current.delete(targetMark.id);
    lastValidBodyTargetsRef.current.delete(targetMark.id);
    motionTrackersRef.current.delete(targetMark.id);
    trackedPositionsRef.current.delete(targetMark.id);

    mochaSessionsRef.current.set(targetMark.id, init.session);
    const bounds = quadBounds(autoQuad);
    const record: MochaTrackRecord = {
      initialQuad: autoQuad,
      anchorTime,
      status: 'ready',
      trackedPoints: init.pointCount,
      engine: init.engine,
      lastPoints: init.session.prevPts.map((p) => ({ x: p.x / init.session!.scaleX, y: p.y / init.session!.scaleY })),
      keyframes: [{ time: anchorTime, quad: autoQuad, trackedPoints: init.pointCount }],
    };

    const updatedMark: VfxMark = {
      ...targetMark,
      x: bounds.cx,
      y: bounds.cy,
      mochaTrack: record,
      bodyAnchor: undefined,
      surfaceTrack: undefined,
      motionTrack: false,
      keyframeMode: false,
      keyframePath: undefined,
    };

    const applyUpdate = (candidate: VfxMark): VfxMark => (candidate.id === targetMark!.id ? updatedMark : candidate);
    marksRef.current = marksRef.current.map(applyUpdate);
    setVfxMarks((previous) => previous.map(applyUpdate));
    renderDirtyRef.current = true;

    await startMochaTrack(targetMark.id, updatedMark);
  }, [captureCleanFrameCanvasNow, duration, startMochaTrack]);

  const stopMochaTrack = useCallback(() => {
    const activeId = mochaTrackingMarkIdRef.current;
    const video = videoRef.current;
    if (mochaTrackAbortRef.current) {
      mochaTrackAbortRef.current.abort();
    }
    if (video) {
      video.pause();
      setIsPlaying(false);
    }
    if (activeId !== null && !mochaTrackAbortRef.current) {
      const session = mochaSessionsRef.current.get(activeId);
      if (session) {
        disposeMochaSession(session);
        mochaSessionsRef.current.delete(activeId);
      }
      const liveMark = marksRef.current.find((candidate) => candidate.id === activeId);
      const finalRecord: MochaTrackRecord | undefined = liveMark?.mochaTrack
        ? { ...liveMark.mochaTrack, status: 'paused' }
        : undefined;
      if (liveMark && finalRecord) liveMark.mochaTrack = finalRecord;
      setVfxMarks((previous) => previous.map((candidate) => (
        candidate.id === activeId && candidate.mochaTrack
          ? { ...candidate, mochaTrack: finalRecord ?? { ...candidate.mochaTrack, status: 'paused' } }
          : candidate
      )));
      setMochaStatusMessage(
        finalRecord
          ? `Tracking detenido (${finalRecord.keyframes.length} frames guardados para vista previa y exportación).`
          : 'Tracking detenido.',
      );
    }
    mochaTrackingMarkIdRef.current = null;
    setMochaTrackingMarkId(null);
    renderDirtyRef.current = true;
  }, []);

  const clearMochaTrack = useCallback(() => {
    const selectedId = selectedVfxMarkIdRef.current;
    if (selectedId === null) return;
    if (mochaTrackingMarkIdRef.current === selectedId && mochaTrackAbortRef.current) {
      mochaTrackAbortRef.current.abort();
      mochaTrackAbortRef.current = null;
    }
    const session = mochaSessionsRef.current.get(selectedId);
    if (session) {
      disposeMochaSession(session);
      mochaSessionsRef.current.delete(selectedId);
    }
    if (mochaTrackingMarkIdRef.current === selectedId) {
      mochaTrackingMarkIdRef.current = null;
      setMochaTrackingMarkId(null);
    }
    setVfxMarks((previous) => previous.map((candidate) => (
      candidate.id === selectedId ? { ...candidate, mochaTrack: undefined } : candidate
    )));
    setMochaStatusMessage('');
    renderDirtyRef.current = true;
  }, []);

  const importMochaTrackingData = (contents: string) => {
    const selectedId = selectedVfxMarkIdRef.current;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const mark = marksRef.current.find((candidate) => candidate.id === selectedId);
    if (!mark || !video || !canvas) {
      setMochaStatusMessage('Selecciona un efecto y carga un video antes de importar el tracking.');
      return;
    }

    try {
      const parsed = parseMochaTrackingData(contents, {
        width: video.videoWidth || canvas.width,
        height: video.videoHeight || canvas.height,
        frameRate: 30,
      });
      const source = { width: parsed.source.width, height: parsed.source.height };
      const target = { width: canvas.width, height: canvas.height };
      const planarTrack = parsed.mochaTrack ? mapMochaTrackToCanvas(parsed.mochaTrack, source, target) : undefined;
      const transformKeyframes = mapTransformKeyframesToCanvas(parsed.transformKeyframes, source, target);
      if (!planarTrack && transformKeyframes.length === 0) {
        throw new Error('El archivo no contiene keyframes compatibles para este efecto.');
      }

      const updateMark = (candidate: VfxMark): VfxMark => {
        if (candidate.id !== selectedId) return candidate;
        if (planarTrack) {
          const firstFrame = planarTrack.keyframes[0];
          const center = quadBounds(firstFrame?.quad ?? planarTrack.initialQuad);
          return {
            ...candidate,
            x: center.cx,
            y: center.cy,
            mochaTrack: planarTrack,
            keyframes: undefined,
            keyframeMode: false,
            motionTrack: false,
            bodyAnchor: undefined,
            surfaceTrack: undefined,
            faceAnchor: undefined,
          };
        }
        const withoutOtherTrackers = {
          ...candidate,
          mochaTrack: undefined,
          motionTrack: false,
          bodyAnchor: undefined,
          surfaceTrack: undefined,
          faceAnchor: undefined,
        };
        return {
          ...replaceVfxMarkKeyframes(withoutOtherTrackers, transformKeyframes),
          keyframeMode: true,
        };
      };

      marksRef.current = marksRef.current.map(updateMark);
      setVfxMarks((previous) => previous.map(updateMark));
      const count = planarTrack?.keyframes.length ?? transformKeyframes.length;
      setMochaStatusMessage(planarTrack
        ? `Importado Corner Pin: ${count} keyframes de Mocha Pro/After Effects. El warp se aplica en preview y exportación.`
        : `Importados ${count} keyframes de After Effects (posición, escala y rotación).`);
      setProjectError(null);
      renderDirtyRef.current = true;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No se pudo leer el archivo de tracking.';
      setMochaStatusMessage(`Importación fallida: ${message}`);
      renderDirtyRef.current = true;
    }
  };

  const downloadMochaExchange = (extension: 'json' | 'jsx') => {
    const selectedId = selectedVfxMarkIdRef.current;
    const mark = marksRef.current.find((candidate) => candidate.id === selectedId);
    const canvas = canvasRef.current;
    if (!mark || !canvas) {
      setMochaStatusMessage('Selecciona un efecto antes de exportar el tracking.');
      return;
    }
    const source = { width: canvas.width, height: canvas.height, frameRate: 30 };
    const exchange = createMochaExchangeDocument(mark, source);
    const content = extension === 'json'
      ? JSON.stringify(exchange, null, 2)
      : createAfterEffectsTrackScript(exchange);
    const mime = extension === 'json' ? 'application/json' : 'text/javascript';
    const url = URL.createObjectURL(new Blob([content], { type: `${mime};charset=utf-8` }));
    const download = document.createElement('a');
    download.href = url;
    download.download = `autofx-track-${mark.id}.${extension}`;
    document.body.appendChild(download);
    download.click();
    download.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    setMochaStatusMessage(extension === 'jsx'
      ? 'JSX listo: ejecútalo en After Effects con File > Scripts > Run Script File. También puedes reimportarlo en AutoFX.'
      : 'Track JSON exportado para guardarlo, compartirlo o reimportarlo en AutoFX.');
  };

  const lockSelectedMarkToBody = useCallback(async () => {
    const selectedId = selectedVfxMarkIdRef.current;
    const mark = marksRef.current.find((candidate) => candidate.id === selectedId);
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!mark || !video || !canvas || !video.src) return;
    setBodyLockBusy(true);
    setBodyLockStatus('Analizando cuerpo con IA (33 puntos)...');
    try {
      const landmarker = await ensurePoseLandmarker();
      const poseTs = Math.max(Math.floor(performance.now()), nextPoseTimestampMsRef.current + 1);
      nextPoseTimestampMsRef.current = poseTs;
      const poseResult = landmarker.detectForVideo(video, poseTs);
      const normalizedPoses: ArmPosePoint[][] = poseResult.landmarks.map((body) => body.map((pt) => {
        const mapped = mapPointToCoverFrame({ x: pt.x, y: pt.y, z: pt.z }, video.videoWidth, video.videoHeight, canvas.width, canvas.height);
        return { ...mapped, visibility: pt.visibility };
      }));
      const pixelPoses: PoseLandmarkPoint[][] = normalizedPoses.map((body) => body.map((pt) => ({
        x: pt.x * canvas.width,
        y: pt.y * canvas.height,
        z: pt.z,
        visibility: pt.visibility,
      })));
      poseLandmarksRef.current = normalizedPoses;
      bodyPoseLandmarksRef.current = pixelPoses;
      lastPoseInferenceTimeRef.current = video.currentTime;
      const anchor = createBodyVfxAnchor(pixelPoses, mark.x, mark.y, canvas.width, canvas.height);
      if (!anchor) {
        setBodyLockStatus('No se detectó un cuerpo cerca del efecto. Mueve el efecto sobre el personaje y vuelve a intentar.');
        setShowBodySkeletonOverlay(true);
        renderDirtyRef.current = true;
        return;
      }
      // Capture an aligned optical surface patch on the exact same cover-cropped frame for hybrid pixel lock
      let hybridSurfaceAnchor: OpticalSurfaceAnchor | undefined;
      if (isOpticalSurfaceTrackableVfx(mark.vfx)) {
        const cleanCanvas = captureCleanFrameCanvasNow();
        const cleanCtx = cleanCanvas?.getContext('2d');
        if (cleanCanvas && cleanCtx) {
          try {
            const cleanImage = cleanCtx.getImageData(0, 0, canvas.width, canvas.height);
            hybridSurfaceAnchor = createOpticalSurfaceAnchor(cleanImage, mark.x, mark.y, mark.vfx) ?? undefined;
          } catch {
            hybridSurfaceAnchor = undefined;
          }
        }
      }
      const prevMocha = mochaSessionsRef.current.get(mark.id);
      if (prevMocha) {
        disposeMochaSession(prevMocha);
        mochaSessionsRef.current.delete(mark.id);
      }
      if (mochaTrackingMarkIdRef.current === mark.id) {
        mochaTrackingMarkIdRef.current = null;
        setMochaTrackingMarkId(null);
      }
      if (hybridSurfaceAnchor) {
        opticalSurfaceAnchorsRef.current.set(mark.id, hybridSurfaceAnchor);
        opticalSurfaceTrackersRef.current.set(mark.id, createInitialOpticalSurfaceState(hybridSurfaceAnchor, video.currentTime));
      } else {
        opticalSurfaceAnchorsRef.current.delete(mark.id);
        opticalSurfaceTrackersRef.current.delete(mark.id);
      }
      surfaceTargetsRef.current.delete(mark.id);
      motionTrackersRef.current.delete(mark.id);
      trackedPositionsRef.current.delete(mark.id);
      previousBodyTargetsRef.current.delete(mark.id);
      bodyTrackersRef.current.set(mark.id, { centerX: anchor.poseCenterX, centerY: anchor.poseCenterY });
      setVfxMarks((previous) => previous.map((candidate) => (
        candidate.id === mark.id
          ? {
              ...candidate,
              bodyAnchor: anchor,
              surfaceTrack: hybridSurfaceAnchor,
              mochaTrack: undefined,
              motionTrack: false,
              keyframeMode: false,
              keyframePath: undefined,
              keyframes: candidate.keyframes?.slice(0, 1),
            }
          : candidate
      )));
      setBodyLockStatus(`Fijado a ${BODY_SEGMENT_LABELS_ES[anchor.segment]} (IA 33 pts). Reproduce o exporta.`);
      renderDirtyRef.current = true;
    } catch (error) {
      setBodyLockStatus(error instanceof Error ? `Error IA cuerpo: ${error.message}` : 'No se pudo ejecutar el seguimiento corporal.');
    } finally {
      setBodyLockBusy(false);
    }
  }, [captureCleanFrameCanvasNow, ensurePoseLandmarker]);

  const unlockSelectedMarkFromBody = useCallback(() => {
    const selectedId = selectedVfxMarkIdRef.current;
    if (selectedId === null) return;
    bodyTrackersRef.current.delete(selectedId);
    previousBodyTargetsRef.current.delete(selectedId);
    smoothedBodyTargetsRef.current.delete(selectedId);
    lastValidBodyTargetsRef.current.delete(selectedId);
    setVfxMarks((previous) => previous.map((candidate) => (
      candidate.id === selectedId
        ? { ...candidate, bodyAnchor: undefined, bodyOffsetX: 0, bodyOffsetY: 0 }
        : candidate
    )));
    setBodyLockStatus('Cuerpo liberado.');
    renderDirtyRef.current = true;
  }, []);

  const updateSelectedMarkProps = useCallback((patch: Partial<VfxMark>) => {
    const selectedId = selectedVfxMarkIdRef.current;
    if (selectedId === null) return;
    setVfxMarks((previous) => previous.map((candidate) => (
      candidate.id === selectedId ? { ...candidate, ...patch } : candidate
    )));
    renderDirtyRef.current = true;
  }, []);

  const snapSelectedMarkToBodyZone = useCallback(async (zone: BodyZoneId) => {
    const selectedId = selectedVfxMarkIdRef.current;
    const mark = marksRef.current.find((candidate) => candidate.id === selectedId);
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!mark || !video || !canvas || !video.src) return;
    setBodyLockBusy(true);
    setBodyLockStatus('Anclando a zona corporal…');
    try {
      let pixelPoses = bodyPoseLandmarksRef.current;
      if (pixelPoses.length === 0 || Math.abs((lastPoseInferenceTimeRef.current ?? Number.NaN) - video.currentTime) > 0.08) {
        const landmarker = await ensurePoseLandmarker();
        const poseTs = Math.max(Math.floor(performance.now()), nextPoseTimestampMsRef.current + 1);
        nextPoseTimestampMsRef.current = poseTs;
        const poseResult = landmarker.detectForVideo(video, poseTs);
        const normalizedPoses: ArmPosePoint[][] = poseResult.landmarks.map((body) => body.map((pt) => {
          const mapped = mapPointToCoverFrame({ x: pt.x, y: pt.y, z: pt.z }, video.videoWidth, video.videoHeight, canvas.width, canvas.height);
          return { ...mapped, visibility: pt.visibility };
        }));
        pixelPoses = normalizedPoses.map((body) => body.map((pt) => ({
          x: pt.x * canvas.width,
          y: pt.y * canvas.height,
          z: pt.z,
          visibility: pt.visibility,
        })));
        poseLandmarksRef.current = normalizedPoses;
        bodyPoseLandmarksRef.current = pixelPoses;
        lastPoseInferenceTimeRef.current = video.currentTime;
      }
      const anchor = createBodyAnchorForZone(pixelPoses, zone, mark.x, mark.y, canvas.width, canvas.height);
      if (!anchor) {
        setBodyLockStatus('No se detectó esa zona en este fotograma. Prueba en un cuadro donde se vea el cuerpo.');
        setShowBodySkeletonOverlay(true);
        renderDirtyRef.current = true;
        return;
      }
      bodyTrackersRef.current.set(mark.id, { centerX: anchor.poseCenterX, centerY: anchor.poseCenterY });
      smoothedBodyTargetsRef.current.delete(mark.id);
      lastValidBodyTargetsRef.current.delete(mark.id);
      previousBodyTargetsRef.current.delete(mark.id);
      setVfxMarks((previous) => previous.map((candidate) => (
        candidate.id === mark.id
          ? {
              ...candidate,
              bodyAnchor: anchor,
              bodyOffsetX: 0,
              bodyOffsetY: 0,
              mochaTrack: undefined,
              motionTrack: false,
              keyframeMode: false,
              keyframePath: undefined,
              keyframes: candidate.keyframes?.slice(0, 1),
            }
          : candidate
      )));
      setBodyLockStatus(`Anclado a ${BODY_SEGMENT_LABELS_ES[anchor.segment]} (IA 33 pts).`);
      renderDirtyRef.current = true;
    } catch (error) {
      setBodyLockStatus(error instanceof Error ? `Error zona corporal: ${error.message}` : 'No se pudo anclar la zona.');
    } finally {
      setBodyLockBusy(false);
    }
  }, [ensurePoseLandmarker]);

  const mirrorSelectedMarkToOppositeSide = useCallback(() => {
    const selectedId = selectedVfxMarkIdRef.current;
    const mark = marksRef.current.find((candidate) => candidate.id === selectedId);
    if (!mark || !mark.bodyAnchor) {
      setBodyLockStatus('Primero pega el efecto al cuerpo para poder espejarlo al lado opuesto.');
      return;
    }
    const mirroredAnchor = mirrorBodyAnchor(mark.bodyAnchor, bodyPoseLandmarksRef.current);
    const nextId = ++vfxIdCounter.current;
    const clone: VfxMark = {
      ...mark,
      id: nextId,
      bodyAnchor: mirroredAnchor,
      bodyOffsetX: -(mark.bodyOffsetX ?? 0),
      bodyOffsetY: mark.bodyOffsetY ?? 0,
      flipX: !mark.flipX,
      mochaTrack: undefined,
      surfaceTrack: undefined,
      keyframeMode: false,
      keyframePath: undefined,
      keyframes: undefined,
    };
    bodyTrackersRef.current.set(nextId, { centerX: mirroredAnchor.poseCenterX, centerY: mirroredAnchor.poseCenterY });
    setVfxMarks((previous) => [...previous, clone]);
    setSelectedVfxMarkId(nextId);
    setBodyLockStatus(`Espejado y duplicado a ${BODY_SEGMENT_LABELS_ES[mirroredAnchor.segment]}.`);
    renderDirtyRef.current = true;
  }, []);

  const snapSelectedMarkTiming = useCallback((edge: 'start' | 'end') => {
    const selectedId = selectedVfxMarkIdRef.current;
    const playhead = videoRef.current?.currentTime ?? 0;
    if (selectedId === null) return;
    setVfxMarks((previous) => previous.map((mark) => {
      if (mark.id !== selectedId) return mark;
      const clipEnd = Math.max(0.2, duration || 10);
      const currentDur = mark.vfx === 'title' && mark.title
        ? mark.title.duration
        : getVfxMarkDuration(mark);
      if (edge === 'start') {
        const nextTime = Math.max(0, Math.min(clipEnd - 0.2, playhead));
        const maxDur = Math.max(0.2, clipEnd - nextTime);
        const nextDur = Math.min(maxDur, currentDur);
        return mark.vfx === 'title' && mark.title
          ? { ...mark, time: nextTime, title: { ...mark.title, duration: nextDur } }
          : { ...mark, time: nextTime, duration: nextDur };
      }
      const nextDur = Math.max(0.2, Math.min(clipEnd - mark.time, playhead - mark.time));
      return mark.vfx === 'title' && mark.title
        ? { ...mark, title: { ...mark.title, duration: nextDur } }
        : { ...mark, duration: nextDur };
    }));
    setBodyLockStatus(edge === 'start' ? 'Inicio ajustado al cabezal.' : 'Final ajustado al cabezal.');
    renderDirtyRef.current = true;
  }, [duration]);

  const cancelBodyTrackBake = useCallback(() => {
    bodyBakeAbortRef.current?.abort();
  }, []);

  const bakeSelectedBodyTrackToKeyframes = useCallback(async () => {
    if (bodyBakeBusy) {
      bodyBakeAbortRef.current?.abort();
      return;
    }
    const selectedId = selectedVfxMarkIdRef.current;
    const mark = marksRef.current.find((candidate) => candidate.id === selectedId);
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!mark || !mark.bodyAnchor || !video || !canvas || !video.src) {
      setBodyLockStatus('Primero pega el efecto al cuerpo para hornear keyframes.');
      return;
    }
    const controller = new AbortController();
    bodyBakeAbortRef.current = controller;
    const wasPlaying = !video.paused && !video.ended;
    const originalTime = video.currentTime;
    video.pause();
    setIsPlaying(false);
    setBodyBakeBusy(true);
    setBodyLockStatus('Horneando seguimiento corporal a keyframes… 0%');
    try {
      const landmarker = await ensurePoseLandmarker();
      const clipEnd = Math.max(mark.time + 0.2, video.duration || duration || mark.time + 2);
      const dur = Math.min(
        clipEnd - mark.time,
        getVfxMarkDuration(mark),
      );
      const startTime = Math.max(0, mark.time);
      const endTime = Math.max(startTime + 0.1, Math.min(clipEnd - 0.02, startTime + dur));
      const step = 1 / 15;
      const samples: VfxKeyframe[] = [];
      let trackerCenter = { x: mark.bodyAnchor.poseCenterX, y: mark.bodyAnchor.poseCenterY };
      let lastTarget: BodyVfxTarget | null = null;
      const smoothing = Math.max(0, Math.min(0.92, mark.bodySmoothing ?? 0));
      const followRotation = mark.followRotation !== false;
      const followScale = mark.followScale !== false;
      const offsetX = mark.bodyOffsetX ?? 0;
      const offsetY = mark.bodyOffsetY ?? 0;
      const baseScale = mark.scale ?? 1;
      const baseRotation = mark.rotation ?? 0;
      const totalSteps = Math.max(1, Math.ceil((endTime - startTime) / step));
      let idx = 0;
      for (let t = startTime; t <= endTime + 0.001; t += step) {
        if (controller.signal.aborted) break;
        const clampedT = Math.min(endTime, t);
        await seekVideoTo(video, clampedT);
        const poseTs = Math.max(Math.floor(performance.now()), nextPoseTimestampMsRef.current + 1);
        nextPoseTimestampMsRef.current = poseTs;
        const poseResult = landmarker.detectForVideo(video, poseTs);
        const pixelPoses: PoseLandmarkPoint[][] = poseResult.landmarks.map((body) => body.map((pt) => {
          const mapped = mapPointToCoverFrame({ x: pt.x, y: pt.y, z: pt.z }, video.videoWidth, video.videoHeight, canvas.width, canvas.height);
          return { x: mapped.x * canvas.width, y: mapped.y * canvas.height, z: pt.z, visibility: pt.visibility };
        }));
        let resolved: BodyVfxTarget | null = null;
        const matched = findTrackedBodyPose(pixelPoses, trackerCenter.x, trackerCenter.y, canvas.width, canvas.height);
        if (matched) {
          trackerCenter = { x: matched.centerX, y: matched.centerY };
          resolved = resolveBodyVfxAnchor(matched.landmarks, mark.bodyAnchor);
        }
        if (resolved) {
          if (lastTarget && smoothing > 0.01) {
            const alpha = 1 - smoothing;
            const rotDelta = Math.atan2(
              Math.sin(resolved.rotation - lastTarget.rotation),
              Math.cos(resolved.rotation - lastTarget.rotation),
            );
            resolved = {
              ...resolved,
              x: lastTarget.x + (resolved.x - lastTarget.x) * alpha,
              y: lastTarget.y + (resolved.y - lastTarget.y) * alpha,
              rotation: lastTarget.rotation + rotDelta * alpha,
              scale: lastTarget.scale + (resolved.scale - lastTarget.scale) * alpha,
              affine: resolved.affine && lastTarget.affine
                ? [
                    lastTarget.affine[0] + (resolved.affine[0] - lastTarget.affine[0]) * alpha,
                    lastTarget.affine[1] + (resolved.affine[1] - lastTarget.affine[1]) * alpha,
                    lastTarget.affine[2] + (resolved.affine[2] - lastTarget.affine[2]) * alpha,
                    lastTarget.affine[3] + (resolved.affine[3] - lastTarget.affine[3]) * alpha,
                  ]
                : resolved.affine,
            };
          }
          lastTarget = resolved;
        } else {
          resolved = lastTarget;
        }
        if (resolved) {
          samples.push({
            time: clampedT,
            x: resolved.x + offsetX,
            y: resolved.y + offsetY,
            scale: Math.max(0.2, Math.min(5, baseScale * (followScale ? resolved.scale : 1))),
            rotation: baseRotation + (followRotation ? (resolved.rotation * 180) / Math.PI : 0),
            ...(followRotation && followScale && resolved.affine ? { affine: resolved.affine } : {}),
            confidence: matched ? 0.92 : 0.6,
          });
        }
        idx += 1;
        setBodyLockStatus(`Horneando keyframes corporales… ${Math.min(100, Math.round((idx / totalSteps) * 100))}%`);
      }
      if (controller.signal.aborted) {
        setBodyLockStatus('Horneado cancelado.');
        return;
      }
      if (samples.length < 2) {
        setBodyLockStatus('No hubo suficientes fotogramas con cuerpo visible para hornear.');
        return;
      }
      setVfxMarks((previous) => previous.map((candidate) => (
        candidate.id === mark.id
          ? {
              ...replaceVfxMarkKeyframes(candidate, samples),
              keyframeMode: true,
              motionTrack: false,
            }
          : candidate
      )));
      setBodyLockStatus(`Listo: ${samples.length} keyframes corporales horneados y fijados.`);
      renderDirtyRef.current = true;
    } catch (error) {
      setBodyLockStatus(error instanceof Error ? `Error al hornear: ${error.message}` : 'No se pudo hornear el rastreo.');
    } finally {
      bodyBakeAbortRef.current = null;
      setBodyBakeBusy(false);
      try { await seekVideoTo(video, originalTime); } catch { /* keep preview safe */ }
      setCurrentTime(originalTime);
      if (wasPlaying) video.play().catch(() => {});
      renderDirtyRef.current = true;
    }
  }, [bodyBakeBusy, duration, ensurePoseLandmarker]);

  const canvasPoint = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const canvas = canvasRef.current;
    const preview = previewCanvasRef.current;
    if (!canvas || !preview) return null;
    const rect = preview.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    if (Math.abs(viewerRotation) > 0.001) {
      const baseWidth = previewDisplaySize?.width ?? canvas.width;
      const baseHeight = previewDisplaySize?.height ?? canvas.height;
      const dx = clientX - (rect.left + rect.width / 2);
      const dy = clientY - (rect.top + rect.height / 2);
      const radians = viewerRotation * Math.PI / 180;
      const cosine = Math.cos(radians);
      const sine = Math.sin(radians);
      const zoom = Math.max(0.01, viewerZoomRef.current);
      const unrotatedX = (dx * cosine + dy * sine) / zoom + baseWidth / 2;
      const unrotatedY = (-dx * sine + dy * cosine) / zoom + baseHeight / 2;
      return {
        x: Math.max(0, Math.min(canvas.width, unrotatedX / baseWidth * canvas.width)),
        y: Math.max(0, Math.min(canvas.height, unrotatedY / baseHeight * canvas.height)),
      };
    }
    return {
      x: Math.max(0, Math.min(canvas.width, ((clientX - rect.left) / rect.width) * canvas.width)),
      y: Math.max(0, Math.min(canvas.height, ((clientY - rect.top) / rect.height) * canvas.height)),
    };
  };

  const canvasPointWithoutCamera = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const displayed = canvasPoint(clientX, clientY);
    if (!displayed) return null;
    const source = new DOMPoint(displayed.x, displayed.y).matrixTransform(renderTransformRef.current.inverse());
    const canvas = canvasRef.current;
    return canvas ? {
      x: Math.max(0, Math.min(canvas.width, source.x)),
      y: Math.max(0, Math.min(canvas.height, source.y)),
    } : null;
  };

  const armSelectedMarkKeyframePath = () => {
    const selectedId = selectedVfxMarkIdRef.current;
    const currentPending = pendingKeyframePathRef.current;
    if (currentPending && currentPending.markId === selectedId) {
      pendingKeyframePathRef.current = null;
      setPendingKeyframePathMarkId(null);
      return;
    }
    const mark = marksRef.current.find((candidate) => candidate.id === selectedId);
    if (!mark) return;
    const video = videoRef.current;
    video?.pause();
    playbackActiveRef.current = false;
    playbackFrameTimestampRef.current = null;
    setIsPlaying(false);
    const requestedTime = Math.max(mark.time, video?.currentTime ?? mark.time);
    const startTime = Number.isFinite(duration)
      ? Math.min(requestedTime, Math.max(mark.time, duration - 0.2))
      : requestedTime;
    if (video && Math.abs(video.currentTime - startTime) > 0.001) {
      video.currentTime = startTime;
      setCurrentTime(startTime);
    }
    const start = getVfxMarkTransformAtTime(mark, startTime);
    pendingKeyframePathRef.current = { markId: mark.id, startX: start.x, startY: start.y, startTime };
    setPendingKeyframePathMarkId(mark.id);
    setActiveVfx(null);
    setTitlePlacementArmed(false);
    titlePlacementArmedRef.current = false;
    pendingTitleRef.current = null;
    setChromaEyedropperActive(false);
    objectRemovalDraftRef.current = null;
    setObjectRemovalDraft(null);
  };

  const applyPendingKeyframePathDestination = (clientX: number, clientY: number): boolean => {
    const pending = pendingKeyframePathRef.current;
    if (!pending) return false;
    if (isAutoEditing || isExporting) return true;
    const destination = canvasPointWithoutCamera(clientX, clientY);
    const mark = marksRef.current.find((candidate) => candidate.id === pending.markId);
    if (!destination || !mark) {
      if (!mark) {
        pendingKeyframePathRef.current = null;
        setPendingKeyframePathMarkId(null);
      }
      return true;
    }
    const available = Number.isFinite(duration) ? Math.max(0, duration - pending.startTime) : 1.5;
    const pathDuration = Math.max(0.2, Math.min(1.5, available || 1.5));
    const startingTransform = getVfxMarkTransformAtTime(mark, pending.startTime);
    const startKeyframe: VfxKeyframe = {
      time: pending.startTime,
      x: pending.startX,
      y: pending.startY,
      scale: startingTransform.scale,
      rotation: startingTransform.rotation,
      affine: startingTransform.affine,
    };
    const endKeyframe: VfxKeyframe = {
      time: pending.startTime + pathDuration,
      x: destination.x,
      y: destination.y,
      scale: startingTransform.scale,
      rotation: startingTransform.rotation,
      affine: startingTransform.affine,
    };
    const maxDuration = Math.max(0.2, duration - mark.time);
    const currentDuration = getVfxMarkDuration(mark);
    const neededDuration = Math.max(0.2, pending.startTime + pathDuration - mark.time);
    const nextDuration = Math.min(maxDuration, Math.max(currentDuration, neededDuration));
    setVfxMarks((previous) => previous.map((candidate) => {
      if (candidate.id !== mark.id) return candidate;
      const withStart = upsertVfxMarkKeyframe(candidate, startKeyframe);
      const withEnd = upsertVfxMarkKeyframe(withStart, endKeyframe);
      return {
        ...withEnd,
        motionTrack: false,
        surfaceTrack: undefined,
        bodyAnchor: undefined,
        faceAnchor: undefined,
        ...(candidate.vfx === 'title' && candidate.title
          ? { title: { ...candidate.title, duration: nextDuration } }
          : { duration: nextDuration }),
      };
    }));
    motionTrackersRef.current.delete(mark.id);
    trackedPositionsRef.current.delete(mark.id);
    faceTrackersRef.current.delete(mark.id);
    bodyTrackersRef.current.delete(mark.id);
    previousBodyTargetsRef.current.delete(mark.id);
    smoothedBodyTargetsRef.current.delete(mark.id);
    lastValidBodyTargetsRef.current.delete(mark.id);
    latestFaceTargetsRef.current.delete(mark.id);
    opticalSurfaceAnchorsRef.current.delete(mark.id);
    opticalSurfaceTrackersRef.current.delete(mark.id);
    surfaceTargetsRef.current.delete(mark.id);
    latestTrackingFrameRef.current = null;
    setSelectedVfxMarkId(mark.id);
    pendingKeyframePathRef.current = null;
    setPendingKeyframePathMarkId(null);
    return true;
  };

  const cancelAutoTrack = () => autoTrackAbortControllerRef.current?.abort();

  const runAutoVfx = async () => {
    if (autoTrackBusyRef.current || isAutoEditing || isExporting) return;
    const selectedId = selectedVfxMarkIdRef.current;
    const mark = marksRef.current.find((candidate) => candidate.id === selectedId);
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!mark || !video || !canvas || mark.vfx === 'title' || mark.vfx === 'objectRemoval' || !video.src || video.duration <= 0) return;

    const markDuration = getVfxMarkDuration(mark);
    const startTime = Math.max(0, Math.min(mark.time, video.duration));
    const endTime = Math.max(startTime, Math.min(video.duration, mark.time + markDuration));
    if (endTime - startTime < 0.04) return;

    const originalTime = video.currentTime;
    const wasPlaying = playbackActiveRef.current;
    const priorDirection = playbackDirectionRef.current;
    const priorShuttle = playbackShuttleMultiplierRef.current;
    const controller = new AbortController();
    autoTrackAbortControllerRef.current = controller;
    setAutoVfxError(null);
    setAutoVfxMessage('');
    setAutoVfxStage('models');
    pendingKeyframePathRef.current = null;
    setPendingKeyframePathMarkId(null);
    autoTrackBusyRef.current = true;
    setAutoTrackBusy(true);
    setAutoTrackProgress(0);
    video.pause();
    audioElementRef.current?.pause();
    playbackActiveRef.current = false;
    playbackFrameTimestampRef.current = null;
    setIsPlaying(false);

    const scratch = document.createElement('canvas');
    scratch.width = canvas.width;
    scratch.height = canvas.height;
    const scratchContext = scratch.getContext('2d', { willReadFrequently: true });
    let mapScale = 1;
    let mapOffsetX = 0;
    let mapOffsetY = 0;
    const captureFrame = () => {
      if (!scratchContext) throw new Error('Could not prepare the tracking canvas.');
      const sampleTime = video.currentTime;
      const camera = computeCameraTransform(overlayRef.current, sampleTime, shakeRef.current);
      const vfxCamera = getVfxCamera(marksRef.current, sampleTime);
      mapScale = camera.scale * vfxCamera.zoom;
      mapOffsetX = camera.offsetX + vfxCamera.shakeX;
      mapOffsetY = camera.offsetY + vfxCamera.shakeY;
      const transform = new DOMMatrix()
        .translate(canvas.width / 2 + mapOffsetX, canvas.height / 2 + mapOffsetY)
        .scale(mapScale, mapScale)
        .translate(-canvas.width / 2, -canvas.height / 2);
      scratchContext.setTransform(1, 0, 0, 1, 0, 0);
      scratchContext.clearRect(0, 0, scratch.width, scratch.height);
      scratchContext.setTransform(transform);
      drawVideoCoverFrame(scratchContext, video, scratch.width, scratch.height);
      scratchContext.setTransform(1, 0, 0, 1, 0, 0);
      return scratchContext.getImageData(0, 0, scratch.width, scratch.height);
    };
    const mapLandmark = (point: { x: number; y: number; visibility?: number }) => {
      const covered = mapPointToCoverFrame(point, video.videoWidth, video.videoHeight, canvas.width, canvas.height);
      const x = covered.x * canvas.width;
      const y = covered.y * canvas.height;
      return {
        x: (x - canvas.width / 2) * mapScale + canvas.width / 2 + mapOffsetX,
        y: (y - canvas.height / 2) * mapScale + canvas.height / 2 + mapOffsetY,
      };
    };
    let lastSegmenterTimestamp = 0;
    const captureOcclusionMask = async (keyframe: VfxKeyframe, signal?: AbortSignal): Promise<NonNullable<VfxKeyframe['occlusionMask']>> => {
      const segmenter = imageSegmenterRef.current;
      if (!segmenter) throw new Error('El modelo local de oclusión no está inicializado.');
      const mesh = keyframe.mesh;
      if (!mesh || mesh.points.length !== 16) throw new Error('La malla 4x4 de este keyframe no es válida.');
      return new Promise((resolve, reject) => {
        let settled = false;
        const timeout = window.setTimeout(() => finish(undefined, new Error('El modelo de oclusión no respondió en 5 segundos.')), 5000);
        const onAbort = () => finish(undefined, new DOMException('AUTO VFX cancelado.', 'AbortError'));
        const finish = (mask?: NonNullable<VfxKeyframe['occlusionMask']>, error?: Error | DOMException) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timeout);
          signal?.removeEventListener('abort', onAbort);
          if (error) reject(error);
          else if (mask) resolve(mask);
          else reject(new Error('El modelo local no devolvió una máscara de confianza.'));
        };
        if (signal?.aborted) {
          onAbort();
          return;
        }
        signal?.addEventListener('abort', onAbort, { once: true });
        try {
          lastSegmenterTimestamp = Math.max(Math.floor(performance.now()), lastSegmenterTimestamp + 1, nextSegmenterTimestampMsRef.current + 1);
          nextSegmenterTimestampMsRef.current = lastSegmenterTimestamp;
          segmenter.segmentForVideo(video, lastSegmenterTimestamp, (result) => {
            try {
              const confidenceMasks = result.confidenceMasks;
              const confidenceIndex = subjectMaskLabelIndexRef.current >= 0
                ? subjectMaskLabelIndexRef.current
                : confidenceMasks && confidenceMasks.length > 1 ? 1 : 0;
              const selectedMask = confidenceMasks?.[confidenceIndex];
              const maskWidth = selectedMask?.width ?? result.categoryMask?.width ?? 0;
              const maskHeight = selectedMask?.height ?? result.categoryMask?.height ?? 0;
              if (maskWidth <= 0 || maskHeight <= 0) throw new Error('El modelo local no devolvió una máscara de confianza.');
              const maskValues = selectedMask
                ? selectedMask.getAsFloat32Array()
                : Float32Array.from(result.categoryMask!.getAsUint8Array(), (value) => value === 0 ? 0 : 1);
              const sourceAspect = video.videoWidth / Math.max(1, video.videoHeight);
              const targetAspect = canvas.width / Math.max(1, canvas.height);
              const visibleWidth = sourceAspect > targetAspect ? targetAspect / sourceAspect : 1;
              const visibleHeight = sourceAspect < targetAspect ? sourceAspect / targetAspect : 1;
              const toMaskPoint = (screenX: number, screenY: number) => {
                const stableX = (screenX - canvas.width / 2 - mapOffsetX) / Math.max(0.01, mapScale) + canvas.width / 2;
                const stableY = (screenY - canvas.height / 2 - mapOffsetY) / Math.max(0.01, mapScale) + canvas.height / 2;
                let normalizedX = stableX / canvas.width;
                let normalizedY = stableY / canvas.height;
                if (sourceAspect > targetAspect) normalizedX = normalizedX * visibleWidth + (1 - visibleWidth) / 2;
                if (sourceAspect < targetAspect) normalizedY = normalizedY * visibleHeight + (1 - visibleHeight) / 2;
                return {
                  x: Math.max(0, Math.min(maskWidth - 1, Math.round(normalizedX * maskWidth))),
                  y: Math.max(0, Math.min(maskHeight - 1, Math.round(normalizedY * maskHeight))),
                };
              };
              const meshPointAt = (u: number, v: number): [number, number] => {
                const gridX = u * 3;
                const gridY = v * 3;
                const column = Math.min(2, Math.floor(gridX));
                const row = Math.min(2, Math.floor(gridY));
                const tx = gridX - column;
                const ty = gridY - row;
                const pointAt = (x: number, y: number) => mesh.points[y * 4 + x] ?? [keyframe.x, keyframe.y];
                const topLeft = pointAt(column, row);
                const topRight = pointAt(column + 1, row);
                const bottomLeft = pointAt(column, row + 1);
                const bottomRight = pointAt(column + 1, row + 1);
                const topX = topLeft[0] + (topRight[0] - topLeft[0]) * tx;
                const topY = topLeft[1] + (topRight[1] - topLeft[1]) * tx;
                const bottomX = bottomLeft[0] + (bottomRight[0] - bottomLeft[0]) * tx;
                const bottomY = bottomLeft[1] + (bottomRight[1] - bottomLeft[1]) * tx;
                return [topX + (bottomX - topX) * ty, topY + (bottomY - topY) * ty];
              };
              const data: number[] = [];
              for (let row = 0; row < 16; row += 1) {
                for (let column = 0; column < 16; column += 1) {
                  const [screenX, screenY] = meshPointAt((column + 0.5) / 16, (row + 0.5) / 16);
                  const point = toMaskPoint(screenX, screenY);
                  const confidence = maskValues[point.y * maskWidth + point.x] ?? 0;
                  data.push(Math.round(Math.max(0, Math.min(1, confidence)) * 255));
                }
              }
              finish({ width: 16, height: 16, data });
            } catch (error) {
              finish(undefined, error instanceof Error ? error : new Error('No se pudo procesar la máscara de oclusión.'));
            } finally {
              result.close();
            }
          });
        } catch (error) {
          finish(undefined, error instanceof Error ? error : new Error('No se pudo ejecutar el modelo de oclusión.'));
        }
      });
    };

    let completed = false;
    try {
      let removeAbortListener = () => {};
      const cancelled = new Promise<never>((_resolve, reject) => {
        const rejectAsCancelled = () => reject(new DOMException('Tracking cancelled.', 'AbortError'));
        if (controller.signal.aborted) {
          rejectAsCancelled();
          return;
        }
        controller.signal.addEventListener('abort', rejectAsCancelled, { once: true });
        removeAbortListener = () => controller.signal.removeEventListener('abort', rejectAsCancelled);
      });
      const faceModelNeeded = isFaceVfx(mark.vfx);
      const [poseResult, segmenterResult, faceResult] = await Promise.race([
        Promise.allSettled([
          ensurePoseLandmarker(),
          ensureImageSegmenter(),
          faceModelNeeded ? ensureFaceLandmarker() : Promise.resolve(null),
        ]),
        cancelled,
      ]).finally(removeAbortListener);
      if (controller.signal.aborted) throw new DOMException('Tracking cancelled.', 'AbortError');
      if (poseResult.status === 'rejected') {
        throw new AutoVfxPipelineError('model', 'No se pudo inicializar el detector corporal local: ' + (poseResult.reason instanceof Error ? poseResult.reason.message : 'error desconocido') + '.', startTime, endTime, 'Comprueba los modelos offline de PoseLandmarker y vuelve a intentarlo.');
      }
      if (segmenterResult.status === 'rejected') {
        throw new AutoVfxPipelineError('model', 'No se pudo inicializar el modelo local de oclusión IA: ' + (segmenterResult.reason instanceof Error ? segmenterResult.reason.message : 'error desconocido') + '.', startTime, endTime, 'Comprueba el modelo selfie_segmenter.tflite y vuelve a intentarlo.');
      }
      if (faceResult.status === 'rejected') {
        throw new AutoVfxPipelineError('model', 'No se pudo inicializar FaceLandmarker para este efecto: ' + (faceResult.reason instanceof Error ? faceResult.reason.message : 'error desconocido') + '.', startTime, endTime, 'Comprueba face_landmarker.task o coloca el efecto en una zona corporal visible.');
      }
      const poseLandmarker = poseResult.value;
      const faceLandmarker = faceResult.value;
      setAutoVfxStage('tracking');
      const trackedKeyframes = await generateSmartMotionTrack({
        video,
        mark,
        startTime,
        endTime,
        captureFrame,
        mapLandmark,
        poseLandmarker,
        faceLandmarker,
        signal: controller.signal,
        sampleInterval: 2 / 30,
        onProgress: (progress) => {
          setAutoTrackProgress(Math.round(progress * 0.7));
          setCurrentTime(video.currentTime);
        },
      });
      setAutoVfxStage('occlusion');
      const keyframes = await bakeOcclusionMasks({
        video,
        keyframes: trackedKeyframes,
        captureFrame,
        captureOcclusionMask,
        signal: controller.signal,
        onProgress: (progress) => {
          setAutoTrackProgress(70 + Math.round(progress * 0.25));
          setCurrentTime(video.currentTime);
        },
      });
      setAutoVfxStage('baking');
      const verified = keyframes.length > 1
        && keyframes.every((frame, index) => Number.isFinite(frame.time)
          && Number.isFinite(frame.x)
          && Number.isFinite(frame.y)
          && (index === 0 || frame.time > (keyframes[index - 1]?.time ?? Number.NEGATIVE_INFINITY))
          && frame.confidence !== undefined
          && frame.mesh?.points.length === 16
          && !!frame.occlusionMask
          && frame.occlusionMask.data.length === frame.occlusionMask.width * frame.occlusionMask.height);
      if (!verified) {
        throw new AutoVfxPipelineError('tracking', 'La secuencia generó keyframes o datos de oclusión incompletos.', startTime, endTime, 'Añade keyframes manuales y vuelve a ejecutar AUTO VFX.');
      }
      setVfxMarks((previous) => previous.map((candidate) => candidate.id === mark.id
        ? { ...replaceVfxMarkKeyframes(candidate, keyframes), motionTrack: false, surfaceTrack: undefined, bodyAnchor: undefined, faceAnchor: undefined }
        : candidate));
      motionTrackersRef.current.delete(mark.id);
      trackedPositionsRef.current.delete(mark.id);
      faceTrackersRef.current.delete(mark.id);
      bodyTrackersRef.current.delete(mark.id);
      previousBodyTargetsRef.current.delete(mark.id);
      smoothedBodyTargetsRef.current.delete(mark.id);
      lastValidBodyTargetsRef.current.delete(mark.id);
      latestFaceTargetsRef.current.delete(mark.id);
      opticalSurfaceAnchorsRef.current.delete(mark.id);
      opticalSurfaceTrackersRef.current.delete(mark.id);
      surfaceTargetsRef.current.delete(mark.id);
      latestTrackingFrameRef.current = null;
      renderDirtyRef.current = true;
      completed = true;
      setAutoTrackProgress(100);
      setAutoVfxMessage('AUTO VFX listo: ' + keyframes.length + ' keyframes verificados, malla 4x4 y máscaras de oclusión horneadas.');
      setAutoVfxStage('complete');
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        const diagnostic = error instanceof AutoVfxPipelineError
          ? error
          : new AutoVfxPipelineError(
              autoVfxStage === 'models' ? 'model' : 'tracking',
              error instanceof Error ? error.message : 'AUTO VFX no pudo analizar el video.',
              startTime,
              endTime,
            );
        setAutoVfxError({
          message: diagnostic.message,
          range: formatTimeRange(diagnostic.startTime, diagnostic.endTime),
          suggestion: diagnostic.suggestion,
          startTime: diagnostic.startTime,
          markId: mark.id,
        });
        setAutoVfxStage('error');
        setAutoVfxMessage('');
      }
    } finally {
      autoTrackAbortControllerRef.current = null;
      if (Math.abs(video.currentTime - originalTime) > 0.001) {
        try { video.currentTime = originalTime; } catch { /* Keep the last valid preview frame. */ }
      }
      setCurrentTime(originalTime);
      if (wasPlaying) startTimelinePlayback(priorDirection, priorShuttle);
      else {
        video.pause();
        setIsPlaying(false);
      }
      autoTrackBusyRef.current = false;
      setAutoTrackBusy(false);
      if (!completed) setAutoTrackProgress(0);
      if (controller.signal.aborted && !completed) {
        setAutoVfxStage('idle');
        setAutoVfxMessage('');
        setAutoVfxError(null);
      }
      renderDirtyRef.current = true;
    }
  };

  const findMarkAtPoint = (x: number, y: number): { mark: VfxMark; mode: 'move' | 'resize' | 'rotate' } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = previewCanvasRef.current?.getBoundingClientRect() ?? canvas.getBoundingClientRect();
    const selected = marksRef.current.find((mark) => mark.id === selectedVfxMarkIdRef.current);
    const playheadTime = videoRef.current?.currentTime ?? 0;
    const toScreenX = (canvasX: number) => (canvasX / canvas.width) * rect.width;
    const toScreenY = (canvasY: number) => (canvasY / canvas.height) * rect.height;
    if (selected) {
      const transform = getVfxMarkTransformAtTime(selected, playheadTime);
      const bodyPosition = isBodyAnchorLive(selected) ? latestBodyTargetsRef.current.get(selected.id) : undefined;
      const surfacePosition = !bodyPosition && !hasVfxMotionKeyframes(selected) && isOpticalSurfaceTrackableVfx(selected.vfx)
        ? surfaceTargetsRef.current.get(selected.id)
        : undefined;
      const activeTarget = bodyPosition ?? surfacePosition;
      const position = bodyPosition
        ? bodyPosition
        : hasVfxMotionKeyframes(selected)
          ? transform
          : surfacePosition ?? (usesMotionTracking(selected) ? trackedPositionsRef.current.get(selected.id) : undefined) ?? transform;
      const positioned = { ...selected, ...transform, x: position.x, y: position.y };
      const selectedFaceTarget = hasVfxMotionKeyframes(selected) ? undefined : latestFaceTargetsRef.current.get(selected.id);
      const geometry = getVfxSelectionGeometry(positioned, canvas.width, canvas.height, selectedFaceTarget, activeTarget);
      const handleRadius = 14;
      const handleContains = (handle: { x: number; y: number }) => {
        const dx = toScreenX(handle.x - x);
        const dy = toScreenY(handle.y - y);
        return dx * dx + dy * dy <= handleRadius * handleRadius;
      };
      if (handleContains(geometry.rotationHandle)) return { mark: selected, mode: 'rotate' };
      if (geometry.corners.some(handleContains)) return { mark: selected, mode: 'resize' };
    }

    for (let i = marksRef.current.length - 1; i >= 0; i -= 1) {
      const mark = marksRef.current[i];
      const transform = getVfxMarkTransformAtTime(mark, playheadTime);
      const bodyPosition = isBodyAnchorLive(mark) ? latestBodyTargetsRef.current.get(mark.id) : undefined;
      const surfacePosition = !bodyPosition && !hasVfxMotionKeyframes(mark) && isOpticalSurfaceTrackableVfx(mark.vfx)
        ? surfaceTargetsRef.current.get(mark.id)
        : undefined;
      const activeTarget = bodyPosition ?? surfacePosition;
      const position = bodyPosition
        ? bodyPosition
        : hasVfxMotionKeyframes(mark)
          ? transform
          : surfacePosition ?? (usesMotionTracking(mark) ? trackedPositionsRef.current.get(mark.id) : undefined) ?? transform;
      const positioned = { ...mark, ...transform, x: position.x, y: position.y };
      const faceTarget = hasVfxMotionKeyframes(mark) ? undefined : latestFaceTargetsRef.current.get(mark.id);
      const geometry = getVfxSelectionGeometry(positioned, canvas.width, canvas.height, faceTarget, activeTarget);
      const insideBounds = isPointInPolygon(x, y, geometry.corners);
      const dx = toScreenX(position.x - x);
      const dy = toScreenY(position.y - y);
      if (insideBounds || dx * dx + dy * dy <= 22 * 22) return { mark, mode: 'move' };
    }
    return null;
  };

  const beginMarkDrag = (event: React.PointerEvent<HTMLCanvasElement>, forcedMode?: DraggingMark['mode']) => {
    if (pendingKeyframePathRef.current || chromaEyedropperActiveRef.current || isAutoEditing || isExporting || event.button !== 0) return;
    const point = canvasPointWithoutCamera(event.clientX, event.clientY);
    if (!point) return;
    const hit = findMarkAtPoint(point.x, point.y);
    if (!hit) return;
    const { mark } = hit;
    const mode = forcedMode ?? hit.mode;

    const currentTime = videoRef.current?.currentTime ?? mark.time;
    const transform = getVfxMarkTransformAtTime(mark, currentTime);
    const bodyPosition = isBodyAnchorLive(mark) ? latestBodyTargetsRef.current.get(mark.id) : undefined;
    const position = bodyPosition
      ? bodyPosition
      : hasVfxMotionKeyframes(mark)
        ? transform
        : surfaceTargetsRef.current.get(mark.id)
          ?? (usesMotionTracking(mark) ? trackedPositionsRef.current.get(mark.id) : undefined)
          ?? transform;
    draggingMarkRef.current = {
      id: mark.id,
      pointerId: event.pointerId,
      mode,
      pointerStartX: point.x,
      pointerStartY: point.y,
      markStartX: position.x,
      markStartY: position.y,
      markStartScale: transform.scale,
      pointerStartDistance: Math.max(1, Math.hypot(point.x - position.x, point.y - position.y)),
      markStartRotation: transform.rotation,
      rotationPointerStartAngle: Math.atan2(point.y - position.y, point.x - position.x),
      faceOffsetStartX: mark.faceOffsetX ?? 0,
      faceOffsetStartY: mark.faceOffsetY ?? 0,
      bodyOffsetStartX: mark.bodyOffsetX ?? 0,
      bodyOffsetStartY: mark.bodyOffsetY ?? 0,
    };
    suppressCanvasClickRef.current = true;
    setSelectedVfxMarkId(mark.id);
    setSelectedStudioEffectId(null);
    setSelectedSegmentId(null);
    setSelectedAudioClipId(null);
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const armTitlePlacement = (title: VfxTitle) => {
    setAutomaticEffectIntegration(true);
    setSelectedSegmentId(null);
    setSelectedAudioClipId(null);
    pendingTitleRef.current = { ...title };
    titlePlacementArmedRef.current = true;
    setTitlePlacementArmed(true);
    setActiveVfx(null);
    setSelectedVfxMarkId(null);
    setSelectedStudioEffectId(null);
  };

  const selectAfterEffectsTool = (tool: AfterEffectsToolId) => {
    setActiveEditorTool(tool);
    pendingPngOverlayRef.current = null;
    pendingRotoToolRef.current = null;
    if (tool !== 'cloneStamp') cloneStampSourceRef.current = null;
    if (tool !== 'hand') setViewerPanMode(false);

    if (tool === 'horizontalType' || tool === 'verticalType') {
      armTitlePlacement({
        preset: 'lowerThird',
        text: 'TEXTO',
        subtitle: '',
        fontStyle: 'clean',
        color: '#ffffff',
        accentColor: '#e879f9',
        animation: 'fade',
        fontSize: 48,
        shadow: true,
        duration: 4.5,
      });
      return;
    }

    if (tool === 'hand' || tool === 'zoom' || tool === 'rotation' || tool === 'orbitCamera' || tool === 'trackXYCamera' || tool === 'trackZCamera' || tool === 'panBehind' || tool === 'selection') {
      titlePlacementArmedRef.current = false;
      pendingTitleRef.current = null;
      setTitlePlacementArmed(false);
      setActiveVfx(null);
      if (tool === 'hand') setViewerPanMode(true);
      return;
    }

    const maskMode = getAfterEffectsMaskMode(tool);
    if (maskMode) {
      setObjectRemovalMode(maskMode === 'brush' ? 'brush' : 'rectangle');
      setActiveVfx('objectRemoval');
      return;
    }

    if (tool === 'rectangle' || tool === 'roundedRectangle' || tool === 'ellipse' || tool === 'polygon' || tool === 'star') {
      pendingPngOverlayRef.current = createShapeOverlay(tool);
      setActiveVfx('pngOverlay');
      return;
    }

    if (tool === 'pen' && selectedVfxMarkIdRef.current !== null) {
      armSelectedMarkKeyframePath();
      setActiveVfx(null);
      return;
    }
    if (tool === 'addVertex' || tool === 'deleteVertex' || tool === 'convertVertex') {
      setActiveVfx(null);
      return;
    }
    if (tool === 'pen') {
      setActiveVfx('objectRemoval');
      return;
    }

    if (tool === 'brush' || tool === 'cloneStamp' || tool === 'eraser') {
      setActiveVfx('paintStroke');
      return;
    }

    if (tool === 'rotoBrush' || tool === 'refineEdge') {
      pendingRotoToolRef.current = tool;
      setActiveVfx('cloneScene');
      return;
    }

    if (tool === 'puppetPositionPin' || tool === 'puppetStarch' || tool === 'puppetOverlap' || tool === 'puppetBendPin') {
      pendingPuppetPinKindRef.current = tool === 'puppetStarch'
        ? 'starch'
        : tool === 'puppetOverlap'
          ? 'overlap'
          : tool === 'puppetBendPin'
            ? 'bend'
            : 'position';
      setActiveVfx('puppetPin');
      return;
    }

    setActiveVfx(null);
  };

  const updateMarkDrag = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = draggingMarkRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const point = canvasPointWithoutCamera(event.clientX, event.clientY);
    if (!point) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (drag.mode === 'rotate') {
      const currentPointerAngle = Math.atan2(point.y - drag.markStartY, point.x - drag.markStartX);
      const angleDelta = Math.atan2(
        Math.sin(currentPointerAngle - drag.rotationPointerStartAngle),
        Math.cos(currentPointerAngle - drag.rotationPointerStartAngle),
      ) * 180 / Math.PI;
      const rotation = (drag.markStartRotation + angleDelta + 360) % 360;
      const keyTime = videoRef.current?.currentTime ?? 0;
      setVfxMarks((previous) => previous.map((mark) => {
        if (mark.id !== drag.id) return mark;
        // Keep body-locked marks alive instead of creating a 2nd keyframe that disables tracking!
        if (isBodyAnchorLive(mark)) return { ...mark, rotation };
        const transform = getVfxMarkTransformAtTime(mark, keyTime);
        return upsertVfxMarkKeyframe(mark, { time: keyTime, x: transform.x, y: transform.y, scale: transform.scale, rotation, affine: transform.affine });
      }));
      return;
    }
    if (drag.mode === 'resize') {
      const scale = Math.max(0.2, Math.min(5, drag.markStartScale * (Math.hypot(point.x - drag.markStartX, point.y - drag.markStartY) / drag.pointerStartDistance)));
      const keyTime = videoRef.current?.currentTime ?? 0;
      setVfxMarks((previous) => previous.map((mark) => {
        if (mark.id !== drag.id) return mark;
        if (isBodyAnchorLive(mark)) return { ...mark, scale };
        const transform = getVfxMarkTransformAtTime(mark, keyTime);
        return upsertVfxMarkKeyframe(mark, { time: keyTime, x: transform.x, y: transform.y, scale, rotation: transform.rotation, affine: transform.affine });
      }));
      return;
    }
    const x = Math.max(0, Math.min(canvas.width, drag.markStartX + point.x - drag.pointerStartX));
    const y = Math.max(0, Math.min(canvas.height, drag.markStartY + point.y - drag.pointerStartY));
    const movingMark = marksRef.current.find((mark) => mark.id === drag.id);
    // Dragging a body-locked effect shifts its persistent bone-relative offset without breaking tracking!
    if (movingMark && isBodyAnchorLive(movingMark)) {
      const nextOffsetX = drag.bodyOffsetStartX + (point.x - drag.pointerStartX);
      const nextOffsetY = drag.bodyOffsetStartY + (point.y - drag.pointerStartY);
      setVfxMarks((previous) => previous.map((mark) => (
        mark.id === drag.id
          ? { ...mark, bodyOffsetX: nextOffsetX, bodyOffsetY: nextOffsetY }
          : mark
      )));
      renderDirtyRef.current = true;
      return;
    }
    if (movingMark) {
      motionTrackersRef.current.delete(drag.id);
      trackedPositionsRef.current.delete(drag.id);
      opticalSurfaceAnchorsRef.current.delete(drag.id);
      opticalSurfaceTrackersRef.current.delete(drag.id);
      surfaceTargetsRef.current.delete(drag.id);
      faceTrackersRef.current.delete(drag.id);
      bodyTrackersRef.current.delete(drag.id);
      previousBodyTargetsRef.current.delete(drag.id);
      smoothedBodyTargetsRef.current.delete(drag.id);
      lastValidBodyTargetsRef.current.delete(drag.id);
      latestFaceTargetsRef.current.delete(drag.id);
    }
    const keyTime = videoRef.current?.currentTime ?? 0;
    setVfxMarks((previous) => previous.map((mark) => {
      if (mark.id !== drag.id) return mark;
      const transform = getVfxMarkTransformAtTime(mark, keyTime);
      const deltaX = x - transform.x;
      const deltaY = y - transform.y;
      const targetOffsetX = mark.telekinesis ? mark.telekinesis.targetX - transform.x : 0;
      const targetOffsetY = mark.telekinesis ? mark.telekinesis.targetY - transform.y : 0;
      const keyedMark = upsertVfxMarkKeyframe(mark, { time: keyTime, x, y, scale: transform.scale, rotation: transform.rotation, affine: transform.affine });
      return {
        ...keyedMark,
        motionTrack: false,
        surfaceTrack: undefined,
        bodyAnchor: undefined,
        faceAnchor: undefined,
        ...(Math.abs(keyTime - mark.time) < 0.04 && (mark.vfx === 'squibHit' || mark.vfx === 'arterialPump' || mark.vfx === 'blood') ? { burstX: x, burstY: y } : {}),
        ...(isFaceVfx(mark.vfx) && !isOpticalSurfaceVfx(mark.vfx)
          ? { faceOffsetX: drag.faceOffsetStartX + x - drag.markStartX, faceOffsetY: drag.faceOffsetStartY + y - drag.markStartY }
          : {}),
        ...(mark.objectRemoval
          ? {
              objectRemoval: {
                ...mark.objectRemoval,
                points: mark.objectRemoval.points.map((selectionPoint) => ({
                  x: selectionPoint.x + deltaX,
                  y: selectionPoint.y + deltaY,
                })),
              },
            }
          : {}),
        ...(mark.telekinesis
          ? {
              telekinesis: {
                ...mark.telekinesis,
                targetX: x + targetOffsetX,
                targetY: y + targetOffsetY,
              },
            }
          : {}),
      };
    }));
  };

  const finishMarkDrag = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = draggingMarkRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    updateMarkDrag(event);
    motionTrackersRef.current.delete(drag.id);
    trackedPositionsRef.current.delete(drag.id);
    opticalSurfaceAnchorsRef.current.delete(drag.id);
    opticalSurfaceTrackersRef.current.delete(drag.id);
    surfaceTargetsRef.current.delete(drag.id);
    faceTrackersRef.current.delete(drag.id);
    bodyTrackersRef.current.delete(drag.id);
    previousBodyTargetsRef.current.delete(drag.id);
    smoothedBodyTargetsRef.current.delete(drag.id);
    lastValidBodyTargetsRef.current.delete(drag.id);
    latestFaceTargetsRef.current.delete(drag.id);
    draggingMarkRef.current = null;
    suppressCanvasClickRef.current = true;
    window.setTimeout(() => {
      suppressCanvasClickRef.current = false;
    }, 50);
    if (autoAdvanceFramesRef.current > 0 && !isExportingRef.current && !playbackActiveRef.current) {
      captureOnionFrame();
      const baseTime = videoRef.current?.currentTime ?? currentTime;
      seek(baseTime + autoAdvanceFramesRef.current / 30);
    }
  };

  const getStudioEffectPosition = (studioId: string, canvas: HTMLCanvasElement) => {
    const [kind, rawId] = studioId.split(':');
    const id = Number(rawId);
    if (!Number.isFinite(id)) return null;
    if (kind === 'auto-weapon') {
      const aw = autoWeaponRef.current;
      if (!aw.enabled) return null;
      const anchor = autoWeaponRuntimeRef.current?.lastRenderedAnchor;
      const x = anchor?.x ?? canvas.width * (0.5 + (aw.offsetX ?? 0));
      const y = anchor?.y ?? canvas.height * (0.5 + (aw.offsetY ?? 0));
      const radius = anchor?.radius ?? Math.max(28, Math.min(canvas.width, canvas.height) * 0.1 * aw.muzzleScale);
      return {
        x,
        y,
        radius,
        hitRadius: Math.max(28, radius * 1.1),
        scale: aw.muzzleScale,
        offsetX: aw.offsetX ?? 0,
        offsetY: aw.offsetY ?? 0,
        rotationDeg: aw.rotationOffsetDeg ?? 0,
        canRotate: true,
        label: 'ARMA / FOGONAZO',
      };
    }
    if (kind === 'body-track') {
      const bt = bodyTrackerSettingsRef.current;
      if (!bt.enabled) return null;
      const anchor = bodyTrackerLastAnchorRef.current;
      const x = anchor?.x ?? canvas.width * (0.5 + bt.offsetX);
      const y = anchor?.y ?? canvas.height * (0.5 + bt.offsetY);
      const radius = anchor?.radius ?? Math.max(32, Math.min(canvas.width, canvas.height) * 0.11 * bt.scale);
      return {
        x,
        y,
        radius,
        hitRadius: Math.max(30, radius * 1.1),
        scale: bt.scale,
        offsetX: bt.offsetX,
        offsetY: bt.offsetY,
        rotationDeg: 0,
        canRotate: false,
        label: 'AUTO-TRACK',
      };
    }
    if (kind === 'fire-pin') {
      const pin = fireHandsRef.current.pins.find((item) => item.id === id);
      if (!pin) return null;
      const cached = fireHandsStateRef.current?.pinTransforms.get(id);
      const live = getFirePinPosition(
        pin,
        faceLandmarksRef.current,
        poseLandmarksRef.current,
        canvas.width,
        canvas.height,
      );
      const visualScale = fireHandsRef.current.flameSize;
      const pos = cached
        ? { x: cached.x, y: cached.y, radius: cached.radius * cached.motionScale * visualScale }
        : { ...live, radius: live.radius * live.motionScale * visualScale };
      return {
        ...pos,
        hitRadius: Math.max(24, pos.radius * 1.8),
        scale: visualScale,
        offsetX: 0,
        offsetY: 0,
        rotationDeg: 0,
        canRotate: false,
        label: 'FUEGO',
      };
    }
    if (kind === 'blood-wound') {
      const wound = bulletBloodRef.current.wounds.find((item) => item.id === id);
      if (!wound) return null;
      const cached = bulletBloodStateRef.current?.positions.get(id);
      const live = getBulletWoundPosition(wound, faceLandmarksRef.current, poseLandmarksRef.current, canvas.width, canvas.height);
      const visualScale = bulletBloodRef.current.scale;
      const pos = cached
        ? { x: cached.x, y: cached.y, radius: cached.radius * visualScale }
        : { ...live, radius: live.radius * visualScale };
      return {
        ...pos,
        hitRadius: Math.max(24, pos.radius * 1.8),
        scale: visualScale,
        offsetX: 0,
        offsetY: 0,
        rotationDeg: 0,
        canRotate: false,
        label: 'HERIDA',
      };
    }
    return null;
  };

  const beginStudioEffectDrag = (event: React.PointerEvent<HTMLCanvasElement>): boolean => {
    if (
      event.button !== 0
      || isAutoEditing
      || isExporting
      || activeVfxRef.current !== null
      || firePinArmedRef.current
      || bulletBloodArmedRef.current
      || titlePlacementArmedRef.current
      || objectRemovalDraftRef.current
      || chromaEyedropperActiveRef.current
    ) return false;
    const canvas = canvasRef.current;
    const point = canvasPointWithoutCamera(event.clientX, event.clientY);
    if (!canvas || !point) return false;

    const handleTol = Math.max(18, canvas.width * 0.022);
    const startDragFor = (studioId: string, position: NonNullable<ReturnType<typeof getStudioEffectPosition>>, mode: DraggingStudioEffect['mode']) => {
      draggingStudioEffectRef.current = {
        id: studioId,
        pointerId: event.pointerId,
        mode,
        offsetX: point.x - position.x,
        offsetY: point.y - position.y,
        startPointerX: point.x,
        startPointerY: point.y,
        startPointerDist: Math.max(12, Math.hypot(point.x - position.x, point.y - position.y)),
        startPointerAngle: Math.atan2(point.y - position.y, point.x - position.x),
        centerX: position.x,
        centerY: position.y,
        startScale: position.scale,
        startOffsetX: position.offsetX,
        startOffsetY: position.offsetY,
        startRotationDeg: position.rotationDeg,
      };
      suppressCanvasClickRef.current = true;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      renderDirtyRef.current = true;
    };

    // 1. Check already-selected studio effect handles first (rotate -> resize -> move)
    const selectedId = selectedStudioEffectIdRef.current;
    if (selectedId) {
      const selectedPos = getStudioEffectPosition(selectedId, canvas);
      if (selectedPos) {
        if (selectedPos.canRotate) {
          const rotStem = Math.max(24, canvas.height * 0.04);
          const rotX = selectedPos.x;
          const rotY = selectedPos.y - selectedPos.hitRadius - rotStem;
          if (Math.hypot(point.x - rotX, point.y - rotY) <= handleTol) {
            startDragFor(selectedId, selectedPos, 'rotate');
            return true;
          }
        }
        const resizeOffset = selectedPos.hitRadius * 0.72;
        const resizeX = selectedPos.x + resizeOffset;
        const resizeY = selectedPos.y + resizeOffset;
        if (Math.hypot(point.x - resizeX, point.y - resizeY) <= handleTol) {
          startDragFor(selectedId, selectedPos, 'resize');
          return true;
        }
        if (Math.hypot(point.x - selectedPos.x, point.y - selectedPos.y) <= selectedPos.hitRadius) {
          startDragFor(selectedId, selectedPos, 'move');
          return true;
        }
      }
    }

    // 2. Direct touch/click selection on ANY active studio effect on the video (only if no VFX mark was directly clicked)
    if (findMarkAtPoint(point.x, point.y)) return false;
    const nowTime = videoRef.current?.currentTime ?? currentTime;
    const candidateIds: string[] = [];
    if (isAutoWeaponActiveAtTime(autoWeaponRef.current, nowTime)) candidateIds.push('auto-weapon:0');
    const btCfg = bodyTrackerSettingsRef.current;
    if (btCfg.enabled && nowTime >= (btCfg.startTime ?? 0) && nowTime <= (btCfg.startTime ?? 0) + (btCfg.duration ?? Number.POSITIVE_INFINITY)) {
      candidateIds.push('body-track:0');
    }
    for (const pin of fireHandsRef.current.pins) candidateIds.push(`fire-pin:${pin.id}`);
    for (const wound of bulletBloodRef.current.wounds) candidateIds.push(`blood-wound:${wound.id}`);

    let bestHit: { id: string; pos: NonNullable<ReturnType<typeof getStudioEffectPosition>>; dist: number } | null = null;
    for (const id of candidateIds) {
      const pos = getStudioEffectPosition(id, canvas);
      if (!pos) continue;
      const d = Math.hypot(point.x - pos.x, point.y - pos.y);
      if (d <= pos.hitRadius && (!bestHit || d < bestHit.dist)) {
        bestHit = { id, pos, dist: d };
      }
    }
    if (bestHit) {
      setSelectedStudioEffectId(bestHit.id);
      setSelectedVfxMarkId(null);
      setSelectedSegmentId(null);
      setSelectedAudioClipId(null);
      startDragFor(bestHit.id, bestHit.pos, 'move');
      return true;
    }
    return false;
  };

  const updateStudioEffectDrag = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = draggingStudioEffectRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const point = canvasPointWithoutCamera(event.clientX, event.clientY);
    const canvas = canvasRef.current;
    if (!point || !canvas) return;
    const [kind, rawId] = drag.id.split(':');
    const id = Number(rawId);

    if (drag.mode === 'resize') {
      const currentDist = Math.hypot(point.x - drag.centerX, point.y - drag.centerY);
      const nextScale = Math.max(0.35, Math.min(3.5, drag.startScale * (currentDist / Math.max(12, drag.startPointerDist))));
      if (kind === 'auto-weapon') {
        setAutoWeapon((previous) => normalizeAutoWeapon({ ...previous, muzzleScale: nextScale }));
      } else if (kind === 'body-track') {
        setBodyTrackerSettings((previous) => ({ ...previous, scale: nextScale }));
      } else if (kind === 'fire-pin') {
        setFireHands((previous) => normalizeFireHands({ ...previous, flameSize: Math.max(0.4, Math.min(3.0, nextScale)) }));
      } else if (kind === 'blood-wound') {
        setBulletBlood((previous) => normalizeBulletBlood({ ...previous, scale: Math.max(0.4, Math.min(3.0, nextScale)) }));
      }
      renderDirtyRef.current = true;
      return;
    }

    if (drag.mode === 'rotate' && kind === 'auto-weapon') {
      const currentAngle = Math.atan2(point.y - drag.centerY, point.x - drag.centerX);
      const deltaDeg = Math.atan2(Math.sin(currentAngle - drag.startPointerAngle), Math.cos(currentAngle - drag.startPointerAngle)) * (180 / Math.PI);
      const rawDeg = drag.startRotationDeg + deltaDeg;
      const wrappedDeg = ((rawDeg + 180) % 360 + 360) % 360 - 180;
      setAutoWeapon((previous) => normalizeAutoWeapon({ ...previous, rotationOffsetDeg: Math.round(wrappedDeg) }));
      renderDirtyRef.current = true;
      return;
    }

    if (kind === 'auto-weapon') {
      const dxNorm = (point.x - drag.startPointerX) / Math.max(1, canvas.width);
      const dyNorm = (point.y - drag.startPointerY) / Math.max(1, canvas.height);
      setAutoWeapon((previous) => normalizeAutoWeapon({
        ...previous,
        offsetX: Math.max(-0.5, Math.min(0.5, drag.startOffsetX + dxNorm)),
        offsetY: Math.max(-0.5, Math.min(0.5, drag.startOffsetY + dyNorm)),
      }));
      renderDirtyRef.current = true;
      return;
    }
    if (kind === 'body-track') {
      const dxNorm = (point.x - drag.startPointerX) / Math.max(1, canvas.width);
      const dyNorm = (point.y - drag.startPointerY) / Math.max(1, canvas.height);
      setBodyTrackerSettings((previous) => ({
        ...previous,
        offsetX: Math.max(-0.45, Math.min(0.45, drag.startOffsetX + dxNorm)),
        offsetY: Math.max(-0.45, Math.min(0.45, drag.startOffsetY + dyNorm)),
      }));
      renderDirtyRef.current = true;
      return;
    }

    const x = Math.max(0, Math.min(canvas.width, point.x - drag.offsetX)) / canvas.width;
    const y = Math.max(0, Math.min(canvas.height, point.y - drag.offsetY)) / canvas.height;
    if (kind === 'fire-pin') {
      setFireHands((previous) => ({
        ...previous,
        pins: previous.pins.map((pin) => pin.id === id
          ? reanchorFirePinAtPoint(pin, x, y, faceLandmarksRef.current, poseLandmarksRef.current, canvas.width, canvas.height)
          : pin),
      }));
      fireHandsStateRef.current?.pinTransforms.delete(id);
    } else if (kind === 'blood-wound') {
      setBulletBlood((previous) => ({
        ...previous,
        wounds: previous.wounds.map((wound) => wound.id === id
          ? reanchorBulletWoundAtPoint(wound, x, y, faceLandmarksRef.current, poseLandmarksRef.current, canvas.width, canvas.height)
          : wound),
      }));
    }
    renderDirtyRef.current = true;
  };

  const finishStudioEffectDrag = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = draggingStudioEffectRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    updateStudioEffectDrag(event);
    draggingStudioEffectRef.current = null;
    suppressCanvasClickRef.current = true;
    window.setTimeout(() => { suppressCanvasClickRef.current = false; }, 50);
  };

  const handleCanvasPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (event.button === 1 || (viewerPanModeRef.current && activeEditorTool !== 'hand' && event.button === 0 && viewerZoomRef.current > 1.01)) {
      event.preventDefault();
      viewerPanDragRef.current = {
        pointerId: event.pointerId,
        startClientX: event.clientX,
        startClientY: event.clientY,
        startPanX: viewerPanRef.current.x,
        startPanY: viewerPanRef.current.y,
      };
      suppressCanvasClickRef.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    if (activeEditorTool === 'hand' || activeEditorTool === 'orbitCamera' || activeEditorTool === 'trackXYCamera' || activeEditorTool === 'trackZCamera') {
      if (event.button !== 0) return;
      previewToolGestureRef.current = {
        pointerId: event.pointerId,
        tool: activeEditorTool,
        clientX: event.clientX,
        clientY: event.clientY,
        initialViewport: { x: viewerPanRef.current.x, y: viewerPanRef.current.y, zoom: viewerZoomRef.current, rotation: viewerRotation },
      };
      suppressCanvasClickRef.current = true;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    if (activeEditorTool === 'zoom') {
      if (event.button !== 0) return;
      handleViewerZoomChange(viewerZoomRef.current + (event.altKey ? -0.5 : 0.5));
      suppressCanvasClickRef.current = true;
      event.preventDefault();
      window.setTimeout(() => { suppressCanvasClickRef.current = false; }, 50);
      return;
    }
    if (activeEditorTool === 'rotation') {
      beginMarkDrag(event, 'rotate');
      return;
    }
    if (activeEditorTool === 'panBehind') {
      if (event.button !== 0) return;
      const point = canvasPointWithoutCamera(event.clientX, event.clientY);
      if (!point) return;
      const selected = marksRef.current.find((mark) => mark.id === selectedVfxMarkIdRef.current);
      const hit = selected ? null : findMarkAtPoint(point.x, point.y);
      const mark = selected ?? hit?.mark;
      if (!mark) return;
      panBehindDragRef.current = {
        id: mark.id,
        pointerId: event.pointerId,
        startX: point.x,
        startY: point.y,
        offsetX: mark.anchorOffsetX ?? 0,
        offsetY: mark.anchorOffsetY ?? 0,
      };
      setSelectedVfxMarkId(mark.id);
      setSelectedStudioEffectId(null);
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    if (activeEditorTool === 'brush' || activeEditorTool === 'cloneStamp' || activeEditorTool === 'eraser') {
      const point = canvasPointWithoutCamera(event.clientX, event.clientY);
      if (!point || isAutoEditing || isExporting || event.button !== 0) return;
      if (activeEditorTool === 'cloneStamp' && event.altKey) {
        cloneStampSourceRef.current = point;
        suppressCanvasClickRef.current = true;
        event.preventDefault();
        return;
      }
      const mode: VfxPaintStroke['mode'] = activeEditorTool === 'brush' ? 'brush' : activeEditorTool === 'cloneStamp' ? 'cloneStamp' : 'eraser';
      const source = cloneStampSourceRef.current ?? { x: point.x - 42, y: point.y - 42 };
      paintStrokeDraftRef.current = {
        pointerId: event.pointerId,
        stroke: {
          mode,
          points: [point],
          radius: 9,
          color: '#ef4444',
          ...(mode === 'cloneStamp' ? { sourceOffsetX: point.x - source.x, sourceOffsetY: point.y - source.y } : {}),
        },
      };
      suppressCanvasClickRef.current = true;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    if (activeEditorTool === 'puppetPositionPin' || activeEditorTool === 'puppetStarch' || activeEditorTool === 'puppetOverlap' || activeEditorTool === 'puppetBendPin') {
      const point = canvasPointWithoutCamera(event.clientX, event.clientY);
      const video = videoRef.current;
      if (!point || !video || isAutoEditing || isExporting || event.button !== 0) return;
      const time = video.currentTime;
      const mark: VfxMark = {
        id: ++vfxIdCounter.current,
        vfx: 'puppetPin',
        x: point.x,
        y: point.y,
        time,
        duration: Math.max(0.2, (Number.isFinite(video.duration) ? video.duration : duration) - time),
        keyframes: [{ time, x: point.x, y: point.y, scale: 1, rotation: 0 }],
        puppetPin: { kind: pendingPuppetPinKindRef.current, restX: point.x, restY: point.y },
      };
      setVfxMarks((previous) => [...previous, mark]);
      setSelectedVfxMarkId(mark.id);
      setSelectedStudioEffectId(null);
      setSelectedSegmentId(null);
      setSelectedAudioClipId(null);
      draggingMarkRef.current = {
        id: mark.id,
        pointerId: event.pointerId,
        mode: 'move',
        pointerStartX: point.x,
        pointerStartY: point.y,
        markStartX: point.x,
        markStartY: point.y,
        markStartScale: 1,
        pointerStartDistance: 1,
        markStartRotation: 0,
        rotationPointerStartAngle: 0,
        faceOffsetStartX: 0,
        faceOffsetStartY: 0,
        bodyOffsetStartX: 0,
        bodyOffsetStartY: 0,
      };
      suppressCanvasClickRef.current = true;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    if (mochaDrawModeRef.current) {
      if (event.button === 0) {
        event.preventDefault();
        suppressCanvasClickRef.current = true;
        void handleMochaCanvasCornerClick(event.clientX, event.clientY);
        window.setTimeout(() => {
          suppressCanvasClickRef.current = false;
        }, 120);
      }
      return;
    }
    // Allow dragging any of the 4 Mocha quad corner handles (TL/TR/BR/BL) directly on the preview canvas
    const selId = selectedVfxMarkIdRef.current;
    if (selId !== null && mochaTrackingMarkIdRef.current === null && event.button === 0 && !isExporting) {
      const selMark = marksRef.current.find((m) => m.id === selId);
      if (selMark?.mochaTrack) {
        const pt = canvasPoint(event.clientX, event.clientY);
        const videoTime = videoRef.current?.currentTime ?? selMark.time;
        if (pt) {
          const liveQuad = interpolateMochaQuad(selMark.mochaTrack, videoTime);
          const canvasEl = canvasRef.current;
          const hitRadius = canvasEl ? Math.max(16, canvasEl.width * 0.018) : 20;
          let hitIdx = -1;
          let bestDist = hitRadius;
          liveQuad.forEach((corner, idx) => {
            const d = Math.hypot(pt.x - corner.x, pt.y - corner.y);
            if (d <= bestDist) {
              bestDist = d;
              hitIdx = idx;
            }
          });
          if (hitIdx >= 0) {
            mochaDraggingCornerRef.current = { markId: selId, cornerIndex: hitIdx, pointerId: event.pointerId };
            suppressCanvasClickRef.current = true;
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            return;
          }
        }
      }
    }
    if (beginStudioEffectDrag(event)) return;
    if (activeEditorTool === 'addVertex' || activeEditorTool === 'deleteVertex' || activeEditorTool === 'convertVertex') {
      const point = canvasPointWithoutCamera(event.clientX, event.clientY);
      const mark = marksRef.current.find((candidate) => candidate.id === selectedVfxMarkIdRef.current);
      if (point && mark?.objectRemoval && mark.objectRemoval.mode !== 'brush' && mark.objectRemoval.points.length > 0) {
        const selection = mark.objectRemoval;
        const points = [...selection.points];
        const smoothPoints = [...(selection.smoothPoints ?? [])];
        if (activeEditorTool === 'addVertex' && points.length >= 2) {
          let closestSegment = 0;
          let closestDistance = Number.POSITIVE_INFINITY;
          for (let index = 0; index < points.length; index += 1) {
            const first = points[index]!;
            const second = points[(index + 1) % points.length]!;
            const dx = second.x - first.x;
            const dy = second.y - first.y;
            const denominator = dx * dx + dy * dy || 1;
            const ratio = Math.max(0, Math.min(1, ((point.x - first.x) * dx + (point.y - first.y) * dy) / denominator));
            const distance = Math.hypot(point.x - (first.x + ratio * dx), point.y - (first.y + ratio * dy));
            if (distance < closestDistance) { closestDistance = distance; closestSegment = index; }
          }
          const insertIndex = closestSegment + 1;
          points.splice(insertIndex, 0, point);
          smoothPoints.splice(0, smoothPoints.length, ...smoothPoints.map((index) => index >= insertIndex ? index + 1 : index));
        } else {
          const closestIndex = points.reduce((best, candidate, index) =>
            Math.hypot(point.x - candidate.x, point.y - candidate.y) < Math.hypot(point.x - points[best]!.x, point.y - points[best]!.y) ? index : best, 0);
          if (activeEditorTool === 'deleteVertex' && points.length > 3) {
            points.splice(closestIndex, 1);
            smoothPoints.splice(0, smoothPoints.length, ...smoothPoints.filter((index) => index !== closestIndex).map((index) => index > closestIndex ? index - 1 : index));
          } else if (activeEditorTool === 'convertVertex') {
            const smoothIndex = smoothPoints.indexOf(closestIndex);
            if (smoothIndex >= 0) smoothPoints.splice(smoothIndex, 1);
            else smoothPoints.push(closestIndex);
          }
        }
        setVfxMarks((previous) => previous.map((candidate) => candidate.id === mark.id
          ? { ...candidate, objectRemoval: { ...selection, points, smoothPoints } }
          : candidate));
      } else if (point && mark && activeEditorTool === 'addVertex') {
        const time = videoRef.current?.currentTime ?? mark.time;
        const transform = getVfxMarkTransformAtTime(mark, time);
        setVfxMarks((previous) => previous.map((candidate) => candidate.id === mark.id
          ? upsertVfxMarkKeyframe(candidate, { time, x: point.x, y: point.y, scale: transform.scale, rotation: transform.rotation, affine: transform.affine })
          : candidate));
      } else if (mark && activeEditorTool === 'deleteVertex') {
        const frames = mark.keyframes?.length ? [...mark.keyframes] : normalizeVfxMarkKeyframes(mark).keyframes ?? [];
        if (frames.length > 1) {
          const time = videoRef.current?.currentTime ?? mark.time;
          const removable = frames.map((frame, index) => ({ frame, index }))
            .filter(({ frame }) => frame.time > mark.time + 1 / 120)
            .sort((a, b) => Math.abs(a.frame.time - time) - Math.abs(b.frame.time - time))[0];
          if (removable) {
            frames.splice(removable.index, 1);
            setVfxMarks((previous) => previous.map((candidate) => candidate.id === mark.id
              ? { ...candidate, keyframes: frames, keyframeMode: frames.length > 1 }
              : candidate));
          }
        }
      } else if (mark && activeEditorTool === 'convertVertex' && mark.keyframePath) {
        setVfxMarks((previous) => previous.map((candidate) => candidate.id === mark.id && candidate.keyframePath
          ? { ...candidate, keyframePath: { ...candidate.keyframePath, easing: candidate.keyframePath.easing === 'linear' ? 'easeInOut' : 'linear' } }
          : candidate));
      }
      event.preventDefault();
      suppressCanvasClickRef.current = true;
      window.setTimeout(() => { suppressCanvasClickRef.current = false; }, 50);
      renderDirtyRef.current = true;
      return;
    }
    if (titlePlacementArmedRef.current) {
      if (isAutoEditing || isExporting || event.button !== 0) return;
      const point = canvasPointWithoutCamera(event.clientX, event.clientY);
      const video = videoRef.current;
      const title = pendingTitleRef.current;
      if (!point || !video || !title || !hasVideo) return;
      const availableDuration = Math.max(0.2, (Number.isFinite(video.duration) ? video.duration : duration) - video.currentTime);
      const mark: VfxMark = {
        id: ++vfxIdCounter.current,
        vfx: 'title',
        x: point.x,
        y: point.y,
        time: video.currentTime,
        scale: 1,
        rotation: activeEditorTool === 'verticalType' ? 90 : 0,
        keyframes: [{ time: video.currentTime, x: point.x, y: point.y, scale: 1, rotation: activeEditorTool === 'verticalType' ? 90 : 0 }],
        title: { ...title, duration: Math.max(0.2, Math.min(title.duration, availableDuration)) },
        realisticBlend: automaticEffectIntegrationRef.current,
        motionTrack: false,
      };
      setVfxMarks((previous) => [...previous, mark]);
      setSelectedVfxMarkId(mark.id);
      setSelectedStudioEffectId(null);
      setSelectedSegmentId(null);
      setSelectedAudioClipId(null);
      pendingTitleRef.current = null;
      titlePlacementArmedRef.current = false;
      setTitlePlacementArmed(false);
      setActiveVfx(null);
      draggingMarkRef.current = {
        id: mark.id,
        pointerId: event.pointerId,
        mode: 'move',
        pointerStartX: point.x,
        pointerStartY: point.y,
        markStartX: point.x,
        markStartY: point.y,
        markStartScale: 1,
        pointerStartDistance: 1,
        markStartRotation: 0,
        rotationPointerStartAngle: 0,
        faceOffsetStartX: 0,
        faceOffsetStartY: 0,
        bodyOffsetStartX: 0,
        bodyOffsetStartY: 0,
      };
      suppressCanvasClickRef.current = true;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    if (activeVfxRef.current !== 'objectRemoval') {
      beginMarkDrag(event);
      return;
    }
    if (isAutoEditing || isExporting || event.button !== 0) return;
    const point = canvasPointWithoutCamera(event.clientX, event.clientY);
    if (!point) return;
    event.preventDefault();
    const mode = getAfterEffectsMaskMode(activeEditorTool) ?? objectRemovalMode;
    const selection: ObjectRemovalSelection = {
      mode,
      points: mode === 'brush' || activeEditorTool === 'pen'
        ? [point]
        : mode === 'rectangle'
          ? [point, point]
          : createMaskShapePoints(mode, point, point),
      radius: objectRemovalBrushSize / 2,
      feather: Math.max(3, objectRemovalBrushSize * 0.12),
    };
    const draft = { pointerId: event.pointerId, selection, startPoint: point };
    objectRemovalDraftRef.current = draft;
    setObjectRemovalDraft(draft);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleCanvasPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const viewportGesture = previewToolGestureRef.current;
    if (viewportGesture?.pointerId === event.pointerId) {
      const deltaX = event.clientX - viewportGesture.clientX;
      const deltaY = event.clientY - viewportGesture.clientY;
      const initial = viewportGesture.initialViewport;
      if (viewportGesture.tool === 'hand' || viewportGesture.tool === 'trackXYCamera') {
        setViewerPan(clampViewerPan(initial.zoom, { x: initial.x + deltaX, y: initial.y + deltaY }));
      } else if (viewportGesture.tool === 'orbitCamera') {
        setViewerRotation(initial.rotation + deltaX * 0.25);
      } else {
        handleViewerZoomChange(Math.max(1, Math.min(5, initial.zoom * Math.exp(-deltaY * 0.01))));
      }
      return;
    }
    const panDrag = viewerPanDragRef.current;
    if (panDrag && panDrag.pointerId === event.pointerId) {
      event.preventDefault();
      setViewerPan(clampViewerPan(viewerZoomRef.current, {
        x: panDrag.startPanX + (event.clientX - panDrag.startClientX),
        y: panDrag.startPanY + (event.clientY - panDrag.startClientY),
      }));
      return;
    }
    const panBehindDrag = panBehindDragRef.current;
    if (panBehindDrag?.pointerId === event.pointerId) {
      const point = canvasPointWithoutCamera(event.clientX, event.clientY);
      if (!point) return;
      setVfxMarks((previous) => previous.map((mark) => mark.id === panBehindDrag.id
        ? { ...mark, anchorOffsetX: panBehindDrag.offsetX + point.x - panBehindDrag.startX, anchorOffsetY: panBehindDrag.offsetY + point.y - panBehindDrag.startY }
        : mark));
      renderDirtyRef.current = true;
      return;
    }
    if (mochaDrawModeRef.current) {
      mochaCursorPointRef.current = canvasPoint(event.clientX, event.clientY);
      renderDirtyRef.current = true;
      return;
    }
    const paintDraft = paintStrokeDraftRef.current;
    if (paintDraft?.pointerId === event.pointerId) {
      const point = canvasPointWithoutCamera(event.clientX, event.clientY);
      if (!point) return;
      const previous = paintDraft.stroke.points[paintDraft.stroke.points.length - 1];
      if (Math.hypot(point.x - previous.x, point.y - previous.y) >= 2) {
        paintDraft.stroke.points.push(point);
        renderDirtyRef.current = true;
      }
      return;
    }
    if (draggingStudioEffectRef.current?.pointerId === event.pointerId) {
      updateStudioEffectDrag(event);
      return;
    }
    const cornerDrag = mochaDraggingCornerRef.current;
    if (cornerDrag && cornerDrag.pointerId === event.pointerId) {
      const pt = canvasPoint(event.clientX, event.clientY);
      if (!pt) return;
      const liveMark = marksRef.current.find((m) => m.id === cornerDrag.markId);
      const videoTime = videoRef.current?.currentTime ?? liveMark?.time ?? 0;
      if (liveMark?.mochaTrack) {
        const liveQuad = interpolateMochaQuad(liveMark.mochaTrack, videoTime).map((c, idx) => (
          idx === cornerDrag.cornerIndex ? { x: pt.x, y: pt.y } : { x: c.x, y: c.y }
        )) as MochaQuad;
        const filtered = liveMark.mochaTrack.keyframes.filter((kf) => Math.abs(kf.time - videoTime) >= 0.02);
        filtered.push({ time: videoTime, quad: liveQuad, trackedPoints: liveMark.mochaTrack.trackedPoints });
        filtered.sort((a, b) => a.time - b.time);
        const nearAnchor = Math.abs(videoTime - liveMark.mochaTrack.anchorTime) < 0.08;
        liveMark.mochaTrack = {
          ...liveMark.mochaTrack,
          ...(nearAnchor ? { initialQuad: liveQuad } : {}),
          keyframes: filtered,
          status: liveMark.mochaTrack.status === 'lost' ? 'ready' : liveMark.mochaTrack.status,
        };
        const oldSession = mochaSessionsRef.current.get(cornerDrag.markId);
        if (oldSession) {
          disposeMochaSession(oldSession);
          mochaSessionsRef.current.delete(cornerDrag.markId);
        }
        renderDirtyRef.current = true;
      }
      return;
    }
    const draft = objectRemovalDraftRef.current;
    if (!draft || draft.pointerId !== event.pointerId) {
      updateMarkDrag(event);
      return;
    }
    const point = canvasPointWithoutCamera(event.clientX, event.clientY);
    if (!point) return;
    let points: Array<{ x: number; y: number }>;
    if (draft.selection.mode === 'rectangle') {
      points = [draft.startPoint, point];
    } else if (draft.selection.mode !== 'brush' && activeEditorTool !== 'pen') {
      points = createMaskShapePoints(draft.selection.mode, draft.startPoint, point);
    } else {
      const previous = draft.selection.points[draft.selection.points.length - 1];
      points = Math.hypot(point.x - previous.x, point.y - previous.y) >= 3
        ? [...draft.selection.points, point]
        : draft.selection.points;
    }
    const nextDraft = { ...draft, selection: { ...draft.selection, points } };
    objectRemovalDraftRef.current = nextDraft;
    setObjectRemovalDraft(nextDraft);
  };

  const handleCanvasPointerUp = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (previewToolGestureRef.current?.pointerId === event.pointerId) {
      previewToolGestureRef.current = null;
      window.setTimeout(() => { suppressCanvasClickRef.current = false; }, 50);
      return;
    }
    if (viewerPanDragRef.current?.pointerId === event.pointerId) {
      viewerPanDragRef.current = null;
      window.setTimeout(() => { suppressCanvasClickRef.current = false; }, 50);
      return;
    }
    if (panBehindDragRef.current?.pointerId === event.pointerId) {
      panBehindDragRef.current = null;
      window.setTimeout(() => { suppressCanvasClickRef.current = false; }, 50);
      return;
    }
    const paintDraft = paintStrokeDraftRef.current;
    if (paintDraft?.pointerId === event.pointerId) {
      const point = canvasPointWithoutCamera(event.clientX, event.clientY);
      const points = [...paintDraft.stroke.points];
      const last = points[points.length - 1];
      if (point && last && Math.hypot(point.x - last.x, point.y - last.y) >= 1) points.push(point);
      const video = videoRef.current;
      paintStrokeDraftRef.current = null;
      if (video && hasVideo && points.length > 0) {
        const time = video.currentTime;
        const origin = points[0];
        const mark: VfxMark = {
          id: ++vfxIdCounter.current,
          vfx: 'paintStroke',
          x: origin.x,
          y: origin.y,
          time,
          duration: Math.max(0.2, (Number.isFinite(video.duration) ? video.duration : duration) - time),
          scale: 1,
          keyframes: [{ time, x: origin.x, y: origin.y, scale: 1, rotation: 0 }],
          paintStroke: { ...paintDraft.stroke, points },
        };
        setVfxMarks((previous) => [...previous, mark]);
        setSelectedVfxMarkId(mark.id);
        setSelectedStudioEffectId(null);
        setSelectedSegmentId(null);
        setSelectedAudioClipId(null);
      }
      renderDirtyRef.current = true;
      suppressCanvasClickRef.current = true;
      window.setTimeout(() => { suppressCanvasClickRef.current = false; }, 50);
      event.preventDefault();
      return;
    }
    if (draggingStudioEffectRef.current?.pointerId === event.pointerId) {
      finishStudioEffectDrag(event);
      return;
    }
    const cornerDrag = mochaDraggingCornerRef.current;
    if (cornerDrag && cornerDrag.pointerId === event.pointerId) {
      mochaDraggingCornerRef.current = null;
      const liveMark = marksRef.current.find((m) => m.id === cornerDrag.markId);
      if (liveMark?.mochaTrack) {
        const updatedRecord = liveMark.mochaTrack;
        setVfxMarks((previous) => previous.map((candidate) => (
          candidate.id === cornerDrag.markId ? { ...candidate, mochaTrack: updatedRecord } : candidate
        )));
        renderDirtyRef.current = true;
      }
      window.setTimeout(() => { suppressCanvasClickRef.current = false; }, 50);
      return;
    }
    const draft = objectRemovalDraftRef.current;
    if (!draft || draft.pointerId !== event.pointerId) {
      finishMarkDrag(event);
      return;
    }
    const point = canvasPointWithoutCamera(event.clientX, event.clientY);
    let selection = draft.selection;
    if (point && selection.mode === 'rectangle') {
      selection = { ...selection, points: [draft.startPoint, point] };
    } else if (point && selection.mode !== 'brush' && activeEditorTool !== 'pen') {
      selection = { ...selection, points: createMaskShapePoints(selection.mode, draft.startPoint, point) };
    } else if (point) {
      const last = selection.points[selection.points.length - 1];
      if (!last || Math.hypot(point.x - last.x, point.y - last.y) >= 1) {
        selection = { ...selection, points: [...selection.points, point] };
      }
    }
    objectRemovalDraftRef.current = null;
    setObjectRemovalDraft(null);
    if (selection.mode !== 'brush') {
      if (selection.mode === 'rectangle' && (selection.points.length < 2 || Math.abs(selection.points[1].x - selection.points[0].x) < 4 || Math.abs(selection.points[1].y - selection.points[0].y) < 4)) return;
      const bounds = selection.points.reduce((result, item) => ({
        left: Math.min(result.left, item.x),
        right: Math.max(result.right, item.x),
        top: Math.min(result.top, item.y),
        bottom: Math.max(result.bottom, item.y),
      }), { left: Number.POSITIVE_INFINITY, right: Number.NEGATIVE_INFINITY, top: Number.POSITIVE_INFINITY, bottom: Number.NEGATIVE_INFINITY });
      if (bounds.right - bounds.left < 4 || bounds.bottom - bounds.top < 4) return;
    }
    const minX = Math.min(...selection.points.map((item) => item.x));
    const maxX = Math.max(...selection.points.map((item) => item.x));
    const minY = Math.min(...selection.points.map((item) => item.y));
    const maxY = Math.max(...selection.points.map((item) => item.y));
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    const canvas = canvasRef.current;
    const preview = previewCanvasRef.current;
    const rect = preview?.getBoundingClientRect();
    if (!canvas || !rect || rect.width <= 0 || rect.height <= 0) return;
    const clientX = rect.left + centerX / canvas.width * rect.width;
    const clientY = rect.top + centerY / canvas.height * rect.height;
    addVfxMark(clientX, clientY, selection);
    suppressCanvasClickRef.current = true;
    window.setTimeout(() => { suppressCanvasClickRef.current = false; }, 50);
  };

  const handleCanvasPointerCancel = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (previewToolGestureRef.current?.pointerId === event.pointerId) {
      previewToolGestureRef.current = null;
      return;
    }
    if (viewerPanDragRef.current?.pointerId === event.pointerId) {
      viewerPanDragRef.current = null;
      return;
    }
    if (panBehindDragRef.current?.pointerId === event.pointerId) {
      panBehindDragRef.current = null;
      return;
    }
    if (paintStrokeDraftRef.current?.pointerId === event.pointerId) {
      paintStrokeDraftRef.current = null;
      renderDirtyRef.current = true;
      return;
    }
    if (draggingStudioEffectRef.current?.pointerId === event.pointerId) {
      draggingStudioEffectRef.current = null;
      return;
    }
    if (mochaDraggingCornerRef.current?.pointerId === event.pointerId) {
      mochaDraggingCornerRef.current = null;
      return;
    }
    if (objectRemovalDraftRef.current?.pointerId === event.pointerId) {
      objectRemovalDraftRef.current = null;
      setObjectRemovalDraft(null);
      return;
    }
    finishMarkDrag(event);
  };

  const setChromaPresetValue = (preset: 'green' | 'blue' | 'custom') => {
    setChromaPreset(preset);
    if (preset === 'green') setChromaKeyColor('#00ff00');
    if (preset === 'blue') setChromaKeyColor('#0000ff');
  };

  const handleChromaEyedropperClick = () => {
    setChromaEnabled(true);
    setChromaEyedropperActive((active) => !active);
  };

  const handlePngOverlayImport = async (file: File) => {
    if (!file.type.includes('png')) {
      setProjectError('Choose a transparent PNG image for the overlay.');
      return;
    }
    try {
      const asset = await fileToProjectAsset(file);
      const dimensions = await preparePngOverlay(asset.dataUrl);
      pendingPngOverlayRef.current = {
        dataUrl: asset.dataUrl,
        width: dimensions.width,
        height: dimensions.height,
        name: asset.name,
      };
      setProjectError(null);
      setAutomaticEffectIntegration(true);
      setActiveHollywoodPreset(null);
      setSelectedVfxMarkId(null);
      setActiveVfx('pngOverlay');
    } catch (error) {
      setProjectError(error instanceof Error ? error.message : 'Could not prepare the PNG overlay.');
    }
  };

  const handleChromaBackgroundSelect = (file: File) => {
    addMediaFiles([file]);
    const previousMedia = chromaBackgroundMediaRef.current;
    if (previousMedia && 'pause' in previousMedia) {
      previousMedia.pause();
      previousMedia.removeAttribute('src');
      previousMedia.load();
    }
    if (chromaBackgroundUrlRef.current) URL.revokeObjectURL(chromaBackgroundUrlRef.current);

    const url = URL.createObjectURL(file);
    chromaBackgroundFileRef.current = file;
    chromaBackgroundUrlRef.current = url;
    setChromaBackgroundName(file.name);
    if (file.type.startsWith('video/')) {
      const backgroundVideo = document.createElement('video');
      backgroundVideo.muted = true;
      backgroundVideo.loop = true;
      backgroundVideo.playsInline = true;
      backgroundVideo.preload = 'auto';
      backgroundVideo.addEventListener('loadeddata', () => {
        if (chromaBackgroundUrlRef.current === url) void backgroundVideo.play().catch(() => {});
      });
      backgroundVideo.src = url;
      backgroundVideo.load();
      chromaBackgroundMediaRef.current = backgroundVideo;
    } else {
      const backgroundImage = new Image();
      backgroundImage.decoding = 'async';
      backgroundImage.src = url;
      chromaBackgroundMediaRef.current = backgroundImage;
    }
  };

  const handleChromaBackgroundClear = () => {
    const media = chromaBackgroundMediaRef.current;
    if (media && 'pause' in media) {
      media.pause();
      media.removeAttribute('src');
      media.load();
    }
    chromaBackgroundMediaRef.current = null;
    chromaBackgroundFileRef.current = null;
    if (chromaBackgroundUrlRef.current) URL.revokeObjectURL(chromaBackgroundUrlRef.current);
    chromaBackgroundUrlRef.current = null;
    setChromaBackgroundName('');
  };

  const handleTimelineMediaDrop = (event: React.DragEvent<HTMLElement>, target: 'video' | 'music') => {
    event.preventDefault();
    event.stopPropagation();
    const mediaId = Number(event.dataTransfer.getData('application/x-autofx-media-id'));
    const mediaItem = Number.isFinite(mediaId) && mediaId > 0
      ? projectMediaRef.current.find((item) => item.id === mediaId)
      : undefined;
    const file = mediaItem?.file ?? event.dataTransfer.files[0];
    if (!file) return;
    const kind = mediaItem?.kind ?? getMediaKind(file);
    if (target === 'video' && kind === 'video') {
      setMediaBinMessage('');
      handleFile(file);
      return;
    }
    if (target === 'music' && kind === 'audio') {
      setMediaBinMessage('');
      handleAudioSelect(file);
      return;
    }
    setMediaBinMessage(target === 'video'
      ? 'Suelta un video en la pista Video.'
      : 'Suelta un archivo de música en la pista Música.');
  };

  const handlePreviewMediaDrop = (event: React.DragEvent<HTMLElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsPreviewDragOver(false);
    const mediaId = Number(event.dataTransfer.getData('application/x-autofx-media-id'));
    const mediaItem = Number.isFinite(mediaId) && mediaId > 0
      ? projectMediaRef.current.find((item) => item.id === mediaId)
      : undefined;
    const file = mediaItem?.file ?? event.dataTransfer.files[0];
    if (!file) return;
    const kind = mediaItem?.kind ?? getMediaKind(file);
    setMediaBinMessage('');
    if (kind === 'video') handleFile(file);
    else if (kind === 'audio') handleAudioSelect(file);
    else handleChromaBackgroundSelect(file);
  };

  const changeProjectAspectRatio = (nextRatio: ProjectAspectRatio) => {
    const canvas = canvasRef.current;
    const oldSize = canvas ? { width: canvas.width, height: canvas.height } : PROJECT_CANVAS_SIZES[projectAspectRatioRef.current];
    const nextSize = PROJECT_CANVAS_SIZES[nextRatio];
    const scaleX = nextSize.width / Math.max(1, oldSize.width);
    const scaleY = nextSize.height / Math.max(1, oldSize.height);
    setProjectAspectRatio(nextRatio);
    setHasSelectedProjectFormat(true);
    setIsAspectRatioModalOpen(false);
    if (nextRatio === projectAspectRatioRef.current) return;

    if (canvas) {
      canvas.width = nextSize.width;
      canvas.height = nextSize.height;
      resizeFxLayers(layersRef.current, nextSize.width, nextSize.height);
    }
    setVfxMarks((marks) => marks.map((mark) => {
      const resizedMark = { ...mark };
      delete resizedMark.surfaceTrack;
      return {
        ...resizedMark,
        x: mark.x * scaleX,
        y: mark.y * scaleY,
        ...(mark.burstX !== undefined ? { burstX: mark.burstX * scaleX } : {}),
        ...(mark.burstY !== undefined ? { burstY: mark.burstY * scaleY } : {}),
        ...(mark.faceOffsetX !== undefined ? { faceOffsetX: mark.faceOffsetX * scaleX } : {}),
        ...(mark.faceOffsetY !== undefined ? { faceOffsetY: mark.faceOffsetY * scaleY } : {}),
        ...(mark.floorX !== undefined ? { floorX: mark.floorX * scaleX } : {}),
        ...(mark.floorY !== undefined ? { floorY: mark.floorY * scaleY } : {}),
        ...(mark.keyframePath ? {
          keyframePath: {
            ...mark.keyframePath,
            startX: mark.keyframePath.startX * scaleX,
            startY: mark.keyframePath.startY * scaleY,
            endX: mark.keyframePath.endX * scaleX,
            endY: mark.keyframePath.endY * scaleY,
          },
        } : {}),
        ...(mark.keyframes ? {
          keyframes: mark.keyframes.map((frame) => ({ ...frame, x: frame.x * scaleX, y: frame.y * scaleY })),
        } : {}),
        ...(mark.telekinesis
          ? {
              telekinesis: {
                ...mark.telekinesis,
                targetX: mark.telekinesis.targetX * scaleX,
                targetY: mark.telekinesis.targetY * scaleY,
                radius: mark.telekinesis.radius * Math.sqrt(scaleX * scaleY),
              },
            }
          : {}),
      };
    }));
    opticalSurfaceAnchorsRef.current.clear();
    opticalSurfaceTrackersRef.current.clear();
    surfaceTargetsRef.current.clear();
    for (const tracker of motionTrackersRef.current.values()) {
      tracker.x *= scaleX;
      tracker.y *= scaleY;
    }
    for (const [id, position] of trackedPositionsRef.current) {
      trackedPositionsRef.current.set(id, { x: position.x * scaleX, y: position.y * scaleY });
    }
    setPendingTelekinesis((source) => source ? {
      ...source,
      x: source.x * scaleX,
      y: source.y * scaleY,
      radius: source.radius * Math.sqrt(scaleX * scaleY),
    } : null);
    latestTrackingFrameRef.current = null;
    latestPreKeyFrameRef.current = null;
    recalibrateTrackersRef.current = true;
  };

  restoreProjectRef.current = async (video, pending) => {
    if (pendingProjectRestoreRef.current !== pending) return;
    try {
      const { project, audio, chromaBackground } = pending;
      const state = project.state;
      const restoredMarks: VfxMark[] = await Promise.all(state.vfxMarks.map(async (mark) => {
        const { telekinesis, ...markWithoutTelekinesis } = mark;
        if (markWithoutTelekinesis.pngOverlay?.dataUrl) await preparePngOverlay(markWithoutTelekinesis.pngOverlay.dataUrl);
        if (!telekinesis) return {
          ...markWithoutTelekinesis,
          ...(markWithoutTelekinesis.weapon ? { weapon: normalizeWeaponId(markWithoutTelekinesis.weapon) } : {}),
          ...(markWithoutTelekinesis.firingAngle ? { firingAngle: normalizeFiringAngle(markWithoutTelekinesis.firingAngle) } : {}),
        };
        const { spriteDataUrl, ...savedTelekinesis } = telekinesis;
        return {
          ...markWithoutTelekinesis,
          ...(markWithoutTelekinesis.weapon ? { weapon: normalizeWeaponId(markWithoutTelekinesis.weapon) } : {}),
          ...(markWithoutTelekinesis.firingAngle ? { firingAngle: normalizeFiringAngle(markWithoutTelekinesis.firingAngle) } : {}),
          telekinesis: { ...savedTelekinesis, sprite: await dataUrlToCanvas(spriteDataUrl) },
        };
      }));
      let restoredPendingTelekinesis: VfxTelekinesisSource | null = null;
      if (state.pendingTelekinesis) {
        const { spriteDataUrl, motionTemplate, ...source } = state.pendingTelekinesis;
        restoredPendingTelekinesis = {
          ...source,
          sprite: await dataUrlToCanvas(spriteDataUrl),
          ...(motionTemplate ? { motionTemplate: Uint8Array.from(motionTemplate) } : {}),
        };
      }

      const restoredSegments = state.segments
        .filter((segment) => Number.isFinite(segment.id) && Number.isFinite(segment.start) && Number.isFinite(segment.end) && segment.end > segment.start)
        .map((segment) => ({ ...segment, speed: getSegmentSpeed(segment), reverse: !!segment.reverse }))
        .sort((a, b) => a.start - b.start);
      const restoredTimeLimit = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : project.video.duration;
      const requestedTime = Math.max(0, Math.min(restoredTimeLimit, state.currentTime || 0));
      const restoredTime = restoredSegments.length > 0 && !restoredSegments.some((segment) => requestedTime >= segment.start && requestedTime < segment.end)
        ? restoredSegments.find((segment) => segment.start >= requestedTime)?.start ?? restoredSegments[0]?.start ?? 0
        : requestedTime;

      pendingProjectRestoreRef.current = null;
      playbackActiveRef.current = false;
      playbackFrameTimestampRef.current = null;
      reverseSeekingRef.current = false;
      playbackDirectionRef.current = 1;
      setVideoName(project.video.name);
      setDuration(restoredTimeLimit);
      setCurrentTime(restoredTime);
      video.pause();
      video.muted = false;
      video.playbackRate = 1;
      video.currentTime = restoredTime;
      setIsPlaying(false);
      setActiveFilter(state.activeFilter);
      setActiveOverlay(state.activeOverlay);
      setShakeIntensity(state.shakeIntensity);
      setActiveVfx(state.activeVfx);
      setActiveWeapon(normalizeWeaponId(state.activeWeapon));
      setActiveBurstMode(state.activeBurstMode === 'medium' || state.activeBurstMode === 'long' ? state.activeBurstMode : 'single');
      setActiveFiringAngle(normalizeFiringAngle(state.activeFiringAngle));
      setMuzzleRelightingEnabled(state.muzzleRelightingEnabled ?? true);
      setSelectedMuzzlePresetId(state.selectedMuzzlePresetId ?? null);
      setActiveEyeVfxMode(state.activeEyeVfxMode ?? 'fire');
      setHorrorEyeColor(normalizeHorrorEyeColor(state.horrorEyeColor));
      setLevitation(normalizeLevitation(state.levitation));
      setFireHands(normalizeFireHands(state.fireHands));
      setBulletBlood(normalizeBulletBlood(state.bulletBlood));
      setTeleport(normalizeTeleport(state.teleport));
      setHorrorFx(normalizeHorrorFx(state.horrorFx));
      setBackgroundChanger(state.backgroundChanger ? { ...DEFAULT_BACKGROUND_CHANGER, ...state.backgroundChanger } : DEFAULT_BACKGROUND_CHANGER);
      setQualityEnhancer(state.qualityEnhancer ? { ...DEFAULT_QUALITY_ENHANCER, ...state.qualityEnhancer } : DEFAULT_QUALITY_ENHANCER);
      setCinemaPacks(normalizeCinemaPacks(state.cinemaPacks));
      if (state.studioAudioSettings) {
        setStudioAudioSettingsState(normalizeStudioAudioSettings(state.studioAudioSettings));
      }
      setActiveHollywoodPreset(getHollywoodVfxPreset(state.activePresetId) ?? null);
      setProjectAspectRatio(state.projectAspectRatio ?? '16:9');
      setHasSelectedProjectFormat(true);
      setIsAspectRatioModalOpen(false);
      setMotionTrackEnabled(state.motionTrackEnabled);
      setChromaEnabled(state.chromaEnabled);
      setChromaKeyColor(state.chromaKeyColor);
      setChromaPreset(state.chromaPreset);
      setChromaSimilarity(state.chromaSimilarity);
      setChromaEdgeSmoothness(state.chromaEdgeSmoothness);
      setChromaEyedropperActive(false);
      setExportResolution(state.exportResolution);
      setExportFrameRate(state.exportFrameRate ?? 30);
      setExportQuality(state.exportQuality ?? 'better');
      setExportFileName(state.exportFileName ?? project.video.name.replace(/\.[^.]+$/, ''));
      setVfxMarks(restoredMarks);
      opticalSurfaceAnchorsRef.current.clear();
      opticalSurfaceTrackersRef.current.clear();
      surfaceTargetsRef.current.clear();
      for (const mark of restoredMarks) {
        if (!isOpticalSurfaceTrackableVfx(mark.vfx) || hasVfxMotionKeyframes(mark) || !mark.surfaceTrack) continue;
        opticalSurfaceAnchorsRef.current.set(mark.id, mark.surfaceTrack);
        const tracker = createInitialOpticalSurfaceState(mark.surfaceTrack, mark.time);
        opticalSurfaceTrackersRef.current.set(mark.id, tracker);
        surfaceTargetsRef.current.set(mark.id, tracker.target);
      }
      setSegments(restoredSegments);
      setSelectedSegmentId(restoredSegments.some((segment) => segment.id === state.selectedSegmentId) ? state.selectedSegmentId : restoredSegments[0]?.id ?? null);
      setSelectedAudioClipId(state.selectedAudioClipId ?? state.audioTrack?.clips?.[0]?.id ?? null);
      setSelectedVfxMarkId(restoredMarks.some((mark) => mark.id === state.selectedVfxMarkId) ? state.selectedVfxMarkId : null);
      setPendingKeyframePathMarkId(null);
      pendingKeyframePathRef.current = null;
      setPendingTelekinesis(restoredPendingTelekinesis);
      segmentIdCounter.current = Math.max(0, ...restoredSegments.map((segment) => segment.id));
      vfxIdCounter.current = Math.max(0, ...restoredMarks.map((mark) => mark.id));
      const restoredTrackedMarkIds = new Set(restoredMarks.filter(usesMotionTracking).map((mark) => mark.id));
      const restoredFaceMarkIds = new Set(restoredMarks.filter((mark) => isFaceVfx(mark.vfx) && !hasVfxMotionKeyframes(mark) && !isOpticalSurfaceVfx(mark.vfx)).map((mark) => mark.id));
      motionTrackersRef.current = new Map<number, MotionTrackerState>(state.motionTrackers.map(([id, tracker]) => [id, {
        ...tracker,
        template: Uint8Array.from(tracker.template),
      }] as [number, MotionTrackerState]).filter(([id]) => restoredTrackedMarkIds.has(id)));
      trackedPositionsRef.current = new Map(state.trackedPositions.filter(([id]) => restoredTrackedMarkIds.has(id)));
      faceTrackersRef.current = new Map(state.faceTrackers.filter(([id]) => restoredFaceMarkIds.has(id)));
      latestFaceTargetsRef.current.clear();
      faceLandmarksRef.current = [];
      faceInterpolationFromRef.current = [];
      faceInterpolationToRef.current = [];
      faceInterpolationStepRef.current = 0;
      faceVideoFrameCountRef.current = 0;
      lastFaceVideoFrameTimeRef.current = null;
      lastFaceDetectionTimeRef.current = null;
      latestTrackingFrameRef.current = null;
      latestPreKeyFrameRef.current = null;
      recalibrateTrackersRef.current = false;
      soundedMarkIdsRef.current.clear();
      lastSoundTimeRef.current = restoredTime;

      if (audio) {
        handleAudioSelect(audio);
        setAudioTrack(state.audioTrack ? { ...state.audioTrack } : null);
        audioClipIdCounter.current = Math.max(audioClipIdCounter.current, ...(state.audioTrack?.clips?.map((clip) => clip.id) ?? []));
        if (audioElementRef.current) setMediaElementAudioVolume(audioElementRef.current, (state.audioTrack?.volume ?? 80) / 100);
      } else {
        setAudioTrack(null);
        setSelectedAudioClipId(null);
      }
      if (chromaBackground) handleChromaBackgroundSelect(chromaBackground);
      else setChromaBackgroundName(state.chromaBackgroundName);
      setIsOpeningProject(false);
      setProjectError(null);
    } catch (error) {
      pendingProjectRestoreRef.current = null;
      setIsOpeningProject(false);
      setProjectError(error instanceof Error ? `No se pudo abrir el proyecto: ${error.message}` : 'No se pudo abrir el proyecto.');
    }
  };

  const buildCurrentProjectJson = useCallback((videoMeta: ProjectAsset & { duration: number }, extras?: { audioAsset?: ProjectAsset; backgroundAsset?: ProjectAsset }): AutoFxProject => {
    const savedMarks: SavedVfxMark[] = vfxMarks.map((mark): SavedVfxMark => {
      const { telekinesis, ...markWithoutTelekinesis } = mark;
      if (!telekinesis) return markWithoutTelekinesis;
      const { sprite, ...savedTelekinesis } = telekinesis;
      return { ...markWithoutTelekinesis, telekinesis: { ...savedTelekinesis, spriteDataUrl: sprite.toDataURL('image/png') } };
    });
    const pendingSource = pendingTelekinesis ? {
      x: pendingTelekinesis.x,
      y: pendingTelekinesis.y,
      radius: pendingTelekinesis.radius,
      time: pendingTelekinesis.time,
      spriteDataUrl: pendingTelekinesis.sprite.toDataURL('image/png'),
      ...(pendingTelekinesis.motionTemplate ? { motionTemplate: Array.from(pendingTelekinesis.motionTemplate) } : {}),
    } : undefined;
    return {
      format: 'autofx-project',
      version: 1,
      video: videoMeta,
      state: {
        currentTime,
        activeFilter,
        activeOverlay,
        shakeIntensity,
        activeVfx,
        activeWeapon,
        activeBurstMode,
        activeFiringAngle,
        muzzleRelightingEnabled,
        selectedMuzzlePresetId,
        activeEyeVfxMode,
        horrorEyeColor,
        levitation,
        fireHands,
        bulletBlood,
        teleport,
        horrorFx,
        backgroundChanger,
        qualityEnhancer,
        cinemaPacks,
        studioAudioSettings,
        ...(activeHollywoodPreset ? { activePresetId: activeHollywoodPreset.id } : {}),
        projectAspectRatio,
        motionTrackEnabled,
        chromaEnabled,
        chromaKeyColor,
        chromaPreset,
        chromaSimilarity,
        chromaEdgeSmoothness,
        chromaBackgroundName,
        ...(extras?.backgroundAsset ? { chromaBackground: extras.backgroundAsset } : {}),
        chromaEyedropperActive,
        exportResolution,
        exportFrameRate,
        exportQuality,
        exportFileName,
        vfxMarks: savedMarks,
        segments,
        selectedSegmentId,
        selectedAudioClipId,
        selectedVfxMarkId,
        audioTrack: audioTrack ? { ...audioTrack } : null,
        ...(extras?.audioAsset ? { audio: extras.audioAsset } : {}),
        motionTrackers: Array.from(motionTrackersRef.current, ([id, tracker]): AutoFxProject['state']['motionTrackers'][number] => {
          const mark = marksRef.current.find((candidate) => candidate.id === id);
          const position = mark?.vfx === 'objectRemoval'
            ? mapRenderPointToVideo(tracker.x, tracker.y, renderTransformRef.current)
            : { x: tracker.x, y: tracker.y };
          return [id, { ...tracker, ...position, template: Array.from(tracker.template) }];
        }),
        trackedPositions: Array.from(trackedPositionsRef.current),
        faceTrackers: Array.from(faceTrackersRef.current),
        ...(pendingSource ? { pendingTelekinesis: pendingSource } : {}),
      },
    };
  }, [
    activeBurstMode, activeEyeVfxMode, activeFilter, activeFiringAngle, activeHollywoodPreset, activeOverlay,
    activeVfx, activeWeapon, audioTrack, backgroundChanger, chromaBackgroundName, chromaEdgeSmoothness,
    chromaEnabled, chromaEyedropperActive, chromaKeyColor, chromaPreset, chromaSimilarity, cinemaPacks, currentTime,
    exportFileName, exportFrameRate, exportQuality, exportResolution, bulletBlood, fireHands, horrorEyeColor, horrorFx, levitation, motionTrackEnabled, muzzleRelightingEnabled, teleport,
    pendingTelekinesis, projectAspectRatio, qualityEnhancer, segments, selectedAudioClipId,
    selectedMuzzlePresetId, selectedSegmentId, selectedVfxMarkId, shakeIntensity, studioAudioSettings, vfxMarks,
  ]);

  const persistCurrentProject = useCallback(async (options?: { forceVideoBlob?: boolean; isManual?: boolean }) => {
    const videoFile = sourceFileRef.current;
    const videoPath = videoPathRef.current;
    if ((!videoFile && !videoPath) || !hasVideo || isOpeningProject || isExporting) return;
    if (isSavingPersistentRef.current && !options?.isManual) return;
    isSavingPersistentRef.current = true;
    try {
      const baseName = (currentProjectNameRef.current || videoName.replace(/\.[^.]+$/, '')).replace(/[\\/:*?"<>|]/g, '_') || 'project';
      if (!currentProjectIdRef.current) {
        currentProjectIdRef.current = createProjectId(baseName);
      }
      currentProjectNameRef.current = baseName;

      const project = buildCurrentProjectJson({
        name: videoFile?.name || videoName || 'video.mp4',
        type: videoFile?.type || 'video/mp4',
        lastModified: videoFile?.lastModified || Date.now(),
        dataUrl: '',
        duration,
      });

      const thumbnail = captureVideoThumbnail(previewCanvasRef.current ?? canvasRef.current, videoRef.current);
      const shouldWriteBlob = !!videoFile && (options?.forceVideoBlob || videoBlobDirtyRef.current);

      const saved = await saveProjectPersistent({
        id: currentProjectIdRef.current,
        name: baseName,
        thumbnail,
        videoPath,
        videoName: videoFile?.name || videoName,
        videoType: videoFile?.type || 'video/mp4',
        videoLastModified: videoFile?.lastModified || Date.now(),
        duration,
        project,
        videoBlob: shouldWriteBlob ? videoFile : null,
        audioBlob: audioFileRef.current ?? null,
        audioName: audioFileRef.current?.name ?? '',
        audioType: audioFileRef.current?.type ?? '',
        chromaBackgroundBlob: chromaBackgroundFileRef.current ?? null,
        chromaBackgroundName: chromaBackgroundFileRef.current?.name ?? '',
        chromaBackgroundType: chromaBackgroundFileRef.current?.type ?? '',
        skipVideoBlobUpdate: !shouldWriteBlob,
      });
      if (shouldWriteBlob) videoBlobDirtyRef.current = false;
      setAutoSaveTimestamp(saved.savedAt);
      setAutoSaveAvailable(false);
      await refreshRecentProjects();

      if (options?.isManual) {
        const msg = saved.savedToDisk
          ? (language === 'es'
            ? `Proyecto guardado en Documentos/AutoFX Projects/${baseName}`
            : `Project saved to Documents/AutoFX Projects/${baseName}`)
          : (language === 'es'
            ? `Proyecto "${baseName}" guardado en IndexedDB local`
            : `Project "${baseName}" saved in local IndexedDB`);
        setAutoEditToast(msg);
        if (autoEditToastTimerRef.current !== null) window.clearTimeout(autoEditToastTimerRef.current);
        autoEditToastTimerRef.current = window.setTimeout(() => setAutoEditToast(''), 3500);
      }
    } catch (error) {
      if (options?.isManual) {
        setProjectError(error instanceof Error ? `No se pudo guardar el proyecto: ${error.message}` : 'No se pudo guardar el proyecto.');
      }
    } finally {
      isSavingPersistentRef.current = false;
    }
  }, [buildCurrentProjectJson, duration, hasVideo, isExporting, isOpeningProject, language, refreshRecentProjects, videoName]);

  persistProjectRef.current = persistCurrentProject;

  const handleSaveProject = async () => {
    const videoFile = sourceFileRef.current;
    const videoPath = videoPathRef.current;
    if (!videoFile && !videoPath) return;
    setIsSavingProject(true);
    setProjectError(null);
    try {
      await persistCurrentProject({ forceVideoBlob: true, isManual: true });

      // In browser/web mode, also provide an optional downloadable .afx archive backup.
      if (!isElectronProjectsAvailable() && videoFile && videoFile.size <= 120 * 1024 * 1024) {
        try {
          const [videoAsset, audioAsset, backgroundAsset] = await Promise.all([
            fileToProjectAsset(videoFile),
            audioFileRef.current ? fileToProjectAsset(audioFileRef.current) : Promise.resolve(undefined),
            chromaBackgroundFileRef.current ? fileToProjectAsset(chromaBackgroundFileRef.current) : Promise.resolve(undefined),
          ]);
          const exportProject = buildCurrentProjectJson({ ...videoAsset, duration }, { audioAsset, backgroundAsset });
          const projectBlob = new Blob([JSON.stringify(exportProject)], { type: 'application/json' });
          const projectUrl = URL.createObjectURL(projectBlob);
          const download = document.createElement('a');
          const baseName = (currentProjectNameRef.current || videoName.replace(/\.[^.]+$/, '')).replace(/[\\/:*?"<>|]/g, '_') || 'project';
          download.href = projectUrl;
          download.download = `${baseName}.afx`;
          document.body.appendChild(download);
          download.click();
          download.remove();
          window.setTimeout(() => URL.revokeObjectURL(projectUrl), 1000);
        } catch {
          // Persistent IndexedDB copy already succeeded.
        }
      }
    } catch (error) {
      setProjectError(error instanceof Error ? `No se pudo guardar el proyecto: ${error.message}` : 'No se pudo guardar el proyecto.');
    } finally {
      setIsSavingProject(false);
    }
  };

  const handleOpenProjectFile = async (file: File) => {
    setIsOpeningProject(true);
    setProjectError(null);
    try {
      const parsed = JSON.parse(await file.text()) as unknown;
      if (!isAutoFxProject(parsed)) throw new Error('El archivo no es un proyecto AutoFX compatible.');
      const [video, audio, chromaBackground] = await Promise.all([
        projectAssetToFile(parsed.video),
        parsed.state.audio ? projectAssetToFile(parsed.state.audio) : Promise.resolve(null),
        parsed.state.chromaBackground ? projectAssetToFile(parsed.state.chromaBackground) : Promise.resolve(null),
      ]);
      removeAudioTrack();
      handleChromaBackgroundClear();
      const pending: PendingProjectRestore = { project: parsed, video, audio, chromaBackground };
      handleFile(video, pending);
    } catch (error) {
      setIsOpeningProject(false);
      setProjectError(error instanceof Error ? `No se pudo abrir el proyecto: ${error.message}` : 'No se pudo abrir el proyecto.');
    }
  };

  const handleCanvasColorSample = (clientX: number, clientY: number) => {
    const point = canvasPoint(clientX, clientY);
    let frame = latestPreKeyFrameRef.current?.image;
    if (!frame) {
      try {
        const canvas = canvasRef.current;
        frame = canvas?.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height);
      } catch {
        frame = undefined;
      }
    }
    if (point && frame) {
      const color = sampleChromaColor(frame, point.x, point.y);
      if (color) {
        setChromaKeyColor(color);
        setChromaPreset('custom');
      }
    }
    setChromaEyedropperActive(false);
  };

  /* ---------- Exportación con MediaRecorder ---------- */
  const chooseExportDestination = async () => {
    const pickerWindow = window as WindowWithSavePicker;
    if (!pickerWindow.showSaveFilePicker) {
      exportFileHandleRef.current = null;
      setExportDestinationName('Descargas del navegador');
      return;
    }
    const mime = pickVideoMimeType() ?? 'video/webm';
    const extension = extensionFor(mime);
    const suggestedName = safeExportFileName(exportFileName, mime);
    try {
      const handle = await pickerWindow.showSaveFilePicker({
        suggestedName,
        types: [{ description: 'Video export', accept: { [mime.split(';')[0]]: [`.${extension}`] } }],
        excludeAcceptAllOption: true,
      });
      exportFileHandleRef.current = handle;
      setExportFileName(handle.name.replace(/\.[^.]+$/, ''));
      setExportDestinationName(handle.name);
      setExportError(null);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      if (error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'SecurityError')) {
        exportFileHandleRef.current = null;
        setExportDestinationName('Descargas del navegador');
        setExportError(null);
        return;
      }
      setExportError(error instanceof Error ? error.message : 'No se pudo elegir el destino.');
    }
  };

  const handleExport = async () => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    const currentSegments = segmentsRef.current;
    if (!canvas || !video || !video.src || currentSegments.length === 0 || isExporting) return;

    setExportError(null);
    const mime = pickVideoMimeType();
    if (!mime) {
      setExportError('Tu navegador no soporta la grabación de video (MediaRecorder).');
      return;
    }

    let stream: MediaStream | null = null;
    let audioDestination: MediaStreamAudioDestinationNode | null = null;
    let writer: ExportWritableStream | null = null;
    let stopWhenEnded: (() => void) | null = null;
    let rvfcHandle: number | null = null;
    let cancelled = false;

    const cleanupExportLoop = () => {
      cancelled = true;
      if (stopWhenEnded) {
        video.removeEventListener('ended', stopWhenEnded);
        stopWhenEnded = null;
      }
      const videoWithRvfc = video as HTMLVideoElement & {
        cancelVideoFrameCallback?: (id: number) => void;
      };
      if (rvfcHandle !== null && typeof videoWithRvfc.cancelVideoFrameCallback === 'function') {
        try {
          videoWithRvfc.cancelVideoFrameCallback(rvfcHandle);
        } catch {
          // ignore
        }
        rvfcHandle = null;
      }
    };
    exportLoopAbortRef.current = cleanupExportLoop;

    try {
      // Enable clean export mode BEFORE any frame capture so NO debug reticles/guides/labels leak into the output video.
      isExportingRef.current = true;
      setIsExporting(true);
      setExportProgressPct(0);
      renderDirtyRef.current = true;

      const dimensions = getExportDimensions(exportResolution, projectAspectRatio);
      const fileName = safeExportFileName(exportFileName, mime);
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = dimensions.width;
      exportCanvas.height = dimensions.height;

      const firstStart = getSegmentEntrySourceTime(currentSegments[0], 1);
      const totalExportSpan = Math.max(
        0.1,
        currentSegments.reduce((acc, seg) => acc + Math.max(0.01, seg.end - seg.start), 0),
      );
      const finalSegmentEnd = currentSegments[currentSegments.length - 1]?.end ?? video.duration;

      // Asynchronous seek with timeout safety so UI never freezes waiting for the first frame
      if (Math.abs(video.currentTime - firstStart) > 0.02) {
        await new Promise<void>((resolve) => {
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            video.removeEventListener('seeked', finish);
            window.clearTimeout(timer);
            resolve();
          };
          const timer = window.setTimeout(finish, 900);
          video.addEventListener('seeked', finish, { once: true });
          try {
            video.currentTime = firstStart;
          } catch {
            finish();
          }
        });
      }
      // Yield two animation ticks so React and the clean canvas frame flush with zero preview reticles/overlays
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

      soundedMarkIdsRef.current.clear();
      lastSoundTimeRef.current = null;
      latestTrackingFrameRef.current = null;
      lastPoseInferenceTimeRef.current = Number.NaN;
      previousBodyTargetsRef.current.clear();
      smoothedBodyTargetsRef.current.clear();
      lastValidBodyTargetsRef.current.clear();
      bodyTrackersRef.current.clear();
      if (marksRef.current.some((mark) => !!mark.bodyAnchor || isBodyTrackableVfx(mark.vfx))) {
        await ensurePoseLandmarker().catch(() => null);
      }
      for (const mark of marksRef.current) {
        if (!usesMotionTracking(mark)) continue;
        const tracker = motionTrackersRef.current.get(mark.id);
        if (!tracker) continue;
        const origin = mark.vfx === 'objectRemoval'
          ? mapVideoPointToRender(mark.x, mark.y, renderTransformRef.current)
          : { x: mark.x, y: mark.y };
        tracker.x = origin.x;
        tracker.y = origin.y;
        tracker.scale = 1;
        tracker.lastVideoTime = firstStart;
        trackedPositionsRef.current.set(mark.id, { x: mark.x, y: mark.y });
      }

      drawExportFrame(canvas, exportCanvas);
      audioDestination = createSoundRecordingDestination();
      if (exportFileHandleRef.current) writer = await exportFileHandleRef.current.createWritable();
      const captureStream = exportCanvas.captureStream(exportFrameRate);
      stream = captureStream;
      audioDestination?.stream.getAudioTracks().forEach((track) => captureStream.addTrack(track));
      const recorder = new MediaRecorder(captureStream, {
        mimeType: mime,
        videoBitsPerSecond: EXPORT_QUALITY_BITRATES[exportQuality],
        audioBitsPerSecond: 256_000,
      });
      const chunks: Blob[] = [];
      const exportState: ExportState = {
        recorder,
        chunks,
        stream: captureStream,
        audioDestination,
        canvas: exportCanvas,
        writer,
        writeChain: Promise.resolve(),
        writeError: null,
        mime,
        fileName,
      };
      exportStateRef.current = exportState;

      recorder.ondataavailable = (e) => {
        if (e.data.size <= 0 || exportState.writeError) return;
        if (exportState.writer) {
          exportState.writeChain = exportState.writeChain
            .then(() => exportState.writer!.write(e.data))
            .catch((error: unknown) => {
              exportState.writeError = error;
              setExportError('No se pudo escribir el video en el archivo seleccionado.');
              if (recorder.state === 'recording') recorder.stop();
            });
        } else {
          chunks.push(e.data);
        }
      };
      recorder.onstop = () => {
        cleanupExportLoop();
        void (async () => {
          try {
            await exportState.writeChain;
            if (exportState.writeError) throw exportState.writeError;
            if (exportState.writer) {
              await exportState.writer.close();
            } else {
              const blob = new Blob(exportState.chunks, { type: exportState.mime });
              const url = URL.createObjectURL(blob);
              const download = document.createElement('a');
              download.href = url;
              download.download = exportState.fileName;
              document.body.appendChild(download);
              download.click();
              download.remove();
              setTimeout(() => URL.revokeObjectURL(url), 4000);
            }
            setExportError(null);
          } catch (error) {
            if (exportState.writer?.abort) await exportState.writer.abort(error).catch(() => {});
            setExportError(error instanceof Error ? `La exportación no se pudo guardar: ${error.message}` : 'La exportación no se pudo guardar.');
          } finally {
            exportLoopAbortRef.current = null;
            exportStateRef.current = null;
            exportFileHandleRef.current = null;
            isExportingRef.current = false;
            setExportDestinationName('Descargas del navegador');
            setExportProgressPct(0);
            setIsExporting(false);
            setIsExportSettingsOpen(false);
            captureStream.getTracks().forEach((track) => track.stop());
            releaseSoundRecordingDestination(audioDestination);
            exportCanvas.width = 0;
            exportCanvas.height = 0;
            renderDirtyRef.current = true;
          }
        })();
      };
      recorder.onerror = () => {
        cleanupExportLoop();
        setExportError('Ocurrió un error durante la grabación.');
        exportState.writeError = new Error('MediaRecorder error');
        if (recorder.state === 'recording') recorder.stop();
      };

      recorder.start(1000);
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      startTimelinePlayback(1);

      stopWhenEnded = () => {
        if (exportStateRef.current?.recorder.state === 'recording') {
          exportStateRef.current.recorder.stop();
        }
      };
      video.addEventListener('ended', stopWhenEnded, { once: true });

      // Non-blocking async progress & end-of-segment monitor using requestVideoFrameCallback with setTimeout(0) yield
      const videoWithRvfc = video as HTMLVideoElement & {
        requestVideoFrameCallback?: (cb: () => void) => number;
      };
      let lastReportedPct = -1;
      const pumpExportProgress = async () => {
        while (!cancelled && exportStateRef.current?.recorder.state === 'recording') {
          try {
            const elapsed = getEditElapsed(video.currentTime, currentSegments);
            const pct = Math.max(0, Math.min(99, Math.round((elapsed / totalExportSpan) * 100)));
            if (pct !== lastReportedPct) {
              lastReportedPct = pct;
              setExportProgressPct(pct);
            }
            if (video.ended || (finalSegmentEnd > 0 && video.currentTime >= finalSegmentEnd - 0.03 && !playbackActiveRef.current)) {
              stopWhenEnded?.();
              break;
            }
            if (typeof videoWithRvfc.requestVideoFrameCallback === 'function') {
              await new Promise<void>((resolve) => {
                let done = false;
                const finish = () => {
                  if (done) return;
                  done = true;
                  window.clearTimeout(fallbackTimer);
                  resolve();
                };
                const fallbackTimer = window.setTimeout(finish, 180);
                rvfcHandle = videoWithRvfc.requestVideoFrameCallback!(() => {
                  rvfcHandle = null;
                  finish();
                });
              });
            }
            await new Promise<void>((resolve) => setTimeout(resolve, 0));
          } catch {
            break;
          }
        }
      };
      void pumpExportProgress();
    } catch {
      cleanupExportLoop();
      exportLoopAbortRef.current = null;
      isExportingRef.current = false;
      setExportProgressPct(0);
      setExportError('No se pudo iniciar la exportación en este navegador.');
      setIsExporting(false);
      if (writer?.abort) await writer.abort().catch(() => {});
      exportStateRef.current = null;
      setIsExportSettingsOpen(false);
      exportFileHandleRef.current = null;
      setExportDestinationName('Descargas del navegador');
      stream?.getTracks().forEach((track) => track.stop());
      releaseSoundRecordingDestination(audioDestination);
      renderDirtyRef.current = true;
    }
  };

  const toggleFullscreen = () => {
    const stage = previewStageRef.current;
    if (!stage) return;
    if (document.fullscreenElement === stage) {
      void document.exitFullscreen().catch(() => {});
    } else {
      void stage.requestFullscreen().catch(() => {});
    }
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = !!target && (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable);
      const key = event.key.toLowerCase();
      const command = event.ctrlKey || event.metaKey;
      if (event.key === 'Escape' && isShortcutsOpen) {
        event.preventDefault();
        setIsShortcutsOpen(false);
        return;
      }
      if (event.key === 'Escape' && mochaDrawModeRef.current) {
        event.preventDefault();
        cancelMochaDrawQuad();
        return;
      }
      if (typing || event.repeat) return;

      const toolShortcut = getAfterEffectsToolForShortcut(event, activeEditorTool);
      if (toolShortcut) {
        event.preventDefault();
        selectAfterEffectsTool(toolShortcut);
        return;
      }

      if (command && key === 's') {
        event.preventDefault();
        void handleSaveProject();
        return;
      }
      const timelineShortcut = getTimelineActionShortcut(event);
      if (timelineShortcut) {
        event.preventDefault();
        if (timelineShortcut === 'split') timelineActionHandlersRef.current.split();
        else if (timelineShortcut === 'cut') timelineActionHandlersRef.current.cut();
        else if (timelineShortcut === 'copy') timelineActionHandlersRef.current.copy();
        else if (timelineShortcut === 'paste') timelineActionHandlersRef.current.paste();
        else if (timelineShortcut === 'duplicate') timelineActionHandlersRef.current.duplicate();
        return;
      }
      if (command && (key === 'z' || key === 'y')) {
        event.preventDefault();
        if (key === 'y' || event.shiftKey) redoEdit();
        else undoEdit();
        return;
      }
      if (event.key === 'Delete' || event.key === 'Backspace') {
        deleteSelectedItem();
        event.preventDefault();
        return;
      }
      if (event.code === 'Space') {
        if (target?.closest('button, a, [role="button"]')) return;
        event.preventDefault();
        togglePlay();
        return;
      }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        stepFrame(event.key === 'ArrowLeft' ? -1 : 1);
        return;
      }
      if (key === 'j') {
        event.preventDefault();
        startTimelinePlayback(-1, 2);
      } else if (key === 'k') {
        event.preventDefault();
        stopTimelinePlayback();
      } else if (key === 'l') {
        event.preventDefault();
        startTimelinePlayback(1, 2);
      } else if (key === 'f' || (event.altKey && event.key === 'Enter')) {
        event.preventDefault();
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeEditorTool, deleteSelectedItem, deleteSelectedSegment, handleSaveProject, isShortcutsOpen, redoEdit, selectedAudioClipId,
    selectedSegmentId, selectedVfxMarkId, splitAtPlayhead, startTimelinePlayback,
    stepFrame, stopTimelinePlayback, toggleFullscreen, togglePlay, undoEdit, cancelMochaDrawQuad, selectAfterEffectsTool,
  ]);

  const editDuration = segments.reduce((total, segment) => total + getSegmentEditDuration(segment), 0);
  const editCurrentTime = getEditElapsed(currentTime, segments);
  const studioTimelineItems: TimelineEffectClip[] = [];
  if ((fireHands.enabled || Boolean(fireHands.bodyClips?.length)) && fireHands.placementMode === 'body') {
    const bodyClips = fireHands.bodyClips?.length
      ? fireHands.bodyClips
      : [{ id: 0, startTime: fireHands.startTime, duration: fireHands.duration }];
    for (const clip of bodyClips) {
      studioTimelineItems.push({
        id: `fire-body:${clip.id}`,
        label: language === 'es' ? 'Fuego corporal' : 'Body fire',
        start: clip.startTime,
        end: clip.startTime + clip.duration,
        color: '#b45309',
      });
    }
  }
  for (const pin of fireHands.pins) {
    studioTimelineItems.push({
      id: `fire-pin:${pin.id}`,
      label: language === 'es' ? 'Fuego anclado' : 'Pinned fire',
      start: pin.triggerTime ?? 0,
      end: (pin.triggerTime ?? 0) + (pin.duration ?? fireHands.duration),
      color: '#ea580c',
    });
  }
  for (const wound of bulletBlood.wounds) {
    studioTimelineItems.push({
      id: `blood-wound:${wound.id}`,
      label: language === 'es' ? `Herida · ${wound.style}` : `Wound · ${wound.style}`,
      start: wound.triggerTime,
      end: wound.triggerTime + (wound.duration ?? bulletBlood.duration),
      color: '#7f1d1d',
    });
  }
  if (autoWeapon.enabled) {
    const weaponLabelMap: Record<string, string> = {
      auto: language === 'es' ? 'Arma IA (Auto)' : 'Auto Weapon',
      shotgun: 'Escopeta 12ga',
      pistol9mm: 'Pistola 9mm',
      acp45: 'Pistola .45',
      revolver: 'Revólver .357',
      smg: 'SMG / MP5',
      ar15: 'Rifle AR-15',
      ak47: 'Rifle AK-47',
      sniper: 'Sniper',
      sniper50: 'Sniper .50',
      minigun: 'Minigun',
      silenced: 'Silenciada',
    };
    const wLabel = weaponLabelMap[autoWeapon.weaponSelection] ?? 'Arma IA';
    for (const clip of getAutoWeaponClips(autoWeapon)) {
      studioTimelineItems.push({
        id: `auto-weapon:${clip.id}`,
        label: wLabel,
        start: clip.startTime,
        end: clip.startTime + Math.max(0.2, clip.duration),
        color: '#d97706',
      });
    }
  }
  if (bodyTrackerSettings.enabled) {
    for (const clip of getBodyTrackerClips(bodyTrackerSettings, duration || 6)) {
      studioTimelineItems.push({
        id: `body-track:${clip.id}`,
        label: language === 'es' ? `Auto-Track (${bodyTrackerSettings.zone})` : `Body Track (${bodyTrackerSettings.zone})`,
        start: clip.startTime,
        end: clip.startTime + Math.max(0.2, clip.duration),
        color: '#0891b2',
      });
    }
  }
  const changeWorkspaceTab = (tab: WorkspaceTab) => {
    setWorkspaceTab(tab);
    if (tab !== 'vfx') {
      setActiveVfx(null);
      setActiveHollywoodPreset(null);
      setPendingTelekinesis(null);
    }
    if (tab !== 'titles') {
      titlePlacementArmedRef.current = false;
      pendingTitleRef.current = null;
      setTitlePlacementArmed(false);
    }
  };
  // Automatic persistent save every 10 seconds to Electron disk / IndexedDB.
  useEffect(() => {
    if (!autoSaveEnabled || !hasVideo || isOpeningProject || isExporting || missingVideoState) return;
    const intervalId = window.setInterval(() => {
      void persistProjectRef.current?.({ forceVideoBlob: false, isManual: false });
    }, 10_000);
    return () => window.clearInterval(intervalId);
  }, [autoSaveEnabled, hasVideo, isExporting, isOpeningProject, missingVideoState]);

  const restoreAutoSave = () => {
    const snapshot = autoSaveSnapshotRef.current;
    if (!snapshot) return;
    removeAudioTrack();
    handleChromaBackgroundClear();
    setIsOpeningProject(true);
    pendingProjectRestoreRef.current = {
      project: snapshot.project,
      video: snapshot.video,
      audio: snapshot.audio,
      chromaBackground: snapshot.chromaBackground,
    };
    handleFile(snapshot.video, pendingProjectRestoreRef.current);
  };

  const handleDeleteRecentProject = async (summary: PersistentProjectSummary) => {
    try {
      await deleteProjectPersistent(summary.id);
      if (currentProjectIdRef.current === summary.id) {
        currentProjectIdRef.current = '';
        currentProjectNameRef.current = '';
      }
      if (missingVideoState?.projectId === summary.id) {
        setMissingVideoState(null);
      }
      await refreshRecentProjects();
    } catch (error) {
      setProjectError(error instanceof Error ? `No se pudo eliminar el proyecto: ${error.message}` : 'No se pudo eliminar el proyecto.');
    }
  };

  const restoreRecentProject = async (summary: PersistentProjectSummary) => {
    setProjectError(null);
    setIsOpeningProject(true);
    setIsAspectRatioModalOpen(false);
    try {
      const record = await loadProjectPersistent<AutoFxProject>(summary.id);
      if (!record || !record.project) throw new Error('El proyecto guardado ya no está disponible.');

      currentProjectIdRef.current = record.id;
      currentProjectNameRef.current = record.name;

      const audio = record.audioBlob
        ? new File([record.audioBlob], record.audioName || 'audio.mp3', { type: record.audioType || record.audioBlob.type || 'audio/mpeg' })
        : (record.project.state.audio?.dataUrl?.startsWith('data:') ? await projectAssetToFile(record.project.state.audio) : null);
      const chromaBackground = record.chromaBackgroundBlob
        ? new File([record.chromaBackgroundBlob], record.chromaBackgroundName || 'background.png', { type: record.chromaBackgroundType || record.chromaBackgroundBlob.type || 'image/png' })
        : (record.project.state.chromaBackground?.dataUrl?.startsWith('data:') ? await projectAssetToFile(record.project.state.chromaBackground) : null);

      removeAudioTrack();
      handleChromaBackgroundClear();

      // 1) Electron disk video path exists and is readable via autofx-media://
      if (record.mediaUrl && record.videoPath) {
        const pending: PendingProjectRestore = {
          project: record.project,
          video: null,
          audio,
          chromaBackground,
        };
        pendingProjectRestoreRef.current = pending;
        handleMediaUrl(record.mediaUrl, record.videoPath, record.videoName || record.project.video.name, pending, { preserveProjectId: true });
        return;
      }

      // 2) Web / IndexedDB raw video Blob exists
      if (record.videoBlob) {
        const videoFile = new File(
          [record.videoBlob],
          record.videoName || record.project.video.name || 'video.mp4',
          { type: record.videoType || record.videoBlob.type || 'video/mp4', lastModified: record.videoLastModified || Date.now() },
        );
        const pending: PendingProjectRestore = {
          project: record.project,
          video: videoFile,
          audio,
          chromaBackground,
        };
        pendingProjectRestoreRef.current = pending;
        handleFile(videoFile, pending, { videoPath: record.videoPath, preserveProjectId: true });
        return;
      }

      // 3) Legacy embedded base64 dataUrl fallback
      if (record.project.video?.dataUrl?.startsWith('data:')) {
        const videoFile = await projectAssetToFile(record.project.video);
        const pending: PendingProjectRestore = {
          project: record.project,
          video: videoFile,
          audio,
          chromaBackground,
        };
        pendingProjectRestoreRef.current = pending;
        handleFile(videoFile, pending, { videoPath: record.videoPath, preserveProjectId: true });
        return;
      }

      // 4) Video file was moved or deleted on disk — preserve all project VFX/timeline/tracking data and offer relink!
      setMissingVideoState({
        projectId: record.id,
        projectName: record.name,
        previousVideoName: record.videoName || record.project.video.name || 'video.mp4',
        project: record.project,
      });
      setIsOpeningProject(false);
    } catch (error) {
      setIsOpeningProject(false);
      setProjectError(error instanceof Error ? `No se pudo abrir el proyecto reciente: ${error.message}` : 'No se pudo abrir el proyecto reciente.');
    }
  };

  const applyRelinkedVideo = async (
    targetProjectId: string,
    payload: { mediaUrl?: string; videoPath: string; file?: File; name: string },
  ) => {
    setIsOpeningProject(true);
    setProjectError(null);
    try {
      const updated = await relinkProjectVideoPersistent(targetProjectId, {
        videoPath: payload.videoPath,
        videoName: payload.name,
        videoBlob: payload.file ?? null,
        videoType: payload.file?.type || 'video/mp4',
        videoLastModified: payload.file?.lastModified || Date.now(),
      });
      const record = updated ?? (await loadProjectPersistent<AutoFxProject>(targetProjectId));
      if (!record || !record.project) throw new Error('No se encontró el proyecto para revincular.');

      const project = record.project as AutoFxProject;
      currentProjectIdRef.current = record.id;
      currentProjectNameRef.current = record.name;

      const audio = record.audioBlob
        ? new File([record.audioBlob], record.audioName || 'audio.mp3', { type: record.audioType || record.audioBlob.type || 'audio/mpeg' })
        : null;
      const chromaBackground = record.chromaBackgroundBlob
        ? new File([record.chromaBackgroundBlob], record.chromaBackgroundName || 'background.png', { type: record.chromaBackgroundType || record.chromaBackgroundBlob.type || 'image/png' })
        : null;

      setMissingVideoState(null);
      await refreshRecentProjects();

      const pending: PendingProjectRestore = {
        project: {
          ...project,
          video: { ...project.video, name: payload.name },
        },
        video: payload.file ?? null,
        audio,
        chromaBackground,
      };
      pendingProjectRestoreRef.current = pending;

      if (payload.mediaUrl && payload.videoPath) {
        handleMediaUrl(payload.mediaUrl, payload.videoPath, payload.name, pending, { preserveProjectId: true });
      } else if (payload.file) {
        handleFile(payload.file, pending, { videoPath: payload.videoPath, preserveProjectId: true });
      }
      setAutoEditToast(language === 'es' ? 'Video relocalizado y proyecto restaurado con todos tus efectos.' : 'Video relinked and project restored with all effects.');
      if (autoEditToastTimerRef.current !== null) window.clearTimeout(autoEditToastTimerRef.current);
      autoEditToastTimerRef.current = window.setTimeout(() => setAutoEditToast(''), 3500);
    } catch (error) {
      setIsOpeningProject(false);
      setProjectError(error instanceof Error ? `No se pudo relocalizar el video: ${error.message}` : 'No se pudo relocalizar el video.');
    }
  };

  const handleRelinkVideoClick = async (targetProjectId?: string) => {
    const id = targetProjectId || missingVideoState?.projectId || currentProjectIdRef.current;
    if (!id) return;
    relinkTargetIdRef.current = id;
    if (isElectronProjectsAvailable()) {
      try {
        const picked = await pickVideoElectron();
        if (picked && !picked.canceled && picked.filePath && picked.mediaUrl) {
          await applyRelinkedVideo(id, {
            mediaUrl: picked.mediaUrl,
            videoPath: picked.filePath,
            name: picked.name,
          });
        }
        return;
      } catch {
        // Fallback to standard file input below.
      }
    }
    relinkFileInputRef.current?.click();
  };

  const estimatedExportBytes = ((EXPORT_QUALITY_BITRATES[exportQuality] + 256_000) * editDuration) / 8;
  const hasSaveFilePicker = typeof window !== 'undefined' && typeof (window as WindowWithSavePicker).showSaveFilePicker === 'function';
  const showLiveUpdateModal = updateStatus.state !== 'idle' && !updateModalDismissed;

  useEffect(() => {
    renderDirtyRef.current = true;
  }, [activeFilter, activeOverlay, activeVfx, chromaBackgroundName, chromaEdgeSmoothness, chromaEnabled, chromaEyedropperActive, chromaKeyColor, chromaSimilarity, hasVideo, isExporting, muzzleRelightingEnabled, objectRemovalDraft, pendingTelekinesis, previewPlaybackQuality, projectAspectRatio, selectedVfxMarkId, segments, shakeIntensity, vfxMarks]);

  return (
    <div className="flex h-full flex-col bg-night-950 font-body">
      <Header
        onUploadClick={() => void handleVideoUploadClick()}
        onFormatClick={() => setIsAspectRatioModalOpen(true)}
        onSettingsClick={() => setIsSettingsOpen(true)}
        language={language}
        onSaveProject={() => void handleSaveProject()}
        onOpenProject={() => projectFileInputRef.current?.click()}
        isProjectBusy={isExporting || isOpeningProject || isSavingProject}
        canSaveProject={hasVideo && duration > 0}
        onExportClick={() => {
          setExportError(null);
          setIsExportSettingsOpen(true);
        }}
        hasVideo={hasVideo && segments.length > 0}
        isExporting={isExporting}
        updateReady={updateReady}
        onRestartAndUpdate={() => void window.autoFxUpdater?.restartAndInstall()}
      />
      {autoEditToast && (
        <div role="status" aria-live="polite" className="fixed right-4 top-16 z-[80] flex max-w-[min(92vw,34rem)] items-start gap-3 rounded-xl border border-neon-cyan/40 bg-night-900/95 px-4 py-3 text-xs text-cyan-50 shadow-2xl backdrop-blur">
          <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-neon-cyan" />
          <p className="min-w-0 flex-1 leading-relaxed">{autoEditToast}</p>
          <button type="button" onClick={() => setAutoEditToast('')} aria-label={language === 'es' ? 'Cerrar resumen' : 'Dismiss summary'} className="rounded p-0.5 text-gray-500 transition hover:bg-white/10 hover:text-white"><X className="h-3.5 w-3.5" /></button>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/webm,video/*"
        className="hidden"
        onChange={onFileInputChange}
      />
      <input
        ref={mediaBinInputRef}
        type="file"
        accept="video/*,audio/*,image/*"
        multiple
        className="hidden"
        onChange={onMediaInputChange}
      />
      <input
        ref={projectFileInputRef}
        type="file"
        accept=".afx,.autofx.json,application/json"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void handleOpenProjectFile(file);
          event.target.value = '';
        }}
      />
      <input
        ref={relinkFileInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime,video/*"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          const targetId = relinkTargetIdRef.current;
          if (file && targetId) {
            void applyRelinkedVideo(targetId, {
              videoPath: getElectronVideoPath(file),
              file,
              name: file.name,
            });
          }
          event.target.value = '';
        }}
      />
      {projectError && (
        <p role="alert" className="border-b border-red-500/30 bg-red-950/50 px-4 py-2 text-center text-xs text-red-300">
          {projectError}
        </p>
      )}
      {missingVideoState && (
        <div role="alert" className="flex flex-wrap items-center justify-center gap-3 border-b border-amber-500/40 bg-amber-950/60 px-4 py-2.5 text-xs text-amber-100">
          <AlertTriangle className="h-4 w-4 flex-shrink-0 text-amber-300" />
          <span>
            {language === 'es'
              ? `El video “${missingVideoState.previousVideoName}” del proyecto “${missingVideoState.projectName}” fue movido o eliminado. Tus efectos, cortes y tracking siguen intactos.`
              : `Video “${missingVideoState.previousVideoName}” for project “${missingVideoState.projectName}” was moved or deleted. Your VFX, cuts and tracking are intact.`}
          </span>
          <button
            type="button"
            onClick={() => void handleRelinkVideoClick(missingVideoState.projectId)}
            className="rounded-md border border-amber-400/60 bg-amber-500/20 px-3 py-1 font-semibold text-amber-50 transition hover:bg-amber-500/35"
          >
            {language === 'es' ? 'Relocalizar video' : 'Relink video'}
          </button>
          <button
            type="button"
            onClick={() => setMissingVideoState(null)}
            aria-label={language === 'es' ? 'Cerrar aviso' : 'Dismiss'}
            className="rounded p-1 text-amber-300/70 hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      {autoSaveAvailable && (
        <div className="flex items-center justify-center gap-3 border-b border-neon-cyan/20 bg-neon-cyan/5 px-4 py-2 text-xs text-cyan-100">
          <span>{language === 'es' ? 'Hay un proyecto guardado automáticamente' : 'An autosaved project is available'}{autoSaveTimestamp ? ` · ${new Date(autoSaveTimestamp).toLocaleString(language === 'es' ? 'es' : 'en')}` : ''}</span>
          <button type="button" onClick={restoreAutoSave} className="rounded border border-neon-cyan/40 px-2 py-1 font-semibold hover:bg-neon-cyan/15">{language === 'es' ? 'Restaurar' : 'Restore'}</button>
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <section className={`flex w-full flex-shrink-0 flex-col border-b border-night-700 bg-night-900/70 transition-all md:h-full md:border-b-0 md:border-r ${isMediaBinCollapsed ? 'h-10 md:w-11' : 'h-56 md:w-[20rem] lg:w-[21.5rem] xl:w-[23rem]'}`} aria-label="Pestañas de espacio de trabajo">
          {isMediaBinCollapsed ? (
            <button type="button" onClick={() => setIsMediaBinCollapsed(false)} aria-expanded={false} aria-label="Expandir panel del espacio de trabajo" title="Expandir panel" className="flex h-full w-full items-center justify-center text-gray-400 transition hover:bg-night-800 hover:text-white">
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <>
              <nav className="flex h-10 flex-shrink-0 items-stretch gap-0.5 overflow-x-auto border-b border-night-700 px-1" aria-label="Paneles principales">
                {([
                  ['media', 'Medios'], ['audio', 'Audio'], ['titles', 'Títulos'], ['vfx', 'Efectos'], ['weapons', 'Armas IA'], ['bodytrack', 'Track IA'], ['filmora', 'Cine Pro'], ['filters', 'LUTs'], ['chroma', 'Chroma'], ['tools', 'Herram.'],
                ] as Array<[WorkspaceTab, string]>).map(([tab, label]) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => changeWorkspaceTab(tab)}
                    aria-pressed={workspaceTab === tab}
                    className={`min-w-fit flex-1 whitespace-nowrap border-b-2 px-1.5 text-[10px] font-semibold transition ${
                      workspaceTab === tab
                        ? tab === 'weapons'
                          ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                          : 'border-neon-cyan bg-neon-cyan/10 text-cyan-100'
                        : tab === 'weapons'
                          ? 'border-transparent text-amber-300/90 hover:bg-amber-500/10 hover:text-amber-100'
                          : 'border-transparent text-gray-400 hover:bg-night-800 hover:text-gray-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
                <button type="button" onClick={() => setIsMediaBinCollapsed(true)} aria-expanded={true} aria-label="Contraer panel del espacio de trabajo" title="Contraer panel" className="ml-0.5 flex w-6 flex-shrink-0 items-center justify-center text-gray-500 transition hover:bg-night-800 hover:text-white">
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
              </nav>
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                {workspaceTab === 'media' && (
        <aside
          onDragEnter={(event) => { event.preventDefault(); setIsMediaBinDragOver(true); }}
          onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; }}
          onDragLeave={(event) => {
            const related = event.relatedTarget;
            if (!(related instanceof Node) || !event.currentTarget.contains(related)) setIsMediaBinDragOver(false);
          }}
          onDrop={handleMediaBinDrop}
          className={`flex h-full min-h-0 w-full flex-shrink-0 flex-col border-b border-night-700 transition-colors ${isMediaBinDragOver ? 'bg-neon-blue/10' : ''}`}
        >
          <div className="flex items-center justify-between border-b border-night-700 px-3 py-3">
            <div className="min-w-0">
              <h2 className="text-xs font-semibold uppercase tracking-widest text-gray-200">Medios del Proyecto</h2>
              <p className="mt-0.5 text-[10px] text-gray-500">{projectMedia.length} archivos · arrastra a la línea de tiempo</p>
            </div>
            <button
              type="button"
              onClick={() => mediaBinInputRef.current?.click()}
              className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-md border border-night-600 bg-night-800 text-neon-cyan transition hover:border-neon-cyan/60 hover:text-white"
              title="Agregar videos, música e imágenes"
              aria-label="Agregar medios"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          {mediaBinMessage && <p role="status" className="px-3 pt-2 text-[10px] text-amber-200">{mediaBinMessage}</p>}
          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2">
            {projectMedia.length === 0 ? (
              <button
                type="button"
                onClick={() => mediaBinInputRef.current?.click()}
                className="flex h-full min-h-20 w-full flex-col items-center justify-center rounded-lg border border-dashed border-night-600 px-3 text-center text-[11px] text-gray-500 transition hover:border-neon-cyan/50 hover:text-gray-300"
              >
                <Plus className="mb-1 h-4 w-4 text-neon-cyan" />
                Agrega o suelta aquí tus videos, música e imágenes
              </button>
            ) : projectMedia.map((item) => {
              const Icon = item.kind === 'video' ? Film : item.kind === 'audio' ? Music2 : ImageIcon;
              const actionLabel = item.kind === 'video' ? 'Abrir video en la línea de tiempo' : item.kind === 'audio' ? 'Agregar a la pista Música' : 'Usar como fondo de Chroma Key';
              return (
                <div
                  key={item.id}
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = 'copy';
                    event.dataTransfer.setData('application/x-autofx-media-id', String(item.id));
                    event.dataTransfer.setData('text/plain', item.file.name);
                  }}
                  className="group flex min-w-0 items-center gap-2 rounded-md border border-transparent bg-night-850 px-2 py-2 transition hover:border-night-600 hover:bg-night-800"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (item.kind === 'video') handleFile(item.file);
                      else if (item.kind === 'audio') handleAudioSelect(item.file);
                      else handleChromaBackgroundSelect(item.file);
                    }}
                    title={actionLabel}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    {item.kind === 'image' ? (
                      <img src={item.url} alt="" className="h-9 w-9 flex-shrink-0 rounded object-cover" />
                    ) : (
                      <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded bg-night-700 text-neon-cyan">
                        <Icon className="h-4 w-4" />
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11px] font-medium text-gray-200">{item.file.name}</span>
                      <span className="mt-0.5 block text-[10px] capitalize text-gray-500">{item.kind} · {formatMediaSize(item.file.size)}</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeMediaItem(item.id)}
                    className="rounded p-1 text-gray-600 opacity-0 transition hover:text-red-300 group-hover:opacity-100 focus:opacity-100"
                    title="Quitar del proyecto"
                    aria-label={`Quitar ${item.file.name} de medios del proyecto`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
          {projectMedia.length > 0 && <p className="border-t border-night-700 px-3 py-2 text-[10px] text-gray-500">Clic para cargar · arrastra a Video o Música</p>}
        </aside>
                )}
        {workspaceTab === 'weapons' && (
          <div className="h-full min-h-0 overflow-y-auto bg-night-900/80 p-3">
            <AutoWeaponPanel
              settings={autoWeapon}
              hasVideo={hasVideo && !!duration}
              poseAiStatus={poseAiStatus}
              isSelectedOnCanvas={!!selectedStudioEffectId?.startsWith('auto-weapon:')}
              onSelectOnCanvas={() => {
                setSelectedStudioEffectId('auto-weapon:0');
                setSelectedVfxMarkId(null);
                setSelectedSegmentId(null);
                setSelectedAudioClipId(null);
                setActiveVfx(null);
                renderDirtyRef.current = true;
              }}
              onChange={(patch) => {
                setAutoWeapon((prev) => {
                  const playheadTime = videoRef.current?.currentTime ?? currentTime;
                  const next = normalizeAutoWeapon({
                    ...prev,
                    ...patch,
                    ...(!prev.enabled && patch.enabled ? { startTime: patch.startTime ?? playheadTime } : {}),
                  });
                  if (!prev.enabled && next.enabled) {
                    lastPoseInferenceTimeRef.current = Number.NaN;
                    setSelectedStudioEffectId('auto-weapon:0');
                    setSelectedVfxMarkId(null);
                    setSelectedSegmentId(null);
                    setSelectedAudioClipId(null);
                  }
                  return next;
                });
                renderDirtyRef.current = true;
              }}
              onFireNow={handleAutoWeaponFireNow}
              onEjectCasingsNow={handleAutoWeaponEjectCasingsNow}
            />
          </div>
        )}
        {workspaceTab === 'bodytrack' && (
          <div className="h-full min-h-0 overflow-y-auto bg-night-900/80 p-3">
            <BodyTrackerPanel
              settings={bodyTrackerSettings}
              status={bodyTrackerStatus}
              error={bodyTrackerError}
              delegate={bodyTrackerDelegate}
              hasVideo={hasVideo && !!duration}
              onChange={handleBodyTrackerChange}
              onSelectCustomOverlay={handleBodyTrackerOverlayFile}
            />
          </div>
        )}
        {workspaceTab === 'filmora' && (
          <FilmoraProPanel
            state={filmoraState}
            playheadTime={currentTime}
            hasVideo={hasVideo && !!duration}
            onChange={handleFilmoraChange}
            onReset={handleFilmoraReset}
          />
        )}
        {workspaceTab !== 'media' && workspaceTab !== 'weapons' && workspaceTab !== 'bodytrack' && workspaceTab !== 'filmora' && (
        <EffectsPanel
          language={language}
          activeTab={(workspaceTab === 'filters' ? 'auto' : workspaceTab) as EffectsPanelTab}
          activeEditorTool={activeEditorTool}
          onEditorToolChange={selectAfterEffectsTool}
          autoEditStyle={autoEditStyle}
          onAutoEditStyleChange={setAutoEditStyle}
          hasVideo={hasVideo && !!duration}
          playheadTime={currentTime}
          clipDuration={duration}
          autoEditBusy={isAutoEditing}
          autoEditMessage={autoEditMessage}
          autoEditProgress={autoEditProgress}
          faceTrackingStatus={faceTrackingStatus}
          faceTrackingError={faceTrackingError}
          activeFilter={activeFilter}
          activeOverlay={activeOverlay}
          activeVfx={activeVfx}
          activeWeapon={activeWeapon}
          activeBurstMode={activeBurstMode}
          activeFiringAngle={activeFiringAngle}
          selectedPresetId={activeHollywoodPreset?.id ?? null}
          selectedMuzzlePresetId={selectedMuzzlePresetId}
          onMuzzlePresetSelect={(preset: MuzzlePreset500 | null) => {
            setSelectedMuzzlePresetId(preset?.id ?? null);
            if (preset) {
              setSelectedAction50Preset(null);
              setActiveHollywoodPreset(null);
              setSelectedStudioEffectId(null);
              setActiveVfx('muzzle');
              setActiveWeapon(preset.weapon);
              setShakeIntensity((prev) => Math.max(prev, Math.round(preset.cameraShake * 35)));
              playMuzzleCategorySound(preset.category, preset.weapon, preset.seed, activeBurstMode);
            }
          }}
          activeEyeVfxMode={activeEyeVfxMode}
          onEyeVfxModeChange={setActiveEyeVfxMode}
          horrorEyeColor={horrorEyeColor}
          onHorrorEyeColorChange={(patch) => {
            const playheadTime = videoRef.current?.currentTime ?? currentTime;
            setHorrorEyeColor((prev) => normalizeHorrorEyeColor({
              ...prev,
              ...patch,
              ...(!prev.enabled && patch.enabled ? { startTime: patch.startTime ?? playheadTime } : {}),
            }));
            renderDirtyRef.current = true;
          }}
          onFocusEyes={handleFocusEyes}
          levitation={levitation}
          subjectAiStatus={subjectAiStatus}
          onLevitationChange={(patch) => {
            setLevitation((prev) => {
              const playheadTime = videoRef.current?.currentTime ?? currentTime;
              const next = normalizeLevitation({
                ...prev,
                ...patch,
                ...(!prev.enabled && patch.enabled ? { startTime: patch.startTime ?? playheadTime } : {}),
              });
              if (!prev.enabled && next.enabled) lastSubjectInferenceTimeRef.current = Number.NaN;
              return next;
            });
            renderDirtyRef.current = true;
          }}
          fireHands={fireHands}
          poseAiStatus={poseAiStatus}
          firePinArmed={firePinArmed}
          onFireHandsChange={(patch) => {
            const playheadTime = videoRef.current?.currentTime ?? 0;
            setFireHands((prev) => {
              const restartBodyRange = (!prev.enabled && patch.enabled === true)
                || patch.placementMode === 'body';
              const preserveDisabledBodyRange = patch.enabled === false
                && prev.enabled
                && prev.placementMode === 'body'
                && !prev.bodyClips?.length;
              const resetBodyClips = !preserveDisabledBodyRange
                && (restartBodyRange || typeof patch.startTime === 'number' || typeof patch.duration === 'number');
              const next = normalizeFireHands({
                ...prev,
                ...patch,
                ...(restartBodyRange ? { startTime: playheadTime } : {}),
                ...(preserveDisabledBodyRange ? { bodyClips: [{ id: 0, startTime: prev.startTime, duration: prev.duration }] } : {}),
                ...(resetBodyClips ? { bodyClips: undefined } : {}),
              });
              if (!isFireHandsActiveAtTime(prev, playheadTime) && isFireHandsActiveAtTime(next, playheadTime)) {
                lastPoseInferenceTimeRef.current = Number.NaN;
                lastSubjectInferenceTimeRef.current = Number.NaN;
                lastFaceVideoFrameTimeRef.current = null;
              } else if (!prev.faceLight && next.faceLight && next.enabled) {
                lastFaceVideoFrameTimeRef.current = null;
              }
              return next;
            });
            renderDirtyRef.current = true;
          }}
          onToggleFirePinArmed={() => {
            const next = !firePinArmed;
            setFirePinArmed(next);
            if (next) {
              setBulletBloodArmed(false);
              setSelectedStudioEffectId(null);
              setFireHands((firePrev) => ({ ...firePrev, enabled: true, placementMode: 'pins' }));
            }
          }}
          onClearFirePins={() => {
            setFireHands((prev) => ({ ...prev, pins: [] }));
            setFirePinArmed(false);
            if (selectedStudioEffectIdRef.current?.startsWith('fire-pin:')) setSelectedStudioEffectId(null);
            renderDirtyRef.current = true;
          }}
          bulletBlood={bulletBlood}
          bulletBloodArmed={bulletBloodArmed}
          onBulletBloodChange={(patch) => {
            setBulletBlood((prev) => normalizeBulletBlood({ ...prev, ...patch }));
            lastFaceVideoFrameTimeRef.current = null;
            lastPoseInferenceTimeRef.current = Number.NaN;
            renderDirtyRef.current = true;
          }}
          onToggleBulletBloodArmed={() => {
            const next = !bulletBloodArmed;
            setBulletBloodArmed(next);
            if (next) setFirePinArmed(false);
          }}
          onAddBulletBloodZone={(zone) => {
            const placementTime = videoRef.current?.currentTime ?? 0;
            const wound = {
              ...createPresetBulletWound(zone, placementTime, bulletBloodRef.current.defaultStyle, 1.0),
              duration: bulletBloodRef.current.duration,
            };
            setBulletBlood((prev) => ({ ...prev, enabled: true, wounds: [...prev.wounds, wound] }));
            setSelectedStudioEffectId(`blood-wound:${wound.id}`);
            setSelectedVfxMarkId(null);
            setSelectedSegmentId(null);
            setSelectedAudioClipId(null);
            lastFaceVideoFrameTimeRef.current = null;
            lastPoseInferenceTimeRef.current = Number.NaN;
            renderDirtyRef.current = true;
          }}
          onClearBulletBlood={() => {
            setBulletBlood((prev) => ({ ...prev, wounds: [] }));
            setBulletBloodArmed(false);
            if (selectedStudioEffectIdRef.current?.startsWith('blood-wound:')) setSelectedStudioEffectId(null);
            renderDirtyRef.current = true;
          }}
          teleport={teleport}
          onTeleportChange={(patch) => {
            setTeleport((prev) => {
              const playheadTime = videoRef.current?.currentTime ?? currentTime;
              const activating = !prev.enabled && patch.enabled === true;
              const next = normalizeTeleport({
                ...prev,
                ...patch,
                ...(activating ? {
                  startTime: patch.startTime ?? playheadTime,
                  triggerAt: patch.triggerAt ?? playheadTime,
                } : {}),
              });
              if (!prev.enabled && next.enabled) {
                lastSubjectInferenceTimeRef.current = Number.NaN;
                lastPoseInferenceTimeRef.current = Number.NaN;
              }
              return next;
            });
            renderDirtyRef.current = true;
          }}
          onTeleportTriggerNow={() => {
            const liveFxTime = videoRef.current?.currentTime ?? currentTime;
            setTeleport((prev) => normalizeTeleport({
              ...prev,
              enabled: true,
              mode: prev.mode === 'manual' ? 'blink' : prev.mode,
              startTime: liveFxTime,
              triggerAt: liveFxTime,
            }));
            lastSubjectInferenceTimeRef.current = Number.NaN;
            renderDirtyRef.current = true;
          }}
          horrorFx={horrorFx}
          onHorrorFxChange={(patch) => {
            setHorrorFx((prev) => {
              const playheadTime = videoRef.current?.currentTime ?? currentTime;
              const next = normalizeHorrorFx({
                ...prev,
                ...patch,
                ...(!prev.enabled && patch.enabled ? { startTime: patch.startTime ?? playheadTime } : {}),
              });
              if (!prev.enabled && next.enabled) {
                lastFaceVideoFrameTimeRef.current = null;
                lastPoseInferenceTimeRef.current = Number.NaN;
                lastSubjectInferenceTimeRef.current = Number.NaN;
              }
              return next;
            });
            renderDirtyRef.current = true;
          }}
          autoWeapon={autoWeapon}
          onAutoWeaponChange={(patch) => {
            setAutoWeapon((prev) => {
              const playheadTime = videoRef.current?.currentTime ?? currentTime;
              const next = normalizeAutoWeapon({
                ...prev,
                ...patch,
                ...(!prev.enabled && patch.enabled ? { startTime: patch.startTime ?? playheadTime } : {}),
              });
              if (!prev.enabled && next.enabled) {
                lastPoseInferenceTimeRef.current = Number.NaN;
                setSelectedStudioEffectId('auto-weapon:0');
                setSelectedVfxMarkId(null);
                setSelectedSegmentId(null);
                setSelectedAudioClipId(null);
              }
              return next;
            });
            renderDirtyRef.current = true;
          }}
          onAutoWeaponFireNow={handleAutoWeaponFireNow}
          onAutoWeaponEjectCasingsNow={handleAutoWeaponEjectCasingsNow}
          onSelectAutoWeaponOnCanvas={() => {
            setSelectedStudioEffectId('auto-weapon:0');
            setSelectedVfxMarkId(null);
            setSelectedSegmentId(null);
            setSelectedAudioClipId(null);
            setActiveVfx(null);
            renderDirtyRef.current = true;
          }}
          isAutoWeaponSelectedOnCanvas={!!selectedStudioEffectId?.startsWith('auto-weapon:')}
          backgroundChanger={backgroundChanger}
          onBackgroundChangerChange={(patch) => {
            setBackgroundChanger((prev) => ({ ...prev, ...patch }));
            renderDirtyRef.current = true;
          }}
          qualityEnhancer={qualityEnhancer}
          onQualityEnhancerChange={(patch) => {
            setQualityEnhancer((prev) => ({ ...prev, ...patch }));
            renderDirtyRef.current = true;
          }}
          cinemaPacks={cinemaPacks}
          onCinemaPackChange={(id: CinemaPackId, patch) => {
            setCinemaPacks((prev) => ({
              ...prev,
              [id]: { ...prev[id], ...patch },
            }));
            renderDirtyRef.current = true;
          }}
          onEnableAllCinemaPacks={() => {
            setCinemaPacks(normalizeCinemaPacks(DEFAULT_CINEMA_PACKS));
            renderDirtyRef.current = true;
          }}
          selectedAction50Id={selectedAction50Preset?.id ?? null}
          onAction50Select={(preset) => {
            setSelectedAction50Preset(preset);
            if (preset) {
              setActiveHollywoodPreset(null);
              setSelectedMuzzlePresetId(null);
              setSelectedStudioEffectId(null);
              setActiveVfx(preset.vfx);
              if (preset.weapon) setActiveWeapon(preset.weapon);
              if (preset.burstMode) setActiveBurstMode(preset.burstMode);
              if (preset.firingAngle) setActiveFiringAngle(preset.firingAngle);
              setAutomaticEffectIntegration(true);
              playActionPack50Sound({
                soundType: preset.soundType,
                weapon: preset.weapon,
                burstMode: preset.burstMode,
                seed: preset.seed,
                tag: preset.tag,
              });
            }
          }}
          mochaOpenCvStatus={mochaOpenCvStatus}
          mochaDrawMode={mochaDrawMode}
          mochaDraftCornerCount={mochaDraftCorners.length}
          mochaIsTracking={mochaTrackingMarkId !== null && mochaTrackingMarkId === selectedVfxMarkId}
          mochaIsLost={vfxMarks.find((m) => m.id === selectedVfxMarkId)?.mochaTrack?.status === 'lost'}
          mochaHasQuad={!!vfxMarks.find((m) => m.id === selectedVfxMarkId)?.mochaTrack}
          mochaTrackedPoints={vfxMarks.find((m) => m.id === selectedVfxMarkId)?.mochaTrack?.trackedPoints ?? 0}
          mochaKeyframeCount={vfxMarks.find((m) => m.id === selectedVfxMarkId)?.mochaTrack?.keyframes.length ?? 0}
          mochaStatusMessage={mochaStatusMessage}
          mochaHasSelectedMark={vfxMarks.some((mark) => mark.id === selectedVfxMarkId)}
          mochaHasAnyMark={vfxMarks.length > 0}
          onMochaAutoTrack={() => void startMochaAutoOneClick()}
          onMochaStartDraw={startMochaDrawQuad}
          onMochaCancelDraw={cancelMochaDrawQuad}
          onMochaTrack={() => void startMochaTrack()}
          onMochaStop={stopMochaTrack}
          onMochaClearTrack={clearMochaTrack}
          onMochaImportTrackingData={importMochaTrackingData}
          onMochaExportJson={() => downloadMochaExchange('json')}
          onMochaExportAfterEffects={() => downloadMochaExchange('jsx')}
          bodyLockZoneLabel={(() => {
            const selected = vfxMarks.find((m) => m.id === selectedVfxMarkId);
            return selected?.bodyAnchor ? BODY_SEGMENT_LABELS_ES[selected.bodyAnchor.segment] : null;
          })()}
          bodyLockStatus={bodyLockStatus}
          bodyLockBusy={bodyLockBusy}
          showBodySkeletonOverlay={showBodySkeletonOverlay}
          onToggleBodySkeletonOverlay={() => {
            setShowBodySkeletonOverlay((prev) => !prev);
            lastPoseInferenceTimeRef.current = Number.NaN;
            renderDirtyRef.current = true;
          }}
          onLockSelectedMarkToBody={() => void lockSelectedMarkToBody()}
          onUnlockSelectedMarkFromBody={unlockSelectedMarkFromBody}
          selectedMarkBodySettings={(() => {
            const selected = vfxMarks.find((m) => m.id === selectedVfxMarkId);
            if (!selected) return null;
            return {
              hasBodyAnchor: !!selected.bodyAnchor,
              layerOrder: (selected.layerOrder ?? 'auto') as VfxLayerOrder,
              bodyOffsetX: Math.round(selected.bodyOffsetX ?? 0),
              bodyOffsetY: Math.round(selected.bodyOffsetY ?? 0),
              bodySmoothing: selected.bodySmoothing ?? 0,
              followRotation: selected.followRotation !== false,
              followScale: selected.followScale !== false,
              hybridPixelLock: selected.hybridPixelLock !== false,
              opacity: selected.opacity ?? 1,
              blendMode: (selected.blendMode ?? 'normal') as VfxBlendMode,
            };
          })()}
          bodyBakeBusy={bodyBakeBusy}
          onSnapSelectedMarkToBodyZone={(zone) => void snapSelectedMarkToBodyZone(zone)}
          onUpdateSelectedMarkProps={updateSelectedMarkProps}
          onMirrorSelectedMark={mirrorSelectedMarkToOppositeSide}
          onSnapSelectedMarkTiming={snapSelectedMarkTiming}
          onBakeBodyTrack={() => void bakeSelectedBodyTrackToKeyframes()}
          onCancelBodyBake={cancelBodyTrackBake}
          motionTrackEnabled={motionTrackEnabled}
          automaticEffectIntegration={automaticEffectIntegration}
          muzzleRelightingEnabled={muzzleRelightingEnabled}
          chromaEnabled={chromaEnabled}
          chromaKeyColor={chromaKeyColor}
          chromaPreset={chromaPreset}
          chromaSimilarity={chromaSimilarity}
          chromaEdgeSmoothness={chromaEdgeSmoothness}
          chromaEyedropperActive={chromaEyedropperActive}
          chromaBackgroundName={chromaBackgroundName}
          studioAudioSettings={studioAudioSettings}
          onFilterChange={(id) => {
            setActiveFilter(id);
            latestTrackingFrameRef.current = null;
            recalibrateTrackersRef.current = true;
          }}
          onOverlayChange={(id) => {
            setActiveOverlay(id);
            latestTrackingFrameRef.current = null;
            recalibrateTrackersRef.current = true;
          }}
          onWeaponChange={(weapon) => {
            setActiveWeapon(weapon);
            setActiveHollywoodPreset(null);
          }}
          onBurstModeChange={setActiveBurstMode}
          onFiringAngleChange={(angle) => {
            setActiveFiringAngle(angle);
            setActiveHollywoodPreset(null);
          }}
          onPresetSelect={(preset) => {
            pendingKeyframePathRef.current = null;
            setPendingKeyframePathMarkId(null);
            setSelectedAction50Preset(null);
            setActiveHollywoodPreset(preset);
            if (preset) {
              setAutomaticEffectIntegration(true);
              setActiveVfx(preset.effect);
              setSelectedStudioEffectId(null);
              setSelectedSegmentId(null);
              setSelectedAudioClipId(null);
              if (preset.weapon) setActiveWeapon(preset.weapon);
              if (preset.firingAngle) setActiveFiringAngle(preset.firingAngle);
              setSelectedVfxMarkId(null);
              setPendingTelekinesis(null);
            }
          }}
          onMotionTrackChange={(enabled) => {
            setMotionTrackEnabled(enabled);
            latestTrackingFrameRef.current = null;
          }}
          onMuzzleRelightingChange={setMuzzleRelightingEnabled}
          onChromaEnabledChange={(enabled) => {
            setChromaEnabled(enabled);
            if (!enabled) setChromaEyedropperActive(false);
          }}
          onChromaPresetChange={setChromaPresetValue}
          onChromaSimilarityChange={setChromaSimilarity}
          onChromaEdgeSmoothnessChange={setChromaEdgeSmoothness}
          onChromaEyedropperClick={handleChromaEyedropperClick}
          onChromaBackgroundSelect={handleChromaBackgroundSelect}
          onChromaBackgroundClear={handleChromaBackgroundClear}
          onStudioAudioEngineChange={changeStudioAudioEngine}
          onStudioAudioStrengthChange={changeStudioAudioStrength}
          onEnableAllStudioAudioPacks={enableAllStudioAudioPacks}
          onStudioAudioPresetChange={changeStudioAudioPreset}
          onStudioAudioSettingsChange={changeStudioAudioSettings}
          objectRemovalMode={objectRemovalMode}
          objectRemovalBrushSize={objectRemovalBrushSize}
          onObjectRemovalModeChange={setObjectRemovalMode}
          onObjectRemovalBrushSizeChange={setObjectRemovalBrushSize}
          titlePlacementArmed={titlePlacementArmed}
          selectedTitleId={vfxMarks.find((mark) => mark.id === selectedVfxMarkId && mark.vfx === 'title')?.id ?? null}
          selectedTitle={vfxMarks.find((mark) => mark.id === selectedVfxMarkId && mark.vfx === 'title')?.title ?? null}
          selectedMarkDuration={(() => {
            const selected = vfxMarks.find((mark) => mark.id === selectedVfxMarkId);
            if (!selected) return null;
            const maxDuration = Math.max(0.2, duration - selected.time);
            const selectedDuration = getVfxMarkDuration(selected);
            return Math.max(0.2, Math.min(maxDuration, selectedDuration));
          })()}
          selectedMarkMaxDuration={(() => {
            const selected = vfxMarks.find((mark) => mark.id === selectedVfxMarkId);
            return selected ? Math.max(0.2, duration - selected.time) : 0.2;
          })()}
          selectedMarkKeyframeCount={vfxMarks.find((mark) => mark.id === selectedVfxMarkId)?.keyframes?.length ?? 0}
          selectedMarkTransform={(() => {
            const selected = vfxMarks.find((mark) => mark.id === selectedVfxMarkId);
            if (!selected) return null;
            const transform = getVfxMarkTransformAtTime(selected, videoRef.current?.currentTime ?? selected.time);
            return {
              rotation: transform.rotation,
              flipX: selected.flipX ?? false,
              flipY: selected.flipY ?? false,
              scale: transform.scale ?? selected.scale ?? 1,
            };
          })()}
          selectedMarkLockStatus={(() => {
            const selected = vfxMarks.find((mark) => mark.id === selectedVfxMarkId);
            if (!selected) return null;
            const transform = getVfxMarkTransformAtTime(selected, videoRef.current?.currentTime ?? selected.time);
            if (transform.mesh && transform.mesh.points.length === 16) {
              return { mode: 'mesh' as const, confidence: Math.round((transform.confidence ?? 1) * 100) };
            }
            const surface = surfaceTargetsRef.current.get(selected.id);
            if (surface) {
              return { mode: 'planar' as const, confidence: Math.round(Math.max(0, Math.min(1, surface.confidence)) * 100) };
            }
            return { mode: 'none' as const, confidence: 0 };
          })()}
          canAutoTrackSelectedMark={vfxMarks.some((mark) => mark.id === selectedVfxMarkId && mark.vfx !== 'title' && mark.vfx !== 'objectRemoval')}
          autoTrackBusy={autoTrackBusy}
          autoTrackProgress={autoTrackProgress}
          autoVfxStage={autoVfxStage}
          autoVfxMessage={autoVfxMessage}
          autoVfxError={autoVfxError}
          onAutoVfxManualCorrection={() => {
            if (!autoVfxError) return;
            setSelectedVfxMarkId(autoVfxError.markId);
            const video = videoRef.current;
            if (video) {
              video.pause();
              video.currentTime = autoVfxError.startTime;
            }
            setCurrentTime(autoVfxError.startTime);
            setIsPlaying(false);
            renderDirtyRef.current = true;
          }}
          pngOverlayPlacementArmed={activeVfx === 'pngOverlay' && pendingPngOverlayRef.current !== null}
          keyframePathPending={pendingKeyframePathMarkId === selectedVfxMarkId}
          onAnimateSelectedMark={armSelectedMarkKeyframePath}
          onAutoTrackSelectedMark={() => void runAutoVfx()}
          onCancelAutoTrack={cancelAutoTrack}
          onImportPngOverlay={(file) => void handlePngOverlayImport(file)}
          onSelectedMarkDurationChange={(nextDuration) => setVfxMarks((previous) => previous.map((mark) => {
            if (mark.id !== selectedVfxMarkId) return mark;
            const maxDuration = Math.max(0.2, duration - mark.time);
            const next = Math.max(0.2, Math.min(maxDuration, nextDuration));
            return mark.vfx === 'title' && mark.title
              ? { ...mark, title: { ...mark.title, duration: next } }
              : { ...mark, duration: next };
          }))}
          onRotateSelectedMark={(degrees) => setVfxMarks((previous) => previous.map((mark) => {
            if (mark.id !== selectedVfxMarkId) return mark;
            if (isBodyAnchorLive(mark)) return { ...mark, rotation: ((mark.rotation ?? 0) + degrees + 360) % 360 };
            const time = videoRef.current?.currentTime ?? mark.time;
            const transform = getVfxMarkTransformAtTime(mark, time);
            return upsertVfxMarkKeyframe(mark, { time, x: transform.x, y: transform.y, scale: transform.scale, rotation: transform.rotation + degrees, affine: transform.affine });
          }))}
          onFlipSelectedMark={(axis) => setVfxMarks((previous) => previous.map((mark) => mark.id === selectedVfxMarkId
            ? axis === 'x' ? { ...mark, flipX: !mark.flipX } : { ...mark, flipY: !mark.flipY }
            : mark))}
          onScaleSelectedMark={(nextScale) => {
            const clamped = Math.max(0.2, Math.min(5, nextScale));
            setVfxMarks((previous) => previous.map((mark) => {
              if (mark.id !== selectedVfxMarkId) return mark;
              if (isBodyAnchorLive(mark)) return { ...mark, scale: clamped };
              const time = videoRef.current?.currentTime ?? mark.time;
              const transform = getVfxMarkTransformAtTime(mark, time);
              const updatedBase = { ...mark, scale: clamped };
              return upsertVfxMarkKeyframe(updatedBase, {
                time,
                x: transform.x,
                y: transform.y,
                scale: clamped,
                rotation: transform.rotation,
                affine: transform.affine,
              });
            }));
            renderDirtyRef.current = true;
          }}
          onPlaceTitle={armTitlePlacement}
          onUpdateSelectedTitle={(patch) => setVfxMarks((previous) => previous.map((mark) => mark.id === selectedVfxMarkId && mark.vfx === 'title' && mark.title ? { ...mark, title: { ...mark.title, ...patch } } : mark))}
          onVfxChange={(id) => {
            if (id !== 'pngOverlay') pendingPngOverlayRef.current = null;
            pendingKeyframePathRef.current = null;
            setPendingKeyframePathMarkId(null);
            titlePlacementArmedRef.current = false;
            pendingTitleRef.current = null;
            setTitlePlacementArmed(false);
            setActiveVfx(id);
            setActiveHollywoodPreset(null);
            setSelectedAction50Preset(null);
            if (id !== null) {
              setAutomaticEffectIntegration(true);
              setSelectedStudioEffectId(null);
              setSelectedSegmentId(null);
              setSelectedAudioClipId(null);
            }
            if (id !== null || !vfxMarks.some((mark) => mark.id === selectedVfxMarkId && mark.vfx === 'title')) setSelectedVfxMarkId(null);
            setPendingTelekinesis(null);
          }}
          onFaceTrackingRetry={() => void ensureFaceLandmarker().catch(() => {})}
          onAutoEdit={() => void handleAutoEdit()}
        />
        )}
              </div>
            </>
          )}
        </section>

        <main className="flex min-h-0 flex-1 flex-col">
          {!isFullscreen && (
            <ViewerToolsBar
              hasVideo={hasVideo}
              zoom={viewerZoom}
              onZoomChange={handleViewerZoomChange}
              onResetView={handleResetViewerView}
              onFocusEyes={handleFocusEyes}
              hasDetectedEyes={hasDetectedEyes}
              panMode={viewerPanMode}
              onTogglePanMode={() => setViewerPanMode((prev) => !prev)}
              onionSkinEnabled={onionSkinEnabled}
              onToggleOnionSkin={() => {
                setOnionSkinEnabled((prev) => {
                  if (!prev) captureOnionFrame();
                  renderDirtyRef.current = true;
                  return !prev;
                });
              }}
              onionSkinOpacity={onionSkinOpacity}
              onOnionSkinOpacityChange={(val) => {
                setOnionSkinOpacity(val);
                renderDirtyRef.current = true;
              }}
              traceTranslucent={traceTranslucent}
              onToggleTraceTranslucent={() => {
                setTraceTranslucent((prev) => !prev);
                renderDirtyRef.current = true;
              }}
              autoAdvanceFrames={autoAdvanceFrames}
              onCycleAutoAdvance={() => setAutoAdvanceFrames((prev) => ((prev + 1) % 4) as 0 | 1 | 2 | 3)}
            />
          )}
          <div className="bg-editor-grid relative flex min-h-0 flex-1 items-center justify-center p-1 md:p-1.5">
            {/* Elemento de video oculto: alimenta el canvas */}
            <video ref={videoRef} src="" className="hidden" playsInline crossOrigin="anonymous" />
            <canvas
              ref={canvasRef}
              width={1280}
              height={720}
              className="hidden"
            />
            <div
              ref={previewStageRef}
              onWheel={(event) => {
                if (!hasVideo) return;
                if (event.deltaY === 0) return;
                event.preventDefault();
                const step = event.deltaY < 0 ? 0.25 : -0.25;
                handleViewerZoomChange(viewerZoomRef.current + step);
              }}
              onDragEnter={(event) => { event.preventDefault(); setIsPreviewDragOver(true); }}
              onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; }}
              onDragLeave={(event) => {
                const related = event.relatedTarget;
                if (!(related instanceof Node) || !event.currentTarget.contains(related)) setIsPreviewDragOver(false);
              }}
              onDrop={handlePreviewMediaDrop}
              className={`relative flex min-h-0 min-w-0 items-center justify-center overflow-hidden ${isFullscreen ? 'h-screen w-screen bg-black p-6' : 'h-full w-full'} ${isPreviewDragOver ? 'rounded-xl ring-2 ring-inset ring-neon-cyan bg-neon-cyan/10' : ''}`}
            >
              <canvas
                ref={previewCanvasRef}
                width={1280}
                height={720}
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                onPointerCancel={handleCanvasPointerCancel}
                onClick={(e) => {
                  if (viewerPanModeRef.current && viewerZoomRef.current > 1.01) return;
                  if (mochaDrawModeRef.current) return;
                  if (suppressCanvasClickRef.current) {
                    suppressCanvasClickRef.current = false;
                    return;
                  }
                  if (applyPendingKeyframePathDestination(e.clientX, e.clientY)) return;
                  if (chromaEyedropperActive) {
                    handleCanvasColorSample(e.clientX, e.clientY);
                    return;
                  }
                  if (bulletBloodArmedRef.current) {
                    const pt = canvasPoint(e.clientX, e.clientY);
                    const c = canvasRef.current;
                    if (pt && c && c.width > 0 && c.height > 0) {
                      const placementTime = videoRef.current?.currentTime ?? 0;
                      const nx = pt.x / c.width;
                      const ny = pt.y / c.height;
                      const wound: BulletBloodWound = {
                        ...createBulletWoundAtPoint(
                          nx,
                          ny,
                          placementTime,
                          bulletBloodRef.current.defaultStyle,
                          1.0,
                          faceLandmarksRef.current,
                          poseLandmarksRef.current,
                          c.width,
                          c.height,
                        ),
                        duration: bulletBloodRef.current.duration,
                      };
                      setBulletBlood((prev) => ({
                        ...prev,
                        enabled: true,
                        wounds: [...prev.wounds, wound],
                      }));
                      setSelectedStudioEffectId(`blood-wound:${wound.id}`);
                      setSelectedVfxMarkId(null);
                      setSelectedSegmentId(null);
                      setSelectedAudioClipId(null);
                      setBulletBloodArmed(false);
                      lastFaceVideoFrameTimeRef.current = null;
                      lastPoseInferenceTimeRef.current = Number.NaN;
                      renderDirtyRef.current = true;
                    }
                    return;
                  }
                  if (firePinArmedRef.current) {
                    const pt = canvasPoint(e.clientX, e.clientY);
                    const c = canvasRef.current;
                    if (pt && c && c.width > 0 && c.height > 0) {
                      const nx = pt.x / c.width;
                      const ny = pt.y / c.height;
                      const placementTime = videoRef.current?.currentTime ?? 0;
                      const pin = {
                        ...createFirePinAtPoint(
                          nx,
                          ny,
                          1.0,
                          faceLandmarksRef.current,
                          poseLandmarksRef.current,
                          c.width,
                          c.height,
                        ),
                        triggerTime: placementTime,
                        duration: fireHandsRef.current.duration,
                      };
                      setFireHands((prev) => ({
                        ...prev,
                        enabled: true,
                        placementMode: 'pins',
                        pins: [...prev.pins, pin],
                      }));
                      setSelectedStudioEffectId(`fire-pin:${pin.id}`);
                      setSelectedVfxMarkId(null);
                      setSelectedSegmentId(null);
                      setSelectedAudioClipId(null);
                      setFirePinArmed(false);
                      lastFaceVideoFrameTimeRef.current = null;
                      lastPoseInferenceTimeRef.current = Number.NaN;
                      renderDirtyRef.current = true;
                    }
                    return;
                  }
                  if (isAutoEditing || isExporting) return;
                  if (activeVfx && activeVfx !== 'objectRemoval' && activeVfx !== 'title' && activeVfx !== 'paintStroke' && activeVfx !== 'puppetPin') addVfxMark(e.clientX, e.clientY);
                }}
                style={{
                  ...(previewDisplaySize ? { width: `${previewDisplaySize.width}px`, height: `${previewDisplaySize.height}px` } : {}),
                  transform: `translate(${viewerPan.x}px, ${viewerPan.y}px) scale(${viewerZoom}) rotate(${viewerRotation}deg)`,
                  transformOrigin: 'center center',
                }}
                className={`max-h-full max-w-full rounded-lg shadow-neon-sm ${
                  hasVideo ? 'block' : 'hidden'
                } touch-none ${activeEditorTool === 'hand' || activeEditorTool === 'orbitCamera' || activeEditorTool === 'trackXYCamera' || activeEditorTool === 'trackZCamera' || (viewerPanMode && viewerZoom > 1.01) ? 'cursor-grab active:cursor-grabbing' : activeEditorTool === 'zoom' ? 'cursor-zoom-in' : mochaDrawMode || objectRemovalDraft || titlePlacementArmed || bulletBloodArmed || firePinArmed || ['panBehind', 'rectangleMask', 'roundedRectangleMask', 'ellipseMask', 'polygonMask', 'starMask', 'rectangle', 'roundedRectangle', 'ellipse', 'polygon', 'star', 'pen', 'addVertex', 'deleteVertex', 'convertVertex', 'brush', 'cloneStamp', 'eraser', 'rotoBrush', 'refineEdge', 'puppetPositionPin', 'puppetStarch', 'puppetOverlap', 'puppetBendPin'].includes(activeEditorTool) ? 'cursor-crosshair' : selectedVfxMarkId ? 'cursor-grab' : activeVfx && hasVideo ? 'cursor-crosshair' : ''}`}
              />
              {isPreviewDragOver && <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-black/45 text-sm font-semibold text-cyan-100">Suelta para cargar en la vista previa</div>}
              {!isFullscreen && (
                <div className="absolute right-3 top-2.5 z-20 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsMediaBinCollapsed((prev) => !prev)}
                    title={isMediaBinCollapsed ? (language === 'es' ? 'Mostrar panel lateral' : 'Show side panel') : (language === 'es' ? 'Ampliar pantalla de edición' : 'Expand preview stage')}
                    aria-label={isMediaBinCollapsed ? (language === 'es' ? 'Mostrar panel lateral' : 'Show side panel') : (language === 'es' ? 'Ampliar pantalla de edición' : 'Expand preview stage')}
                    className="flex items-center gap-1 rounded-md border border-white/15 bg-black/60 px-2 py-1.5 text-[11px] font-medium text-white/85 backdrop-blur transition hover:border-cyan-400/50 hover:bg-black/80 hover:text-white"
                  >
                    {isMediaBinCollapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
                    <span className="hidden sm:inline">{isMediaBinCollapsed ? (language === 'es' ? 'Panel' : 'Panel') : (language === 'es' ? 'Ampliar' : 'Expand')}</span>
                  </button>
                  <button type="button" onClick={toggleFullscreen} disabled={!hasVideo} title={language === 'es' ? 'Pantalla Completa (F)' : 'Fullscreen (F)'} aria-label={language === 'es' ? 'Pantalla Completa' : 'Fullscreen'} className="flex items-center gap-1.5 rounded-md border border-white/15 bg-black/60 px-2 py-1.5 text-xs text-white/85 backdrop-blur transition hover:border-white/40 hover:bg-black/80 hover:text-white disabled:hidden">
                    <Maximize2 className="h-3.5 w-3.5" /><kbd className="text-[9px] text-white/50">F</kbd>
                  </button>
                </div>
              )}
              {isFullscreen && (
                <button type="button" onClick={toggleFullscreen} disabled={!hasVideo} title={language === 'es' ? 'Salir de Pantalla Completa (F)' : 'Exit Fullscreen (F)'} aria-label={language === 'es' ? 'Salir de Pantalla Completa' : 'Exit Fullscreen'} className="absolute right-3 top-3 z-20 flex items-center gap-1.5 rounded-md border border-white/15 bg-black/60 px-2.5 py-2 text-xs text-white/80 backdrop-blur transition hover:border-white/40 hover:bg-black/80 hover:text-white disabled:hidden">
                  <Minimize2 className="h-4 w-4" /><kbd className="text-[9px] text-white/50">F</kbd>
                </button>
              )}
              {isFullscreen && <div className="absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-white/15 bg-black/65 p-2.5 text-white shadow-xl backdrop-blur-md">
                <button type="button" onClick={() => stepFrame(-1)} title={language === 'es' ? 'Fotograma anterior (←)' : 'Previous frame (←)'} className="rounded-lg p-2 text-white/80 transition hover:bg-white/15 hover:text-white"><StepBack className="h-4 w-4"/></button>
                <button type="button" onClick={togglePlay} title={language === 'es' ? 'Reproducir / Pausar (Espacio)' : 'Play / Pause (Space)'} className="rounded-lg bg-white/15 p-2.5 transition hover:bg-white/25">{isPlaying ? <Pause className="h-5 w-5"/> : <Play className="h-5 w-5"/>}</button>
                <button type="button" onClick={() => stepFrame(1)} title={language === 'es' ? 'Fotograma siguiente (→)' : 'Next frame (→)'} className="rounded-lg p-2 text-white/80 transition hover:bg-white/15 hover:text-white"><StepForward className="h-4 w-4"/></button>
                <span className="mx-1 h-6 w-px bg-white/15"/>
                <button type="button" onClick={toggleFullscreen} title={language === 'es' ? 'Salir de pantalla completa (Esc)' : 'Exit fullscreen (Esc)'} className="rounded-lg px-3 py-2 text-xs font-medium text-white/80 transition hover:bg-white/15 hover:text-white">{language === 'es' ? 'Salir' : 'Exit'}</button>
              </div>}
            </div>
            {!hasVideo && (
              <UploadZone
                onUploadClick={() => void handleVideoUploadClick()}
                fileName={null}
                recentProjects={recentProjects}
                recentProjectsLoading={recentProjectsLoading}
                onOpenRecentProject={(entry) => void restoreRecentProject(entry)}
                onDeleteRecentProject={(entry) => void handleDeleteRecentProject(entry)}
                onRelinkRecentProject={(entry) => void handleRelinkVideoClick(entry.id)}
                isOpeningProject={isOpeningProject}
                language={language}
                isElectron={isElectronMode}
              />
            )}
            {isExporting && (
              <div className="absolute left-1/2 top-4 -translate-x-1/2 rounded-full border border-neon-pink/50 bg-night-900/90 px-4 py-1.5 text-xs font-medium text-neon-pink">
                <span className="animate-pulse-rec mr-2 inline-block h-2 w-2 rounded-full bg-neon-pink align-middle" />
                Grabando efectos… {exportProgressPct > 0 ? `${exportProgressPct}%` : ''}
              </div>
            )}
          </div>

          <PlayerControls
            language={language}
            isPlaying={isPlaying}
            currentTime={currentTime}
            duration={segments.length > 0 ? duration : 0}
            videoVolume={videoVolume}
            turboStats={turboStats}
            turboGpuEnabled={turboRenderConfig.enabled}
            onToggleTurboGpu={() => updateTurboRenderConfig({ enabled: !turboRenderConfig.enabled })}
            previewQuality={previewPlaybackQuality}
            onPreviewQualityChange={setPreviewPlaybackQuality}
            onTurboModeChange={handleTurboModeChange}
            onClearTurboCache={handleClearTurboCache}
            onTogglePlay={togglePlay}
            onPrevFrame={() => stepFrame(-1)}
            onNextFrame={() => stepFrame(1)}
            onStop={() => {
              stopTimelinePlayback();
              seek(inPoint ?? 0);
            }}
            onSnapshot={() => {
              try {
                const canvas = canvasRef.current;
                if (!canvas) return;
                const link = document.createElement('a');
                link.download = `autofx-captura-${Math.round(currentTime * 100)}ms.png`;
                link.href = canvas.toDataURL('image/png');
                link.click();
              } catch {
                // Ignore tainted canvas errors
              }
            }}
            onToggleFullscreen={toggleFullscreen}
            inPoint={inPoint}
            outPoint={outPoint}
            onSetInPoint={() => setInPoint((prev) => (prev !== null && Math.abs(prev - currentTime) < 0.08 ? null : currentTime))}
            onSetOutPoint={() => setOutPoint((prev) => (prev !== null && Math.abs(prev - currentTime) < 0.08 ? null : currentTime))}
            onSeek={seek}
            onVideoVolumeChange={changeVideoVolume}
            onToggleVideoMute={toggleVideoMute}
          />

          {exportError && (
            <p className="bg-red-950/60 px-4 py-2 text-center text-xs text-red-300">{exportError}</p>
          )}
          </main>
        </div>

        <Timeline
            hasVideo={hasVideo}
            videoName={videoName}
            duration={duration}
            currentTime={currentTime}
            activeFilter={activeFilter}
            activeOverlay={activeOverlay}
            vfxMarks={vfxMarks}
            studioEffects={studioTimelineItems}
            selectedStudioEffectId={selectedStudioEffectId}
            onSelectStudioEffect={(id) => {
              setSelectedStudioEffectId(id);
              setSelectedVfxMarkId(null);
              setSelectedSegmentId(null);
              setSelectedAudioClipId(null);
              setActiveVfx(null);
            }}
            onMoveStudioEffect={moveStudioEffect}
            onTrimStudioEffect={trimStudioEffect}
            onClearVfx={clearVfxMarks}
            canUndo={editHistoryAvailability.canUndo}
            canRedo={editHistoryAvailability.canRedo}
            onUndo={undoEdit}
            onRedo={redoEdit}
            hasSelectedItem={(selectedVfxMarkId !== null && vfxMarks.some((mark) => mark.id === selectedVfxMarkId)) || studioTimelineItems.some((effect) => effect.id === selectedStudioEffectId) || selectedAudioClipId !== null || selectedSegmentId !== null}
            hasSelectedEffect={(selectedVfxMarkId !== null && vfxMarks.some((mark) => mark.id === selectedVfxMarkId)) || studioTimelineItems.some((effect) => effect.id === selectedStudioEffectId)}
            onDeleteSelected={deleteSelectedItem}
            showAutomaticEffectToggle={activeVfx !== null || selectedVfxMarkId !== null || titlePlacementArmed}
            automaticEffectIntegration={automaticEffectIntegration}
            onAutomaticEffectIntegrationChange={changeAutomaticEffectIntegration}
            onSelectVfxMark={(id) => { setSelectedVfxMarkId(id); setSelectedStudioEffectId(null); setSelectedSegmentId(null); setSelectedAudioClipId(null); }}
            selectedVfxMarkId={selectedVfxMarkId}
            segments={segments}
            selectedSegmentId={selectedSegmentId}
            selectedAudioClipId={selectedAudioClipId}
            manualMode={!isAutoEditing && !isExporting}
            language={language}
            editDuration={editDuration}
            editCurrentTime={editCurrentTime}
            onSplit={splitAtPlayhead}
            onCut={cutSelectedTimelineItem}
            onCopy={() => { copySelectedTimelineItem(); }}
            onPaste={pasteTimelineItemAtPlayhead}
            onDuplicate={duplicateSelectedTimelineItem}
            canPaste={canPasteTimelineItem}
            onSelectSegment={(id) => { setSelectedVfxMarkId(null); setSelectedStudioEffectId(null); setSelectedAudioClipId(null); setSelectedSegmentId(id); }}
            onTrimSegment={trimSegment}
            onMoveSegment={moveSegment}
            onSegmentSpeedChange={changeSegmentSpeed}
            onSegmentReverseChange={changeSegmentReverse}
            onOpenShortcuts={() => setIsShortcutsOpen(true)}
            onMoveVfxMark={moveVfxMark}
            onTrimVfxMark={trimVfxMark}
            onMoveTitleMark={moveTitleMark}
            onTrimTitleMark={trimTitleMark}
            onSeek={seekFromTimeline}
            onSeekEditTime={seekFromEditTimeline}
            audioTrack={audioTrack}
            onAudioSelect={handleAudioSelect}
            onAudioRemove={removeAudioTrack}
            onAudioVolumeChange={changeAudioVolume}
            onAudioOffsetChange={changeAudioOffset}
            onSelectAudioClip={(id) => { setSelectedVfxMarkId(null); setSelectedStudioEffectId(null); setSelectedSegmentId(null); setSelectedAudioClipId(id); }}
            onMoveAudioClip={moveAudioClip}
            onTrimAudioClip={trimAudioClip}
            videoVolume={videoVolume}
            onVideoVolumeChange={changeVideoVolume}
            onToggleVideoMute={toggleVideoMute}
            masterAudioLevel={masterAudioLevel}
            onMediaDrop={handleTimelineMediaDrop}
        />
      </div>
      {isShortcutsOpen && (
        <div className="fixed inset-0 z-[140] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsShortcutsOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="shortcuts-title" className="w-full max-w-xl overflow-hidden rounded-2xl border border-night-600 bg-night-900 shadow-2xl shadow-black/70">
            <div className="flex items-start justify-between border-b border-night-700 px-6 py-5">
              <div className="flex items-start gap-3"><span className="mt-0.5 rounded-lg border border-neon-cyan/20 bg-neon-cyan/10 p-2 text-neon-cyan"><Keyboard className="h-4 w-4"/></span><div><p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-neon-cyan">AutoFX</p><h2 id="shortcuts-title" className="mt-1 text-xl font-semibold text-white">{language === 'es' ? 'Teclas / Atajos' : 'Keyboard Shortcuts'}</h2><p className="mt-1 text-sm text-gray-400">{language === 'es' ? 'Acciones rápidas para editar y revisar el video.' : 'Quick actions for editing and reviewing your video.'}</p></div></div>
              <button type="button" onClick={() => setIsShortcutsOpen(false)} aria-label={language === 'es' ? 'Cerrar atajos' : 'Close shortcuts'} className="rounded-lg p-2 text-gray-500 transition hover:bg-night-800 hover:text-white"><X className="h-4 w-4"/></button>
            </div>
            <div className="grid gap-2 p-5 sm:grid-cols-2">
              {[
                { key: 'Space', es: 'Reproducir / Pausar', en: 'Play / Pause' },
                { key: 'Ctrl + S', es: 'Guardar proyecto', en: 'Save project' },
                { key: 'Ctrl + B', es: 'Dividir al cabezal', en: 'Split at playhead' },
                { key: 'Ctrl + Z', es: 'Deshacer', en: 'Undo' },
                { key: 'Ctrl + Y', es: 'Rehacer', en: 'Redo' },
                { key: 'Delete / Backspace', es: 'Eliminar selección', en: 'Delete selection' },
                { key: '← / →', es: 'Avanzar un fotograma', en: 'Step one frame' },
                { key: 'J / K / L', es: 'Rebobinar / Pausar / Avanzar', en: 'Rewind / Pause / Fast-forward' },
                { key: 'F', es: 'Pantalla completa', en: 'Fullscreen preview' },
                { key: 'Alt + Enter', es: 'Pantalla completa', en: 'Fullscreen preview' },
              ].map((shortcut) => <div key={shortcut.key} className="flex min-h-12 items-center justify-between gap-3 rounded-lg border border-night-700 bg-night-850 px-3 py-2"><span className="text-xs text-gray-300">{language === 'es' ? shortcut.es : shortcut.en}</span><kbd className="flex-shrink-0 rounded-md border border-night-600 bg-night-950 px-2 py-1 font-mono text-[10px] text-cyan-100">{shortcut.key}</kbd></div>)}
            </div>
            <div className="flex justify-end border-t border-night-700 px-5 py-4"><button type="button" onClick={() => setIsShortcutsOpen(false)} className="rounded-lg bg-gradient-to-r from-neon-purple to-neon-blue px-4 py-2 text-sm font-semibold text-white">{language === 'es' ? 'Listo' : 'Done'}</button></div>
          </section>
        </div>
      )}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsSettingsOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="settings-title" className="w-full max-w-lg overflow-hidden rounded-2xl border border-night-600 bg-night-900 shadow-2xl shadow-black/70">
            <div className="flex items-start justify-between border-b border-night-700 px-6 py-5">
              <div><p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-neon-cyan">AutoFX</p><h2 id="settings-title" className="mt-1 text-xl font-semibold text-white">{language === 'es' ? 'Ajustes' : 'Settings'}</h2><p className="mt-1 text-sm text-gray-400">{language === 'es' ? 'Personaliza el editor y la exportación.' : 'Customize the editor and export defaults.'}</p></div>
              <button type="button" onClick={() => setIsSettingsOpen(false)} aria-label={language === 'es' ? 'Cerrar ajustes' : 'Close settings'} className="rounded-lg p-2 text-gray-500 transition hover:bg-night-800 hover:text-white"><X className="h-4 w-4"/></button>
            </div>
            <div className="max-h-[75vh] space-y-4 overflow-y-auto p-6">
              <label className="block"><span className="mb-1.5 block text-xs font-semibold uppercase tracking-widest text-gray-400">{language === 'es' ? 'Idioma de interfaz' : 'UI language'}</span><select value={language} onChange={(event) => setLanguage(event.target.value as 'es' | 'en')} className="w-full rounded-md border border-night-600 bg-night-800 px-3 py-2.5 text-sm text-white outline-none focus:border-neon-cyan"><option value="es">Español</option><option value="en">English</option></select></label>
              <label className="block"><span className="mb-1.5 block text-xs font-semibold uppercase tracking-widest text-gray-400">{language === 'es' ? 'Calidad de Vista Previa' : 'Preview Quality'}</span><select value={previewPlaybackQuality} onChange={(event) => setPreviewPlaybackQuality(event.target.value as PreviewQuality)} className="w-full rounded-md border border-night-600 bg-night-800 px-3 py-2.5 text-sm text-white outline-none focus:border-neon-cyan"><option value="full">{language === 'es' ? 'Completa (1/1)' : 'Full (1/1)'}</option><option value="half">{language === 'es' ? '1/2 Media (más fluida)' : '1/2 Half (smoother)'}</option><option value="quarter">{language === 'es' ? '1/4 Ultra fluida (cero lag)' : '1/4 Quarter (zero lag)'}</option></select><span className="mt-1 block text-[11px] text-gray-500">{language === 'es' ? 'Reduce la escala solo durante la edición; la exportación conserva el 100% de la resolución.' : 'Reduces preview scale only while editing; exports stay at 100% resolution.'}</span></label>
              <div className="space-y-3 rounded-lg border border-cyan-400/35 bg-gradient-to-br from-cyan-950/35 via-night-900 to-night-950 p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="block text-sm font-semibold text-cyan-100">{language === 'es' ? 'Modo Turbo GPU (WebGL 2 + WebCodecs)' : 'Turbo GPU Mode (WebGL 2 + WebCodecs)'}</span>
                    <span className="mt-0.5 block text-[10px] text-gray-400">{turboRenderCaps.gpuRenderer} · WebGL 2 {turboRenderCaps.webgl2 ? '✓' : 'Fallback'} · WebCodecs {turboRenderCaps.hardwareEncode ? 'HW ✓' : turboRenderCaps.webcodecs ? 'SW ✓' : '—'}</span>
                  </div>
                  <input type="checkbox" checked={turboRenderConfig.enabled} onChange={(e) => updateTurboRenderConfig({ enabled: e.target.checked })} className="mt-1 h-4 w-4 accent-cyan-400" />
                </div>
                {turboRenderConfig.enabled && (
                  <div className="space-y-2 border-t border-night-700/80 pt-2.5 text-[11px]">
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-0.5">
                        <span className="flex justify-between text-gray-300"><span>{language === 'es' ? 'Brillo' : 'Brightness'}</span><span className="font-mono text-cyan-200">{Math.round(turboRenderConfig.colorGrade.brightness * 100)}</span></span>
                        <input type="range" min={-0.5} max={0.5} step={0.01} value={turboRenderConfig.colorGrade.brightness} onChange={(e) => updateTurboRenderConfig({ colorGrade: { ...turboRenderConfig.colorGrade, brightness: Number(e.target.value) } })} className="w-full accent-cyan-400" />
                      </label>
                      <label className="space-y-0.5">
                        <span className="flex justify-between text-gray-300"><span>{language === 'es' ? 'Contraste' : 'Contrast'}</span><span className="font-mono text-cyan-200">{Math.round(turboRenderConfig.colorGrade.contrast * 100)}%</span></span>
                        <input type="range" min={0.5} max={1.8} step={0.02} value={turboRenderConfig.colorGrade.contrast} onChange={(e) => updateTurboRenderConfig({ colorGrade: { ...turboRenderConfig.colorGrade, contrast: Number(e.target.value) } })} className="w-full accent-cyan-400" />
                      </label>
                      <label className="space-y-0.5">
                        <span className="flex justify-between text-gray-300"><span>{language === 'es' ? 'Saturación' : 'Saturation'}</span><span className="font-mono text-cyan-200">{Math.round(turboRenderConfig.colorGrade.saturation * 100)}%</span></span>
                        <input type="range" min={0} max={2} step={0.02} value={turboRenderConfig.colorGrade.saturation} onChange={(e) => updateTurboRenderConfig({ colorGrade: { ...turboRenderConfig.colorGrade, saturation: Number(e.target.value) } })} className="w-full accent-cyan-400" />
                      </label>
                      <label className="space-y-0.5">
                        <span className="flex justify-between text-gray-300"><span>{language === 'es' ? 'Temperatura' : 'Temperature'}</span><span className="font-mono text-cyan-200">{Math.round(turboRenderConfig.colorGrade.temperature * 100)}</span></span>
                        <input type="range" min={-1} max={1} step={0.02} value={turboRenderConfig.colorGrade.temperature} onChange={(e) => updateTurboRenderConfig({ colorGrade: { ...turboRenderConfig.colorGrade, temperature: Number(e.target.value) } })} className="w-full accent-amber-400" />
                      </label>
                      <label className="space-y-0.5">
                        <span className="flex justify-between text-gray-300"><span>{language === 'es' ? 'Nitidez GPU' : 'GPU Sharpen'}</span><span className="font-mono text-cyan-200">{Math.round(turboRenderConfig.colorGrade.sharpen * 100)}%</span></span>
                        <input type="range" min={0} max={1} step={0.02} value={turboRenderConfig.colorGrade.sharpen} onChange={(e) => updateTurboRenderConfig({ colorGrade: { ...turboRenderConfig.colorGrade, sharpen: Number(e.target.value) } })} className="w-full accent-cyan-400" />
                      </label>
                      <label className="space-y-0.5">
                        <span className="flex justify-between text-gray-300"><span>{language === 'es' ? 'Viñeta' : 'Vignette'}</span><span className="font-mono text-cyan-200">{Math.round(turboRenderConfig.colorGrade.vignette * 100)}%</span></span>
                        <input type="range" min={0} max={1} step={0.02} value={turboRenderConfig.colorGrade.vignette} onChange={(e) => updateTurboRenderConfig({ colorGrade: { ...turboRenderConfig.colorGrade, vignette: Number(e.target.value) } })} className="w-full accent-cyan-400" />
                      </label>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <label className="flex items-center gap-2 text-gray-300">
                        <span>{language === 'es' ? 'Fusión GPU:' : 'GPU Blend:'}</span>
                        <select value={turboRenderConfig.blendMode} onChange={(e) => updateTurboRenderConfig({ blendMode: e.target.value as GpuBlendMode })} className="rounded border border-night-600 bg-night-800 px-2 py-1 text-[11px] text-white outline-none focus:border-cyan-400">
                          <option value="normal">Normal</option>
                          <option value="screen">Screen</option>
                          <option value="multiply">Multiply</option>
                          <option value="add">Add</option>
                        </select>
                      </label>
                      <button type="button" onClick={() => updateTurboRenderConfig({ blendMode: 'normal', blendOpacity: 1, colorGrade: { ...DEFAULT_GPU_COLOR_GRADE } })} className="rounded border border-night-600 bg-night-800 px-2 py-1 text-[10px] text-gray-200 hover:border-cyan-400">{language === 'es' ? 'Resetear GPU' : 'Reset GPU'}</button>
                    </div>
                    <label className="flex cursor-pointer items-center justify-between pt-1 text-[10px] text-gray-300">
                      <span>{language === 'es' ? 'Preferir aceleración por hardware al exportar (WebCodecs)' : 'Prefer hardware encode on export (WebCodecs)'}</span>
                      <input type="checkbox" checked={turboRenderConfig.preferHardwareEncoder} onChange={(e) => updateTurboRenderConfig({ preferHardwareEncoder: e.target.checked })} className="accent-cyan-400" />
                    </label>
                  </div>
                )}
              </div>
              <label className="block"><span className="mb-1.5 block text-xs font-semibold uppercase tracking-widest text-gray-400">{language === 'es' ? 'Resolución de exportación predeterminada' : 'Default export resolution'}</span><select value={exportResolution} onChange={(event) => setExportResolution(event.target.value as ExportResolution)} className="w-full rounded-md border border-night-600 bg-night-800 px-3 py-2.5 text-sm text-white outline-none focus:border-neon-cyan"><option value="720p">720p</option><option value="1080p">1080p Full HD</option><option value="4k">4K Ultra HD · 3840 × 2160</option></select></label>
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-night-700 bg-night-850 px-4 py-3"><span><span className="block text-sm font-medium text-white">{language === 'es' ? 'Guardado automático (cada 10 s)' : 'Auto-save (every 10 s)'}</span><span className="mt-0.5 block text-[11px] text-gray-500">{isElectronMode ? (language === 'es' ? 'Guarda automáticamente en Documentos/AutoFX Projects/ e IndexedDB.' : 'Saves automatically to Documents/AutoFX Projects/ and IndexedDB.') : (language === 'es' ? 'Guarda automáticamente el proyecto y el video en IndexedDB.' : 'Saves project and video automatically in IndexedDB.')}</span></span><input type="checkbox" checked={autoSaveEnabled} onChange={(event) => setAutoSaveEnabled(event.target.checked)} className="h-4 w-4 accent-cyan-400"/></label>
              <div className="flex justify-end border-t border-night-700 pt-4"><button type="button" onClick={() => setIsSettingsOpen(false)} className="rounded-lg bg-gradient-to-r from-neon-purple to-neon-blue px-4 py-2 text-sm font-semibold text-white">{language === 'es' ? 'Listo' : 'Done'}</button></div>
            </div>
          </section>
        </div>
      )}
      {isAspectRatioModalOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-format-title"
            className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-night-600 bg-night-900 shadow-2xl shadow-black/70"
          >
            <div className="flex items-start justify-between border-b border-night-700 px-6 py-5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-neon-cyan">Nuevo Proyecto</p>
                <h2 id="project-format-title" className="mt-1 text-xl font-semibold text-white">Elige el formato del proyecto</h2>
                <p className="mt-1 text-sm text-gray-400">El lienzo y la exportación usarán esta proporción. El video se encuadra sin deformarse.</p>
              </div>
              {(hasSelectedProjectFormat || hasVideo) && (
                <button
                  type="button"
                  onClick={() => setIsAspectRatioModalOpen(false)}
                  className="rounded-lg p-2 text-gray-500 transition hover:bg-night-800 hover:text-white"
                  aria-label="Cerrar formato del proyecto"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <section className="border-b border-night-700 px-5 py-4" aria-labelledby="recent-projects-title">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <h3 id="recent-projects-title" className="text-sm font-semibold text-white">Proyectos Recientes</h3>
                  <p className="mt-0.5 text-[11px] text-gray-500">Retoma un proyecto guardado en este dispositivo.</p>
                </div>
                <span className="rounded-full border border-night-600 bg-night-850 px-2.5 py-1 text-[10px] text-gray-400">{recentProjects.length}</span>
              </div>
              {recentProjectsLoading ? (
                <div className="flex items-center gap-2 rounded-lg border border-night-700 bg-night-850 px-3 py-4 text-xs text-gray-400"><Loader2 className="h-4 w-4 animate-spin" />Cargando proyectos recientes…</div>
              ) : recentProjects.length > 0 ? (
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {recentProjects.map((entry) => (
                    <div
                      key={entry.id}
                      className="group flex min-w-0 flex-col gap-2 rounded-lg border border-night-700 bg-night-850 p-2 text-left transition hover:border-neon-cyan/60 hover:bg-night-800"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="relative flex h-12 w-20 flex-shrink-0 items-center justify-center overflow-hidden rounded-md bg-night-950">
                          {entry.thumbnail ? <img src={entry.thumbnail} alt="" loading="lazy" className="h-full w-full object-cover" /> : <ImageIcon className="h-5 w-5 text-gray-600" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-semibold text-gray-100">{entry.name}</span>
                          <span className="mt-0.5 block text-[10px] text-gray-500">{new Date(entry.savedAt).toLocaleDateString(language === 'es' ? 'es' : 'en')} · {new Date(entry.savedAt).toLocaleTimeString(language === 'es' ? 'es' : 'en', { hour: '2-digit', minute: '2-digit' })}</span>
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {entry.videoMissing ? (
                          <button
                            type="button"
                            onClick={() => void handleRelinkVideoClick(entry.id)}
                            disabled={isOpeningProject}
                            className="flex flex-1 items-center justify-center gap-1 rounded border border-amber-500/40 bg-amber-500/15 px-2 py-1 text-[10px] font-semibold text-amber-100 transition hover:bg-amber-500/25"
                          >
                            <AlertTriangle className="h-3 w-3" />
                            {language === 'es' ? 'Relocalizar video' : 'Relink video'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void restoreRecentProject(entry)}
                            disabled={isOpeningProject}
                            className="flex flex-1 items-center justify-center gap-1 rounded bg-neon-purple/70 px-2 py-1 text-[10px] font-semibold text-white transition hover:bg-neon-purple"
                          >
                            <Play className="h-3 w-3" />
                            {language === 'es' ? 'Continuar Editando' : 'Continue Editing'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleDeleteRecentProject(entry)}
                          disabled={isOpeningProject}
                          aria-label={language === 'es' ? `Eliminar ${entry.name}` : `Delete ${entry.name}`}
                          className="rounded border border-night-600 p-1 text-gray-500 transition hover:border-red-500/50 hover:bg-red-950/40 hover:text-red-300"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-lg border border-dashed border-night-700 bg-night-850/50 px-3 py-4 text-xs text-gray-500">Los proyectos guardados con “Guardar Proyecto” aparecerán aquí para abrirlos con un clic.</p>
              )}
            </section>
            <div className="grid gap-3 p-5 sm:grid-cols-2">
              {PROJECT_FORMATS.map((format) => {
                const selected = projectAspectRatio === format.ratio;
                const previewSize = format.ratio === '16:9'
                  ? { width: 58, height: 33 }
                  : format.ratio === '9:16'
                    ? { width: 33, height: 58 }
                    : format.ratio === '1:1'
                      ? { width: 48, height: 48 }
                      : { width: 42, height: 52 };
                return (
                  <button
                    key={format.ratio}
                    type="button"
                    onClick={() => changeProjectAspectRatio(format.ratio)}
                    className={`flex items-center gap-4 rounded-xl border p-4 text-left transition ${selected ? 'border-neon-cyan bg-neon-cyan/10 shadow-neon-sm' : 'border-night-700 bg-night-850 hover:border-night-500 hover:bg-night-800'}`}
                  >
                    <span className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-lg bg-night-950">
                      <span
                        className={`flex items-center justify-center rounded border ${selected ? 'border-neon-cyan bg-neon-blue/20 text-neon-cyan' : 'border-night-500 bg-night-800 text-gray-500'}`}
                        style={previewSize}
                      >
                        {selected && <Check className="h-4 w-4" />}
                      </span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-white">{format.title}</span>
                      <span className="mt-1 block text-xs text-gray-400">{format.subtitle}</span>
                    </span>
                    {selected && <Check className="h-4 w-4 flex-shrink-0 text-neon-cyan" />}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-night-700 px-6 py-4">
              <p className="text-[11px] text-gray-500">Formato actual: {PROJECT_FORMATS.find((item) => item.ratio === projectAspectRatio)?.title}</p>
              <button
                type="button"
                onClick={() => changeProjectAspectRatio(projectAspectRatio)}
                className="rounded-lg bg-gradient-to-r from-neon-purple to-neon-blue px-5 py-2 text-sm font-semibold text-white shadow-neon-sm transition hover:shadow-neon"
              >
                Usar formato
              </button>
            </div>
          </section>
        </div>
      )}
      {isExportSettingsOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isExporting) setIsExportSettingsOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="export-settings-title"
            className="w-full max-w-2xl overflow-hidden rounded-2xl border border-night-600 bg-night-900 shadow-2xl shadow-black/60"
          >
            <div className="flex items-start justify-between border-b border-night-700 px-6 py-5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-neon-cyan">AutoFX · Render</p>
                <h2 id="export-settings-title" className="mt-1 text-xl font-semibold text-white">Export Settings</h2>
                <p className="mt-1 text-xs text-gray-400">Configura la calidad y el destino de tu video final.</p>
              </div>
              <button
                type="button"
                onClick={() => { if (!isExporting) setIsExportSettingsOpen(false); }}
                disabled={isExporting}
                aria-label="Cerrar configuración de exportación"
                className="rounded-lg p-2 text-gray-400 transition hover:bg-night-800 hover:text-white disabled:opacity-40"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-5 px-6 py-5 sm:grid-cols-2">
              <label className="space-y-2 sm:col-span-2">
                <span className="text-xs font-medium text-gray-300">File Name</span>
                <input
                  value={exportFileName}
                  onChange={(event) => {
                    setExportFileName(event.target.value);
                    exportFileHandleRef.current = null;
                    setExportDestinationName('Descargas del navegador');
                  }}
                  disabled={isExporting}
                  aria-label="Nombre del archivo exportado"
                  className="w-full rounded-lg border border-night-600 bg-night-950 px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-neon-cyan disabled:opacity-50"
                  placeholder="autofx-export"
                />
              </label>

              <div className="space-y-2 sm:col-span-2">
                <span className="text-xs font-medium text-gray-300">Destination</span>
                <div className="flex items-center gap-3 rounded-lg border border-night-700 bg-night-850 p-3">
                  <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-neon-blue/10 text-neon-cyan">
                    <FolderOpen className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-white">{exportDestinationName}</p>
                    <p className="mt-0.5 text-[11px] text-gray-500">
                      {exportFileHandleRef.current
                        ? 'El video se transmite directamente a este archivo.'
                        : hasSaveFilePicker
                          ? 'Elige un archivo para transmitir el video al disco, o usa la descarga del navegador.'
                          : 'Se descargará desde el navegador al terminar.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void chooseExportDestination()}
                    disabled={isExporting}
                    className="flex-shrink-0 rounded-md border border-night-600 px-3 py-2 text-xs font-medium text-gray-200 transition hover:border-neon-cyan/60 hover:text-white disabled:opacity-40"
                  >
                    Examinar
                  </button>
                </div>
              </div>

              <label className="space-y-2">
                <span className="text-xs font-medium text-gray-300">Resolution</span>
                <select
                  value={exportResolution}
                  onChange={(event) => setExportResolution(event.target.value as ExportResolution)}
                  disabled={isExporting}
                  className="w-full rounded-lg border border-night-600 bg-night-950 px-3 py-2.5 text-sm text-white outline-none focus:border-neon-cyan disabled:opacity-50"
                >
                  <option value="720p">720p · HD</option>
                  <option value="1080p">1080p · Full HD</option>
                  <option value="4k">4K · Ultra HD (3840 × 2160)</option>
                </select>
              </label>

              <label className="space-y-2">
                <span className="text-xs font-medium text-gray-300">Frame Rate</span>
                <select
                  value={exportFrameRate}
                  onChange={(event) => setExportFrameRate(Number(event.target.value) as ExportFrameRate)}
                  disabled={isExporting}
                  className="w-full rounded-lg border border-night-600 bg-night-950 px-3 py-2.5 text-sm text-white outline-none focus:border-neon-cyan disabled:opacity-50"
                >
                  <option value={24}>24 fps · Cinematic</option>
                  <option value={30}>30 fps · Standard</option>
                  <option value={60}>60 fps · Smooth</option>
                </select>
              </label>

              <label className="space-y-2 sm:col-span-2">
                <span className="text-xs font-medium text-gray-300">Quality / Bitrate</span>
                <select
                  value={exportQuality}
                  onChange={(event) => setExportQuality(event.target.value as ExportQuality)}
                  disabled={isExporting}
                  className="w-full rounded-lg border border-night-600 bg-night-950 px-3 py-2.5 text-sm text-white outline-none focus:border-neon-cyan disabled:opacity-50"
                >
                  <option value="good">Good · 12 Mbps</option>
                  <option value="better">Better · 30 Mbps</option>
                  <option value="best">Best · 60 Mbps</option>
                </select>
              </label>

              <div className="flex items-center justify-between rounded-xl border border-neon-cyan/20 bg-neon-cyan/5 px-4 py-3 sm:col-span-2">
                <div>
                  <p className="text-xs font-medium text-gray-200">Estimated file size</p>
                  <p className="mt-1 text-[11px] text-gray-500">Basado en {editDuration.toFixed(1)} s a {EXPORT_QUALITY_BITRATES[exportQuality] / 1_000_000} Mbps + audio.</p>
                </div>
                <p className="font-mono text-lg font-semibold text-neon-cyan">{formatEstimatedSize(estimatedExportBytes)}</p>
              </div>
            </div>

            {exportError && <p role="alert" className="mx-6 mb-4 rounded-lg border border-red-500/30 bg-red-950/50 px-3 py-2 text-xs text-red-300">{exportError}</p>}
            {isExporting && <p className="mx-6 mb-4 flex items-center gap-2 text-xs text-neon-cyan"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Exportando en tiempo real. Puedes seguir el progreso en la reproducción.</p>}

            <div className="flex justify-end gap-3 border-t border-night-700 bg-night-950/50 px-6 py-4">
              <button
                type="button"
                onClick={() => setIsExportSettingsOpen(false)}
                disabled={isExporting}
                className="rounded-lg border border-night-600 px-4 py-2.5 text-sm font-medium text-gray-300 transition hover:text-white disabled:opacity-40"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleExport()}
                disabled={!hasVideo || segments.length === 0 || isExporting}
                className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-neon-purple to-neon-blue px-5 py-2.5 text-sm font-semibold text-white shadow-neon-sm transition enabled:hover:shadow-neon disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                {isExporting ? 'Exportando…' : 'Exportar Video'}
              </button>
            </div>
          </section>
        </div>
      )}
      {showLiveUpdateModal && (
        <div className="fixed inset-0 z-[180] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
          <section role="dialog" aria-modal="true" aria-labelledby="live-update-title" className="relative w-full max-w-md overflow-hidden rounded-2xl border border-fuchsia-300/25 bg-[#0b0b12] shadow-[0_24px_100px_rgba(139,92,246,0.22)]">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-br from-fuchsia-500/15 via-violet-500/10 to-transparent" />
            <button type="button" onClick={() => setUpdateModalDismissed(true)} aria-label={language === 'es' ? 'Cerrar aviso de actualización' : 'Dismiss update notice'} className="absolute right-3 top-3 z-10 rounded-lg border border-white/10 bg-white/5 p-2 text-gray-400 transition hover:bg-white/10 hover:text-white"><X className="h-4 w-4" /></button>
            <div className="relative p-6 sm:p-7">
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-fuchsia-300/25 bg-fuchsia-400/10 text-fuchsia-200">
                  {updateStatus.state === 'ready' ? <Check className="h-5 w-5" /> : <Loader2 className="h-5 w-5 animate-spin" />}
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-fuchsia-200/75">AutoFX · Live Update</p>
                  <h2 id="live-update-title" className="mt-1 text-lg font-semibold text-white">Actualización en vivo</h2>
                </div>
              </div>
              <p role="status" aria-live="polite" className="text-sm font-medium text-gray-200">
                {updateStatus.state === 'checking'
                  ? language === 'es' ? 'Buscando nueva versión…' : 'Checking for a new version…'
                  : updateStatus.state === 'downloading'
                    ? language === 'es' ? 'Descargando actualización…' : 'Downloading update…'
                    : language === 'es' ? `Actualización ${updateStatus.version ? `v${updateStatus.version} ` : ''}lista para instalar` : `Update ${updateStatus.version ? `v${updateStatus.version} ` : ''}is ready to install`}
              </p>
              {updateStatus.state === 'downloading' && updateStatus.version && <p className="mt-1 text-xs text-gray-500">Versión {updateStatus.version}</p>}
              <div className="mt-5" role="progressbar" aria-label={language === 'es' ? 'Progreso de descarga de actualización' : 'Update download progress'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={updateStatus.state === 'checking' ? 0 : Math.round(updateStatus.progress)}>
                <div className="mb-2 flex items-center justify-between text-[10px] text-gray-500">
                  <span>{updateStatus.state === 'checking' ? (language === 'es' ? 'Comprobando disponibilidad' : 'Checking availability') : language === 'es' ? 'Progreso de descarga' : 'Download progress'}</span>
                  <span className="font-mono text-fuchsia-200">{updateStatus.state === 'checking' ? '—' : `${Math.round(updateStatus.progress)}%`}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/8 ring-1 ring-inset ring-white/5">
                  <div className={`h-full rounded-full bg-gradient-to-r from-fuchsia-500 via-violet-400 to-cyan-300 shadow-[0_0_18px_rgba(217,70,239,0.45)] transition-[width] duration-300 ${updateStatus.state === 'checking' ? 'w-1/3 animate-pulse' : ''}`} style={updateStatus.state === 'checking' ? undefined : { width: `${Math.max(0, Math.min(100, updateStatus.progress))}%` }} />
                </div>
              </div>
              {updateStatus.state === 'ready' && <button type="button" onClick={() => void window.autoFxUpdater?.restartAndInstall()} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-950/40 transition hover:from-fuchsia-500 hover:to-violet-500"><RefreshCw className="h-4 w-4" />Reiniciar y Actualizar Ahora</button>}
              {updateStatus.state !== 'ready' && <p className="mt-4 text-center text-[10px] text-gray-600">{language === 'es' ? 'La descarga se realiza en segundo plano.' : 'The update downloads in the background.'}</p>}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
