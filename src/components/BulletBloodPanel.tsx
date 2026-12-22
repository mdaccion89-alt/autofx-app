import { Crosshair, Droplets, Trash2 } from 'lucide-react';
import {
  BULLET_BLOOD_STYLES,
  type BulletBloodSettings,
  type BulletBloodStyle,
} from '../fx/bulletBlood';

export type BulletBloodZone = 'forehead' | 'cheek' | 'chest' | 'shoulder' | 'stomach';

interface BulletBloodPanelProps {
  settings: BulletBloodSettings;
  hasVideo: boolean;
  placementArmed: boolean;
  onChange: (patch: Partial<BulletBloodSettings>) => void;
  onTogglePlacement: () => void;
  onAddPresetZone: (zone: BulletBloodZone) => void;
  onClearWounds: () => void;
}

const PRESET_ZONES: ReadonlyArray<{ id: BulletBloodZone; label: string }> = [
  { id: 'forehead', label: 'Frente' },
  { id: 'cheek', label: 'Mejilla' },
  { id: 'chest', label: 'Pecho' },
  { id: 'shoulder', label: 'Hombro' },
  { id: 'stomach', label: 'Abdomen' },
];

export default function BulletBloodPanel({
  settings,
  hasVideo,
  placementArmed,
  onChange,
  onTogglePlacement,
  onAddPresetZone,
  onClearWounds,
}: BulletBloodPanelProps) {
  return (
    <div className="mb-3 rounded-lg border border-rose-500/45 bg-gradient-to-br from-rose-950/45 via-red-950/25 to-night-950 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-rose-200">
            <Droplets className="h-3.5 w-3.5 flex-shrink-0 text-rose-400" />
            Impacto de Bala · Sangre
          </h3>
          <p className="mt-0.5 text-[10px] text-gray-400">
            Sangrado real, chorro y herida que siguen el rostro o el cuerpo
          </p>
        </div>
        <button
          type="button"
          disabled={!hasVideo}
          onClick={() => onChange({ enabled: !settings.enabled })}
          aria-pressed={settings.enabled}
          className={`flex-shrink-0 rounded-md border px-2.5 py-1 text-[10px] font-bold uppercase transition disabled:cursor-not-allowed disabled:opacity-40 ${
            settings.enabled
              ? 'border-rose-300 bg-rose-600/40 text-white'
              : 'border-night-600 bg-night-900 text-gray-300 hover:border-rose-400/50'
          }`}
        >
          {settings.enabled ? 'Activo' : 'Activar'}
        </button>
      </div>

      <div className="mb-2.5 flex gap-1.5">
        <button
          type="button"
          disabled={!hasVideo}
          onClick={onTogglePlacement}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[10px] font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${
            placementArmed
              ? 'border-rose-200 bg-rose-500/35 text-white ring-1 ring-rose-300/60'
              : 'border-rose-400/45 bg-rose-950/60 text-rose-100 hover:border-rose-300 hover:bg-rose-900/55'
          }`}
        >
          <Crosshair className="h-3.5 w-3.5" />
          {placementArmed ? 'Toca el cuerpo en el video…' : '+ Marcar impacto en pantalla'}
        </button>
        {settings.wounds.length > 0 && (
          <button
            type="button"
            onClick={onClearWounds}
            title="Limpiar heridas"
            className="flex items-center justify-center gap-1 rounded-md border border-night-600 bg-night-900 px-2 py-1.5 text-[10px] font-semibold text-gray-300 hover:border-rose-400/60 hover:text-rose-200"
          >
            <Trash2 className="h-3 w-3" />
            {settings.wounds.length}
          </button>
        )}
      </div>

      <div className="mb-2.5">
        <p className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-gray-400">
          Zona rápida (1 clic)
        </p>
        <div className="grid grid-cols-5 gap-1">
          {PRESET_ZONES.map((zone) => (
            <button
              key={zone.id}
              type="button"
              disabled={!hasVideo}
              onClick={() => onAddPresetZone(zone.id)}
              className="rounded border border-night-700 bg-night-900/80 px-1 py-1 text-[9px] font-semibold text-rose-100 transition hover:border-rose-300 hover:bg-rose-500/20 disabled:opacity-40"
            >
              {zone.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-2.5">
        <p className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-gray-400">
          Tipo de sangrado
        </p>
        <div className="grid grid-cols-2 gap-1">
          {BULLET_BLOOD_STYLES.map((style: { id: BulletBloodStyle; label: string }) => {
            const active = settings.defaultStyle === style.id;
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => onChange({ enabled: true, defaultStyle: style.id })}
                className={`rounded border px-2 py-1 text-[9px] font-semibold transition ${
                  active
                    ? 'border-rose-300 bg-rose-500/30 text-white'
                    : 'border-night-700 bg-night-900/80 text-gray-300 hover:border-rose-400/45'
                }`}
              >
                {style.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="block">
          <span className="flex justify-between text-[9px] text-gray-300">
            <span>Duración de nuevas marcas</span>
            <span className="font-mono text-rose-200">{settings.duration.toFixed(1)} s</span>
          </span>
          <input
            type="range"
            min="0.5"
            max={Math.max(20, settings.duration)}
            step="0.5"
            value={settings.duration}
            onChange={(e) => onChange({ duration: Number(e.target.value) })}
            className="w-full accent-rose-500"
          />
        </label>
        <label className="block">
          <span className="flex justify-between text-[9px] text-gray-300">
            <span>Intensidad</span>
            <span className="font-mono text-rose-200">{Math.round(settings.intensity * 100)}%</span>
          </span>
          <input
            type="range"
            min="0.2"
            max="1"
            step="0.02"
            value={settings.intensity}
            onChange={(e) => onChange({ intensity: Number(e.target.value) })}
            className="w-full accent-rose-500"
          />
        </label>
        <label className="block">
          <span className="flex justify-between text-[9px] text-gray-300">
            <span>Tamaño del impacto</span>
            <span className="font-mono text-rose-200">{Math.round(settings.scale * 100)}%</span>
          </span>
          <input
            type="range"
            min="0.2"
            max="3.0"
            step="0.05"
            value={settings.scale}
            onChange={(e) => onChange({ scale: Number(e.target.value) })}
            className="w-full accent-rose-500"
          />
        </label>
        <label className="block">
          <span className="flex justify-between text-[9px] text-gray-300">
            <span>Largo de sangrado</span>
            <span className="font-mono text-rose-200">{Math.round(settings.dripLength * 100)}%</span>
          </span>
          <input
            type="range"
            min="0.2"
            max="2.0"
            step="0.05"
            value={settings.dripLength}
            onChange={(e) => onChange({ dripLength: Number(e.target.value) })}
            className="w-full accent-rose-500"
          />
        </label>

        <button
          type="button"
          onClick={() => onChange({ loopSpray: !settings.loopSpray })}
          aria-pressed={settings.loopSpray}
          className={`mt-1 w-full rounded border px-2 py-1 text-[9px] font-semibold transition ${
            settings.loopSpray
              ? 'border-rose-300/70 bg-rose-500/20 text-rose-100'
              : 'border-night-700 bg-night-900 text-gray-400'
          }`}
        >
          {settings.loopSpray ? '✓ Repetir disparo en bucle' : 'Repetir disparo en bucle'}
        </button>
      </div>

      <p className="mt-2 text-[9px] leading-relaxed text-gray-400">
        Pon el cabezal donde debe comenzar, marca el punto exacto y ajusta cuánto dura. El efecto no se reproduce fuera de ese intervalo.
      </p>
    </div>
  );
}
