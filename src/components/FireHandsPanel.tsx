import { Crosshair, Flame, Trash2 } from 'lucide-react';
import {
  FIRE_HANDS_COVERAGES,
  FIRE_HANDS_PRESETS,
  type FireHandsCoverage,
  type FireHandsSettings,
  type FireHandsTarget,
} from '../fx/fireHands';

interface FireHandsPanelProps {
  settings: FireHandsSettings;
  hasVideo: boolean;
  poseAiStatus: 'idle' | 'loading' | 'ready' | 'error';
  pinPlacementArmed: boolean;
  onChange: (patch: Partial<FireHandsSettings>) => void;
  onTogglePinPlacement: () => void;
  onClearPins: () => void;
}

export default function FireHandsPanel({
  settings,
  hasVideo,
  poseAiStatus,
  pinPlacementArmed,
  onChange,
  onTogglePinPlacement,
  onClearPins,
}: FireHandsPanelProps) {
  return (
    <div className="mb-4 rounded-lg border border-orange-500/45 bg-gradient-to-br from-orange-950/40 via-red-950/25 to-night-950 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-orange-200">
            <Flame className="h-3.5 w-3.5 flex-shrink-0 text-orange-400" />
            Manos de Candela · Fuego
          </h3>
          <p className="mt-0.5 text-[10px] text-gray-400">
            Fuego real en manos, brazos, pecho, cabeza o cuerpo siguiendo la silueta
          </p>
        </div>
        <button
          type="button"
          disabled={!hasVideo}
          onClick={() => onChange({ enabled: !settings.enabled })}
          aria-pressed={settings.enabled}
          className={`flex-shrink-0 rounded-md border px-2.5 py-1 text-[10px] font-bold uppercase transition disabled:cursor-not-allowed disabled:opacity-40 ${
            settings.enabled
              ? 'border-orange-300 bg-orange-500/35 text-white'
              : 'border-night-600 bg-night-900 text-gray-300 hover:border-orange-400/50'
          }`}
        >
          {settings.enabled ? 'Activo' : 'Activar'}
        </button>
      </div>

      {settings.enabled && (
        <div className="mb-2 flex items-center justify-between rounded bg-night-950/75 px-2 py-1 text-[9px] text-orange-100">
          <span>{settings.placementMode === 'pins' ? 'Fuego en puntos marcados' : 'Seguimiento IA de brazos'}</span>
          <span className="font-semibold uppercase text-orange-300">
            {poseAiStatus === 'ready'
              ? 'IA LISTA'
              : poseAiStatus === 'loading'
                ? 'CARGANDO…'
                : poseAiStatus === 'error'
                  ? 'ERROR IA'
                  : 'AUTO IA'}
          </span>
        </div>
      )}

      <div className="mb-2.5">
        <p className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-gray-400">
          Tipo de fuego (1 clic)
        </p>
        <div className="grid grid-cols-3 gap-1">
          {FIRE_HANDS_PRESETS.map((preset) => {
            const active = settings.enabled && settings.style === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={!hasVideo}
                onClick={() =>
                  onChange({
                    enabled: true,
                    style: preset.id,
                    coreColor: preset.coreColor,
                    midColor: preset.midColor,
                    outerColor: preset.outerColor,
                  })
                }
                className={`flex items-center gap-1 rounded border px-1.5 py-1 text-left text-[9px] font-semibold transition disabled:opacity-40 ${
                  active
                    ? 'border-orange-300 bg-orange-500/25 text-white'
                    : 'border-night-700 bg-night-900/80 text-gray-300 hover:border-orange-400/50'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 flex-shrink-0 rounded-full border border-white/30"
                  style={{ background: `radial-gradient(circle, ${preset.coreColor} 0%, ${preset.midColor} 55%, ${preset.outerColor} 100%)` }}
                />
                <span className="truncate">{preset.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mb-2.5 grid grid-cols-2 gap-1">
        <button
          type="button"
          disabled={!hasVideo}
          onClick={() => onChange({ enabled: true, placementMode: 'body' })}
          className={`rounded border px-1.5 py-1.5 text-[9px] font-semibold transition disabled:opacity-40 ${
            settings.placementMode === 'body'
              ? 'border-orange-300 bg-orange-500/25 text-white'
              : 'border-night-700 bg-night-900/80 text-gray-300 hover:border-orange-400/50'
          }`}
        >
          Seguir cuerpo
        </button>
        <button
          type="button"
          disabled={!hasVideo}
          onClick={() => onChange({ enabled: true, placementMode: 'pins' })}
          className={`rounded border px-1.5 py-1.5 text-[9px] font-semibold transition disabled:opacity-40 ${
            settings.placementMode === 'pins'
              ? 'border-orange-300 bg-orange-500/25 text-white'
              : 'border-night-700 bg-night-900/80 text-gray-300 hover:border-orange-400/50'
          }`}
        >
          Solo puntos marcados
        </button>
      </div>

      <div className="mb-2.5 flex gap-1.5">
        <button
          type="button"
          disabled={!hasVideo}
          onClick={onTogglePinPlacement}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-md border px-2 py-1.5 text-[10px] font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${
            pinPlacementArmed
              ? 'border-amber-200 bg-orange-500/40 text-white ring-1 ring-amber-300/60'
              : 'border-orange-400/45 bg-orange-950/60 text-orange-100 hover:border-orange-300 hover:bg-orange-900/55'
          }`}
        >
          <Crosshair className="h-3.5 w-3.5" />
          {pinPlacementArmed ? 'Toca el punto exacto…' : '+ Fijar fuego en un punto'}
        </button>
        {settings.pins.length > 0 && (
          <button
            type="button"
            onClick={onClearPins}
            title="Quitar puntos fijados"
            className="flex items-center justify-center gap-1 rounded-md border border-night-600 bg-night-900 px-2 py-1.5 text-[10px] font-semibold text-gray-300 hover:border-orange-400/60 hover:text-orange-200"
          >
            <Trash2 className="h-3 w-3" />
            {settings.pins.length}
          </button>
        )}
      </div>

      <div className="mb-2.5">
        <p className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-gray-400">Zona del cuerpo</p>
        <div className="grid grid-cols-3 gap-1">
          {FIRE_HANDS_COVERAGES.map((cov: { id: FireHandsCoverage; label: string }) => (
            <button
              key={cov.id}
              type="button"
              onClick={() => onChange({ enabled: true, placementMode: 'body', coverage: cov.id })}
              className={`rounded border px-1 py-1.5 text-[9px] font-semibold transition ${
                settings.coverage === cov.id
                  ? 'border-orange-300 bg-orange-500/25 text-white'
                  : 'border-night-700 bg-night-900/80 text-gray-300 hover:border-orange-400/40'
              }`}
            >
              {cov.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-2.5">
        <p className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-gray-400">Qué brazo</p>
        <div className="grid grid-cols-3 gap-1">
          {([
            ['both', 'Ambos brazos'],
            ['left', 'Izquierdo'],
            ['right', 'Derecho'],
          ] as Array<[FireHandsTarget, string]>).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => onChange({ enabled: true, target: id })}
              className={`rounded border px-1.5 py-1 text-[9px] font-semibold transition ${
                settings.target === id
                  ? 'border-amber-300 bg-amber-500/20 text-white'
                  : 'border-night-700 bg-night-900/80 text-gray-300 hover:border-amber-400/40'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="block">
          <span className="flex justify-between text-[9px] text-gray-300">
            <span>{settings.placementMode === 'pins' ? 'Duración del próximo punto' : 'Duración desde el cabezal'}</span>
            <span className="font-mono text-orange-200">{settings.duration.toFixed(1)} s</span>
          </span>
          <input
            type="range"
            min="0.5"
            max={Math.max(20, settings.duration)}
            step="0.5"
            value={settings.duration}
            onChange={(e) => onChange({ duration: Number(e.target.value) })}
            className="w-full accent-orange-400"
          />
        </label>
        <label className="block">
          <span className="flex justify-between text-[9px] text-gray-300">
            <span>Intensidad</span>
            <span className="font-mono text-orange-200">{Math.round(settings.intensity * 100)}%</span>
          </span>
          <input
            type="range"
            min="0.2"
            max="1"
            step="0.02"
            value={settings.intensity}
            onChange={(e) => onChange({ intensity: Number(e.target.value) })}
            className="w-full accent-orange-400"
          />
        </label>
        <label className="block">
          <span className="flex justify-between text-[9px] text-gray-300">
            <span>Tamaño de llamas</span>
            <span className="font-mono text-orange-200">{Math.round(settings.flameSize * 100)}%</span>
          </span>
          <input
            type="range"
            min="0.25"
            max="3.0"
            step="0.05"
            value={settings.flameSize}
            onChange={(e) => onChange({ flameSize: Number(e.target.value) })}
            className="w-full accent-orange-400"
          />
        </label>
        <label className="block">
          <span className="flex justify-between text-[9px] text-gray-300">
            <span>Rastro al mover</span>
            <span className="font-mono text-orange-200">{Math.round(settings.trailStrength * 100)}%</span>
          </span>
          <input
            type="range"
            min="0"
            max="1.5"
            step="0.05"
            value={settings.trailStrength}
            onChange={(e) => onChange({ trailStrength: Number(e.target.value) })}
            className="w-full accent-orange-400"
          />
        </label>

        <div className="grid grid-cols-2 gap-1.5 pt-1">
          {([
            ['embers', 'Chispas'],
            ['glow', 'Luz piel'],
            ['smoke', 'Humo'],
            ['faceLight', 'Reflejo rostro'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => onChange({ [key]: !settings[key] })}
              aria-pressed={settings[key]}
              className={`rounded border px-2 py-1 text-[9px] font-semibold transition ${
                settings[key]
                  ? 'border-orange-300/70 bg-orange-500/20 text-orange-100'
                  : 'border-night-700 bg-night-900 text-gray-400'
              }`}
            >
              {settings[key] ? `✓ ${label}` : label}
            </button>
          ))}
        </div>
        {settings.faceLight && (
          <label className="block pt-1">
            <span className="flex justify-between text-[9px] text-amber-100">
              <span>Intensidad reflejo en rostro</span>
              <span className="font-mono text-amber-200">{Math.round(settings.faceLightIntensity * 100)}%</span>
            </span>
            <input
              type="range"
              min="0.1"
              max="1.5"
              step="0.05"
              value={settings.faceLightIntensity}
              onChange={(e) => onChange({ faceLightIntensity: Number(e.target.value) })}
              className="w-full accent-amber-400"
            />
          </label>
        )}
      </div>

      <p className="mt-2 text-[9px] leading-relaxed text-gray-400">
        Coloca el cabezal del video y elige un punto o el seguimiento corporal. Cada efecto termina según su duración; puedes volver a marcarlo en otro momento.
      </p>
    </div>
  );
}
