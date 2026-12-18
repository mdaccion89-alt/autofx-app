import { useCallback, useEffect, useRef, useState } from 'react';
import Header from './components/Header';
import EffectsPanel from './components/EffectsPanel';
import PlayerControls from './components/PlayerControls';
import Timeline from './components/Timeline';
import UploadZone from './components/UploadZone';
import { createFxLayers, resizeFxLayers, applyFilter, drawOverlay, computeCameraTransform } from './fx/engine';
import type { FilterId, OverlayId } from './fx/definitions';
import {
  captureTelekinesisPatch,
  drawVfxMarks,
  getVfxCamera,
  playVfxSound,
  type VfxId,
  type VfxMark,
  type VfxTelekinesisSource,
} from './fx/vfx';
import { createSoundRecordingDestination, releaseSoundRecordingDestination } from './fx/sound';
import { extensionFor, pickVideoMimeType } from './utils/media';

const MAX_SHAKE_PX = 9;

export default function App() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const layersRef = useRef(createFxLayers(1280, 720));
  const rafRef = useRef<number>(0);
  const startTimeRef = useRef<number>(0);
  const exportStateRef = useRef<{
    recorder: MediaRecorder;
    chunks: Blob[];
    stream: MediaStream;
    audioDestination: MediaStreamAudioDestinationNode | null;
  } | null>(null);

  const [hasVideo, setHasVideo] = useState(false);
  const [videoName, setVideoName] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [activeFilter, setActiveFilter] = useState<FilterId>('none');
  const [activeOverlay, setActiveOverlay] = useState<OverlayId>('none');
  const [shakeIntensity, setShakeIntensity] = useState(MAX_SHAKE_PX);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [activeVfx, setActiveVfx] = useState<VfxId | null>(null);
  const [vfxMarks, setVfxMarks] = useState<VfxMark[]>([]);
  const [selectedVfxMarkId, setSelectedVfxMarkId] = useState<number | null>(null);
  const [pendingTelekinesis, setPendingTelekinesis] = useState<VfxTelekinesisSource | null>(null);
  const vfxIdCounter = useRef(0);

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
  const lastSoundTimeRef = useRef<number | null>(null);
  const soundedMarkIdsRef = useRef(new Set<number>());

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

      const time = video.currentTime;
      const previousSoundTime = lastSoundTimeRef.current;
      const rewound = previousSoundTime !== null && time < previousSoundTime - 0.05;
      if (rewound) soundedMarkIdsRef.current.clear();

      if (!video.paused) {
        const crossingStart = rewound
          ? time - 0.05
          : previousSoundTime ?? time - 0.05;
        for (const mark of marksRef.current) {
          if (
            !soundedMarkIdsRef.current.has(mark.id) &&
            mark.time >= crossingStart &&
            mark.time <= time
          ) {
            playVfxSound(mark.vfx);
            soundedMarkIdsRef.current.add(mark.id);
          }
        }
      }
      lastSoundTimeRef.current = time;

      const cam = computeCameraTransform(overlayRef.current, time, shakeRef.current);
      const vfxCam = getVfxCamera(marksRef.current, time);

      ctx.save();
      ctx.clearRect(0, 0, w, h);
      ctx.translate(w / 2 + cam.offsetX + vfxCam.shakeX, h / 2 + cam.offsetY + vfxCam.shakeY);
      ctx.scale(cam.scale * vfxCam.zoom, cam.scale * vfxCam.zoom);
      ctx.translate(-w / 2, -h / 2);

      applyFilter({ ctx, video, width: w, height: h, time, shakeIntensity: shakeRef.current }, filterRef.current);
      drawOverlay(
        { ctx, video, width: w, height: h, time, shakeIntensity: shakeRef.current },
        overlayRef.current,
        layersRef.current,
      );
      ctx.restore();

      // Marcas VFX se dibujan sin la transformación de cámara, en coordenadas del video
      drawVfxMarks({
        ctx,
        width: w,
        height: h,
        marks: marksRef.current,
        videoTime: time,
        pendingTelekinesis: pendingTelekinesisRef.current,
      });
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
    };
    const onTime = () => setCurrentTime(video.currentTime);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => setIsPlaying(false);

    video.addEventListener('loadedmetadata', onLoaded);
    video.addEventListener('timeupdate', onTime);
    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    video.addEventListener('ended', onEnded);
    return () => {
      video.removeEventListener('loadedmetadata', onLoaded);
      video.removeEventListener('timeupdate', onTime);
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('ended', onEnded);
    };
  }, [hasVideo]);

  /* ---------- Subida de archivo ---------- */
  const handleFile = useCallback((file: File) => {
    setExportError(null);
    const url = URL.createObjectURL(file);
    setVideoName(file.name);
    setHasVideo(true);
    setActiveFilter('none');
    setActiveOverlay('none');
    setVfxMarks([]);
    setSelectedVfxMarkId(null);
    setPendingTelekinesis(null);
    requestAnimationFrame(() => {
      const video = videoRef.current;
      if (video) {
        video.src = url;
        video.load();
      }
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
    if (!video || !video.src) return;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  };

  const seek = (time: number) => {
    const video = videoRef.current;
    if (!video || !Number.isFinite(time)) return;
    video.currentTime = time;
    setCurrentTime(time);
  };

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
        });
        setSelectedVfxMarkId(null);
        return;
      }

      const telekinesisSource = activeVfx === 'telekinesis' ? pendingTelekinesis : null;
      const mark: VfxMark = {
        id: ++vfxIdCounter.current,
        vfx: activeVfx,
        x: telekinesisSource?.x ?? normalizedX,
        y: telekinesisSource?.y ?? normalizedY,
        time: video.currentTime,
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
      playVfxSound(mark.vfx);
      soundedMarkIdsRef.current.add(mark.id);
      if (telekinesisSource) setPendingTelekinesis(null);
    },
    [activeVfx, pendingTelekinesis],
  );

  useEffect(() => {
    if (!hasVideo || !activeVfx) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        const target = e.target as HTMLElement | null;
        if (target && (target.tagName === 'INPUT' || target.tagName === 'BUTTON')) return;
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
  };

  /* ---------- Exportación con MediaRecorder ---------- */
  const handleExport = useCallback(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video || !video.src || isExporting) return;

    setExportError(null);
    const mime = pickVideoMimeType();
    if (!mime) {
      setExportError('Tu navegador no soporta la grabación de video (MediaRecorder).');
      return;
    }

    let stream: MediaStream | null = null;
    let audioDestination: MediaStreamAudioDestinationNode | null = null;

    try {
      audioDestination = createSoundRecordingDestination();
      const captureStream = canvas.captureStream(30);
      stream = captureStream;
      audioDestination?.stream.getAudioTracks().forEach((track) => captureStream.addTrack(track));
      const recorder = new MediaRecorder(captureStream, { mimeType: mime, videoBitsPerSecond: 6_000_000 });
      const chunks: Blob[] = [];
      exportStateRef.current = { recorder, chunks, stream: captureStream, audioDestination };

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `autofx-export.${extensionFor(mime)}`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        exportStateRef.current = null;
        setIsExporting(false);
        captureStream.getTracks().forEach((t) => t.stop());
        releaseSoundRecordingDestination(audioDestination);
      };
      recorder.onerror = () => {
        setExportError('Ocurrió un error durante la grabación.');
        exportStateRef.current = null;
        setIsExporting(false);
        captureStream.getTracks().forEach((t) => t.stop());
        releaseSoundRecordingDestination(audioDestination);
      };

      soundedMarkIdsRef.current.clear();
      lastSoundTimeRef.current = null;
      video.currentTime = 0;
      video.play().catch(() => {});
      recorder.start(250);
      setIsExporting(true);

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
      stream?.getTracks().forEach((track) => track.stop());
      releaseSoundRecordingDestination(audioDestination);
    }
  }, [isExporting]);

  return (
    <div className="flex h-full flex-col bg-night-950 font-body">
      <Header
        onUploadClick={() => fileInputRef.current?.click()}
        onExportClick={handleExport}
        hasVideo={hasVideo && !!duration}
        isExporting={isExporting}
      />

      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/webm,video/*"
        className="hidden"
        onChange={onFileInputChange}
      />

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <EffectsPanel
          activeFilter={activeFilter}
          activeOverlay={activeOverlay}
          activeVfx={activeVfx}
          onFilterChange={setActiveFilter}
          onOverlayChange={setActiveOverlay}
          onVfxChange={(id) => {
            setActiveVfx(id);
            setSelectedVfxMarkId(null);
            setPendingTelekinesis(null);
          }}
        />

        <main className="flex min-h-0 flex-1 flex-col">
          <div className="bg-editor-grid relative flex min-h-0 flex-1 items-center justify-center p-4 md:p-6">
            {/* Elemento de video oculto: alimenta el canvas */}
            <video ref={videoRef} src="" className="hidden" playsInline crossOrigin="anonymous" />
            <canvas
              ref={canvasRef}
              width={1280}
              height={720}
              onClick={(e) => {
                if (activeVfx) addVfxMark(e.clientX, e.clientY);
              }}
              className={`max-h-full max-w-full rounded-lg shadow-neon-sm ${
                hasVideo ? 'block' : 'hidden'
              } ${activeVfx && hasVideo ? 'cursor-crosshair' : ''}`}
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
            duration={duration}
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
          />
        </main>
      </div>
    </div>
  );
}
