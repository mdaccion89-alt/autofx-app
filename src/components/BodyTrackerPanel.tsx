import { useRef } from 'react';
import { Activity, CircleAlert, CircleCheck, Loader2, Upload, UserCheck } from 'lucide-react';
import {
  BODY_TRACKER_ZONE_LABELS,
  type BodyTrackerEffectStyle,
  type BodyTrackerSettings,
  type BodyTrackerStatus,
  type BodyTrackerZone,
} from '../fx/BodyTracker';

interface BodyTrackerPanelProps {
  settings: BodyTrackerSettings;
  status: BodyTrackerStatus;
  error: string | null;
  delegate: 'GPU' | 'CPU' | null;
  hasVideo: boolean;
  onChange: (patch: Partial<BodyTrackerSettings>) => void;
  onSelectCustomOverlay: (file: File | null) => void;
}

const ZONES: BodyTrackerZone[] = ['torso', 'leftArm', 'rightArm', 'head'];

const EFFECT_STYLES: Array<{ id: BodyTrackerEffectStyle; label: string }> = [
  { id: 'fireAura', label: 'Aura de Fuego' },
  { id: 'energyCore', label: 'Núcleo Energía' },
  { id: 'cyberGlow', label: 'Brillo Cyber' },
  { id: 'sparks', label: 'Chispas Doradas' },
  { id: 'crimsonMist', label: 'Niebla Roja' },
  { id: 'custom', label: 'Archivo Propio (Screen)' },
];

export default function BodyTrackerPanel({
  settings,
  status,
  error,
  delegate,
  hasVideo,
  onChange,
  onSelectCustomOverlay,
}: BodyTrackerPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <section className="space-y-3 rounded-lg border border-cyan-400/40 bg-gradient-to-br from-cyan-950/35 via-night-900 to-night-950 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-cyan-200">
            <UserCheck className="h-3.5 w-3.5 flex-shrink-0 text-cyan-300" />
            Auto-Track Cuerpo (BodyTracker)
          </h3>
          <p className="mt-0.5 text-[10px] leading-relaxed text-cyan-100/70">
            Módulo independiente con MediaPipe Pose Lite + Face (Web/GPU) que ancla efectos en modo Screen al cuerpo.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={settings.enabled}
          aria-label="Auto-Track Cuerpo"
          disabled={!hasVideo}
          onClick={() => onChange({ enabled: !settings.enabled })}
          className={`relative mt-0.5 h-5 w-9 flex-shrink-0 rounded-full transition disabled:opacity-40 ${
            settings.enabled ? 'bg-cyan-400' : 'bg-night-600'
          }`}
        >
          <span
            className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
              settings.enabled ? 'translate-x-4' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>

      {/* Live status pill */}
      <div
        role="status"
        className={`flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-[10px] ${
          status === 'loading'
            ? 'border-cyan-400/35 bg-cyan-500/10 text-cyan-100'
            : status === 'ready'
              ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-100'
              : status === 'error'
                ? 'border-red-400/40 bg-red-950/50 text-red-200'
                : 'border-night-700 bg-night-900/70 text-gray-400'
        }`}
      >
        {status === 'loading' ? (
          <Loader2 className="h-3 w-3 flex-shrink-0 animate-spin" />
        ) : status === 'ready' ? (
          <CircleCheck className="h-3 w-3 flex-shrink-0" />
        ) : status === 'error' ? (
          <CircleAlert className="h-3 w-3 flex-shrink-0" />
        ) : (
          <Activity className="h-3 w-3 flex-shrink-0" />
        )}
        <span className="truncate">
          {status === 'loading'
            ? 'Cargando pose_landmarker_lite.task desde CDN…'
            : status === 'ready'
              ? `BodyTracker listo (${delegate ?? 'GPU'})`
              : status === 'error'
                ? error || 'Error al cargar MediaPipe CDN'
                : 'Inactivo — activa "Auto-Track Cuerpo"'}
        </span>
      </div>

      {/* Body zone selector */}
      <div className="space-y-1">
        <span className="text-[10px] font-semibold text-gray-300">Zona del Cuerpo</span>
        <div className="grid grid-cols-2 gap-1">
          {ZONES.map((zone) => {
            const active = settings.zone === zone;
            return (
              <button
                key={zone}
                type="button"
                onClick={() => onChange({ zone })}
                className={`rounded border px-2 py-1.5 text-[10px] font-semibold transition ${
                  active
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                    : 'border-night-700 bg-night-900 text-gray-400 hover:border-night-500 hover:text-white'
                }`}
              >
                {BODY_TRACKER_ZONE_LABELS[zone]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Effect style selector */}
      <label className="block space-y-1">
        <span className="text-[10px] font-semibold text-gray-300">Efecto en modo Screen</span>
        <select
          value={settings.effectStyle}
          onChange={(e) => onChange({ effectStyle: e.target.value as BodyTrackerEffectStyle })}
          className="w-full rounded-md border border-night-600 bg-night-900 px-2 py-1.5 text-[11px] text-white outline-none focus:border-cyan-400"
        >
          {EFFECT_STYLES.map((st) => (
            <option key={st.id} value={st.id}>
              {st.label}
            </option>
          ))}
        </select>
      </label>

      {settings.effectStyle === 'custom' && (
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            className="hidden"
            onChange={(e) => {
              const file = e.currentTarget.files?.[0] ?? null;
              if (file) onSelectCustomOverlay(file);
              e.currentTarget.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full items-center justify-center gap-1.5 rounded-md border border-cyan-400/50 bg-cyan-500/15 px-2.5 py-2 text-[10px] font-semibold text-cyan-100 hover:bg-cyan-500/25"
          >
            <Upload className="h-3.5 w-3.5" />
            Subir Imagen o Video VFX (fondo negro)
          </button>
        </div>
      )}

      {/* Fine sliders */}
      <div className="space-y-2 rounded-md border border-night-700 bg-night-950/60 p-2.5">
        <div className="space-y-1">
          <label className="block space-y-1">
            <span className="flex justify-between text-[10px] text-gray-300">
              <span>Escala / Tamaño</span>
              <span className="font-mono text-cyan-200">{Math.round(settings.scale * 100)}%</span>
            </span>
            <input
              type="range"
              min={0.35}
              max={4.5}
              step={0.05}
              value={settings.scale}
              onChange={(e) => onChange({ scale: Number(e.target.value) })}
              className="w-full accent-cyan-400"
            />
          </label>
          <div className="grid grid-cols-5 gap-1">
            {[0.75, 1, 1.5, 2.5, 4].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onChange({ scale: preset })}
                className={`rounded border py-0.5 text-[9px] font-semibold transition ${
                  Math.abs(settings.scale - preset) < 0.05
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                    : 'border-night-700 bg-night-900 text-gray-400 hover:border-cyan-400/50 hover:text-white'
                }`}
              >
                {Math.round(preset * 100)}%
              </button>
            ))}
          </div>
        </div>
        <label className="block space-y-1">
          <span className="flex justify-between text-[10px] text-gray-300">
            <span>Opacidad Screen</span>
            <span className="font-mono text-cyan-200">{Math.round(settings.opacity * 100)}%</span>
          </span>
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={settings.opacity}
            onChange={(e) => onChange({ opacity: Number(e.target.value) })}
            className="w-full accent-cyan-400"
          />
        </label>
        <label className="block space-y-1">
          <span className="flex justify-between text-[10px] text-gray-300">
            <span>Suavizado Tracking</span>
            <span className="font-mono text-cyan-200">{Math.round(settings.smoothing * 100)}%</span>
          </span>
          <input
            type="range"
            min={0.1}
            max={0.92}
            step={0.02}
            value={settings.smoothing}
            onChange={(e) => onChange({ smoothing: Number(e.target.value) })}
            className="w-full accent-cyan-400"
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block space-y-1">
            <span className="flex justify-between text-[9px] text-gray-400">
              <span>Ajuste X</span>
              <span className="font-mono text-cyan-200">{Math.round(settings.offsetX * 100)}%</span>
            </span>
            <input
              type="range"
              min={-0.25}
              max={0.25}
              step={0.01}
              value={settings.offsetX}
              onChange={(e) => onChange({ offsetX: Number(e.target.value) })}
              className="w-full accent-cyan-400"
            />
          </label>
          <label className="block space-y-1">
            <span className="flex justify-between text-[9px] text-gray-400">
              <span>Ajuste Y</span>
              <span className="font-mono text-cyan-200">{Math.round(settings.offsetY * 100)}%</span>
            </span>
            <input
              type="range"
              min={-0.25}
              max={0.25}
              step={0.01}
              value={settings.offsetY}
              onChange={(e) => onChange({ offsetY: Number(e.target.value) })}
              className="w-full accent-cyan-400"
            />
          </label>
        </div>
      </div>

      {/* Options */}
      <div className="grid grid-cols-1 gap-1.5 text-[10px]">
        <label className="flex cursor-pointer items-center justify-between rounded border border-night-700 bg-night-900/75 px-2.5 py-1.5 text-gray-200">
          <span>Anclar efecto seleccionado (X, Y) en vivo</span>
          <input
            type="checkbox"
            checked={settings.syncSelectedMark}
            onChange={(e) => onChange({ syncSelectedMark: e.target.checked })}
            className="accent-cyan-400"
          />
        </label>
        <label className="flex cursor-pointer items-center justify-between rounded border border-night-700 bg-night-900/75 px-2.5 py-1.5 text-gray-200">
          <span>Mostrar mira de seguimiento</span>
          <input
            type="checkbox"
            checked={settings.showSkeletonGuide}
            onChange={(e) => onChange({ showSkeletonGuide: e.target.checked })}
            className="accent-cyan-400"
          />
        </label>
      </div>
    </section>
  );
}
