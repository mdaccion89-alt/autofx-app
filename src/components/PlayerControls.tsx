import { Camera, Cpu, Maximize2, Minus, Pause, Play, Plus, RotateCcw, SkipBack, SkipForward, Square, Volume2, VolumeX, Zap } from 'lucide-react';
import type { TurboMode, TurboStats } from '../fx/turboEngine';
import type { PreviewQuality } from '../fx/TurboRenderEngine';
import { formatTime } from '../utils/media';

interface PlayerControlsProps {
  language?: 'es' | 'en';
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  videoVolume: number;
  turboStats?: TurboStats;
  turboGpuEnabled?: boolean;
  onToggleTurboGpu?: () => void;
  previewQuality?: PreviewQuality;
  onPreviewQualityChange?: (quality: PreviewQuality) => void;
  onTurboModeChange?: (mode: TurboMode) => void;
  onClearTurboCache?: () => void;
  onTogglePlay: () => void;
  onPrevFrame?: () => void;
  onNextFrame?: () => void;
  onStop?: () => void;
  onSnapshot?: () => void;
  onToggleFullscreen?: () => void;
  inPoint?: number | null;
  outPoint?: number | null;
  onSetInPoint?: () => void;
  onSetOutPoint?: () => void;
  onSeek: (time: number) => void;
  onVideoVolumeChange: (volume: number) => void;
  onToggleVideoMute: () => void;
}

export default function PlayerControls({
  language = 'es',
  isPlaying,
  currentTime,
  duration,
  videoVolume,
  turboStats,
  turboGpuEnabled,
  onToggleTurboGpu,
  previewQuality,
  onPreviewQualityChange,
  onTurboModeChange,
  onClearTurboCache,
  onTogglePlay,
  onPrevFrame,
  onNextFrame,
  onStop,
  onSnapshot,
  onToggleFullscreen,
  inPoint,
  outPoint,
  onSetInPoint,
  onSetOutPoint,
  onSeek,
  onVideoVolumeChange,
  onToggleVideoMute,
}: PlayerControlsProps) {
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
  const inPct = inPoint != null && duration > 0 ? Math.max(0, Math.min(100, (inPoint / duration) * 100)) : null;
  const outPct = outPoint != null && duration > 0 ? Math.max(0, Math.min(100, (outPoint / duration) * 100)) : null;
  const es = language === 'es';

  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 border-t border-night-700 bg-night-900/95 px-3 py-1.5">
      {/* Compact Filmora-style transport cluster: |<  >|  Play/Pause  ■ */}
      <div className="flex flex-shrink-0 items-center gap-0.5 rounded-md border border-night-700/80 bg-night-950/70 px-1 py-0.5">
        {onPrevFrame && (
          <button
            type="button"
            onClick={onPrevFrame}
            disabled={duration === 0}
            title={es ? 'Fotograma anterior (←)' : 'Previous frame (←)'}
            aria-label={es ? 'Fotograma anterior' : 'Previous frame'}
            className="flex h-6 w-6 items-center justify-center rounded text-gray-300 transition hover:bg-night-700 hover:text-white disabled:opacity-35"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </button>
        )}
        {onNextFrame && (
          <button
            type="button"
            onClick={onNextFrame}
            disabled={duration === 0}
            title={es ? 'Fotograma siguiente (→)' : 'Next frame (→)'}
            aria-label={es ? 'Fotograma siguiente' : 'Next frame'}
            className="flex h-6 w-6 items-center justify-center rounded text-gray-300 transition hover:bg-night-700 hover:text-white disabled:opacity-35"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>
        )}
        <button
          type="button"
          onClick={onTogglePlay}
          disabled={duration === 0}
          title={es ? 'Reproducir / Pausar (Espacio)' : 'Play / Pause (Space)'}
          className="mx-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-neon-purple to-neon-blue text-white shadow-neon-sm transition enabled:hover:scale-105 disabled:opacity-40"
          aria-label={isPlaying ? (es ? 'Pausar' : 'Pause') : (es ? 'Reproducir' : 'Play')}
        >
          {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="ml-0.5 h-3.5 w-3.5" />}
        </button>
        {onStop && (
          <button
            type="button"
            onClick={onStop}
            disabled={duration === 0}
            title={es ? 'Detener e ir al inicio' : 'Stop and go to start'}
            aria-label={es ? 'Detener' : 'Stop'}
            className="flex h-6 w-6 items-center justify-center rounded text-gray-300 transition hover:bg-night-700 hover:text-white disabled:opacity-35"
          >
            <Square className="h-3 w-3 fill-current" />
          </button>
        )}
      </div>

      <span className="w-11 flex-shrink-0 text-right font-mono text-[11px] text-gray-300">
        {formatTime(currentTime)}
      </span>

      <div className="relative min-w-[110px] flex-1">
        <div className="pointer-events-none relative h-1.5 w-full overflow-hidden rounded-full bg-night-600">
          {inPct !== null && outPct !== null && outPct > inPct && (
            <div
              className="absolute bottom-0 top-0 z-[5] bg-amber-400/35"
              style={{ left: `${inPct}%`, width: `${outPct - inPct}%` }}
            />
          )}
          {turboStats?.cachedRanges.map(([start, end], index) => (
            <div
              key={`${start}-${end}-${index}`}
              className="absolute bottom-0 top-0 bg-emerald-400/55 transition-all duration-150"
              style={{
                left: `${Math.max(0, Math.min(100, start * 100))}%`,
                width: `${Math.max(0.8, Math.min(100, (end - start) * 100))}%`,
              }}
            />
          ))}
          <div
            className="relative z-10 h-full rounded-full bg-gradient-to-r from-neon-purple to-neon-blue"
            style={{ width: `${progress}%` }}
          />
          {inPct !== null && <div className="absolute bottom-0 top-0 z-20 w-0.5 bg-amber-300" style={{ left: `${inPct}%` }} />}
          {outPct !== null && <div className="absolute bottom-0 top-0 z-20 w-0.5 bg-amber-300" style={{ left: `${outPct}%` }} />}
        </div>
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.01}
          value={Math.min(currentTime, duration || 0)}
          onChange={(e) => onSeek(parseFloat(e.target.value))}
          disabled={duration === 0}
          aria-label={es ? 'Progreso del video' : 'Video progress'}
          className="absolute inset-0 h-full w-full cursor-pointer appearance-none bg-transparent opacity-0 disabled:cursor-not-allowed"
        />
      </div>

      {/* Filmora In/Out marks { } */}
      {(onSetInPoint || onSetOutPoint) && (
        <div className="flex flex-shrink-0 items-center gap-0.5 font-mono text-[11px]">
          {onSetInPoint && (
            <button
              type="button"
              onClick={onSetInPoint}
              disabled={duration === 0}
              title={es ? 'Marcar punto de entrada (I)' : 'Mark In point (I)'}
              className={`flex h-6 w-5 items-center justify-center rounded border transition disabled:opacity-35 ${
                inPoint != null
                  ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                  : 'border-night-700 bg-night-800/80 text-gray-400 hover:text-white'
              }`}
            >
              {'{'}
            </button>
          )}
          {onSetOutPoint && (
            <button
              type="button"
              onClick={onSetOutPoint}
              disabled={duration === 0}
              title={es ? 'Marcar punto de salida (O)' : 'Mark Out point (O)'}
              className={`flex h-6 w-5 items-center justify-center rounded border transition disabled:opacity-35 ${
                outPoint != null
                  ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                  : 'border-night-700 bg-night-800/80 text-gray-400 hover:text-white'
              }`}
            >
              {'}'}
            </button>
          )}
        </div>
      )}

      <span className="w-11 flex-shrink-0 font-mono text-[11px] text-gray-500">
        {formatTime(duration)}
      </span>

      {turboStats && onTurboModeChange && (
        <div
          className="flex flex-shrink-0 items-center gap-1 border-l border-night-700 pl-2"
          title={es
            ? `Motor Turbo: ${turboStats.fps} FPS · Escala ${Math.round(turboStats.renderScale * 100)}% · ${turboStats.cachedFrames}/${turboStats.maxCachedFrames} frames en RAM · ${turboStats.cachedAiFrames} frames IA en caché`
            : `Turbo Engine: ${turboStats.fps} FPS · Scale ${Math.round(turboStats.renderScale * 100)}% · ${turboStats.cachedFrames}/${turboStats.maxCachedFrames} RAM frames`}
        >
          <Zap className={`h-3 w-3 flex-shrink-0 ${turboStats.lastWasCacheHit ? 'text-emerald-400' : 'text-neon-cyan'}`} />
          <div className="flex overflow-hidden rounded border border-night-600 bg-night-800/90 text-[10px] font-medium">
            {([
              { id: 'auto', label: 'Turbo' },
              { id: 'performance', label: '60 FPS' },
              { id: 'quality', label: 'Full' },
            ] as const).map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => onTurboModeChange(option.id)}
                className={`px-1.5 py-0.5 transition ${
                  turboStats.mode === option.id
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'text-gray-400 hover:bg-night-700 hover:text-gray-200'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
          <span className="hidden min-w-[44px] text-right font-mono text-[10px] text-gray-300 sm:inline">
            {turboStats.fps}<span className="text-gray-500">fps</span>
          </span>
          <span className="hidden font-mono text-[10px] text-emerald-300/90 md:inline">
            {Math.round(turboStats.renderScale * 100)}%
          </span>
          <span className="hidden font-mono text-[10px] text-gray-500 lg:inline">
            · {turboStats.cachedFrames}f
          </span>
          {onToggleTurboGpu && (
            <button
              type="button"
              onClick={onToggleTurboGpu}
              title={es ? 'Modo Turbo GPU (WebGL 2 + WebCodecs)' : 'Turbo GPU Mode (WebGL 2 + WebCodecs)'}
              aria-pressed={Boolean(turboGpuEnabled)}
              className={`ml-0.5 inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold transition ${
                turboGpuEnabled
                  ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                  : 'border-night-600 bg-night-800/80 text-gray-400 hover:text-gray-200'
              }`}
            >
              <Cpu className="h-3 w-3" />
              GPU
            </button>
          )}
          {previewQuality && onPreviewQualityChange && (
            <select
              value={previewQuality}
              onChange={(e) => onPreviewQualityChange(e.target.value as PreviewQuality)}
              aria-label={es ? 'Calidad de vista previa' : 'Preview quality'}
              title={es ? 'Calidad de vista previa (la exportación siempre mantiene 100%)' : 'Preview quality (export stays 100%)'}
              className="rounded border border-night-600 bg-night-800 px-1 py-0.5 text-[10px] font-medium text-gray-200 outline-none focus:border-cyan-400"
            >
              <option value="full">1/1</option>
              <option value="half">1/2</option>
              <option value="quarter">1/4</option>
            </select>
          )}
          {onClearTurboCache && (
            <button
              type="button"
              onClick={onClearTurboCache}
              disabled={turboStats.cachedFrames === 0 && turboStats.cachedAiFrames === 0}
              title={es ? 'Limpiar caché RAM' : 'Clear RAM cache'}
              aria-label={es ? 'Limpiar caché RAM' : 'Clear RAM cache'}
              className="flex h-6 w-6 items-center justify-center rounded text-gray-400 transition hover:bg-night-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          )}
        </div>
      )}

      <div className="flex flex-shrink-0 items-center gap-0.5 border-l border-night-700 pl-2">
        <button
          type="button"
          onClick={() => onVideoVolumeChange(videoVolume - 10)}
          disabled={duration === 0 || videoVolume <= 0}
          title={es ? 'Bajar volumen del video' : 'Lower video volume'}
          aria-label={es ? 'Bajar volumen del video' : 'Lower video volume'}
          className="flex h-7 w-7 items-center justify-center rounded text-gray-400 transition hover:bg-night-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onToggleVideoMute}
          disabled={duration === 0}
          title={videoVolume > 0
            ? (es ? 'Silenciar video' : 'Mute video')
            : (es ? 'Activar sonido del video' : 'Unmute video')}
          aria-label={videoVolume > 0
            ? (es ? 'Silenciar video' : 'Mute video')
            : (es ? 'Activar sonido del video' : 'Unmute video')}
          className="flex h-7 min-w-8 items-center justify-center gap-1 rounded px-1 text-gray-300 transition hover:bg-night-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
        >
          {videoVolume > 0 ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 text-red-300" />}
          <span className="w-7 text-right font-mono text-[9px]">{videoVolume}%</span>
        </button>
        <button
          type="button"
          onClick={() => onVideoVolumeChange(videoVolume + 10)}
          disabled={duration === 0 || videoVolume >= 200}
          title={es ? 'Subir volumen del video' : 'Raise video volume'}
          aria-label={es ? 'Subir volumen del video' : 'Raise video volume'}
          className="flex h-7 w-7 items-center justify-center rounded text-gray-400 transition hover:bg-night-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        {onSnapshot && (
          <button
            type="button"
            onClick={onSnapshot}
            disabled={duration === 0}
            title={es ? 'Capturar foto del fotograma actual (PNG limpio)' : 'Take snapshot of current frame'}
            aria-label={es ? 'Capturar foto' : 'Snapshot'}
            className="ml-0.5 flex h-7 w-7 items-center justify-center rounded text-gray-300 transition hover:bg-night-700 hover:text-cyan-200 disabled:opacity-35"
          >
            <Camera className="h-3.5 w-3.5" />
          </button>
        )}
        {onToggleFullscreen && (
          <button
            type="button"
            onClick={onToggleFullscreen}
            title={es ? 'Pantalla completa del reproductor' : 'Fullscreen preview'}
            aria-label={es ? 'Pantalla completa' : 'Fullscreen'}
            className="flex h-7 w-7 items-center justify-center rounded text-gray-300 transition hover:bg-night-700 hover:text-white"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
