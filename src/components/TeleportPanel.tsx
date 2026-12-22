import { Zap } from 'lucide-react';
import {
  TELEPORT_MODES,
  TELEPORT_STYLES,
  type TeleportMode,
  type TeleportSettings,
} from '../fx/teleport';

interface TeleportPanelProps {
  settings: TeleportSettings;
  hasVideo: boolean;
  subjectAiStatus: 'idle' | 'loading' | 'ready' | 'error';
  onChange: (patch: Partial<TeleportSettings>) => void;
  onTriggerNow: () => void;
}

export default function TeleportPanel({
  settings,
  hasVideo,
  subjectAiStatus,
  onChange,
  onTriggerNow,
}: TeleportPanelProps) {
  return (
    <div className="mb-3 rounded-lg border border-purple-500/45 bg-gradient-to-br from-purple-950/45 via-indigo-950/25 to-night-950 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-purple-200">
            <Zap className="h-3.5 w-3.5 flex-shrink-0 text-purple-400" />
            Teletransportación Real
          </h3>
          <p className="mt-0.5 text-[10px] text-gray-400">
            Desaparece, aparece o abre portal siguiendo la silueta de la persona
          </p>
        </div>
        <button
          type="button"
          disabled={!hasVideo}
          onClick={() => onChange({ enabled: !settings.enabled })}
          aria-pressed={settings.enabled}
          className={`flex-shrink-0 rounded-md border px-2.5 py-1 text-[10px] font-bold uppercase transition disabled:cursor-not-allowed disabled:opacity-40 ${
            settings.enabled
              ? 'border-purple-300 bg-purple-600/40 text-white'
              : 'border-night-600 bg-night-900 text-gray-300 hover:border-purple-400/50'
          }`}
        >
          {settings.enabled ? 'Activo' : 'Activar'}
        </button>
      </div>

      {settings.enabled && (
        <div className="mb-2 flex items-center justify-between rounded bg-night-950/75 px-2 py-1 text-[9px] text-purple-100">
          <span>Recorte IA de silueta</span>
          <span className="font-semibold uppercase text-purple-300">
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

      <button
        type="button"
        disabled={!hasVideo}
        onClick={onTriggerNow}
        className="mb-2.5 flex w-full items-center justify-center gap-1.5 rounded-md border border-purple-300/60 bg-gradient-to-r from-purple-600/50 to-fuchsia-600/40 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wide text-white transition hover:from-purple-500/60 hover:to-fuchsia-500/50 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Zap className="h-3.5 w-3.5" />
        Disparar teletransporte ahora
      </button>

      <div className="mb-2.5">
        <p className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-gray-400">
          Estilo (1 clic)
        </p>
        <div className="grid grid-cols-2 gap-1">
          {TELEPORT_STYLES.map((preset) => {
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
                    color: preset.color,
                    secondaryColor: preset.secondaryColor,
                  })
                }
                className={`flex items-center gap-1.5 rounded border px-1.5 py-1 text-left text-[9px] font-semibold transition disabled:opacity-40 ${
                  active
                    ? 'border-purple-300 bg-purple-500/30 text-white'
                    : 'border-night-700 bg-night-900/80 text-gray-300 hover:border-purple-400/50'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 flex-shrink-0 rounded-full border border-white/30"
                  style={{ background: `radial-gradient(circle, ${preset.secondaryColor} 0%, ${preset.color} 100%)` }}
                />
                <span className="truncate">{preset.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mb-2.5">
        <p className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-gray-400">
          Modo de animación
        </p>
        <div className="grid grid-cols-2 gap-1">
          {TELEPORT_MODES.map((m: { id: TeleportMode; label: string }) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onChange({ enabled: true, mode: m.id, triggerAt: null })}
              className={`rounded border px-1.5 py-1 text-[9px] font-semibold transition ${
                settings.mode === m.id
                  ? 'border-purple-300 bg-purple-500/25 text-white'
                  : 'border-night-700 bg-night-900/80 text-gray-300 hover:border-purple-400/40'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        {settings.mode === 'manual' && (
          <label className="block">
            <span className="flex justify-between text-[9px] text-purple-100">
              <span>Fase (visible → desaparece)</span>
              <span className="font-mono text-purple-200">{Math.round(settings.phase * 100)}%</span>
            </span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={settings.phase}
              onChange={(e) => onChange({ phase: Number(e.target.value) })}
              className="w-full accent-purple-400"
            />
          </label>
        )}
        <label className="block">
          <span className="flex justify-between text-[9px] text-gray-300">
            <span>Intensidad</span>
            <span className="font-mono text-purple-200">{Math.round(settings.intensity * 100)}%</span>
          </span>
          <input
            type="range"
            min="0.2"
            max="1"
            step="0.02"
            value={settings.intensity}
            onChange={(e) => onChange({ intensity: Number(e.target.value) })}
            className="w-full accent-purple-400"
          />
        </label>
        <label className="block">
          <span className="flex justify-between text-[9px] text-gray-300">
            <span>Velocidad</span>
            <span className="font-mono text-purple-200">{settings.speed.toFixed(1)}×</span>
          </span>
          <input
            type="range"
            min="0.3"
            max="2.5"
            step="0.1"
            value={settings.speed}
            onChange={(e) => onChange({ speed: Number(e.target.value) })}
            className="w-full accent-purple-400"
          />
        </label>
        <label className="block">
          <span className="flex justify-between text-[9px] text-purple-100">
            <span>Tamaño del efecto</span>
            <span className="font-mono text-purple-200">{Math.round(settings.scale * 100)}%</span>
          </span>
          <input
            type="range"
            min="0.3"
            max="2.5"
            step="0.05"
            value={settings.scale}
            onChange={(e) => onChange({ scale: Number(e.target.value) })}
            className="w-full accent-purple-400"
          />
        </label>
        <label className="block">
          <span className="flex justify-between text-[9px] text-gray-300">
            <span>Relleno del fondo</span>
            <span className="font-mono text-purple-200">{Math.round(settings.fillStrength * 100)}%</span>
          </span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={settings.fillStrength}
            onChange={(e) => onChange({ fillStrength: Number(e.target.value) })}
            className="w-full accent-purple-400"
          />
        </label>

        <div className="grid grid-cols-2 gap-1.5 pt-1">
          {([
            ['particles', 'Humo / Chispas'],
            ['afterimage', 'Estela fantasma'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => onChange({ [key]: !settings[key] })}
              aria-pressed={settings[key]}
              className={`rounded border px-2 py-1 text-[9px] font-semibold transition ${
                settings[key]
                  ? 'border-purple-300/70 bg-purple-500/20 text-purple-100'
                  : 'border-night-700 bg-night-900 text-gray-400'
              }`}
            >
              {settings[key] ? `✓ ${label}` : label}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-2 text-[9px] leading-relaxed text-gray-400">
        Usa IA de silueta y respaldo automático de pose para seguir siempre a la persona y rellenar el fondo real al desaparecer.
      </p>
    </div>
  );
}
