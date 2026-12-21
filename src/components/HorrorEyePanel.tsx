import { Eye, ZoomIn } from 'lucide-react';
import {
  HORROR_CONTACT_LENS_PRESETS,
  HORROR_EYE_PRESETS,
  HORROR_EYE_STYLES,
  HORROR_LENS_PATTERNS,
  type HorrorEyeColorSettings,
  type HorrorEyeTarget,
} from '../fx/horrorEyeColor';

interface HorrorEyePanelProps {
  settings: HorrorEyeColorSettings;
  hasVideo: boolean;
  faceTrackingStatus: 'idle' | 'loading' | 'ready' | 'error';
  onChange: (patch: Partial<HorrorEyeColorSettings>) => void;
  onFocusEyes: () => void;
}

export default function HorrorEyePanel({
  settings,
  hasVideo,
  faceTrackingStatus,
  onChange,
  onFocusEyes,
}: HorrorEyePanelProps) {
  return (
    <div className="mb-4 rounded-lg border border-rose-500/40 bg-gradient-to-br from-rose-950/35 via-night-900 to-night-950 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-rose-200">
            <Eye className="h-3.5 w-3.5 flex-shrink-0" />
            Color de Ojos · Terror
          </h3>
          <p className="mt-0.5 text-[10px] text-gray-400">
            Se pega al iris y parpadea solo aunque se mueva
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange({ enabled: !settings.enabled })}
          aria-pressed={settings.enabled}
          className={`flex-shrink-0 rounded-md border px-2.5 py-1 text-[10px] font-bold uppercase transition ${
            settings.enabled
              ? 'border-rose-300 bg-rose-500/30 text-white'
              : 'border-night-600 bg-night-900 text-gray-300 hover:border-rose-400/50'
          }`}
        >
          {settings.enabled ? 'Activo' : 'Activar'}
        </button>
      </div>

      <div className="mb-2 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            if (!settings.enabled) onChange({ enabled: true });
            onFocusEyes();
          }}
          disabled={!hasVideo}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-md border border-cyan-300/50 bg-cyan-500/15 px-2 py-1.5 text-[10px] font-semibold text-cyan-100 transition enabled:hover:bg-cyan-500/25 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ZoomIn className="h-3 w-3" />
          Acercar ojos (3×)
        </button>
        {settings.enabled && (
          <span className="rounded bg-night-950/80 px-2 py-1 text-[9px] font-semibold uppercase text-gray-300">
            {faceTrackingStatus === 'ready'
              ? 'IA LISTA'
              : faceTrackingStatus === 'loading'
                ? 'CARGANDO…'
                : faceTrackingStatus === 'error'
                  ? 'ERROR IA'
                  : 'AUTO IA'}
          </span>
        )}
      </div>

      <div className="mb-2.5 rounded-md border border-fuchsia-500/35 bg-fuchsia-950/25 p-2">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <p className="text-[9px] font-semibold uppercase tracking-wider text-fuchsia-200">
            Lentes de contacto de terror
          </p>
          {settings.lensPattern !== 'none' && (
            <button
              type="button"
              onClick={() => onChange({ lensPattern: 'none' })}
              className="rounded border border-fuchsia-300/30 bg-black/30 px-1.5 py-0.5 text-[8px] font-semibold text-fuchsia-100 hover:bg-black/50"
            >
              Quitar diseño
            </button>
          )}
        </div>
        <div className="mb-1.5 grid grid-cols-2 gap-1">
          {HORROR_CONTACT_LENS_PRESETS.map((preset) => {
            const active = settings.enabled && settings.lensPattern === preset.pattern && settings.color.toLowerCase() === preset.color.toLowerCase();
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  onChange({
                    enabled: true,
                    lensPattern: preset.pattern,
                    color: preset.color,
                    secondaryColor: preset.secondaryColor,
                    style: preset.style,
                    glow: preset.glow,
                    veins: preset.veins,
                    pupilSize: preset.pupilSize,
                    lensRotationSpeed: preset.lensRotationSpeed,
                    lensOpacity: 0.94,
                  })
                }
                className={`flex items-center gap-1.5 rounded border px-1.5 py-1 text-left text-[9px] font-semibold transition ${
                  active
                    ? 'border-fuchsia-300 bg-fuchsia-500/30 text-white'
                    : 'border-night-700 bg-night-900/80 text-gray-200 hover:border-fuchsia-400/50'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 flex-shrink-0 rounded-full border border-white/40"
                  style={{ background: `radial-gradient(circle, ${preset.secondaryColor} 0%, ${preset.color} 68%, #09090b 100%)` }}
                />
                <span className="truncate">{preset.label}</span>
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-3 gap-1">
          {HORROR_LENS_PATTERNS.map((pat) => (
            <button
              key={pat.id}
              type="button"
              onClick={() => onChange({ enabled: true, lensPattern: pat.id })}
              className={`rounded border px-1 py-0.5 text-[8px] font-semibold transition ${
                settings.lensPattern === pat.id
                  ? 'border-fuchsia-300 bg-fuchsia-500/25 text-white'
                  : 'border-night-700 bg-night-950/70 text-gray-400 hover:border-fuchsia-400/40 hover:text-gray-200'
              }`}
            >
              {pat.label}
            </button>
          ))}
        </div>
        {settings.lensPattern !== 'none' && (
          <div className="mt-1.5 space-y-1">
            <label className="block">
              <span className="flex justify-between text-[9px] text-fuchsia-100/90">
                <span>Nitidez del lente</span>
                <span className="font-mono text-fuchsia-200">{Math.round(settings.lensOpacity * 100)}%</span>
              </span>
              <input
                type="range"
                min="0.2"
                max="1"
                step="0.02"
                value={settings.lensOpacity}
                onChange={(e) => onChange({ lensOpacity: Number(e.target.value) })}
                className="w-full accent-fuchsia-400"
              />
            </label>
            <label className="block">
              <span className="flex justify-between text-[9px] text-fuchsia-100/90">
                <span>Giro animado</span>
                <span className="font-mono text-fuchsia-200">{settings.lensRotationSpeed.toFixed(2)}×</span>
              </span>
              <input
                type="range"
                min="-3"
                max="3"
                step="0.05"
                value={settings.lensRotationSpeed}
                onChange={(e) => onChange({ lensRotationSpeed: Number(e.target.value) })}
                className="w-full accent-fuchsia-400"
              />
            </label>
          </div>
        )}
      </div>

      <div className="mb-2.5">
        <p className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-gray-400">
          Colores de terror (1 clic)
        </p>
        <div className="grid grid-cols-3 gap-1">
          {HORROR_EYE_PRESETS.map((preset) => {
            const active =
              settings.enabled
              && settings.color.toLowerCase() === preset.color.toLowerCase()
              && settings.style === preset.style;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  onChange({
                    enabled: true,
                    color: preset.color,
                    secondaryColor: preset.secondaryColor,
                    style: preset.style,
                    glow: preset.glow,
                    veins: preset.veins,
                    intensity: preset.intensity,
                    pupilSize: preset.pupilSize,
                  })
                }
                className={`flex items-center gap-1.5 rounded border px-1.5 py-1 text-left text-[9px] font-semibold transition ${
                  active
                    ? 'border-rose-300 bg-rose-500/25 text-white'
                    : 'border-night-700 bg-night-900/80 text-gray-300 hover:border-rose-400/50'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 flex-shrink-0 rounded-full border border-white/30"
                  style={{ background: `radial-gradient(circle, ${preset.secondaryColor} 0%, ${preset.color} 70%)` }}
                />
                <span className="truncate">{preset.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mb-2.5 grid grid-cols-2 gap-2">
        <label className="flex items-center justify-between gap-2 rounded border border-night-700 bg-night-950/70 px-2 py-1 text-[10px] text-gray-300">
          <span>Color libre</span>
          <input
            type="color"
            value={settings.color}
            onChange={(e) => onChange({ enabled: true, color: e.target.value })}
            aria-label="Color principal del ojo"
            className="h-5 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
          />
        </label>
        <label className="flex items-center justify-between gap-2 rounded border border-night-700 bg-night-950/70 px-2 py-1 text-[10px] text-gray-300">
          <span>Centro / Brillo</span>
          <input
            type="color"
            value={settings.secondaryColor}
            onChange={(e) => onChange({ enabled: true, secondaryColor: e.target.value })}
            aria-label="Color secundario o brillo del ojo"
            className="h-5 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
          />
        </label>
      </div>

      <div className="mb-2.5">
        <p className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-gray-400">Estilo del ojo</p>
        <div className="grid grid-cols-3 gap-1">
          {HORROR_EYE_STYLES.map((styleOpt) => (
            <button
              key={styleOpt.id}
              type="button"
              onClick={() => onChange({ enabled: true, style: styleOpt.id })}
              className={`rounded border px-1.5 py-1 text-[9px] font-semibold transition ${
                settings.style === styleOpt.id
                  ? 'border-rose-300 bg-rose-500/25 text-white'
                  : 'border-night-700 bg-night-900/80 text-gray-300 hover:border-rose-400/40'
              }`}
            >
              {styleOpt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-2.5">
        <p className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-gray-400">Aplicar en</p>
        <div className="grid grid-cols-3 gap-1">
          {([
            ['both', 'Ambos ojos'],
            ['left', 'Izquierdo'],
            ['right', 'Derecho'],
          ] as Array<[HorrorEyeTarget, string]>).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => onChange({ enabled: true, target: id })}
              className={`rounded border px-1.5 py-1 text-[9px] font-semibold transition ${
                settings.target === id
                  ? 'border-cyan-300 bg-cyan-500/20 text-white'
                  : 'border-night-700 bg-night-900/80 text-gray-300 hover:border-cyan-400/40'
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
            <span>Intensidad</span>
            <span className="font-mono text-rose-200">{Math.round(settings.intensity * 100)}%</span>
          </span>
          <input
            type="range"
            min="0.1"
            max="1"
            step="0.02"
            value={settings.intensity}
            onChange={(e) => onChange({ intensity: Number(e.target.value) })}
            className="w-full accent-rose-400"
          />
        </label>
        <label className="block">
          <span className="flex justify-between text-[9px] text-gray-300">
            <span>Tamaño del iris</span>
            <span className="font-mono text-rose-200">{Math.round(settings.irisScale * 100)}%</span>
          </span>
          <input
            type="range"
            min="0.65"
            max="1.65"
            step="0.02"
            value={settings.irisScale}
            onChange={(e) => onChange({ irisScale: Number(e.target.value) })}
            className="w-full accent-rose-400"
          />
        </label>
        <label className="block">
          <span className="flex justify-between text-[9px] text-gray-300">
            <span>Pupila</span>
            <span className="font-mono text-rose-200">{Math.round(settings.pupilSize * 100)}%</span>
          </span>
          <input
            type="range"
            min="0.15"
            max="0.75"
            step="0.02"
            value={settings.pupilSize}
            onChange={(e) => onChange({ pupilSize: Number(e.target.value) })}
            className="w-full accent-rose-400"
          />
        </label>
        <label className="block">
          <span className="flex justify-between text-[9px] text-gray-300">
            <span>Brillo / Glow</span>
            <span className="font-mono text-rose-200">{Math.round(settings.glow * 100)}%</span>
          </span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.02"
            value={settings.glow}
            onChange={(e) => onChange({ glow: Number(e.target.value) })}
            className="w-full accent-rose-400"
          />
        </label>
        <label className="block">
          <span className="flex justify-between text-[9px] text-gray-300">
            <span>Difuminado de borde</span>
            <span className="font-mono text-rose-200">{Math.round(settings.feather * 100)}%</span>
          </span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.02"
            value={settings.feather}
            onChange={(e) => onChange({ feather: Number(e.target.value) })}
            className="w-full accent-rose-400"
          />
        </label>

        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => onChange({ veins: !settings.veins })}
            aria-pressed={settings.veins}
            className={`rounded border px-2 py-1 text-[9px] font-semibold transition ${
              settings.veins
                ? 'border-red-400/70 bg-red-500/20 text-red-100'
                : 'border-night-700 bg-night-900 text-gray-400'
            }`}
          >
            {settings.veins ? '✓ Venas rojas' : 'Venas rojas'}
          </button>
          <button
            type="button"
            onClick={() => onChange({ preserveCatchlight: !settings.preserveCatchlight })}
            aria-pressed={settings.preserveCatchlight}
            className={`rounded border px-2 py-1 text-[9px] font-semibold transition ${
              settings.preserveCatchlight
                ? 'border-cyan-300/70 bg-cyan-500/20 text-cyan-100'
                : 'border-night-700 bg-night-900 text-gray-400'
            }`}
          >
            {settings.preserveCatchlight ? '✓ Reflejo real' : 'Reflejo real'}
          </button>
        </div>

        {settings.veins && (
          <label className="block pt-0.5">
            <span className="flex justify-between text-[9px] text-gray-300">
              <span>Intensidad de venas</span>
              <span className="font-mono text-red-200">{Math.round(settings.veinIntensity * 100)}%</span>
            </span>
            <input
              type="range"
              min="0.1"
              max="1"
              step="0.02"
              value={settings.veinIntensity}
              onChange={(e) => onChange({ veinIntensity: Number(e.target.value) })}
              className="w-full accent-red-500"
            />
          </label>
        )}
      </div>

      <p className="mt-2 text-[9px] leading-relaxed text-gray-400">
        También se incluye automáticamente al exportar el video. Usa <strong className="text-cyan-200">Acercar ojos (3×)</strong> para ajustarlo de cerca.
      </p>
    </div>
  );
}
