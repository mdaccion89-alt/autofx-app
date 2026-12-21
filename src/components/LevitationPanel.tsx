import { Sparkles } from 'lucide-react';
import {
  LEVITATION_MODES,
  LEVITATION_PRESETS,
  type LevitationMode,
  type LevitationSettings,
} from '../fx/levitation';

interface LevitationPanelProps {
  settings: LevitationSettings;
  hasVideo: boolean;
  subjectAiStatus: 'idle' | 'loading' | 'ready' | 'error';
  onChange: (patch: Partial<LevitationSettings>) => void;
}

export default function LevitationPanel({
  settings,
  hasVideo,
  subjectAiStatus,
  onChange,
}: LevitationPanelProps) {
  return (
    <div className="mb-4 rounded-lg border border-cyan-400/40 bg-gradient-to-br from-cyan-950/35 via-indigo-950/25 to-night-950 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-cyan-200">
            <Sparkles className="h-3.5 w-3.5 flex-shrink-0" />
            Flotar Personaje · Poder
          </h3>
          <p className="mt-0.5 text-[10px] text-gray-400">
            Levita a la persona con aura, anillos, sombra y rayos
          </p>
        </div>
        <button
          type="button"
          disabled={!hasVideo}
          onClick={() => onChange({ enabled: !settings.enabled })}
          aria-pressed={settings.enabled}
          className={`flex-shrink-0 rounded-md border px-2.5 py-1 text-[10px] font-bold uppercase transition disabled:cursor-not-allowed disabled:opacity-40 ${
            settings.enabled
              ? 'border-cyan-300 bg-cyan-500/30 text-white'
              : 'border-night-600 bg-night-900 text-gray-300 hover:border-cyan-400/50'
          }`}
        >
          {settings.enabled ? 'Activo' : 'Activar'}
        </button>
      </div>

      {settings.enabled && (
        <div className="mb-2 flex items-center justify-between rounded bg-night-950/75 px-2 py-1 text-[9px] text-cyan-100">
          <span>Recorte IA de persona</span>
          <span className="font-semibold uppercase text-cyan-300">
            {subjectAiStatus === 'ready'
              ? 'IA LISTA'
              : subjectAiStatus === 'loading'
                ? 'CARGANDO…'
                : subjectAiStatus === 'error'
                  ? 'ERROR IA'
                  : 'AUTO IA'}
          </span>
        </div>
      )}

      <div className="mb-2.5">
        <p className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-gray-400">
          Estilos de superpoder (1 clic)
        </p>
        <div className="grid grid-cols-3 gap-1">
          {LEVITATION_PRESETS.map((preset) => {
            const active = settings.enabled && settings.powerColor.toLowerCase() === preset.powerColor.toLowerCase() && settings.mode === preset.mode;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={!hasVideo}
                onClick={() =>
                  onChange({
                    enabled: true,
                    powerColor: preset.powerColor,
                    powerSecondaryColor: preset.powerSecondaryColor,
                    mode: preset.mode,
                    height: preset.height,
                    auraIntensity: preset.auraIntensity,
                    lightning: preset.lightning,
                  })
                }
                className={`flex items-center gap-1 rounded border px-1.5 py-1 text-left text-[9px] font-semibold transition disabled:opacity-40 ${
                  active
                    ? 'border-cyan-300 bg-cyan-500/25 text-white'
                    : 'border-night-700 bg-night-900/80 text-gray-300 hover:border-cyan-400/50'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 flex-shrink-0 rounded-full border border-white/30"
                  style={{ background: `radial-gradient(circle, ${preset.powerSecondaryColor} 0%, ${preset.powerColor} 75%)` }}
                />
                <span className="truncate">{preset.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mb-2.5">
        <p className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-gray-400">Movimiento</p>
        <div className="grid grid-cols-4 gap-1">
          {LEVITATION_MODES.map((m: { id: LevitationMode; label: string }) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onChange({ enabled: true, mode: m.id })}
              className={`rounded border px-1.5 py-1 text-[9px] font-semibold transition ${
                settings.mode === m.id
                  ? 'border-cyan-300 bg-cyan-500/25 text-white'
                  : 'border-night-700 bg-night-900/80 text-gray-300 hover:border-cyan-400/40'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-2.5 grid grid-cols-2 gap-2">
        <label className="flex items-center justify-between gap-2 rounded border border-night-700 bg-night-950/70 px-2 py-1 text-[10px] text-gray-300">
          <span>Color poder</span>
          <input
            type="color"
            value={settings.powerColor}
            onChange={(e) => onChange({ enabled: true, powerColor: e.target.value })}
            aria-label="Color principal del poder"
            className="h-5 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
          />
        </label>
        <label className="flex items-center justify-between gap-2 rounded border border-night-700 bg-night-950/70 px-2 py-1 text-[10px] text-gray-300">
          <span>Energía</span>
          <input
            type="color"
            value={settings.powerSecondaryColor}
            onChange={(e) => onChange({ enabled: true, powerSecondaryColor: e.target.value })}
            aria-label="Color secundario de la energía"
            className="h-5 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
          />
        </label>
      </div>

      <div className="space-y-1.5">
        <label className="block">
          <span className="flex justify-between text-[9px] text-gray-300">
            <span>Altura</span>
            <span className="font-mono text-cyan-200">{Math.round(settings.height * 100)}%</span>
          </span>
          <input
            type="range"
            min="0.02"
            max="0.38"
            step="0.01"
            value={settings.height}
            onChange={(e) => onChange({ height: Number(e.target.value) })}
            className="w-full accent-cyan-400"
          />
        </label>
        <label className="block">
          <span className="flex justify-between text-[9px] text-gray-300">
            <span>Vaivén (flote suave)</span>
            <span className="font-mono text-cyan-200">{Math.round(settings.bobAmplitude * 1000) / 10}%</span>
          </span>
          <input
            type="range"
            min="0"
            max="0.08"
            step="0.002"
            value={settings.bobAmplitude}
            onChange={(e) => onChange({ bobAmplitude: Number(e.target.value) })}
            className="w-full accent-cyan-400"
          />
        </label>
        <label className="block">
          <span className="flex justify-between text-[9px] text-gray-300">
            <span>Velocidad</span>
            <span className="font-mono text-cyan-200">{settings.speed.toFixed(1)}×</span>
          </span>
          <input
            type="range"
            min="0.2"
            max="3"
            step="0.1"
            value={settings.speed}
            onChange={(e) => onChange({ speed: Number(e.target.value) })}
            className="w-full accent-cyan-400"
          />
        </label>
        <label className="block">
          <span className="flex justify-between text-[9px] text-gray-300">
            <span>Aura / Brillo</span>
            <span className="font-mono text-cyan-200">{Math.round(settings.auraIntensity * 100)}%</span>
          </span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.02"
            value={settings.auraIntensity}
            onChange={(e) => onChange({ auraIntensity: Number(e.target.value) })}
            className="w-full accent-cyan-400"
          />
        </label>
        <label className="block">
          <span className="flex justify-between text-[9px] text-gray-300">
            <span>Inclinación</span>
            <span className="font-mono text-cyan-200">{settings.tilt.toFixed(1)}°</span>
          </span>
          <input
            type="range"
            min="0"
            max="8"
            step="0.2"
            value={settings.tilt}
            onChange={(e) => onChange({ tilt: Number(e.target.value) })}
            className="w-full accent-cyan-400"
          />
        </label>
        <label className="block">
          <span className="flex justify-between text-[9px] text-gray-300">
            <span>Relleno de fondo</span>
            <span className="font-mono text-cyan-200">{Math.round(settings.fillStrength * 100)}%</span>
          </span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.02"
            value={settings.fillStrength}
            onChange={(e) => onChange({ fillStrength: Number(e.target.value) })}
            className="w-full accent-cyan-400"
          />
        </label>

        <div className="grid grid-cols-2 gap-1.5 pt-1">
          {([
            ['rings', 'Anillos'],
            ['particles', 'Partículas'],
            ['lightning', 'Rayos'],
            ['shadow', 'Sombra suelo'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => onChange({ [key]: !settings[key] })}
              aria-pressed={settings[key]}
              className={`rounded border px-2 py-1 text-[9px] font-semibold transition ${
                settings[key]
                  ? 'border-cyan-300/70 bg-cyan-500/20 text-cyan-100'
                  : 'border-night-700 bg-night-900 text-gray-400'
              }`}
            >
              {settings[key] ? `✓ ${label}` : label}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-2 text-[9px] leading-relaxed text-gray-400">
        Funciona junto con los <strong className="text-fuchsia-200">Lentes de terror</strong>: los ojos flotan pegados al personaje y también se exporta en el video final.
      </p>
    </div>
  );
}
