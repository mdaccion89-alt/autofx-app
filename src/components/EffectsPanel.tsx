import { useState } from 'react';
import { Sparkles, Film, Wand2, Swords } from 'lucide-react';
import { FILTERS, OVERLAYS, type FilterId, type OverlayId } from '../fx/definitions';
import { VFX_EFFECTS, type VfxId, vfxColor } from '../fx/vfx';

interface EffectsPanelProps {
  activeFilter: FilterId;
  activeOverlay: OverlayId;
  activeVfx: VfxId | null;
  onFilterChange: (id: FilterId) => void;
  onOverlayChange: (id: OverlayId) => void;
  onVfxChange: (id: VfxId | null) => void;
}

type TabId = 'auto' | 'vfx';

export default function EffectsPanel({
  activeFilter,
  activeOverlay,
  activeVfx,
  onFilterChange,
  onOverlayChange,
  onVfxChange,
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
      <div className="flex gap-1 border-b border-night-700 px-3 py-2">
        <button
          onClick={() => setTab('auto')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition ${
            tab === 'auto'
              ? 'bg-neon-purple/20 text-white'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" /> Filtros y animados
        </button>
        <button
          onClick={() => setTab('vfx')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition ${
            tab === 'vfx'
              ? 'bg-neon-blue/20 text-white'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Swords className="h-3.5 w-3.5" /> VFX Cine y Acción
        </button>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto p-4">
        {tab === 'auto' && (
          <>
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

        {tab === 'vfx' && (
          <section>
            <p className="mb-3 rounded-md border border-neon-blue/30 bg-neon-blue/10 px-3 py-2 text-[11px] leading-relaxed text-blue-200">
              {activeVfx === 'telekinesis'
                ? 'Haz clic sobre el objeto y luego sobre su destino. La barra espaciadora usa el centro del video en cada paso.'
                : activeVfx === 'blood'
                  ? 'Haz clic sobre el video (o pulsa la barra espaciadora para el centro) donde quieres que aparezca la salpicadura.'
                  : 'Elige un efecto y haz clic sobre el video (o pulsa la barra espaciadora para el centro) en el segundo exacto donde quieres que ocurra.'}
            </p>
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
                        style={{ backgroundColor: vfxColor(v.id) }}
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
