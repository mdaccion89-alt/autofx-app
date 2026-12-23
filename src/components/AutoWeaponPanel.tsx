import { Crosshair, Flame, Loader2, CircleCheck, CircleAlert, Volume2, Move, RotateCcw, Sparkles } from 'lucide-react';
import type { AutoWeaponFireMode, AutoWeaponSelection, AutoWeaponSettings, MuzzleFlashStyle, ShellCasingType, ShellEjectSide } from '../fx/autoWeaponTracker';

interface AutoWeaponPanelProps {
  settings: AutoWeaponSettings;
  hasVideo: boolean;
  poseAiStatus: 'idle' | 'loading' | 'ready' | 'error';
  onChange: (patch: Partial<AutoWeaponSettings>) => void;
  onFireNow: () => void;
  onEjectCasingsNow?: () => void;
  onSelectOnCanvas?: () => void;
  isSelectedOnCanvas?: boolean;
}

const WEAPON_OPTIONS: Array<{ id: AutoWeaponSelection; label: string }> = [
  { id: 'auto', label: 'Auto (Detectar tamaño del cañón)' },
  { id: 'pistol9mm', label: 'Pistola 9mm' },
  { id: 'acp45', label: 'Pistola .45 ACP' },
  { id: 'revolver', label: 'Revólver .357' },
  { id: 'smg', label: 'Subfusil SMG / MP5' },
  { id: 'ar15', label: 'Rifle AR-15 / M4' },
  { id: 'ak47', label: 'Rifle AK-47' },
  { id: 'shotgun', label: 'Escopeta 12ga (Casquillo Rojo)' },
  { id: 'sniper', label: 'Sniper / Francotirador' },
  { id: 'sniper50', label: 'Sniper .50 Cal' },
  { id: 'minigun', label: 'Minigun / Ametralladora' },
  { id: 'silenced', label: 'Con Silenciador' },
];

const SHELL_TYPE_OPTIONS: Array<{ id: ShellCasingType; label: string }> = [
  { id: 'auto', label: 'Auto (según el arma)' },
  { id: '9mm', label: '9mm Latón (Pistola / SMG)' },
  { id: '45acp', label: '.45 ACP Latón Grueso' },
  { id: '357', label: '.357 Magnum Níquel' },
  { id: '556', label: '5.56mm NATO (AR-15 / M4)' },
  { id: '762', label: '7.62×39mm Cobre (AK-47)' },
  { id: '308', label: '.308 / 7.62 NATO (Sniper)' },
  { id: '50bmg', label: '.50 BMG Gigante (Antimaterial)' },
  { id: 'shotgunRed', label: 'Escopeta 12ga Rojo' },
  { id: 'shotgunGreen', label: 'Escopeta 12ga Verde' },
  { id: 'shotgunBlack', label: 'Escopeta 12ga Negro Táctico' },
];

const FIRE_MODES: Array<{ id: AutoWeaponFireMode; label: string }> = [
  { id: 'auto', label: 'Automático' },
  { id: 'burst', label: 'Ráfaga ×3' },
  { id: 'single', label: 'Tiro a tiro' },
  { id: 'manual', label: 'Manual (F)' },
];

const MUZZLE_STYLE_OPTIONS: Array<{ id: MuzzleFlashStyle; label: string }> = [
  { id: 'intense', label: 'Intenso (Cine Acción)' },
  { id: 'dragon', label: 'Aliento de Dragón (Llamarada)' },
  { id: 'starburst', label: 'Estrella Explosiva' },
  { id: 'dualVent', label: 'Doble Freno (Rifle / Sniper)' },
  { id: 'plasma', label: 'Plasma / Energía Neón' },
  { id: 'cinema', label: 'Clásico Balanceado' },
];

const MUZZLE_SCALE_PRESETS = [0.75, 1, 1.5, 2, 3];

export default function AutoWeaponPanel({
  settings,
  hasVideo,
  poseAiStatus,
  onChange,
  onFireNow,
  onEjectCasingsNow,
  onSelectOnCanvas,
  isSelectedOnCanvas,
}: AutoWeaponPanelProps) {
  return (
    <section className="mb-4 space-y-3 rounded-lg border border-amber-400/45 bg-gradient-to-br from-amber-950/35 via-night-900 to-night-950 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-200">
            <Crosshair className="h-3.5 w-3.5 flex-shrink-0 text-amber-400" />
            Auto-Detectar Arma y Disparar
          </h3>
          <p className="mt-0.5 text-[10px] leading-relaxed text-amber-100/70">
            Sigue la mano y el cañón estabilizado, dispara fogonazos de cine y expulsa casquillos de todo tipo con física real.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={settings.enabled}
          aria-label="Activar autodetección de arma"
          disabled={!hasVideo}
          onClick={() => onChange({ enabled: !settings.enabled })}
          className={`relative mt-0.5 h-5 w-9 flex-shrink-0 rounded-full transition disabled:opacity-40 ${
            settings.enabled ? 'bg-amber-400' : 'bg-night-600'
          }`}
        >
          <span
            className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
              settings.enabled ? 'translate-x-4' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>

      {/* AI tracking status */}
      <div
        className={`flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-[10px] ${
          poseAiStatus === 'loading'
            ? 'border-cyan-400/35 bg-cyan-500/10 text-cyan-100'
            : poseAiStatus === 'ready'
              ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-100'
              : poseAiStatus === 'error'
                ? 'border-red-400/35 bg-red-950/50 text-red-200'
                : 'border-night-700 bg-night-900/70 text-gray-400'
        }`}
      >
        {poseAiStatus === 'loading' ? (
          <Loader2 className="h-3 w-3 flex-shrink-0 animate-spin" />
        ) : poseAiStatus === 'ready' ? (
          <CircleCheck className="h-3 w-3 flex-shrink-0" />
        ) : poseAiStatus === 'error' ? (
          <CircleAlert className="h-3 w-3 flex-shrink-0" />
        ) : (
          <Crosshair className="h-3 w-3 flex-shrink-0" />
        )}
        <span className="truncate">
          {poseAiStatus === 'loading'
            ? 'Cargando rastreo corporal e IA de arma…'
            : poseAiStatus === 'ready'
              ? 'Rastreo estabilizado de mano y cañón listo'
              : poseAiStatus === 'error'
                ? 'Error cargando modelo de pose local'
                : 'Activa el interruptor para rastrear el arma'}
        </span>
      </div>

      {/* Instant manual fire & canvas edit triggers */}
      <div className="space-y-1.5">
        <button
          type="button"
          disabled={!hasVideo}
          onClick={() => {
            if (!settings.enabled) onChange({ enabled: true });
            onFireNow();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-md bg-gradient-to-r from-orange-500 to-red-600 px-3 py-2 text-xs font-bold text-white shadow transition hover:from-orange-400 hover:to-red-500 active:scale-[0.98] disabled:opacity-40"
        >
          <Flame className="h-4 w-4" />
          Disparar Ahora (Tecla F)
        </button>
        {onSelectOnCanvas && (
          <button
            type="button"
            disabled={!hasVideo}
            onClick={() => {
              if (!settings.enabled) onChange({ enabled: true });
              onSelectOnCanvas();
            }}
            className={`flex w-full items-center justify-center gap-2 rounded-md border px-3 py-1.5 text-[11px] font-semibold transition disabled:opacity-40 ${
              isSelectedOnCanvas
                ? 'border-amber-300 bg-amber-400/20 text-amber-100'
                : 'border-cyan-400/45 bg-cyan-500/10 text-cyan-100 hover:bg-cyan-500/20'
            }`}
          >
            <Move className="h-3.5 w-3.5" />
            {isSelectedOnCanvas ? 'Editando en video (Arrastra / Agranda)' : 'Editar en video (Mover / Agrandar)'}
          </button>
        )}
      </div>

      {/* Weapon selector */}
      <label className="block space-y-1">
        <span className="text-[10px] font-semibold text-gray-300">Tipo de Arma / Fogonazo</span>
        <select
          value={settings.weaponSelection}
          onChange={(e) => onChange({ weaponSelection: e.target.value as AutoWeaponSelection })}
          className="w-full rounded-md border border-night-600 bg-night-900 px-2 py-1.5 text-[11px] text-white outline-none focus:border-amber-400"
        >
          {WEAPON_OPTIONS.map((w) => (
            <option key={w.id} value={w.id}>
              {w.label}
            </option>
          ))}
        </select>
      </label>

      {/* Muzzle flash style selector */}
      <label className="block space-y-1">
        <span className="text-[10px] font-semibold text-amber-200">Estilo de Fogonazo</span>
        <select
          value={settings.muzzleFlashStyle ?? 'intense'}
          onChange={(e) => onChange({ muzzleFlashStyle: e.target.value as MuzzleFlashStyle })}
          className="w-full rounded-md border border-amber-500/45 bg-night-900 px-2 py-1.5 text-[11px] text-white outline-none focus:border-amber-400"
        >
          {MUZZLE_STYLE_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>

      {/* Fire mode selector */}
      <div className="space-y-1">
        <span className="text-[10px] font-semibold text-gray-300">Modo de Disparo</span>
        <div className="grid grid-cols-2 gap-1">
          {FIRE_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onChange({ fireMode: m.id })}
              className={`rounded border px-2 py-1.5 text-[10px] font-semibold transition ${
                settings.fireMode === m.id
                  ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                  : 'border-night-700 bg-night-900 text-gray-400 hover:border-night-500 hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Hand preference */}
      <div className="space-y-1">
        <span className="text-[10px] font-semibold text-gray-300">Mano / Brazo que Sostiene el Arma</span>
        <div className="grid grid-cols-3 gap-1">
          {([
            ['auto', 'Auto'],
            ['right', 'Derecha'],
            ['left', 'Izquierda'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => onChange({ handPreference: id })}
              className={`rounded border px-2 py-1 text-[10px] font-semibold transition ${
                settings.handPreference === id
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                  : 'border-night-700 bg-night-900 text-gray-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Sliders */}
      <div className="space-y-2.5 rounded-md border border-night-700 bg-night-950/60 p-2.5">
        <label className="block space-y-1">
          <span className="flex justify-between text-[10px] text-gray-300">
            <span>Cadencia (RPM)</span>
            <span className="font-mono text-amber-200">{settings.fireRateRpm}</span>
          </span>
          <input
            type="range"
            min={60}
            max={900}
            step={15}
            value={settings.fireRateRpm}
            onChange={(e) => onChange({ fireRateRpm: Number(e.target.value) })}
            className="w-full accent-amber-400"
          />
        </label>
        <div className="space-y-1">
          <label className="block space-y-1">
            <span className="flex justify-between text-[10px] text-gray-300">
              <span>Tamaño del Fogonazo</span>
              <span className="font-mono text-amber-200">{Math.round(settings.muzzleScale * 100)}%</span>
            </span>
            <input
              type="range"
              min={0.35}
              max={4.5}
              step={0.05}
              value={settings.muzzleScale}
              onChange={(e) => onChange({ muzzleScale: Number(e.target.value) })}
              className="w-full accent-amber-400"
            />
          </label>
          <div className="grid grid-cols-5 gap-1">
            {MUZZLE_SCALE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onChange({ muzzleScale: preset })}
                className={`rounded border py-0.5 text-[9px] font-semibold transition ${
                  Math.abs(settings.muzzleScale - preset) < 0.04
                    ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                    : 'border-night-700 bg-night-900 text-gray-400 hover:border-amber-400/50 hover:text-white'
                }`}
              >
                {Math.round(preset * 100)}%
              </button>
            ))}
          </div>
        </div>
        <label className="block space-y-1">
          <span className="flex justify-between text-[10px] text-gray-300">
            <span>Potencia / Brillo del Fogonazo</span>
            <span className="font-mono text-amber-200">{Math.round((settings.muzzlePower ?? 1.35) * 100)}%</span>
          </span>
          <input
            type="range"
            min={0.5}
            max={2.5}
            step={0.05}
            value={settings.muzzlePower ?? 1.35}
            onChange={(e) => onChange({ muzzlePower: Number(e.target.value) })}
            className="w-full accent-orange-500"
          />
        </label>
        <label className="block space-y-1">
          <span className="flex justify-between text-[10px] text-gray-300">
            <span>Resplandor Rostro / Reflejo Fuego</span>
            <span className="font-mono text-orange-200">{Math.round((settings.relightingIntensity ?? 1.25) * 100)}%</span>
          </span>
          <input
            type="range"
            min={0}
            max={2}
            step={0.05}
            value={settings.relightingIntensity ?? 1.25}
            onChange={(e) => onChange({ relightingIntensity: Number(e.target.value), relighting: Number(e.target.value) > 0 })}
            className="w-full accent-orange-400"
          />
        </label>
        <label className="block space-y-1">
          <span className="flex justify-between text-[10px] text-gray-300">
            <span>Sensibilidad Detección Cañón</span>
            <span className="font-mono text-cyan-200">{Math.round(settings.detectionSensitivity * 100)}%</span>
          </span>
          <input
            type="range"
            min={0.2}
            max={1}
            step={0.05}
            value={settings.detectionSensitivity}
            onChange={(e) => onChange({ detectionSensitivity: Number(e.target.value) })}
            className="w-full accent-cyan-400"
          />
        </label>
        <div className="border-t border-night-700/80 pt-2 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold text-amber-200/90">Ajuste Manual (o arrastra en el video)</span>
            {((settings.offsetX ?? 0) !== 0 || (settings.offsetY ?? 0) !== 0 || (settings.rotationOffsetDeg ?? 0) !== 0) && (
              <button
                type="button"
                onClick={() => onChange({ offsetX: 0, offsetY: 0, rotationOffsetDeg: 0 })}
                className="inline-flex items-center gap-1 rounded border border-night-600 bg-night-800 px-1.5 py-0.5 text-[9px] text-gray-200 hover:border-amber-400"
              >
                <RotateCcw className="h-2.5 w-2.5" />
                Centrar
              </button>
            )}
          </div>
          <label className="block space-y-0.5">
            <span className="flex justify-between text-[10px] text-gray-300">
              <span>Posición X</span>
              <span className="font-mono text-cyan-200">{Math.round((settings.offsetX ?? 0) * 100)}%</span>
            </span>
            <input
              type="range"
              min={-0.5}
              max={0.5}
              step={0.01}
              value={settings.offsetX ?? 0}
              onChange={(e) => onChange({ offsetX: Number(e.target.value) })}
              className="w-full accent-cyan-400"
            />
          </label>
          <label className="block space-y-0.5">
            <span className="flex justify-between text-[10px] text-gray-300">
              <span>Posición Y</span>
              <span className="font-mono text-cyan-200">{Math.round((settings.offsetY ?? 0) * 100)}%</span>
            </span>
            <input
              type="range"
              min={-0.5}
              max={0.5}
              step={0.01}
              value={settings.offsetY ?? 0}
              onChange={(e) => onChange({ offsetY: Number(e.target.value) })}
              className="w-full accent-cyan-400"
            />
          </label>
          <label className="block space-y-0.5">
            <span className="flex justify-between text-[10px] text-gray-300">
              <span>Rotación</span>
              <span className="font-mono text-amber-200">{Math.round(settings.rotationOffsetDeg ?? 0)}°</span>
            </span>
            <input
              type="range"
              min={-180}
              max={180}
              step={1}
              value={settings.rotationOffsetDeg ?? 0}
              onChange={(e) => onChange({ rotationOffsetDeg: Number(e.target.value) })}
              className="w-full accent-amber-400"
            />
          </label>
        </div>
      </div>

      {/* Dedicated multi-caliber shell casing tool */}
      <div className="space-y-2 rounded-md border border-yellow-400/40 bg-yellow-950/20 p-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-yellow-200">
            <Sparkles className="h-3 w-3 text-yellow-400" />
            Casquillos Reales (Todo Tipo)
          </span>
          <input
            type="checkbox"
            checked={Boolean(settings.shellCasings)}
            onChange={(e) => onChange({ shellCasings: e.target.checked })}
            aria-label="Activar casquillos reales"
            className="accent-yellow-400"
          />
        </div>
        <label className="block space-y-1">
          <span className="text-[10px] text-gray-300">Tipo / Calibre de Casquillo</span>
          <select
            value={settings.shellCasingType ?? 'auto'}
            onChange={(e) => onChange({ shellCasingType: e.target.value as ShellCasingType, shellCasings: true })}
            className="w-full rounded-md border border-night-600 bg-night-900 px-2 py-1.5 text-[11px] text-white outline-none focus:border-yellow-400"
          >
            {SHELL_TYPE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
        {onEjectCasingsNow && (
          <button
            type="button"
            disabled={!hasVideo}
            onClick={() => {
              if (!settings.enabled || !settings.shellCasings) {
                onChange({ enabled: true, shellCasings: true });
              }
              onEjectCasingsNow();
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-md border border-yellow-400/55 bg-yellow-500/20 px-2.5 py-1.5 text-[10px] font-bold text-yellow-100 transition hover:bg-yellow-500/30 disabled:opacity-40"
          >
            Expulsar Casquillos Ahora (Prueba)
          </button>
        )}
        <div className="space-y-1.5">
          <label className="block space-y-0.5">
            <span className="flex justify-between text-[10px] text-gray-300">
              <span>Tamaño del Casquillo</span>
              <span className="font-mono text-yellow-200">{Math.round((settings.shellCasingScale ?? 1.25) * 100)}%</span>
            </span>
            <input
              type="range"
              min={0.5}
              max={2.8}
              step={0.05}
              value={settings.shellCasingScale ?? 1.25}
              onChange={(e) => onChange({ shellCasingScale: Number(e.target.value), shellCasings: true })}
              className="w-full accent-yellow-400"
            />
          </label>
          <label className="block space-y-0.5">
            <span className="flex justify-between text-[10px] text-gray-300">
              <span>Fuerza de Expulsión</span>
              <span className="font-mono text-yellow-200">{Math.round((settings.shellEjectForce ?? 1) * 100)}%</span>
            </span>
            <input
              type="range"
              min={0.5}
              max={2}
              step={0.05}
              value={settings.shellEjectForce ?? 1}
              onChange={(e) => onChange({ shellEjectForce: Number(e.target.value) })}
              className="w-full accent-yellow-400"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <span className="text-[9px] text-gray-400">Lado de Expulsión</span>
              <div className="grid grid-cols-3 gap-0.5">
                {([
                  ['auto', 'Auto'],
                  ['left', 'Izq'],
                  ['right', 'Der'],
                ] as Array<[ShellEjectSide, string]>).map(([side, label]) => (
                  <button
                    key={side}
                    type="button"
                    onClick={() => onChange({ shellEjectSide: side })}
                    className={`rounded border py-1 text-[9px] font-semibold transition ${
                      (settings.shellEjectSide ?? 'auto') === side
                        ? 'border-yellow-400 bg-yellow-500/20 text-yellow-100'
                        : 'border-night-700 bg-night-900 text-gray-400 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1">
              <span className="text-[9px] text-gray-400">Casquillos / tiro</span>
              <div className="grid grid-cols-4 gap-0.5">
                {[1, 2, 3, 4].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => onChange({ shellCountPerShot: cnt })}
                    className={`rounded border py-1 text-[9px] font-semibold transition ${
                      (settings.shellCountPerShot ?? 1) === cnt
                        ? 'border-yellow-400 bg-yellow-500/20 text-yellow-100'
                        : 'border-night-700 bg-night-900 text-gray-400 hover:text-white'
                    }`}
                  >
                    {cnt}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <label className="flex cursor-pointer items-center justify-between rounded border border-night-700/80 bg-night-900/70 px-2 py-1 text-[10px] text-gray-200">
            <span>Rebote realista en el suelo</span>
            <input
              type="checkbox"
              checked={settings.shellBounce !== false}
              onChange={(e) => onChange({ shellBounce: e.target.checked })}
              className="accent-yellow-400"
            />
          </label>
        </div>
      </div>

      {/* Real FX toggles */}
      <div className="grid grid-cols-2 gap-1.5 text-[10px]">
        {([
          ['relighting', 'Luz en rostro/ropa'],
          ['smoke', 'Humo de cañón'],
          ['tracers', 'Trazadores y chispas'],
          ['soundEnabled', 'Sonido disparo'],
          ['recoilKick', 'Retroceso cámara'],
          ['showLockReticle', 'Mira (solo previa)'],
        ] as Array<[keyof AutoWeaponSettings, string]>).map(([key, label]) => (
          <label
            key={key}
            className="flex cursor-pointer items-center justify-between gap-1.5 rounded border border-night-700 bg-night-900/75 px-2 py-1.5 text-gray-200 hover:border-amber-400/40"
          >
            <span className="truncate">{key === 'soundEnabled' ? <span className="inline-flex items-center gap-1"><Volume2 className="h-3 w-3 text-emerald-300" />{label}</span> : label}</span>
            <input
              type="checkbox"
              checked={Boolean(settings[key])}
              onChange={(e) => onChange({ [key]: e.target.checked } as Partial<AutoWeaponSettings>)}
              className="accent-amber-400"
            />
          </label>
        ))}
      </div>
    </section>
  );
}
