import { useState } from 'react';
import { Sparkles, Film, Wand2, Swords, Pipette, ImagePlus } from 'lucide-react';
import { FILTERS, OVERLAYS, type FilterId, type OverlayId } from '../fx/definitions';
import { isFaceVfx, isMotionTrackableVfx, VFX_EFFECTS, WEAPONS, type VfxId, vfxColor } from '../fx/vfx';
import type { WeaponId } from '../fx/sound';

interface EffectsPanelProps {
  hasVideo: boolean;
  autoEditBusy: boolean;
  autoEditMessage: string;
  faceTrackingStatus: 'idle' | 'loading' | 'ready' | 'error';
  activeFilter: FilterId;
  activeOverlay: OverlayId;
  activeVfx: VfxId | null;
  activeWeapon: WeaponId;
  motionTrackEnabled: boolean;
  chromaEnabled: boolean;
  chromaKeyColor: string;
  chromaPreset: 'green' | 'blue' | 'custom';
  chromaSimilarity: number;
  chromaEdgeSmoothness: number;
  chromaEyedropperActive: boolean;
  chromaBackgroundName: string;
  onFilterChange: (id: FilterId) => void;
  onOverlayChange: (id: OverlayId) => void;
  onVfxChange: (id: VfxId | null) => void;
  onWeaponChange: (id: WeaponId) => void;
  onMotionTrackChange: (enabled: boolean) => void;
  onChromaEnabledChange: (enabled: boolean) => void;
  onChromaPresetChange: (preset: 'green' | 'blue' | 'custom') => void;
  onChromaSimilarityChange: (value: number) => void;
  onChromaEdgeSmoothnessChange: (value: number) => void;
  onChromaEyedropperClick: () => void;
  onChromaBackgroundSelect: (file: File) => void;
  onChromaBackgroundClear: () => void;
  onAutoEdit: () => void;
}

type TabId = 'auto' | 'vfx' | 'chroma';

export default function EffectsPanel({
  hasVideo,
  autoEditBusy,
  autoEditMessage,
  faceTrackingStatus,
  activeFilter,
  activeOverlay,
  activeVfx,
  activeWeapon,
  motionTrackEnabled,
  chromaEnabled,
  chromaKeyColor,
  chromaPreset,
  chromaSimilarity,
  chromaEdgeSmoothness,
  chromaEyedropperActive,
  chromaBackgroundName,
  onFilterChange,
  onOverlayChange,
  onVfxChange,
  onWeaponChange,
  onMotionTrackChange,
  onChromaEnabledChange,
  onChromaPresetChange,
  onChromaSimilarityChange,
  onChromaEdgeSmoothnessChange,
  onChromaEyedropperClick,
  onChromaBackgroundSelect,
  onChromaBackgroundClear,
  onAutoEdit,
}: EffectsPanelProps) {
  const [tab, setTab] = useState<TabId>('auto');

  return (
    <aside className="flex max-h-52 w-full flex-shrink-0 flex-col border-b border-night-700 bg-night-900/70 md:max-h-none md:h-full md:w-72 md:border-b-0 md:border-r">
      <div className="flex items-center gap-2 border-b border-night-700 px-4 py-3">
        <Wand2 className="h-4 w-4 text-neon-violet" />
        <h2 className="font-display text-sm font-semibold uppercase tracking-widest text-gray-300">
          Efectos Automáticos
        </h2>
      </div>

      {/* Pestañas */}
      <div className="flex gap-1 border-b border-night-700 px-2 py-2">
        <button
          onClick={() => setTab('auto')}
          className={`flex flex-1 items-center justify-center gap-1 rounded-md px-1 py-1.5 text-[11px] font-medium transition ${
            tab === 'auto'
              ? 'bg-neon-purple/20 text-white'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" /> Filtros
        </button>
        <button
          onClick={() => setTab('vfx')}
          className={`flex flex-1 items-center justify-center gap-1 rounded-md px-1 py-1.5 text-[11px] font-medium transition ${
            tab === 'vfx'
              ? 'bg-neon-blue/20 text-white'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Swords className="h-3.5 w-3.5" /> VFX
        </button>
        <button
          onClick={() => setTab('chroma')}
          className={`flex flex-1 items-center justify-center gap-1 rounded-md px-1 py-1.5 text-[11px] font-medium transition ${
            tab === 'chroma'
              ? 'bg-neon-cyan/20 text-white'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Pipette className="h-3.5 w-3.5" /> Chroma
        </button>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto p-4">
        {tab === 'auto' && (
          <>
            <section className="rounded-lg border border-neon-violet/40 bg-gradient-to-br from-neon-purple/15 to-neon-blue/10 p-3">
              <button
                type="button"
                onClick={onAutoEdit}
                disabled={!hasVideo || autoEditBusy}
                className="flex w-full items-center justify-center gap-2 rounded-md bg-gradient-to-r from-neon-purple to-neon-blue px-3 py-2.5 text-sm font-semibold text-white shadow-neon-sm transition enabled:hover:shadow-neon disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Wand2 className={`h-4 w-4 ${autoEditBusy ? 'animate-pulse' : ''}`} />
                {autoEditBusy ? 'Analizando video…' : 'Editor Automático'}
              </button>
              <p className="mt-2 text-[11px] leading-relaxed text-gray-400">
                Detecta picos de acción, disparos y rostros para sincronizar efectos automáticamente.
              </p>
              {autoEditMessage && <p role="status" className="mt-2 text-[11px] text-cyan-200">{autoEditMessage}</p>}
            </section>
            <section>
              <h3 className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-neon-cyan">
                <Film className="h-3.5 w-3.5" /> Filtros rápidos
              </h3>
              <div className="space-y-1.5">
                {FILTERS.map((f) => {
                  const active = f.id === activeFilter;
                  return (
                    <button
                      key={f.id}
                      onClick={() => onFilterChange(f.id)}
                      className={`w-full rounded-lg border px-3 py-2.5 text-left transition ${
                        active
                          ? 'border-neon-purple bg-neon-purple/15 text-white shadow-neon-sm'
                          : 'border-night-600 bg-night-800/60 text-gray-300 hover:border-neon-blue/50 hover:text-white'
                      }`}
                    >
                      <span className="block text-sm font-medium">{f.label}</span>
                      <span className="block text-[11px] text-gray-500">{f.hint}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section>
              <h3 className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-neon-pink">
                <Sparkles className="h-3.5 w-3.5" /> Efectos animados
              </h3>
              <div className="space-y-1.5">
                {OVERLAYS.map((o) => {
                  const active = o.id === activeOverlay;
                  return (
                    <button
                      key={o.id}
                      onClick={() => onOverlayChange(o.id)}
                      className={`w-full rounded-lg border px-3 py-2.5 text-left transition ${
                        active
                          ? 'border-neon-blue bg-neon-blue/15 text-white shadow-neon-blue'
                          : 'border-night-600 bg-night-800/60 text-gray-300 hover:border-neon-violet/50 hover:text-white'
                      }`}
                    >
                      <span className="block text-sm font-medium">{o.label}</span>
                      <span className="block text-[11px] text-gray-500">{o.hint}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {tab === 'chroma' && (
          <section className="space-y-4">
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-night-600 bg-night-800/70 px-3 py-3">
              <span>
                <span className="block text-sm font-medium text-white">Activar Chroma Key</span>
                <span className="block text-[11px] text-gray-500">Elimina el color seleccionado en tiempo real</span>
              </span>
              <input
                type="checkbox"
                checked={chromaEnabled}
                onChange={(event) => onChromaEnabledChange(event.target.checked)}
                className="h-4 w-4 accent-cyan-400"
              />
            </label>

            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-widest text-gray-400" htmlFor="chroma-preset">
                Color clave
              </label>
              <div className="flex gap-2">
                <select
                  id="chroma-preset"
                  value={chromaPreset}
                  onChange={(event) => onChromaPresetChange(event.target.value as 'green' | 'blue' | 'custom')}
                  className="min-w-0 flex-1 rounded-md border border-night-600 bg-night-800 px-3 py-2 text-sm text-white outline-none focus:border-neon-cyan"
                >
                  <option value="green">Green Screen</option>
                  <option value="blue">Blue Screen</option>
                  <option value="custom">Personalizado</option>
                </select>
                <span
                  aria-label={`Color seleccionado ${chromaKeyColor}`}
                  className="h-9 w-9 flex-shrink-0 rounded-md border border-white/20"
                  style={{ backgroundColor: chromaKeyColor }}
                />
              </div>
              <button
                type="button"
                onClick={onChromaEyedropperClick}
                aria-pressed={chromaEyedropperActive}
                className={`mt-2 flex w-full items-center justify-center gap-2 rounded-md border px-3 py-2 text-xs font-medium transition ${
                  chromaEyedropperActive
                    ? 'border-neon-cyan bg-neon-cyan/20 text-white'
                    : 'border-night-600 bg-night-800/60 text-gray-300 hover:border-neon-cyan/50 hover:text-white'
                }`}
              >
                <Pipette className="h-3.5 w-3.5" />
                {chromaEyedropperActive ? 'Haz clic en el video para muestrear' : 'Cuentagotas: muestrear del video'}
              </button>
            </div>

            <label className="block">
              <span className="mb-1 flex items-center justify-between text-xs text-gray-300">
                <span>Similitud / Tolerancia</span>
                <span className="tabular-nums text-gray-500">{chromaSimilarity}</span>
              </span>
              <input
                type="range"
                min="0"
                max="100"
                value={chromaSimilarity}
                onChange={(event) => onChromaSimilarityChange(Number(event.target.value))}
                className="w-full accent-cyan-400"
              />
            </label>

            <label className="block">
              <span className="mb-1 flex items-center justify-between text-xs text-gray-300">
                <span>Suavidad del borde</span>
                <span className="tabular-nums text-gray-500">{chromaEdgeSmoothness}</span>
              </span>
              <input
                type="range"
                min="0"
                max="100"
                value={chromaEdgeSmoothness}
                onChange={(event) => onChromaEdgeSmoothnessChange(Number(event.target.value))}
                className="w-full accent-cyan-400"
              />
            </label>

            <div>
              <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-widest text-gray-400">
                Fondo personalizado
              </span>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-night-600 bg-night-800/60 px-3 py-2 text-xs font-medium text-gray-300 hover:border-neon-cyan/50 hover:text-white">
                <ImagePlus className="h-3.5 w-3.5" />
                {chromaBackgroundName || 'Subir imagen o video'}
                <input
                  type="file"
                  accept="image/*,video/*"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) onChromaBackgroundSelect(file);
                    event.target.value = '';
                  }}
                />
              </label>
              {chromaBackgroundName && (
                <button
                  type="button"
                  onClick={onChromaBackgroundClear}
                  className="mt-1.5 w-full rounded-md px-3 py-1.5 text-[11px] text-gray-500 hover:text-white"
                >
                  Quitar fondo
                </button>
              )}
            </div>
          </section>
        )}

        {tab === 'vfx' && (
          <section>
            <p className="mb-3 rounded-md border border-neon-blue/30 bg-neon-blue/10 px-3 py-2 text-[11px] leading-relaxed text-blue-200">
              {activeVfx === 'telekinesis'
                ? 'Haz clic sobre el objeto y luego sobre su destino. La barra espaciadora usa el centro del video en cada paso.'
                : activeVfx === 'blood'
                  ? 'Haz clic sobre el video (o pulsa la barra espaciadora para el centro) donde quieres que aparezca la salpicadura.'
                  : activeVfx === 'bulletHole'
                    ? 'Haz clic en la pared o el fondo para dejar un agujero fijo con grietas durante el resto del video.'
                    : activeVfx === 'muzzle'
                      ? 'Elige un arma y haz clic en el punto exacto donde debe aparecer el fogonazo.'
                      : isFaceVfx(activeVfx)
                        ? 'Haz clic sobre una cara. El efecto seguirá los puntos faciales en cada fotograma y durante la exportación.'
                  : 'Elige un efecto y haz clic sobre el video (o pulsa la barra espaciadora para el centro) en el segundo exacto donde quieres que ocurra.'}
            </p>
            {isFaceVfx(activeVfx) && faceTrackingStatus !== 'idle' && (
              <p className={`mb-3 rounded-md px-3 py-2 text-[11px] ${faceTrackingStatus === 'error' ? 'bg-red-950/50 text-red-300' : 'bg-night-800 text-gray-400'}`}>
                {faceTrackingStatus === 'loading' ? 'Cargando seguimiento facial…' : faceTrackingStatus === 'ready' ? 'Seguimiento facial listo.' : 'No se pudo cargar el modelo facial.'}
              </p>
            )}
            {activeVfx === 'muzzle' && (
              <label className="mb-3 block text-[11px] font-semibold uppercase tracking-widest text-gray-400">
                <span className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: WEAPONS.find((weapon) => weapon.id === activeWeapon)?.color }}
                  />
                  Arma
                </span>
                <select
                  value={activeWeapon}
                  onChange={(event) => onWeaponChange(event.target.value as WeaponId)}
                  className="mt-1.5 w-full rounded-md border border-night-600 bg-night-800 px-3 py-2 text-sm font-medium normal-case tracking-normal text-white outline-none focus:border-neon-blue"
                >
                  {WEAPONS.map((weapon) => (
                    <option key={weapon.id} value={weapon.id}>
                      {weapon.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {isMotionTrackableVfx(activeVfx) && (
              <label className="mb-3 flex cursor-pointer items-start gap-2.5 rounded-md border border-night-600 bg-night-800/70 px-3 py-2.5 text-xs text-gray-200">
                <input
                  type="checkbox"
                  checked={motionTrackEnabled}
                  onChange={(event) => onMotionTrackChange(event.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 accent-cyan-400"
                />
                <span>
                  <span className="block font-medium">Seguimiento de Movimiento (Motion Track)</span>
                  <span className="mt-0.5 block text-[11px] text-gray-500">
                    Bloquea el efecto al objeto durante reproducción y exportación. Arrastra el punto para ajustarlo.
                  </span>
                </span>
              </label>
            )}
            <div className="space-y-1.5">
              {VFX_EFFECTS.map((v) => {
                const active = v.id === activeVfx;
                return (
                  <button
                    key={v.id}
                    onClick={() => onVfxChange(active ? null : v.id)}
                    className={`w-full rounded-lg border px-3 py-2.5 text-left transition ${
                      active
                        ? 'border-neon-blue bg-neon-blue/15 text-white shadow-neon-blue'
                        : 'border-night-600 bg-night-800/60 text-gray-300 hover:border-neon-cyan/50 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2 text-sm font-medium">
                      <span
                        className="h-2 w-2 flex-shrink-0 rounded-full"
                        style={{
                          backgroundColor: v.id === 'muzzle'
                            ? WEAPONS.find((weapon) => weapon.id === activeWeapon)?.color
                            : vfxColor(v.id),
                        }}
                      />
                      {v.label}
                    </span>
                    <span className="block text-[11px] text-gray-500">{v.hint}</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </aside>
  );
}
