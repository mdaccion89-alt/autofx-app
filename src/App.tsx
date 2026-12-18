import { useCallback, useEffect, useRef, useState } from 'react';
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import { Download, FolderOpen, Loader2, X } from 'lucide-react';
import Header from './components/Header';
import EffectsPanel from './components/EffectsPanel';
import PlayerControls from './components/PlayerControls';
import Timeline, { type TimelineAudioTrack, type VideoSegment } from './components/Timeline';
import UploadZone from './components/UploadZone';
import { createFxLayers, resizeFxLayers, applyFilter, drawOverlay, computeCameraTransform } from './fx/engine';
import type { FilterId, OverlayId } from './fx/definitions';
import {
  captureMotionTemplate,
  captureTelekinesisPatch,
  applyChromaKey,
  createFaceVfxAnchor,
  createMotionLuma,
  drawVfxMarks,
  findTrackedFace,
  findMotionMatch,
  getVfxBounds,
  getVfxScale,
  getVfxCamera,
  isFaceVfx,
  isMotionTrackableVfx,
  playVfxSound,
  sampleChromaColor,
  type ChromaKeyConfig,
  type FaceLandmarkPoint,
  type FaceVfxTarget,
  type VfxId,
  type VfxMark,
  type VfxTelekinesisSource,
} from './fx/vfx';
import {
  connectMediaElementAudio,
  createSoundRecordingDestination,
  disconnectMediaElementAudio,
  releaseSoundRecordingDestination,
  resumeSoundAudioContext,
  setMediaElementAudioVolume,
} from './fx/sound';
import type { WeaponId } from './fx/sound';
import { extensionFor, pickVideoMimeType } from './utils/media';

const MAX_SHAKE_PX = 9;
type ExportResolution = '720p' | '1080p' | '4k';

const EXPORT_FORMATS: Record<ExportResolution, { width: number; height: number }> = {
  '720p': { width: 1280, height: 720 },
  '1080p': { width: 1920, height: 1080 },
  '4k': { width: 3840, height: 2160 },
};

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
}

interface DraggingMark {
  id: number;
  pointerId: number;
  mode: 'move' | 'resize';
  pointerStartX: number;
  pointerStartY: number;
  markStartX: number;
  markStartY: number;
  markStartScale: number;
  pointerStartDistance: number;
  faceOffsetStartX: number;
  faceOffsetStartY: number;
}

function getEditElapsed(sourceTime: number, segments: VideoSegment[]): number {
  let elapsed = 0;
  for (const segment of segments) {
    if (sourceTime >= segment.end) {
      elapsed += segment.end - segment.start;
      continue;
    }
    if (sourceTime >= segment.start) return elapsed + sourceTime - segment.start;
    return elapsed;
  }
  return elapsed;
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
    selectedVfxMarkId: number | null;
    audioTrack: TimelineAudioTrack | null;
    audio?: ProjectAsset;
    motionTrackers: Array<[number, { template: number[]; x: number; y: number; lastVideoTime: number }]>;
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
  video: File;
  audio: File | null;
  chromaBackground: File | null;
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
    !!video && typeof video.name === 'string' && typeof video.type === 'string' && typeof video.dataUrl === 'string' && video.dataUrl.startsWith('data:') && Number.isFinite(video.duration) &&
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

async function analyzeAudioPeaks(file: File, videoUrl: string, duration: number): Promise<TimedPeak[]> {
  if (typeof window === 'undefined' || typeof window.AudioContext === 'undefined') return [];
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
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const projectFileInputRef = useRef<HTMLInputElement | null>(null);
  const sourceFileRef = useRef<File | null>(null);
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
  const faceLandmarksRef = useRef<FaceLandmarkPoint[][]>([]);
  const lastFaceDetectionTimeRef = useRef<number | null>(null);
  const faceTrackersRef = useRef(new Map<number, { faceX: number; faceY: number; landmarkIndex: number }>());
  const latestFaceTargetsRef = useRef(new Map<number, FaceVfxTarget>());
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const exportFileHandleRef = useRef<ExportFileHandle | null>(null);
  const rafRef = useRef<number>(0);
  const startTimeRef = useRef<number>(0);
  const exportStateRef = useRef<ExportState | null>(null);

  const [hasVideo, setHasVideo] = useState(false);
  const [videoName, setVideoName] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [activeFilter, setActiveFilter] = useState<FilterId>('none');
  const [activeOverlay, setActiveOverlay] = useState<OverlayId>('none');
  const [shakeIntensity, setShakeIntensity] = useState(MAX_SHAKE_PX);
  const [isExporting, setIsExporting] = useState(false);
  const [isExportSettingsOpen, setIsExportSettingsOpen] = useState(false);
  const [exportFrameRate, setExportFrameRate] = useState<ExportFrameRate>(30);
  const [exportQuality, setExportQuality] = useState<ExportQuality>('better');
  const [exportFileName, setExportFileName] = useState('autofx-export');
  const [exportDestinationName, setExportDestinationName] = useState('Descargas del navegador');
  const [isOpeningProject, setIsOpeningProject] = useState(false);
  const [isSavingProject, setIsSavingProject] = useState(false);
  const [projectError, setProjectError] = useState<string | null>(null);
  const [isAutoEditing, setIsAutoEditing] = useState(false);
  const [autoEditMessage, setAutoEditMessage] = useState('');
  const [faceTrackingStatus, setFaceTrackingStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [exportResolution, setExportResolution] = useState<ExportResolution>('1080p');
  const [exportError, setExportError] = useState<string | null>(null);
  const [activeVfx, setActiveVfx] = useState<VfxId | null>(null);
  const [activeWeapon, setActiveWeapon] = useState<WeaponId>('pistol9mm');
  const [motionTrackEnabled, setMotionTrackEnabled] = useState(false);
  const [chromaEnabled, setChromaEnabled] = useState(false);
  const [chromaKeyColor, setChromaKeyColor] = useState('#00ff00');
  const [chromaPreset, setChromaPreset] = useState<'green' | 'blue' | 'custom'>('green');
  const [chromaSimilarity, setChromaSimilarity] = useState(40);
  const [chromaEdgeSmoothness, setChromaEdgeSmoothness] = useState(18);
  const [chromaEyedropperActive, setChromaEyedropperActive] = useState(false);
  const [chromaBackgroundName, setChromaBackgroundName] = useState('');
  const [vfxMarks, setVfxMarks] = useState<VfxMark[]>([]);
  const [segments, setSegments] = useState<VideoSegment[]>([]);
  const [selectedSegmentId, setSelectedSegmentId] = useState<number | null>(null);
  const [audioTrack, setAudioTrack] = useState<TimelineAudioTrack | null>(null);
  const [selectedVfxMarkId, setSelectedVfxMarkId] = useState<number | null>(null);
  const [pendingTelekinesis, setPendingTelekinesis] = useState<VfxTelekinesisSource | null>(null);
  const vfxIdCounter = useRef(0);
  const segmentIdCounter = useRef(0);
  const segmentsRef = useRef(segments);
  segmentsRef.current = segments;
  const audioTrackRef = useRef(audioTrack);
  audioTrackRef.current = audioTrack;
  const activeVfxRef = useRef(activeVfx);
  activeVfxRef.current = activeVfx;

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
  const motionTrackEnabledRef = useRef(motionTrackEnabled);
  motionTrackEnabledRef.current = motionTrackEnabled;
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
  const isExportingRef = useRef(isExporting);
  isExportingRef.current = isExporting;
  const latestTrackingFrameRef = useRef<{ image: ImageData; time: number } | null>(null);
  const recalibrateTrackersRef = useRef(false);
  const motionTrackersRef = useRef(new Map<number, MotionTrackerState>());
  const trackedPositionsRef = useRef(new Map<number, { x: number; y: number }>());
  const draggingMarkRef = useRef<DraggingMark | null>(null);
  const suppressCanvasClickRef = useRef(false);
  const lastSoundTimeRef = useRef<number | null>(null);
  const soundedMarkIdsRef = useRef(new Set<number>());

  useEffect(() => () => {
    if (videoUrlRef.current) URL.revokeObjectURL(videoUrlRef.current);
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
  }, []);

  const ensureFaceLandmarker = useCallback(async (): Promise<FaceLandmarker> => {
    if (faceLandmarkerRef.current) return faceLandmarkerRef.current;
    if (faceLandmarkerPromiseRef.current) return faceLandmarkerPromiseRef.current;

    setFaceTrackingStatus('loading');
    const loading = (async () => {
      const wasmRoot = new URL('./mediapipe/wasm/', window.location.href).href;
      const modelUrl = new URL('./models/face_landmarker.task', window.location.href).href;
      const vision = await FilesetResolver.forVisionTasks(wasmRoot);
      const options = {
        baseOptions: { modelAssetPath: modelUrl, delegate: 'GPU' as const },
        runningMode: 'VIDEO' as const,
        numFaces: 4,
        minFaceDetectionConfidence: 0.45,
        minFacePresenceConfidence: 0.45,
        minTrackingConfidence: 0.45,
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
      throw error;
    }
  }, []);

  /* ---------- Render loop sobre canvas ---------- */
  useEffect(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      rafRef.current = requestAnimationFrame(render);
      if (video.readyState < 2) return;

      if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
        canvas.width = video.videoWidth || 1280;
        canvas.height = video.videoHeight || 720;
        resizeFxLayers(layersRef.current, canvas.width, canvas.height);
      }
      const w = canvas.width;
      const h = canvas.height;

      let time = video.currentTime;
      const activeSegments = segmentsRef.current;
      if (!video.paused && activeSegments.length > 0) {
        const inSegment = activeSegments.find((segment) => time >= segment.start && time < segment.end);
        if (!inSegment) {
          const nextSegment = activeSegments.find((segment) => segment.start > time);
          if (nextSegment) {
            video.currentTime = nextSegment.start;
            time = nextSegment.start;
          } else {
            video.currentTime = activeSegments[activeSegments.length - 1].end;
            video.pause();
            return;
          }
        }
      }
      const editTime = getEditElapsed(time, activeSegments);
      const faceDetectionNeeded = isFaceVfx(activeVfxRef.current) || marksRef.current.some((mark) => isFaceVfx(mark.vfx) && time >= mark.time);
      if (
        faceDetectionNeeded &&
        faceLandmarkerRef.current &&
        (lastFaceDetectionTimeRef.current === null || Math.abs(time - lastFaceDetectionTimeRef.current) > 0.0001)
      ) {
        try {
          const result = faceLandmarkerRef.current.detectForVideo(video, performance.now());
          faceLandmarksRef.current = result.faceLandmarks.map((face) => face.map((point) => ({ x: point.x, y: point.y, z: point.z })));
          lastFaceDetectionTimeRef.current = time;
        } catch {
          faceLandmarksRef.current = [];
          lastFaceDetectionTimeRef.current = time;
        }
      }
      const currentAudioTrack = audioTrackRef.current;
      const audioElement = audioElementRef.current;
      if (audioElement && currentAudioTrack) {
        const audioTime = editTime - currentAudioTrack.startOffset;
        if (video.paused || audioTime < 0 || audioTime >= currentAudioTrack.duration) {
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
          const tracker = motionTrackersRef.current.get(mark.id);
          if (!tracker) continue;
          tracker.lastVideoTime = time;
          if (time < mark.time) {
            tracker.x = mark.x;
            tracker.y = mark.y;
            trackedPositionsRef.current.set(mark.id, { x: mark.x, y: mark.y });
          }
        }
      }

      if (!video.paused) {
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
            playVfxSound(mark.vfx, mark.weapon);
            soundedMarkIdsRef.current.add(mark.id);
          }
        }
      }
      lastSoundTimeRef.current = time;

      const frameMarks = marksRef.current.map((mark) => {
        const position = trackedPositionsRef.current.get(mark.id);
        if (!position) return mark;
        const deltaX = position.x - mark.x;
        const deltaY = position.y - mark.y;
        return {
          ...mark,
          x: position.x,
          y: position.y,
          ...(mark.telekinesis
            ? {
                telekinesis: {
                  ...mark.telekinesis,
                  targetX: mark.telekinesis.targetX + deltaX,
                  targetY: mark.telekinesis.targetY + deltaY,
                },
              }
            : {}),
        };
      });

      const cam = computeCameraTransform(overlayRef.current, time, shakeRef.current);
      const vfxCam = getVfxCamera(frameMarks, time);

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

      const shouldTrack = motionTrackEnabledRef.current || motionTrackersRef.current.size > 0;
      let trackingFrame = latestTrackingFrameRef.current;
      if (shouldTrack && (!trackingFrame || trackingFrame.time !== time)) {
        const image = chromaActive && latestPreKeyFrameRef.current?.time === time
          ? latestPreKeyFrameRef.current.image
          : ctx.getImageData(0, 0, w, h);
        trackingFrame = { image, time };
        latestTrackingFrameRef.current = trackingFrame;

        if (recalibrateTrackersRef.current) {
          for (const tracker of motionTrackersRef.current.values()) {
            tracker.template = captureMotionTemplate(image, tracker.x, tracker.y) ?? tracker.template;
          }
          recalibrateTrackersRef.current = false;
        }

        if (!video.paused && motionTrackersRef.current.size > 0) {
          const luma = createMotionLuma(image);
          for (const mark of marksRef.current) {
            const tracker = motionTrackersRef.current.get(mark.id);
            if (!tracker || draggingMarkRef.current?.id === mark.id) continue;
            if (time < mark.time) {
              tracker.x = mark.x;
              tracker.y = mark.y;
              tracker.lastVideoTime = time;
              trackedPositionsRef.current.set(mark.id, { x: mark.x, y: mark.y });
              continue;
            }
            if (time <= tracker.lastVideoTime + 0.0001) continue;

            const match = findMotionMatch(luma, w, h, tracker.template, tracker.x, tracker.y, 45);
            if (match && match.sad <= 58) {
              tracker.x = match.x;
              tracker.y = match.y;
              trackedPositionsRef.current.set(mark.id, { x: match.x, y: match.y });
            }
            tracker.lastVideoTime = time;
          }
        }
      }

      // Marcas VFX se dibujan sin la transformación de cámara, en coordenadas del video
      const faceTargets = new Map<number, FaceVfxTarget>();
      for (const mark of frameMarks) {
        if (!isFaceVfx(mark.vfx) || time < mark.time || faceLandmarksRef.current.length === 0) continue;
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

      drawVfxMarks({
        ctx,
        width: w,
        height: h,
        marks: frameMarks.map((mark) => {
          const position = trackedPositionsRef.current.get(mark.id);
          if (!position || (position.x === mark.x && position.y === mark.y)) return mark;
          const deltaX = position.x - mark.x;
          const deltaY = position.y - mark.y;
          return {
            ...mark,
            x: position.x,
            y: position.y,
            ...(mark.telekinesis
              ? {
                  telekinesis: {
                    ...mark.telekinesis,
                    targetX: mark.telekinesis.targetX + deltaX,
                    targetY: mark.telekinesis.targetY + deltaY,
                  },
                }
              : {}),
          };
        }),
        faceTargets,
        videoTime: time,
        pendingTelekinesis: pendingTelekinesisRef.current,
        selectedMarkId: selectedVfxMarkIdRef.current,
        showSelection: !isExportingRef.current,
      });
      const exportState = exportStateRef.current;
      if (exportState) drawExportFrame(canvas, exportState.canvas);
    };

    rafRef.current = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafRef.current);
  }, [hasVideo]);

  /* ---------- Eventos del elemento de video ---------- */
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onLoaded = () => {
      setDuration(video.duration || 0);
      setCurrentTime(0);
      connectMediaElementAudio(video, 1);
      const pendingRestore = pendingProjectRestoreRef.current;
      if (pendingRestore) {
        void restoreProjectRef.current?.(video, pendingRestore);
        return;
      }
      const end = video.duration || 0;
      const initialSegment = { id: ++segmentIdCounter.current, start: 0, end };
      setSegments(end > 0 ? [initialSegment] : []);
      setSelectedSegmentId(end > 0 ? initialSegment.id : null);
    };
    const onTime = () => setCurrentTime(video.currentTime);
    const onPlay = () => {
      setIsPlaying(true);
      void resumeSoundAudioContext();
    };
    const onPause = () => {
      setIsPlaying(false);
      const audio = audioElementRef.current;
      if (audio && !audio.paused) audio.pause();
    };
    const onEnded = () => setIsPlaying(false);
    const onError = () => {
      if (!pendingProjectRestoreRef.current) return;
      pendingProjectRestoreRef.current = null;
      setIsOpeningProject(false);
      setProjectError('No se pudo cargar el video incluido en el proyecto.');
    };

    video.addEventListener('loadedmetadata', onLoaded);
    video.addEventListener('timeupdate', onTime);
    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    video.addEventListener('ended', onEnded);
    video.addEventListener('error', onError);
    return () => {
      video.removeEventListener('loadedmetadata', onLoaded);
      video.removeEventListener('timeupdate', onTime);
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('ended', onEnded);
      video.removeEventListener('error', onError);
    };
  }, [hasVideo]);

  /* ---------- Subida de archivo ---------- */
  const handleFile = useCallback((file: File, projectRestore: PendingProjectRestore | null = null) => {
    setExportError(null);
    setAutoEditMessage('');
    setProjectError(null);
    pendingProjectRestoreRef.current = projectRestore;
    sourceFileRef.current = file;
    const url = URL.createObjectURL(file);
    const previousVideoUrl = videoUrlRef.current;
    videoUrlRef.current = url;
    setVideoName(file.name);
    setHasVideo(true);
    setActiveFilter('none');
    setActiveOverlay('none');
    setVfxMarks([]);
    setSegments([]);
    setSelectedSegmentId(null);
    setSelectedVfxMarkId(null);
    setPendingTelekinesis(null);
    motionTrackersRef.current.clear();
    trackedPositionsRef.current.clear();
    faceTrackersRef.current.clear();
    faceLandmarksRef.current = [];
    lastFaceDetectionTimeRef.current = null;
    latestTrackingFrameRef.current = null;
    latestPreKeyFrameRef.current = null;
    recalibrateTrackersRef.current = false;
    draggingMarkRef.current = null;
    requestAnimationFrame(() => {
      const video = videoRef.current;
      if (video) {
        video.pause();
        video.src = url;
        video.load();
      }
      if (previousVideoUrl) URL.revokeObjectURL(previousVideoUrl);
    });
  }, []);

  const onFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = '';
  };

  /* ---------- Controles ---------- */
  const togglePlay = () => {
    const video = videoRef.current;
    const currentSegments = segmentsRef.current;
    if (!video || !video.src || currentSegments.length === 0) return;
    if (video.paused) {
      const time = video.currentTime;
      const inside = currentSegments.some((segment) => time >= segment.start && time < segment.end);
      if (!inside) {
        const next = currentSegments.find((segment) => segment.start > time) ?? currentSegments[0];
        video.currentTime = next.start;
      }
      void resumeSoundAudioContext();
      video.play().catch(() => {});
    }
    else video.pause();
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

  const splitAtPlayhead = () => {
    const time = videoRef.current?.currentTime ?? currentTime;
    const segment = segmentsRef.current.find((item) => time > item.start + 0.04 && time < item.end - 0.04);
    if (!segment) return;
    const right = { id: ++segmentIdCounter.current, start: time, end: segment.end };
    setSegments((previous) => previous
      .flatMap((item) => item.id === segment.id ? [{ ...item, end: time }, right] : [item])
      .sort((a, b) => a.start - b.start));
    setSelectedSegmentId(right.id);
  };

  const deleteSelectedSegment = () => {
    if (selectedSegmentId === null) return;
    const remaining = segmentsRef.current.filter((segment) => segment.id !== selectedSegmentId);
    setSegments(remaining);
    setSelectedSegmentId(remaining[0]?.id ?? null);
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
    const nextTime = Math.max(0, Math.min(duration, time));
    setVfxMarks((previous) => previous.map((mark) => mark.id === id ? { ...mark, time: nextTime } : mark));
  };

  const handleAudioSelect = (file: File) => {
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
    connectMediaElementAudio(audio, 0.8);
    setAudioTrack({ name: file.name, volume: 80, startOffset: 0, duration: 0 });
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
  };

  const changeAudioVolume = (volume: number) => {
    setAudioTrack((track) => track ? { ...track, volume } : track);
    if (audioElementRef.current) setMediaElementAudioVolume(audioElementRef.current, volume / 100);
  };

  const changeAudioOffset = (startOffset: number) => {
    if (!Number.isFinite(startOffset)) return;
    const maxOffset = Math.max(0, segmentsRef.current.reduce((sum, segment) => sum + segment.end - segment.start, 0));
    setAudioTrack((track) => track ? { ...track, startOffset: Math.max(0, Math.min(maxOffset, startOffset)) } : track);
  };

  const handleAutoEdit = useCallback(async () => {
    const sourceVideo = videoRef.current;
    const sourceFile = sourceFileRef.current;
    const currentCanvas = canvasRef.current;
    const sourceDuration = duration;
    if (!sourceVideo || !sourceVideo.src || !sourceFile || !currentCanvas || sourceDuration <= 0 || isAutoEditing) return;

    setIsAutoEditing(true);
    setAutoEditMessage('Preparando el análisis facial y de audio…');
    const audioPeaksPromise = analyzeAudioPeaks(sourceFile, sourceVideo.currentSrc || sourceVideo.src, sourceDuration);
    let scanner: HTMLVideoElement | null = null;
    try {
      let landmarker: FaceLandmarker | null = null;
      try {
        landmarker = await ensureFaceLandmarker();
      } catch {
        setAutoEditMessage('Análisis facial no disponible; analizando acción y audio…');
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
      const scanHeight = Math.max(72, Math.round(scanWidth * (scanner.videoHeight / Math.max(1, scanner.videoWidth))));
      const scanCanvas = document.createElement('canvas');
      scanCanvas.width = scanWidth;
      scanCanvas.height = scanHeight;
      const scanContext = scanCanvas.getContext('2d', { willReadFrequently: true });
      if (!scanContext) throw new Error('Could not create analysis canvas.');

      const includedSegments = segmentsRef.current.length > 0
        ? segmentsRef.current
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
        scanContext.drawImage(scanner, 0, 0, scanWidth, scanHeight);
        const frame = scanContext.getImageData(0, 0, scanWidth, scanHeight);
        const motion = measureFrameMotion(previousFrame, frame);
        previousFrame = frame;
        const faceResult = landmarker?.detectForVideo(scanner, performance.now());
        const faces = faceResult?.faceLandmarks.map((face) => face.map((point) => ({ x: point.x, y: point.y, z: point.z }))) ?? [];
        samples.push({ time, energy: motion.energy, x: motion.x, y: motion.y, faces });
        if (index % 5 === 0 || index === scanTimes.length - 1) {
          setAutoEditMessage(`Analizando movimiento y rostros: ${index + 1}/${scanTimes.length} fotogramas`);
          await new Promise((resolve) => window.setTimeout(resolve, 0));
        }
      }

      const audioPeaks = (await audioPeaksPromise).filter((peak) =>
        includedSegments.some((segment) => peak.time >= segment.start && peak.time < segment.end));
      const averageMotion = samples.reduce((sum, sample) => sum + sample.energy, 0) / Math.max(1, samples.length);
      const motionThreshold = Math.max(0.018, averageMotion * 1.45);
      const motionPeaks = pickTimedPeaks(
        samples.map((sample) => ({ time: sample.time, strength: sample.energy })),
        motionThreshold,
        0.6,
        7,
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
      const selectedEvents = pickTimedPeaks(actionEvents, 0, 0.72, 6);
      const generatedMarks: VfxMark[] = [];
      const addAutomaticMark = (vfx: VfxId, time: number, x: number, y: number, faceAnchor?: VfxMark['faceAnchor']) => {
        const mark: VfxMark = {
          id: ++vfxIdCounter.current,
          vfx,
          x: Math.max(0, Math.min(currentCanvas.width, x)),
          y: Math.max(0, Math.min(currentCanvas.height, y)),
          time,
          ...(vfx === 'muzzle' ? { weapon: 'assaultRifle' as const } : {}),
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
      };

      let muzzleCount = 0;
      let bloodCount = 0;
      let bulletHoleCount = 0;
      for (const [index, event] of selectedEvents.entries()) {
        const sample = samples.reduce((nearest, candidate) =>
          Math.abs(candidate.time - event.time) < Math.abs(nearest.time - event.time) ? candidate : nearest, samples[0]);
        if (!sample) continue;
        const x = sample.x * currentCanvas.width / scanWidth;
        const y = sample.y * currentCanvas.height / scanHeight;
        addAutomaticMark('muzzle', event.time, x, y);
        muzzleCount += 1;
        if (sample.energy >= motionThreshold || index === 0) {
          addAutomaticMark('blood', event.time, x, y);
          bloodCount += 1;
        }
        if (bulletHoleCount < 3 && (index === 0 || index % 2 === 1)) {
          addAutomaticMark('bulletHole', event.time, x + (index % 2 ? 28 : -28), y - 16);
          bulletHoleCount += 1;
        }
      }

      const faceSample = [...samples]
        .filter((sample) => sample.faces.length > 0)
        .sort((a, b) => (b.energy + (audioPeaks.some((peak) => Math.abs(peak.time - b.time) < 0.25) ? 0.2 : 0)) -
          (a.energy + (audioPeaks.some((peak) => Math.abs(peak.time - a.time) < 0.25) ? 0.2 : 0)))[0];
      let faceEffectCount = 0;
      if (faceSample) {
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
      }

      if (generatedMarks.length === 0) {
        setAutoEditMessage('No se encontraron picos de acción o audio para marcar.');
        return;
      }
      if (sourceFileRef.current !== sourceFile) return;
      setVfxMarks((previous) => [...previous, ...generatedMarks]);
      setSelectedVfxMarkId(null);
      soundedMarkIdsRef.current.clear();
      lastSoundTimeRef.current = null;
      setAutoEditMessage(
        `Listo: ${muzzleCount} fogonazos, ${bloodCount} salpicaduras, ${bulletHoleCount} impactos y ${faceEffectCount} efectos faciales${faceEffectCount === 0 ? ' (no se detectaron rostros)' : ''}.`,
      );
    } catch {
      setAutoEditMessage('No se pudo analizar el video. Prueba con otro archivo o vuelve a intentarlo.');
    } finally {
      if (scanner) {
        scanner.pause();
        scanner.removeAttribute('src');
        scanner.load();
      }
      setIsAutoEditing(false);
    }
  }, [duration, ensureFaceLandmarker, isAutoEditing]);

  /* ---------- Marcas VFX ---------- */
  const addVfxMark = useCallback(
    (x: number, y: number) => {
      const video = videoRef.current;
      if (!video || !video.src || !activeVfx) return;
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      const canvas = canvasRef.current!;
      // Convertir de píxeles mostrados a píxeles reales del canvas
      const cx = ((x - rect.left) / rect.width) * canvas.width;
      const cy = ((y - rect.top) / rect.height) * canvas.height;
      const normalizedX = Math.max(0, Math.min(canvas.width, cx));
      const normalizedY = Math.max(0, Math.min(canvas.height, cy));
      const shouldMotionTrack = motionTrackEnabled && isMotionTrackableVfx(activeVfx);
      let trackingFrame = (chromaEnabledRef.current || chromaEyedropperActiveRef.current)
        ? latestPreKeyFrameRef.current?.image
        : latestTrackingFrameRef.current?.image;
      trackingFrame ??= latestTrackingFrameRef.current?.image;
      if (shouldMotionTrack && !trackingFrame) {
        try {
          trackingFrame = canvas.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height);
        } catch {
          trackingFrame = undefined;
        }
      }
      const motionTemplate = shouldMotionTrack && trackingFrame
        ? captureMotionTemplate(trackingFrame, normalizedX, normalizedY)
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
        return;
      }

      const telekinesisSource = activeVfx === 'telekinesis' ? pendingTelekinesis : null;
      const markMotionTemplate = telekinesisSource?.motionTemplate ?? motionTemplate;
      const faceAnchor = isFaceVfx(activeVfx)
        ? createFaceVfxAnchor(faceLandmarksRef.current, normalizedX, normalizedY, canvas.width, canvas.height)
        : undefined;
      const mark: VfxMark = {
        id: ++vfxIdCounter.current,
        vfx: activeVfx,
        x: telekinesisSource?.x ?? normalizedX,
        y: telekinesisSource?.y ?? normalizedY,
        time: video.currentTime,
        ...(activeVfx === 'muzzle' ? { weapon: activeWeapon } : {}),
        ...(markMotionTemplate ? { motionTrack: true } : {}),
        ...(faceAnchor ? { faceAnchor } : {}),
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
      setVfxMarks((prev) => [...prev, mark]);
      setSelectedVfxMarkId(mark.id);
      if (faceAnchor) {
        faceTrackersRef.current.set(mark.id, {
          faceX: faceAnchor.faceX,
          faceY: faceAnchor.faceY,
          landmarkIndex: faceAnchor.landmarkIndex,
        });
      }
      if (markMotionTemplate) {
        motionTrackersRef.current.set(mark.id, {
          template: markMotionTemplate,
          x: mark.x,
          y: mark.y,
          lastVideoTime: video.currentTime,
        });
        trackedPositionsRef.current.set(mark.id, { x: mark.x, y: mark.y });
      }
      playVfxSound(mark.vfx, mark.weapon);
      soundedMarkIdsRef.current.add(mark.id);
      if (telekinesisSource) setPendingTelekinesis(null);
    },
    [activeVfx, activeWeapon, motionTrackEnabled, pendingTelekinesis],
  );

  useEffect(() => {
    if (!hasVideo || !activeVfx) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        const target = e.target as HTMLElement | null;
        if (target && ['INPUT', 'BUTTON', 'SELECT', 'TEXTAREA'].includes(target.tagName)) return;
        e.preventDefault();
        const canvas = canvasRef.current;
        if (canvas) addVfxMark(canvas.getBoundingClientRect().left + canvas.getBoundingClientRect().width / 2, canvas.getBoundingClientRect().top + canvas.getBoundingClientRect().height / 2);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hasVideo, activeVfx, addVfxMark]);

  useEffect(() => {
    if (!selectedVfxMarkId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const target = e.target as HTMLElement | null;
        if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
        setVfxMarks((prev) => prev.filter((m) => m.id !== selectedVfxMarkId));
        motionTrackersRef.current.delete(selectedVfxMarkId);
        trackedPositionsRef.current.delete(selectedVfxMarkId);
        faceTrackersRef.current.delete(selectedVfxMarkId);
        setSelectedVfxMarkId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedVfxMarkId]);

  const clearVfxMarks = () => {
    setVfxMarks([]);
    setSelectedVfxMarkId(null);
    setPendingTelekinesis(null);
    motionTrackersRef.current.clear();
    trackedPositionsRef.current.clear();
    faceTrackersRef.current.clear();
  };

  const canvasPoint = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: Math.max(0, Math.min(canvas.width, ((clientX - rect.left) / rect.width) * canvas.width)),
      y: Math.max(0, Math.min(canvas.height, ((clientY - rect.top) / rect.height) * canvas.height)),
    };
  };

  const findMarkAtPoint = (x: number, y: number): { mark: VfxMark; mode: 'move' | 'resize' } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const selected = marksRef.current.find((mark) => mark.id === selectedVfxMarkIdRef.current);
    const toScreenX = (canvasX: number) => (canvasX / canvas.width) * rect.width;
    const toScreenY = (canvasY: number) => (canvasY / canvas.height) * rect.height;
    if (selected) {
      const position = trackedPositionsRef.current.get(selected.id) ?? selected;
      const positioned = { ...selected, x: position.x, y: position.y };
      const bounds = getVfxBounds(positioned, canvas.width, canvas.height, latestFaceTargetsRef.current.get(selected.id));
      const handleRadius = 14;
      const corners: Array<[number, number]> = [
        [bounds.left, bounds.top],
        [bounds.right, bounds.top],
        [bounds.left, bounds.bottom],
        [bounds.right, bounds.bottom],
      ];
      if (corners.some(([cornerX, cornerY]) => {
        const dx = toScreenX(cornerX - x);
        const dy = toScreenY(cornerY - y);
        return dx * dx + dy * dy <= handleRadius * handleRadius;
      })) return { mark: selected, mode: 'resize' };
    }

    for (let i = marksRef.current.length - 1; i >= 0; i -= 1) {
      const mark = marksRef.current[i];
      const position = trackedPositionsRef.current.get(mark.id) ?? mark;
      const positioned = { ...mark, x: position.x, y: position.y };
      const bounds = getVfxBounds(positioned, canvas.width, canvas.height, latestFaceTargetsRef.current.get(mark.id));
      const insideBounds = x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom;
      const dx = toScreenX(position.x - x);
      const dy = toScreenY(position.y - y);
      if (insideBounds || dx * dx + dy * dy <= 22 * 22) return { mark, mode: 'move' };
    }
    return null;
  };

  const beginMarkDrag = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (chromaEyedropperActiveRef.current || isAutoEditing || isExporting || event.button !== 0) return;
    const point = canvasPoint(event.clientX, event.clientY);
    if (!point) return;
    const hit = findMarkAtPoint(point.x, point.y);
    if (!hit) return;
    const { mark, mode } = hit;

    const position = trackedPositionsRef.current.get(mark.id) ?? mark;
    draggingMarkRef.current = {
      id: mark.id,
      pointerId: event.pointerId,
      mode,
      pointerStartX: point.x,
      pointerStartY: point.y,
      markStartX: position.x,
      markStartY: position.y,
      markStartScale: getVfxScale(mark),
      pointerStartDistance: Math.max(1, Math.hypot(point.x - position.x, point.y - position.y)),
      faceOffsetStartX: mark.faceOffsetX ?? 0,
      faceOffsetStartY: mark.faceOffsetY ?? 0,
    };
    suppressCanvasClickRef.current = true;
    setSelectedVfxMarkId(mark.id);
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const updateMarkDrag = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = draggingMarkRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const point = canvasPoint(event.clientX, event.clientY);
    if (!point) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (drag.mode === 'resize') {
      const scale = Math.max(0.2, Math.min(4, drag.markStartScale * (Math.hypot(point.x - drag.markStartX, point.y - drag.markStartY) / drag.pointerStartDistance)));
      setVfxMarks((previous) => previous.map((mark) => mark.id === drag.id ? { ...mark, scale } : mark));
      return;
    }
    const x = Math.max(0, Math.min(canvas.width, drag.markStartX + point.x - drag.pointerStartX));
    const y = Math.max(0, Math.min(canvas.height, drag.markStartY + point.y - drag.pointerStartY));
    const deltaX = x - drag.markStartX;
    const deltaY = y - drag.markStartY;
    trackedPositionsRef.current.set(drag.id, { x, y });
    const tracker = motionTrackersRef.current.get(drag.id);
    if (tracker) {
      tracker.x = x;
      tracker.y = y;
    }
    setVfxMarks((previous) => previous.map((mark) => {
      if (mark.id !== drag.id) return mark;
      const targetOffsetX = mark.telekinesis ? mark.telekinesis.targetX - mark.x : 0;
      const targetOffsetY = mark.telekinesis ? mark.telekinesis.targetY - mark.y : 0;
      return {
        ...mark,
        x,
        y,
        ...(isFaceVfx(mark.vfx)
          ? { faceOffsetX: drag.faceOffsetStartX + deltaX, faceOffsetY: drag.faceOffsetStartY + deltaY }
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
    const point = canvasPoint(event.clientX, event.clientY);
    const tracker = drag.mode === 'move' ? motionTrackersRef.current.get(drag.id) : null;
    const frame = latestTrackingFrameRef.current?.image;
    if (tracker && point && frame) {
      const canvas = canvasRef.current;
      if (canvas) {
        const x = Math.max(0, Math.min(canvas.width, drag.markStartX + point.x - drag.pointerStartX));
        const y = Math.max(0, Math.min(canvas.height, drag.markStartY + point.y - drag.pointerStartY));
        tracker.template = captureMotionTemplate(frame, x, y) ?? tracker.template;
        tracker.x = x;
        tracker.y = y;
        tracker.lastVideoTime = videoRef.current?.currentTime ?? tracker.lastVideoTime;
        trackedPositionsRef.current.set(drag.id, { x, y });
      }
    }
    draggingMarkRef.current = null;
    suppressCanvasClickRef.current = true;
    window.setTimeout(() => {
      suppressCanvasClickRef.current = false;
    }, 50);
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

  const handleChromaBackgroundSelect = (file: File) => {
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

  restoreProjectRef.current = async (video, pending) => {
    if (pendingProjectRestoreRef.current !== pending) return;
    try {
      const { project, audio, chromaBackground } = pending;
      const state = project.state;
      const restoredMarks: VfxMark[] = await Promise.all(state.vfxMarks.map(async (mark) => {
        if (!mark.telekinesis) return mark;
        const { spriteDataUrl, ...telekinesis } = mark.telekinesis;
        return { ...mark, telekinesis: { ...telekinesis, sprite: await dataUrlToCanvas(spriteDataUrl) } };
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
        .map((segment) => ({ ...segment }))
        .sort((a, b) => a.start - b.start);
      const restoredTimeLimit = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : project.video.duration;
      const requestedTime = Math.max(0, Math.min(restoredTimeLimit, state.currentTime || 0));
      const restoredTime = restoredSegments.length > 0 && !restoredSegments.some((segment) => requestedTime >= segment.start && requestedTime < segment.end)
        ? restoredSegments.find((segment) => segment.start >= requestedTime)?.start ?? restoredSegments[0]?.start ?? 0
        : requestedTime;

      pendingProjectRestoreRef.current = null;
      setVideoName(project.video.name);
      setDuration(restoredTimeLimit);
      setCurrentTime(restoredTime);
      video.pause();
      video.currentTime = restoredTime;
      setIsPlaying(false);
      setActiveFilter(state.activeFilter);
      setActiveOverlay(state.activeOverlay);
      setShakeIntensity(state.shakeIntensity);
      setActiveVfx(state.activeVfx);
      setActiveWeapon(state.activeWeapon);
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
      setSegments(restoredSegments);
      setSelectedSegmentId(restoredSegments.some((segment) => segment.id === state.selectedSegmentId) ? state.selectedSegmentId : restoredSegments[0]?.id ?? null);
      setSelectedVfxMarkId(restoredMarks.some((mark) => mark.id === state.selectedVfxMarkId) ? state.selectedVfxMarkId : null);
      setPendingTelekinesis(restoredPendingTelekinesis);
      segmentIdCounter.current = Math.max(0, ...restoredSegments.map((segment) => segment.id));
      vfxIdCounter.current = Math.max(0, ...restoredMarks.map((mark) => mark.id));
      motionTrackersRef.current = new Map<number, MotionTrackerState>(state.motionTrackers.map(([id, tracker]) => [id, {
        ...tracker,
        template: Uint8Array.from(tracker.template),
      }] as [number, MotionTrackerState]));
      trackedPositionsRef.current = new Map(state.trackedPositions);
      faceTrackersRef.current = new Map(state.faceTrackers);
      latestFaceTargetsRef.current.clear();
      faceLandmarksRef.current = [];
      lastFaceDetectionTimeRef.current = null;
      latestTrackingFrameRef.current = null;
      latestPreKeyFrameRef.current = null;
      recalibrateTrackersRef.current = false;
      soundedMarkIdsRef.current.clear();
      lastSoundTimeRef.current = restoredTime;

      if (audio) {
        handleAudioSelect(audio);
        setAudioTrack(state.audioTrack ? { ...state.audioTrack } : null);
        if (audioElementRef.current) setMediaElementAudioVolume(audioElementRef.current, (state.audioTrack?.volume ?? 80) / 100);
      } else {
        setAudioTrack(null);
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

  const handleSaveProject = async () => {
    const videoFile = sourceFileRef.current;
    if (!videoFile) return;
    setIsSavingProject(true);
    setProjectError(null);
    try {
      const [videoAsset, audioAsset, backgroundAsset] = await Promise.all([
        fileToProjectAsset(videoFile),
        audioFileRef.current ? fileToProjectAsset(audioFileRef.current) : Promise.resolve(undefined),
        chromaBackgroundFileRef.current ? fileToProjectAsset(chromaBackgroundFileRef.current) : Promise.resolve(undefined),
      ]);
      const savedMarks: SavedVfxMark[] = vfxMarks.map((mark): SavedVfxMark => {
        if (!mark.telekinesis) return mark;
        const { sprite, ...telekinesis } = mark.telekinesis;
        return { ...mark, telekinesis: { ...telekinesis, spriteDataUrl: sprite.toDataURL('image/png') } };
      });
      const pendingSource = pendingTelekinesis ? {
        x: pendingTelekinesis.x,
        y: pendingTelekinesis.y,
        radius: pendingTelekinesis.radius,
        time: pendingTelekinesis.time,
        spriteDataUrl: pendingTelekinesis.sprite.toDataURL('image/png'),
        ...(pendingTelekinesis.motionTemplate ? { motionTemplate: Array.from(pendingTelekinesis.motionTemplate) } : {}),
      } : undefined;
      const project: AutoFxProject = {
        format: 'autofx-project',
        version: 1,
        video: { ...videoAsset, duration },
        state: {
          currentTime,
          activeFilter,
          activeOverlay,
          shakeIntensity,
          activeVfx,
          activeWeapon,
          motionTrackEnabled,
          chromaEnabled,
          chromaKeyColor,
          chromaPreset,
          chromaSimilarity,
          chromaEdgeSmoothness,
          chromaBackgroundName,
          ...(backgroundAsset ? { chromaBackground: backgroundAsset } : {}),
          chromaEyedropperActive,
          exportResolution,
          exportFrameRate,
          exportQuality,
          exportFileName,
          vfxMarks: savedMarks,
          segments,
          selectedSegmentId,
          selectedVfxMarkId,
          audioTrack: audioTrack ? { ...audioTrack } : null,
          ...(audioAsset ? { audio: audioAsset } : {}),
          motionTrackers: Array.from(motionTrackersRef.current, ([id, tracker]): AutoFxProject['state']['motionTrackers'][number] => [id, {
            ...tracker,
            template: Array.from(tracker.template),
          }]),
          trackedPositions: Array.from(trackedPositionsRef.current),
          faceTrackers: Array.from(faceTrackersRef.current),
          ...(pendingSource ? { pendingTelekinesis: pendingSource } : {}),
        },
      };
      const projectBlob = new Blob([JSON.stringify(project)], { type: 'application/json' });
      const projectUrl = URL.createObjectURL(projectBlob);
      const download = document.createElement('a');
      const baseName = videoName.replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|]/g, '_') || 'project';
      download.href = projectUrl;
      download.download = `${baseName}.autofx.json`;
      document.body.appendChild(download);
      download.click();
      download.remove();
      window.setTimeout(() => URL.revokeObjectURL(projectUrl), 1000);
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

    try {
      const dimensions = EXPORT_FORMATS[exportResolution];
      const fileName = safeExportFileName(exportFileName, mime);
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = dimensions.width;
      exportCanvas.height = dimensions.height;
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
            exportStateRef.current = null;
            exportFileHandleRef.current = null;
            setExportDestinationName('Descargas del navegador');
            setIsExporting(false);
            setIsExportSettingsOpen(false);
            captureStream.getTracks().forEach((track) => track.stop());
            releaseSoundRecordingDestination(audioDestination);
          }
        })();
      };
      recorder.onerror = () => {
        setExportError('Ocurrió un error durante la grabación.');
        exportState.writeError = new Error('MediaRecorder error');
        if (recorder.state === 'recording') recorder.stop();
      };

      soundedMarkIdsRef.current.clear();
      lastSoundTimeRef.current = null;
      latestTrackingFrameRef.current = null;
      const firstStart = currentSegments[0].start;
      for (const mark of marksRef.current) {
        const tracker = motionTrackersRef.current.get(mark.id);
        if (!tracker) continue;
        tracker.x = mark.x;
        tracker.y = mark.y;
        tracker.lastVideoTime = firstStart;
        trackedPositionsRef.current.set(mark.id, { x: mark.x, y: mark.y });
      }
      video.currentTime = firstStart;
      recorder.start(1000);
      setIsExporting(true);
      void resumeSoundAudioContext();
      video.play().catch(() => {
        if (exportStateRef.current?.recorder.state === 'recording') exportStateRef.current.recorder.stop();
      });

      const stopWhenEnded = () => {
        if (exportStateRef.current?.recorder.state === 'recording') {
          exportStateRef.current.recorder.stop();
        }
      };
      video.addEventListener('ended', stopWhenEnded, { once: true });
      video.addEventListener(
        'pause',
        () => {
          if (exportStateRef.current?.recorder.state === 'recording') {
            exportStateRef.current.recorder.stop();
          }
        },
        { once: true },
      );
    } catch {
      setExportError('No se pudo iniciar la exportación en este navegador.');
      setIsExporting(false);
      if (writer?.abort) await writer.abort().catch(() => {});
      exportStateRef.current = null;
      setIsExportSettingsOpen(false);
      exportFileHandleRef.current = null;
      setExportDestinationName('Descargas del navegador');
      stream?.getTracks().forEach((track) => track.stop());
      releaseSoundRecordingDestination(audioDestination);
    }
  };

  const editDuration = segments.reduce((total, segment) => total + segment.end - segment.start, 0);
  const editCurrentTime = getEditElapsed(currentTime, segments);
  const estimatedExportBytes = ((EXPORT_QUALITY_BITRATES[exportQuality] + 256_000) * editDuration) / 8;
  const hasSaveFilePicker = typeof window !== 'undefined' && typeof (window as WindowWithSavePicker).showSaveFilePicker === 'function';

  return (
    <div className="flex h-full flex-col bg-night-950 font-body">
      <Header
        onUploadClick={() => fileInputRef.current?.click()}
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
      />

      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/webm,video/*"
        className="hidden"
        onChange={onFileInputChange}
      />
      <input
        ref={projectFileInputRef}
        type="file"
        accept=".autofx.json,application/json"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void handleOpenProjectFile(file);
          event.target.value = '';
        }}
      />
      {projectError && (
        <p role="alert" className="border-b border-red-500/30 bg-red-950/50 px-4 py-2 text-center text-xs text-red-300">
          {projectError}
        </p>
      )}

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <EffectsPanel
          hasVideo={hasVideo && !!duration}
          autoEditBusy={isAutoEditing}
          autoEditMessage={autoEditMessage}
          faceTrackingStatus={faceTrackingStatus}
          activeFilter={activeFilter}
          activeOverlay={activeOverlay}
          activeVfx={activeVfx}
          activeWeapon={activeWeapon}
          motionTrackEnabled={motionTrackEnabled}
          chromaEnabled={chromaEnabled}
          chromaKeyColor={chromaKeyColor}
          chromaPreset={chromaPreset}
          chromaSimilarity={chromaSimilarity}
          chromaEdgeSmoothness={chromaEdgeSmoothness}
          chromaEyedropperActive={chromaEyedropperActive}
          chromaBackgroundName={chromaBackgroundName}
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
          onWeaponChange={setActiveWeapon}
          onMotionTrackChange={(enabled) => {
            setMotionTrackEnabled(enabled);
            latestTrackingFrameRef.current = null;
          }}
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
          onVfxChange={(id) => {
            setActiveVfx(id);
            setSelectedVfxMarkId(null);
            setPendingTelekinesis(null);
            if (isFaceVfx(id)) void ensureFaceLandmarker().catch(() => {});
          }}
          onAutoEdit={() => void handleAutoEdit()}
        />

        <main className="flex min-h-0 flex-1 flex-col">
          <div className="bg-editor-grid relative flex min-h-0 flex-1 items-center justify-center p-4 md:p-6">
            {/* Elemento de video oculto: alimenta el canvas */}
            <video ref={videoRef} src="" className="hidden" playsInline crossOrigin="anonymous" />
            <canvas
              ref={canvasRef}
              width={1280}
              height={720}
              onPointerDown={beginMarkDrag}
              onPointerMove={updateMarkDrag}
              onPointerUp={finishMarkDrag}
              onPointerCancel={finishMarkDrag}
              onClick={(e) => {
                if (suppressCanvasClickRef.current) {
                  suppressCanvasClickRef.current = false;
                  return;
                }
                if (chromaEyedropperActive) {
                  handleCanvasColorSample(e.clientX, e.clientY);
                  return;
                }
                if (isAutoEditing || isExporting) return;
                if (activeVfx) addVfxMark(e.clientX, e.clientY);
              }}
              className={`max-h-full max-w-full rounded-lg shadow-neon-sm ${
                hasVideo ? 'block' : 'hidden'
              } touch-none ${selectedVfxMarkId ? 'cursor-grab' : activeVfx && hasVideo ? 'cursor-crosshair' : ''}`}
            />
            {!hasVideo && <UploadZone onUploadClick={() => fileInputRef.current?.click()} fileName={null} />}
            {isExporting && (
              <div className="absolute left-1/2 top-4 -translate-x-1/2 rounded-full border border-neon-pink/50 bg-night-900/90 px-4 py-1.5 text-xs font-medium text-neon-pink">
                <span className="animate-pulse-rec mr-2 inline-block h-2 w-2 rounded-full bg-neon-pink align-middle" />
                Grabando efectos…
              </div>
            )}
          </div>

          <PlayerControls
            isPlaying={isPlaying}
            currentTime={currentTime}
            duration={segments.length > 0 ? duration : 0}
            onTogglePlay={togglePlay}
            onSeek={seek}
          />

          {exportError && (
            <p className="bg-red-950/60 px-4 py-2 text-center text-xs text-red-300">{exportError}</p>
          )}

          <Timeline
            hasVideo={hasVideo}
            videoName={videoName}
            duration={duration}
            currentTime={currentTime}
            activeFilter={activeFilter}
            activeOverlay={activeOverlay}
            vfxMarks={vfxMarks}
            onClearVfx={clearVfxMarks}
            onSelectVfxMark={setSelectedVfxMarkId}
            selectedVfxMarkId={selectedVfxMarkId}
            segments={segments}
            selectedSegmentId={selectedSegmentId}
            manualMode={!isAutoEditing && !isExporting}
            editDuration={editDuration}
            editCurrentTime={editCurrentTime}
            onSplit={splitAtPlayhead}
            onDeleteSegment={deleteSelectedSegment}
            onSelectSegment={setSelectedSegmentId}
            onTrimSegment={trimSegment}
            onMoveSegment={moveSegment}
            onMoveVfxMark={moveVfxMark}
            audioTrack={audioTrack}
            onAudioSelect={handleAudioSelect}
            onAudioRemove={removeAudioTrack}
            onAudioVolumeChange={changeAudioVolume}
            onAudioOffsetChange={changeAudioOffset}
          />
        </main>
      </div>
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
    </div>
  );
}
