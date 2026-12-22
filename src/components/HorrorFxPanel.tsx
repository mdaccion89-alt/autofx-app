import { Skull } from 'lucide-react';
import {
  HORROR_FX_PRESETS,
  type HorrorFxSettings,
} from '../fx/horrorFx';

interface HorrorFxPanelProps {
  settings: HorrorFxSettings;
  hasVideo: boolean;
  faceTrackingStatus: 'idle' | 'loading' | 'ready' | 'error';
  onChange: (patch: Partial<HorrorFxSettings>) => void;
}

const LAYER_TOGGLES = [
  ['faceVeins', 'Venas rostro'],
  ['bloodTears', 'Lágrimas sangre'],
  ['mouthVoid', 'Boca / Ojos abismo'],
  ['shadowTendrils', 'Tentáculos sombra'],
  ['ghostDouble', 'Doble espectro'],
  ['darkAura', 'Niebla + Aura'],
  ['horrorFlicker', 'Parpadeo VHS'],
] as const;

export default function HorrorFxPanel({
  settings,
  hasVideo,
  faceTrackingStatus,
  onChange,
}: HorrorFxPanelProps) {
  return (
    <div className="mb-3 rounded-lg border border-red-700/50 bg-gradient-to-br from-red-950/50 via-neutral-950/75 to-night-950 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-red-200">
            <Skull className="h-3.5 w-3.5 flex-shrink-0 text-red-400" />
            Terror Real · Posesión
          </h3>
          <p className="mt-0.5 text-[10px] text-gray-400">
            Venas, lágrimas de sangre, sombra, espectro y parpadeo pegados a la persona
          </p>
        </div>
        <button
          type="button"
          disabled={!hasVideo}
          onClick={() => onChange({ enabled: !settings.enabled })}
          aria-pressed={settings.enabled}
          className={`flex-shrink-0 rounded-md border px-2.5 py-1 text-[10px] font-bold uppercase transition disabled:cursor-not-allowed disabled:opacity-40 ${
            settings.enabled
              ? 'border-red-300 bg-red-600/45 text-white'
              : 'border-night-600 bg-night-900 text-gray-300 hover:border-red-400/50'
          }`}
        >
          {settings.enabled ? 'Activo' : 'Activar'}
        </button>
      </div>

      {settings.enabled && (
        <div className="mb-2 flex items-center justify-between rounded bg-night-950/75 px-2 py-1 text-[9px] text-red-100">
          <span>Rastreo IA rostro + cuerpo</span>
          <span className="font-semibold uppercase text-red-300">
            {faceTrackingStatus === 'ready'
              ? 'IA LISTA'
              : faceTrackingStatus === 'loading'
                ? 'CARGANDO…'
                : faceTrackingStatus === 'error'
                  ? 'ERROR IA'
                  : 'AUTO IA'}
          </span>
        </div>
      )}

      <div className="mb-2.5">
        <p className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-gray-400">
          Escena de terror (1 clic)
        </p>
        <div className="grid grid-cols-2 gap-1">
          {HORROR_FX_PRESETS.map((preset) => {
            const active = settings.enabled && settings.preset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={!hasVideo}
                onClick={() =>
                  onChange({
                    enabled: true,
                    preset: preset.id,
                    color: preset.color,
                    ...preset.patch,
                  })
                }
                className={`flex items-center gap-1.5 rounded border px-1.5 py-1 text-left text-[9px] font-semibold transition disabled:opacity-40 ${
                  active
                    ? 'border-red-300 bg-red-600/30 text-white'
                    : 'border-night-700 bg-night-900/80 text-gray-300 hover:border-red-400/50'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 flex-shrink-0 rounded-full border border-white/30"
                  style={{ backgroundColor: preset.color }}
                />
                <span className="truncate">{preset.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mb-2.5">
        <p className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-gray-400">
          Capas combinables
        </p>
        <div className="grid grid-cols-2 gap-1">
          {LAYER_TOGGLES.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => onChange({ enabled: true, [key]: !settings[key] })}
              aria-pressed={settings[key]}
              className={`rounded border px-2 py-1 text-left text-[9px] font-semibold transition ${
                settings[key]
                  ? 'border-red-300/75 bg-red-600/25 text-red-100'
                  : 'border-night-700 bg-night-900 text-gray-400 hover:border-red-500/40'
              }`}
            >
              {settings[key] ? `✓ ${label}` : label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="block">
          <span className="flex justify-between text-[9px] text-gray-300">
            <span>Intensidad</span>
            <span className="font-mono text-red-200">{Math.round(settings.intensity * 100)}%</span>
          </span>
          <input
            type="range"
            min="0.2"
            max="1"
            step="0.02"
            value={settings.intensity}
            onChange={(e) => onChange({ intensity: Number(e.target.value) })}
            className="w-full accent-red-500"
          />
        </label>
        <label className="block">
          <span className="flex justify-between text-[9px] text-gray-300">
            <span>Velocidad</span>
            <span className="font-mono text-red-200">{settings.speed.toFixed(1)}×</span>
          </span>
          <input
            type="range"
            min="0.3"
            max="2.5"
            step="0.1"
            value={settings.speed}
            onChange={(e) => onChange({ speed: Number(e.target.value) })}
            className="w-full accent-red-500"
          />
        </label>
        <label className="block">
          <span className="flex justify-between text-[9px] text-red-100">
            <span>Tamaño / Escala</span>
            <span className="font-mono text-red-200">{Math.round(settings.scale * 100)}%</span>
          </span>
          <input
            type="range"
            min="0.4"
            max="2.2"
            step="0.05"
            value={settings.scale}
            onChange={(e) => onChange({ scale: Number(e.target.value) })}
            className="w-full accent-red-500"
          />
        </label>
        <label className="flex items-center justify-between rounded border border-night-700 bg-night-900/80 px-2 py-1 text-[9px] text-gray-300">
          <span>Color del aura</span>
          <input
            type="color"
            value={settings.color}
            onChange={(e) => onChange({ color: e.target.value })}
            className="h-5 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
          />
        </label>
      </div>

      <p className="mt-2 text-[9px] leading-relaxed text-gray-400">
        Las venas, boca del abismo y lágrimas quedan estrictamente dentro del óvalo del rostro sin salirse del borde.
      </p>
    </div>
  );
}
