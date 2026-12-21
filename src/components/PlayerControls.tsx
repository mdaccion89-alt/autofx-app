import { Minus, Pause, Play, Plus, Volume2, VolumeX } from 'lucide-react';
import { formatTime } from '../utils/media';

interface PlayerControlsProps {
  language?: 'es' | 'en';
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  videoVolume: number;
  onTogglePlay: () => void;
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
  onTogglePlay,
  onSeek,
  onVideoVolumeChange,
  onToggleVideoMute,
}: PlayerControlsProps) {
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="flex items-center gap-3 border-t border-night-700 bg-night-900/90 px-4 py-1.5">
      <button
        onClick={onTogglePlay}
        disabled={duration === 0}
        title={language === 'es' ? 'Reproducir / Pausar (Espacio)' : 'Play / Pause (Space)'}
        className="relative flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-neon-purple to-neon-blue text-white shadow-neon-sm transition enabled:hover:scale-105 disabled:opacity-40"
        aria-label={isPlaying ? (language === 'es' ? 'Pausar' : 'Pause') : (language === 'es' ? 'Reproducir' : 'Play')}
      >
        {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="ml-0.5 h-3.5 w-3.5" />}
        <kbd className="absolute -bottom-1.5 -right-2 rounded border border-night-600 bg-night-900 px-1 text-[8px] leading-3 text-gray-400">Space</kbd>
      </button>

      <span className="w-12 flex-shrink-0 text-right font-mono text-xs text-gray-400">
        {formatTime(currentTime)}
      </span>

      <div className="relative flex-1">
        <div className="pointer-events-none h-1.5 w-full overflow-hidden rounded-full bg-night-600">
          <div
            className="h-full rounded-full bg-gradient-to-r from-neon-purple to-neon-blue"
            style={{ width: `${progress}%` }}
          />
        </div>
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.01}
          value={Math.min(currentTime, duration || 0)}
          onChange={(e) => onSeek(parseFloat(e.target.value))}
          disabled={duration === 0}
          aria-label={language === 'es' ? 'Progreso del video' : 'Video progress'}
          className="absolute inset-0 h-full w-full cursor-pointer appearance-none bg-transparent opacity-0 disabled:cursor-not-allowed"
        />
      </div>

      <span className="w-12 flex-shrink-0 font-mono text-xs text-gray-500">
        {formatTime(duration)}
      </span>

      <div className="flex flex-shrink-0 items-center gap-0.5 border-l border-night-700 pl-2">
        <button
          type="button"
          onClick={() => onVideoVolumeChange(videoVolume - 10)}
          disabled={duration === 0 || videoVolume <= 0}
          title={language === 'es' ? 'Bajar volumen del video' : 'Lower video volume'}
          aria-label={language === 'es' ? 'Bajar volumen del video' : 'Lower video volume'}
          className="flex h-7 w-7 items-center justify-center rounded text-gray-400 transition hover:bg-night-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onToggleVideoMute}
          disabled={duration === 0}
          title={videoVolume > 0
            ? (language === 'es' ? 'Silenciar video' : 'Mute video')
            : (language === 'es' ? 'Activar sonido del video' : 'Unmute video')}
          aria-label={videoVolume > 0
            ? (language === 'es' ? 'Silenciar video' : 'Mute video')
            : (language === 'es' ? 'Activar sonido del video' : 'Unmute video')}
          className="flex h-7 min-w-8 items-center justify-center gap-1 rounded px-1 text-gray-300 transition hover:bg-night-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
        >
          {videoVolume > 0 ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 text-red-300" />}
          <span className="w-7 text-right font-mono text-[9px]">{videoVolume}%</span>
        </button>
        <button
          type="button"
          onClick={() => onVideoVolumeChange(videoVolume + 10)}
          disabled={duration === 0 || videoVolume >= 200}
          title={language === 'es' ? 'Subir volumen del video' : 'Raise video volume'}
          aria-label={language === 'es' ? 'Subir volumen del video' : 'Raise video volume'}
          className="flex h-7 w-7 items-center justify-center rounded text-gray-400 transition hover:bg-night-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
