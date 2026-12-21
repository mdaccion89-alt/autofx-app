import { Eye, Hand, Layers, Minus, Plus, RotateCcw, SkipForward, ZoomIn } from 'lucide-react';

export interface ViewerToolsBarProps {
  hasVideo: boolean;
  zoom: number;
  onZoomChange: (nextZoom: number) => void;
  onResetView: () => void;
  onFocusEyes: () => void;
  hasDetectedEyes: boolean;
  panMode: boolean;
  onTogglePanMode: () => void;
  onionSkinEnabled: boolean;
  onToggleOnionSkin: () => void;
  onionSkinOpacity: number;
  onOnionSkinOpacityChange: (value: number) => void;
  traceTranslucent: boolean;
  onToggleTraceTranslucent: () => void;
  autoAdvanceFrames: 0 | 1 | 2 | 3;
  onCycleAutoAdvance: () => void;
}

export default function ViewerToolsBar({
  hasVideo,
  zoom,
  onZoomChange,
  onResetView,
  onFocusEyes,
  hasDetectedEyes,
  panMode,
  onTogglePanMode,
  onionSkinEnabled,
  onToggleOnionSkin,
  onionSkinOpacity,
  onOnionSkinOpacityChange,
  traceTranslucent,
  onToggleTraceTranslucent,
  autoAdvanceFrames,
  onCycleAutoAdvance,
}: ViewerToolsBarProps) {
  if (!hasVideo) return null;

  return (
    <div
      className="flex flex-wrap items-center gap-1.5 border-b border-night-700/80 bg-night-900/90 px-2.5 py-1.5 text-[10px] text-gray-200 backdrop-blur"
      aria-label="Herramientas de zoom y papel cebolla"
    >
      <div className="flex items-center gap-1 rounded-md border border-night-700 bg-night-950/70 px-1.5 py-0.5">
        <ZoomIn className="h-3 w-3 text-cyan-300" />
        <button
          type="button"
          onClick={() => onZoomChange(Math.max(1, Number((zoom - 0.5).toFixed(2))))}
          title="Alejar"
          aria-label="Alejar vista previa"
          className="rounded p-0.5 text-gray-300 transition hover:bg-white/10 hover:text-white"
        >
          <Minus className="h-3 w-3" />
        </button>
        <span className="min-w-[36px] text-center font-mono text-[10px] font-semibold text-cyan-200">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => onZoomChange(Math.min(5, Number((zoom + 0.5).toFixed(2))))}
          title="Acercar"
          aria-label="Acercar vista previa"
          className="rounded p-0.5 text-gray-300 transition hover:bg-white/10 hover:text-white"
        >
          <Plus className="h-3 w-3" />
        </button>
      </div>

      {([1, 2, 3, 4] as const).map((preset) => (
        <button
          key={preset}
          type="button"
          onClick={() => onZoomChange(preset)}
          className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold transition ${
            Math.abs(zoom - preset) < 0.05
              ? 'border-cyan-300/70 bg-cyan-500/20 text-cyan-100'
              : 'border-night-700 bg-night-950/60 text-gray-300 hover:border-cyan-400/40 hover:text-white'
          }`}
          title={`Zoom ${preset}×`}
        >
          {preset}×
        </button>
      ))}

      <button
        type="button"
        onClick={onFocusEyes}
        disabled={!hasDetectedEyes}
        title={hasDetectedEyes ? 'Acercar directamente a los ojos detectados (3×)' : 'Activa el color de ojos para detectar los ojos'}
        className="flex items-center gap-1 rounded border border-rose-400/45 bg-rose-500/15 px-2 py-0.5 font-semibold text-rose-100 transition enabled:hover:bg-rose-500/25 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Eye className="h-3 w-3" />
        <span>Ver ojos</span>
      </button>

      <button
        type="button"
        onClick={onTogglePanMode}
        disabled={zoom <= 1.01}
        aria-pressed={panMode}
        title="Arrastrar para mover la vista cuando está acercada"
        className={`flex items-center gap-1 rounded border px-2 py-0.5 font-semibold transition disabled:cursor-not-allowed disabled:opacity-35 ${
          panMode
            ? 'border-amber-300/70 bg-amber-500/20 text-amber-100'
            : 'border-night-700 bg-night-950/60 text-gray-300 hover:border-white/30 hover:text-white'
        }`}
      >
        <Hand className="h-3 w-3" />
        <span>Mover</span>
      </button>

      {zoom > 1.01 && (
        <button
          type="button"
          onClick={onResetView}
          title="Restablecer zoom y posición"
          className="flex items-center gap-1 rounded border border-night-700 bg-night-950/60 px-1.5 py-0.5 text-gray-300 transition hover:border-white/30 hover:text-white"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Ajustar</span>
        </button>
      )}

      <span className="mx-0.5 h-4 w-px bg-night-700" aria-hidden="true" />

      <button
        type="button"
        onClick={onToggleOnionSkin}
        aria-pressed={onionSkinEnabled}
        title="Mostrar el fotograma anterior semitransparente (papel cebolla) para colocar efectos encima con precisión"
        className={`flex items-center gap-1 rounded border px-2 py-0.5 font-semibold transition ${
          onionSkinEnabled
            ? 'border-violet-300/70 bg-violet-500/25 text-violet-100'
            : 'border-night-700 bg-night-950/60 text-gray-300 hover:border-violet-400/40 hover:text-white'
        }`}
      >
        <Layers className="h-3 w-3" />
        <span>Papel cebolla</span>
      </button>

      {onionSkinEnabled && (
        <label className="flex items-center gap-1.5 rounded border border-violet-400/30 bg-violet-950/30 px-2 py-0.5">
          <span className="text-[9px] text-violet-200">{Math.round(onionSkinOpacity * 100)}%</span>
          <input
            type="range"
            min="0.12"
            max="0.7"
            step="0.02"
            value={onionSkinOpacity}
            onChange={(e) => onOnionSkinOpacityChange(Number(e.target.value))}
            aria-label="Opacidad del papel cebolla"
            className="h-1 w-14 accent-violet-400"
          />
        </label>
      )}

      <button
        type="button"
        onClick={onToggleTraceTranslucent}
        aria-pressed={traceTranslucent}
        title="Volver semitransparentes los efectos solo al editar (no afecta la exportación)"
        className={`rounded border px-2 py-0.5 font-semibold transition ${
          traceTranslucent
            ? 'border-emerald-300/70 bg-emerald-500/20 text-emerald-100'
            : 'border-night-700 bg-night-950/60 text-gray-300 hover:border-emerald-400/40 hover:text-white'
        }`}
      >
        Calco 50%
      </button>

      <button
        type="button"
        onClick={onCycleAutoAdvance}
        title="Al soltar un efecto, avanzar automáticamente estos fotogramas (0 = desactivado)"
        className={`flex items-center gap-1 rounded border px-2 py-0.5 font-semibold transition ${
          autoAdvanceFrames > 0
            ? 'border-cyan-300/70 bg-cyan-500/20 text-cyan-100'
            : 'border-night-700 bg-night-950/60 text-gray-300 hover:border-cyan-400/40 hover:text-white'
        }`}
      >
        <SkipForward className="h-3 w-3" />
        <span>Auto +{autoAdvanceFrames}f</span>
      </button>
    </div>
  );
}
