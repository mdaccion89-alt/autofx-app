import { useMemo, useState } from 'react';
import {
  Clapperboard,
  Film,
  Gauge,
  Grid2x2,
  Layers,
  Move,
  Palette,
  RotateCcw,
  Scissors,
  Search,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Star,
  Volume2,
} from 'lucide-react';
import {
  DEFAULT_FILMORA_STATE,
  FILMORA_COLOR_LOOKS,
  FILMORA_FX_PRESETS,
  FILMORA_LUTS,
  FILMORA_MASK_TOOLS,
  FILMORA_SFX_PADS,
  FILMORA_SPEED_TOOLS,
  FILMORA_SPLIT_TOOLS,
  FILMORA_TOTAL_TOOL_COUNT,
  FILMORA_TRANSFORM_TOOLS,
  FILMORA_TRANSITIONS,
  playFilmoraSfx,
  type FilmoraCategoryId,
  type FilmoraCinemaState,
} from '../fx/filmoraCinemaSuite';

interface FilmoraProPanelProps {
  state: FilmoraCinemaState;
  playheadTime: number;
  hasVideo: boolean;
  onChange: (patch: Partial<FilmoraCinemaState>) => void;
  onReset: () => void;
}

const CATEGORIES: Array<{ id: FilmoraCategoryId; label: string; icon: typeof Film }> = [
  { id: 'luts', label: 'LUTs', icon: Palette },
  { id: 'fx', label: 'Efectos', icon: Sparkles },
  { id: 'transitions', label: 'Transic.', icon: Scissors },
  { id: 'color', label: 'Color Pro', icon: SlidersHorizontal },
  { id: 'masks', label: 'Máscaras', icon: Layers },
  { id: 'split', label: 'Split', icon: Grid2x2 },
  { id: 'speed', label: 'Veloc.', icon: Gauge },
  { id: 'transform', label: 'Encuadre', icon: Move },
  { id: 'sfx', label: 'SFX Cine', icon: Volume2 },
];

const FAVORITES_STORAGE_KEY = 'autofx-filmora-favs-v1';
const PAGE_SIZE = 42;

function loadFavs(): string[] {
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export default function FilmoraProPanel({ state, playheadTime, hasVideo, onChange, onReset }: FilmoraProPanelProps) {
  const [cat, setCat] = useState<FilmoraCategoryId>('luts');
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const [pageLimit, setPageLimit] = useState(PAGE_SIZE);
  const [onlyFavs, setOnlyFavs] = useState(false);
  const [favs, setFavs] = useState<string[]>(() => loadFavs());

  const favSet = useMemo(() => new Set(favs), [favs]);

  const toggleFav = (id: string) => {
    setFavs((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const switchCategory = (next: FilmoraCategoryId) => {
    setCat(next);
    setGroupFilter('all');
    setPageLimit(PAGE_SIZE);
  };

  const q = query.trim().toLowerCase();

  const availableGroups = useMemo(() => {
    if (cat === 'luts') return Array.from(new Set(FILMORA_LUTS.map((x) => x.group)));
    if (cat === 'fx') return Array.from(new Set(FILMORA_FX_PRESETS.map((x) => x.group)));
    if (cat === 'transitions') return Array.from(new Set(FILMORA_TRANSITIONS.map((x) => x.group)));
    if (cat === 'masks') return Array.from(new Set(FILMORA_MASK_TOOLS.map((x) => x.group)));
    if (cat === 'split') return Array.from(new Set(FILMORA_SPLIT_TOOLS.map((x) => x.group)));
    if (cat === 'speed') return Array.from(new Set(FILMORA_SPEED_TOOLS.map((x) => x.group)));
    if (cat === 'transform') return Array.from(new Set(FILMORA_TRANSFORM_TOOLS.map((x) => x.group)));
    return [];
  }, [cat]);

  const filteredLuts = useMemo(
    () =>
      FILMORA_LUTS.filter((item) => {
        if (onlyFavs && !favSet.has(item.id)) return false;
        if (groupFilter !== 'all' && item.group !== groupFilter) return false;
        if (!q) return true;
        return item.name.toLowerCase().includes(q) || item.group.toLowerCase().includes(q);
      }),
    [favSet, groupFilter, onlyFavs, q],
  );

  const filteredFx = useMemo(
    () =>
      FILMORA_FX_PRESETS.filter((item) => {
        if (onlyFavs && !favSet.has(item.id)) return false;
        if (groupFilter !== 'all' && item.group !== groupFilter) return false;
        if (!q) return true;
        return item.name.toLowerCase().includes(q) || item.group.toLowerCase().includes(q);
      }),
    [favSet, groupFilter, onlyFavs, q],
  );

  const filteredTransitions = useMemo(
    () =>
      FILMORA_TRANSITIONS.filter((item) => {
        if (onlyFavs && !favSet.has(item.id)) return false;
        if (groupFilter !== 'all' && item.group !== groupFilter) return false;
        if (!q) return true;
        return item.name.toLowerCase().includes(q) || item.group.toLowerCase().includes(q);
      }),
    [favSet, groupFilter, onlyFavs, q],
  );

  const filteredToolList = useMemo(() => {
    const source =
      cat === 'masks'
        ? FILMORA_MASK_TOOLS
        : cat === 'split'
          ? FILMORA_SPLIT_TOOLS
          : cat === 'speed'
            ? FILMORA_SPEED_TOOLS
            : FILMORA_TRANSFORM_TOOLS;
    return source.filter((item) => {
      if (onlyFavs && !favSet.has(item.id)) return false;
      if (groupFilter !== 'all' && item.group !== groupFilter) return false;
      if (!q) return true;
      return item.name.toLowerCase().includes(q) || item.group.toLowerCase().includes(q) || item.hint.toLowerCase().includes(q);
    });
  }, [cat, favSet, groupFilter, onlyFavs, q]);

  const randomizeCinemaLook = () => {
    const lut = FILMORA_LUTS[1 + Math.floor(Math.random() * (FILMORA_LUTS.length - 1))];
    const fx = FILMORA_FX_PRESETS[1 + Math.floor(Math.random() * (FILMORA_FX_PRESETS.length - 1))];
    onChange({
      lutId: lut?.id ?? 'none',
      lutIntensity: 0.78,
      fxId: fx?.id ?? 'none',
      fxIntensity: 0.6,
      vignette: 0.28,
      grain: 0.14,
    });
  };

  const renderSlider = (label: string, key: keyof FilmoraCinemaState, min: number, max: number, step = 0.01) => {
    const value = Number(state[key]);
    return (
      <label className="block space-y-1">
        <span className="flex items-center justify-between text-[10px] text-gray-300">
          <span>{label}</span>
          <span className="font-mono tabular-nums text-cyan-200">{Math.round(value * 100)}%</span>
        </span>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange({ [key]: Number(e.target.value) } as Partial<FilmoraCinemaState>)}
          className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-night-700 accent-cyan-400"
        />
      </label>
    );
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-night-900/80 text-gray-100">
      {/* Header badge */}
      <div className="flex flex-shrink-0 items-center justify-between gap-2 border-b border-night-700 px-3 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <Clapperboard className="h-4 w-4 flex-shrink-0 text-cyan-300" />
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-white">Suite Filmora & Cine Pro</p>
            <p className="truncate text-[10px] text-cyan-300/80">
              {FILMORA_TOTAL_TOOL_COUNT}+ herramientas en vivo · 0 lag GPU
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={randomizeCinemaLook}
            disabled={!hasVideo}
            title="Look de cine aleatorio"
            className="flex h-7 w-7 items-center justify-center rounded border border-violet-500/40 bg-violet-500/15 text-violet-200 transition hover:bg-violet-500/30 disabled:opacity-40"
          >
            <Shuffle className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onReset}
            title="Restablecer todo"
            className="flex h-7 w-7 items-center justify-center rounded border border-night-600 bg-night-800 text-gray-300 transition hover:border-red-400/50 hover:text-red-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Category strip */}
      <div className="flex flex-shrink-0 gap-1 overflow-x-auto border-b border-night-700 px-2 py-2">
        {CATEGORIES.map((c) => {
          const Icon = c.icon;
          const active = cat === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => switchCategory(c.id)}
              className={`flex flex-shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-semibold transition ${
                active
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                  : 'border-night-700 bg-night-850 text-gray-400 hover:border-night-500 hover:text-gray-100'
              }`}
            >
              <Icon className="h-3 w-3" />
              <span>{c.label}</span>
            </button>
          );
        })}
      </div>

      {/* Search + favorites bar */}
      {cat !== 'color' && cat !== 'sfx' && (
        <div className="flex flex-shrink-0 flex-col gap-1.5 border-b border-night-700 px-2.5 py-2">
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPageLimit(PAGE_SIZE);
                }}
                placeholder="Buscar LUT, efecto, transición..."
                className="w-full rounded border border-night-600 bg-night-950 py-1 pl-7 pr-2 text-[11px] text-white placeholder-gray-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setOnlyFavs((v) => !v)}
              title="Solo favoritos"
              className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded border transition ${
                onlyFavs
                  ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                  : 'border-night-600 bg-night-850 text-gray-400 hover:text-amber-200'
              }`}
            >
              <Star className={`h-3.5 w-3.5 ${onlyFavs ? 'fill-amber-300' : ''}`} />
            </button>
          </div>
          {availableGroups.length > 0 && (
            <div className="flex gap-1 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => {
                  setGroupFilter('all');
                  setPageLimit(PAGE_SIZE);
                }}
                className={`flex-shrink-0 rounded px-1.5 py-0.5 text-[9px] font-semibold ${
                  groupFilter === 'all' ? 'bg-cyan-500/25 text-cyan-100' : 'bg-night-800 text-gray-400 hover:text-white'
                }`}
              >
                Todos
              </button>
              {availableGroups.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => {
                    setGroupFilter(g);
                    setPageLimit(PAGE_SIZE);
                  }}
                  className={`flex-shrink-0 rounded px-1.5 py-0.5 text-[9px] font-semibold ${
                    groupFilter === g ? 'bg-cyan-500/25 text-cyan-100' : 'bg-night-800 text-gray-400 hover:text-white'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main scrollable content */}
      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-2.5">
        {cat === 'luts' && (
          <>
            {renderSlider('Intensidad LUT', 'lutIntensity', 0, 1, 0.02)}
            <div className="grid grid-cols-2 gap-1.5">
              {filteredLuts.slice(0, pageLimit).map((item) => {
                const active = state.lutId === item.id;
                const isFav = favSet.has(item.id);
                return (
                  <div
                    key={item.id}
                    className={`group relative rounded-md border p-2 transition ${
                      active
                        ? 'border-cyan-400 bg-cyan-500/15'
                        : 'border-night-700 bg-night-850 hover:border-night-500'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onChange({ lutId: item.id })}
                      className="w-full pr-4 text-left"
                    >
                      <span
                        className="mb-1 block h-2.5 w-full rounded-sm"
                        style={{ background: `linear-gradient(90deg, #0f172a, ${item.accent})` }}
                      />
                      <span className="block truncate text-[10px] font-semibold text-gray-100">{item.name}</span>
                      <span className="block truncate text-[9px] text-gray-500">{item.group}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleFav(item.id)}
                      className="absolute right-1.5 top-1.5 text-gray-500 hover:text-amber-300"
                      aria-label="Favorito"
                    >
                      <Star className={`h-3 w-3 ${isFav ? 'fill-amber-300 text-amber-300' : ''}`} />
                    </button>
                  </div>
                );
              })}
            </div>
            {filteredLuts.length > pageLimit && (
              <button
                type="button"
                onClick={() => setPageLimit((n) => n + PAGE_SIZE)}
                className="w-full rounded-md border border-night-600 bg-night-800 py-1.5 text-[10px] font-semibold text-cyan-200 hover:border-cyan-400/50"
              >
                Mostrar más ({filteredLuts.length - pageLimit} restantes)
              </button>
            )}
          </>
        )}

        {cat === 'fx' && (
          <>
            <div className="grid grid-cols-2 gap-2">
              {renderSlider('Intensidad FX', 'fxIntensity', 0, 1, 0.02)}
              {renderSlider('Velocidad FX', 'fxSpeed', 0.2, 3, 0.05)}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {filteredFx.slice(0, pageLimit).map((item) => {
                const active = state.fxId === item.id;
                const isFav = favSet.has(item.id);
                return (
                  <div
                    key={item.id}
                    className={`relative rounded-md border p-2 transition ${
                      active
                        ? 'border-fuchsia-400 bg-fuchsia-500/15'
                        : 'border-night-700 bg-night-850 hover:border-night-500'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onChange({ fxId: item.id })}
                      className="w-full pr-4 text-left"
                    >
                      <span
                        className="mb-1 inline-block h-2 w-2 rounded-full"
                        style={{ backgroundColor: item.accent }}
                      />
                      <span className="block truncate text-[10px] font-semibold text-gray-100">{item.name}</span>
                      <span className="block truncate text-[9px] text-gray-500">{item.group}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleFav(item.id)}
                      className="absolute right-1.5 top-1.5 text-gray-500 hover:text-amber-300"
                      aria-label="Favorito"
                    >
                      <Star className={`h-3 w-3 ${isFav ? 'fill-amber-300 text-amber-300' : ''}`} />
                    </button>
                  </div>
                );
              })}
            </div>
            {filteredFx.length > pageLimit && (
              <button
                type="button"
                onClick={() => setPageLimit((n) => n + PAGE_SIZE)}
                className="w-full rounded-md border border-night-600 bg-night-800 py-1.5 text-[10px] font-semibold text-fuchsia-200 hover:border-fuchsia-400/50"
              >
                Mostrar más ({filteredFx.length - pageLimit} restantes)
              </button>
            )}
          </>
        )}

        {cat === 'transitions' && (
          <>
            <p className="rounded border border-cyan-500/25 bg-cyan-500/10 px-2.5 py-1.5 text-[10px] text-cyan-100">
              Pulsa cualquier transición para dispararla en vivo en el segundo actual ({playheadTime.toFixed(2)}s).
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {filteredTransitions.slice(0, pageLimit).map((item) => {
                const isFav = favSet.has(item.id);
                return (
                  <div
                    key={item.id}
                    className="relative rounded-md border border-night-700 bg-night-850 p-2 transition hover:border-cyan-400/70 hover:bg-cyan-500/10"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          transitionType: item.type,
                          transitionStartTime: Math.max(0, playheadTime),
                          transitionDuration: item.duration,
                          transitionColor: item.color,
                        })
                      }
                      className="w-full pr-4 text-left"
                    >
                      <span className="block truncate text-[10px] font-semibold text-gray-100">{item.name}</span>
                      <span className="block truncate text-[9px] text-gray-500">{item.group}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleFav(item.id)}
                      className="absolute right-1.5 top-1.5 text-gray-500 hover:text-amber-300"
                      aria-label="Favorito"
                    >
                      <Star className={`h-3 w-3 ${isFav ? 'fill-amber-300 text-amber-300' : ''}`} />
                    </button>
                  </div>
                );
              })}
            </div>
            {filteredTransitions.length > pageLimit && (
              <button
                type="button"
                onClick={() => setPageLimit((n) => n + PAGE_SIZE)}
                className="w-full rounded-md border border-night-600 bg-night-800 py-1.5 text-[10px] font-semibold text-cyan-200 hover:border-cyan-400/50"
              >
                Mostrar más ({filteredTransitions.length - pageLimit} restantes)
              </button>
            )}
          </>
        )}

        {cat === 'color' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-1.5">
              {FILMORA_COLOR_LOOKS.map((look) => (
                <button
                  key={look.id}
                  type="button"
                  onClick={() => onChange(look.patch)}
                  className="rounded-md border border-night-700 bg-night-850 px-2.5 py-1.5 text-left text-[10px] font-semibold text-gray-100 transition hover:border-cyan-400/60"
                >
                  <span
                    className="mr-1.5 inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: look.accent }}
                  />
                  {look.name}
                </button>
              ))}
            </div>
            <div className="space-y-2.5 rounded-lg border border-night-700 bg-night-850/70 p-2.5">
              {renderSlider('Exposición', 'exposure', -1, 1)}
              {renderSlider('Contraste', 'contrast', -1, 1)}
              {renderSlider('Saturación', 'saturation', -1, 1)}
              {renderSlider('Temperatura (Frío / Cálido)', 'temperature', -1, 1)}
              {renderSlider('Matiz (Verde / Magenta)', 'tint', -1, 1)}
              {renderSlider('Fade / Negros Levantados', 'fade', 0, 1)}
              {renderSlider('Viñeta Óptica', 'vignette', 0, 1)}
              {renderSlider('Grano Película 35mm', 'grain', 0, 1)}
              {renderSlider('Halation Cine', 'halation', 0, 1)}
              {renderSlider('Bloom / Resplandor', 'bloom', 0, 1)}
              {renderSlider('RGB Split / Aberración', 'rgbSplit', 0, 1)}
            </div>
            <button
              type="button"
              onClick={() =>
                onChange({
                  exposure: DEFAULT_FILMORA_STATE.exposure,
                  contrast: DEFAULT_FILMORA_STATE.contrast,
                  saturation: DEFAULT_FILMORA_STATE.saturation,
                  temperature: DEFAULT_FILMORA_STATE.temperature,
                  tint: DEFAULT_FILMORA_STATE.tint,
                  fade: DEFAULT_FILMORA_STATE.fade,
                  vignette: DEFAULT_FILMORA_STATE.vignette,
                  grain: DEFAULT_FILMORA_STATE.grain,
                  halation: DEFAULT_FILMORA_STATE.halation,
                  rgbSplit: DEFAULT_FILMORA_STATE.rgbSplit,
                  bloom: DEFAULT_FILMORA_STATE.bloom,
                })
              }
              className="w-full rounded border border-night-600 bg-night-800 py-1.5 text-[10px] font-semibold text-gray-300 hover:border-cyan-400/50 hover:text-white"
            >
              Restablecer controles de color
            </button>
          </div>
        )}

        {(cat === 'masks' || cat === 'split' || cat === 'speed' || cat === 'transform') && (
          <>
            {cat === 'masks' && (
              <div className="space-y-2 rounded-lg border border-night-700 bg-night-850/70 p-2.5">
                {renderSlider('Tamaño de Máscara', 'maskSize', 0.15, 1)}
                {renderSlider('Difuminado (Pluma)', 'maskFeather', 0, 1)}
                <button
                  type="button"
                  onClick={() => onChange({ maskInvert: !state.maskInvert })}
                  className={`w-full rounded border px-2 py-1 text-[10px] font-semibold ${
                    state.maskInvert
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                      : 'border-night-600 bg-night-800 text-gray-300'
                  }`}
                >
                  {state.maskInvert ? 'Máscara Invertida: SÍ' : 'Invertir Máscara'}
                </button>
              </div>
            )}
            {cat === 'transform' && (
              <div className="space-y-2 rounded-lg border border-night-700 bg-night-850/70 p-2.5">
                <label className="block space-y-1">
                  <span className="flex justify-between text-[10px] text-gray-300">
                    <span>Rotación Fina</span>
                    <span className="font-mono text-cyan-200">{Math.round(state.rotation)}°</span>
                  </span>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    step={1}
                    value={state.rotation}
                    onChange={(e) => onChange({ rotation: Number(e.target.value) })}
                    className="h-1.5 w-full cursor-pointer accent-cyan-400"
                  />
                </label>
                {renderSlider('Zoom / Recorte', 'cropZoom', 1, 2.5, 0.02)}
                {renderSlider('Paneo Horizontal', 'panX', -0.45, 0.45)}
                {renderSlider('Paneo Vertical', 'panY', -0.45, 0.45)}
              </div>
            )}
            <div className="grid grid-cols-2 gap-1.5">
              {filteredToolList.slice(0, pageLimit).map((item) => {
                const isFav = favSet.has(item.id);
                return (
                  <div
                    key={item.id}
                    className="relative rounded-md border border-night-700 bg-night-850 p-2 transition hover:border-cyan-400/70 hover:bg-cyan-500/10"
                  >
                    <button
                      type="button"
                      onClick={() => onChange(item.applyPatch)}
                      className="w-full pr-4 text-left"
                    >
                      <span
                        className="mb-1 inline-block h-1.5 w-6 rounded-full"
                        style={{ backgroundColor: item.accent }}
                      />
                      <span className="block truncate text-[10px] font-semibold text-gray-100">{item.name}</span>
                      <span className="block truncate text-[9px] text-gray-500">{item.hint}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleFav(item.id)}
                      className="absolute right-1.5 top-1.5 text-gray-500 hover:text-amber-300"
                      aria-label="Favorito"
                    >
                      <Star className={`h-3 w-3 ${isFav ? 'fill-amber-300 text-amber-300' : ''}`} />
                    </button>
                  </div>
                );
              })}
            </div>
            {filteredToolList.length > pageLimit && (
              <button
                type="button"
                onClick={() => setPageLimit((n) => n + PAGE_SIZE)}
                className="w-full rounded-md border border-night-600 bg-night-800 py-1.5 text-[10px] font-semibold text-cyan-200 hover:border-cyan-400/50"
              >
                Mostrar más ({filteredToolList.length - pageLimit} restantes)
              </button>
            )}
          </>
        )}

        {cat === 'sfx' && (
          <div className="space-y-2.5">
            <p className="rounded border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1.5 text-[10px] text-emerald-100">
              Banco de sonido cinematográfico en tiempo real (síntesis instantánea sin descargas ni lag).
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {FILMORA_SFX_PADS.map((pad) => (
                <button
                  key={pad.id}
                  type="button"
                  onClick={() => playFilmoraSfx(pad.id)}
                  className="rounded-md border border-night-700 bg-night-850 p-2.5 text-left transition hover:border-emerald-400/70 hover:bg-emerald-500/10 active:scale-95"
                >
                  <span
                    className="mb-1 inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: pad.accent }}
                  />
                  <span className="block text-[11px] font-bold text-white">{pad.label}</span>
                  <span className="block text-[9px] text-gray-400">{pad.desc}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
