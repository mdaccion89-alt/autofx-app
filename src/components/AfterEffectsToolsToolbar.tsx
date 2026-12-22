import { useState, type FocusEvent, type MouseEvent } from 'react';

export type AfterEffectsToolId =
  | 'selection' | 'hand' | 'zoom' | 'rotation'
  | 'orbitCamera' | 'trackXYCamera' | 'trackZCamera'
  | 'panBehind'
  | 'rectangleMask' | 'roundedRectangleMask' | 'ellipseMask' | 'polygonMask' | 'starMask'
  | 'rectangle' | 'roundedRectangle' | 'ellipse' | 'polygon' | 'star'
  | 'pen' | 'addVertex' | 'deleteVertex' | 'convertVertex'
  | 'horizontalType' | 'verticalType'
  | 'brush' | 'cloneStamp' | 'eraser'
  | 'rotoBrush' | 'refineEdge'
  | 'puppetPositionPin' | 'puppetStarch' | 'puppetOverlap' | 'puppetBendPin';

export interface AfterEffectsToolDefinition {
  id: AfterEffectsToolId;
  name: string;
  shortcut: string;
  description: string;
  glyph: string;
}
export interface AfterEffectsToolCategory {
  name: string;
  tools: AfterEffectsToolDefinition[];
}

export const AFTER_EFFECTS_TOOL_CATEGORIES: AfterEffectsToolCategory[] = [
  {
    name: '1. Selección y Vista',
    tools: [
      { id: 'selection', name: 'Selection Tool', shortcut: 'V', description: 'Selecciona capas y efectos; arrastra para moverlos y usa sus controles para ajustar escala o rotación.', glyph: '↖' },
      { id: 'hand', name: 'Hand Tool', shortcut: 'H', description: 'Desplaza la vista de composición sin mover el video ni los efectos.', glyph: '✋' },
      { id: 'zoom', name: 'Zoom Tool', shortcut: 'Z', description: 'Acerca la vista al hacer clic y aléjala con Alt + clic.', glyph: '⌕' },
      { id: 'rotation', name: 'Rotation Tool', shortcut: 'W', description: 'Gira el efecto seleccionado alrededor de su centro; arrastra sobre el efecto para cambiar su ángulo.', glyph: '⟳' },
    ],
  },
  {
    name: '2. Cámara',
    tools: [
      { id: 'orbitCamera', name: 'Orbit Camera Tool', shortcut: 'C', description: 'Gira la vista de cámara virtual alrededor del centro de composición.', glyph: '◉' },
      { id: 'trackXYCamera', name: 'Track XY Camera Tool', shortcut: 'C', description: 'Desplaza la cámara virtual en los ejes horizontal y vertical.', glyph: '✥' },
      { id: 'trackZCamera', name: 'Track Z Camera Tool', shortcut: 'C', description: 'Acerca o aleja la cámara virtual sobre su eje de profundidad.', glyph: '↕' },
    ],
  },
  {
    name: '3. Pan Behind',
    tools: [
      { id: 'panBehind', name: 'Pan Behind Tool', shortcut: 'Y', description: 'Ajusta el punto de anclaje del efecto seleccionado sin cambiar su posición visual.', glyph: '⊙' },
    ],
  },
  {
    name: '4. Máscaras',
    tools: [
      { id: 'rectangleMask', name: 'Rectangle Mask Tool', shortcut: 'Q', description: 'Dibuja una máscara rectangular sobre el elemento seleccionado.', glyph: '▭' },
      { id: 'roundedRectangleMask', name: 'Rounded Rectangle Mask Tool', shortcut: 'Q', description: 'Dibuja una máscara rectangular con esquinas redondeadas.', glyph: '▢' },
      { id: 'ellipseMask', name: 'Ellipse Mask Tool', shortcut: 'Q', description: 'Dibuja una máscara elíptica o circular.', glyph: '◯' },
      { id: 'polygonMask', name: 'Polygon Mask Tool', shortcut: 'Q', description: 'Crea una máscara poligonal con vértices editables.', glyph: '⬠' },
      { id: 'starMask', name: 'Star Mask Tool', shortcut: 'Q', description: 'Dibuja una máscara con forma de estrella.', glyph: '☆' },
    ],
  },
  {
    name: '5. Formas',
    tools: [
      { id: 'rectangle', name: 'Rectangle Tool', shortcut: 'Q', description: 'Crea una forma vectorial rectangular en la composición.', glyph: '▰' },
      { id: 'roundedRectangle', name: 'Rounded Rectangle Tool', shortcut: 'Q', description: 'Crea un rectángulo vectorial con esquinas redondeadas.', glyph: '▱' },
      { id: 'ellipse', name: 'Ellipse Tool', shortcut: 'Q', description: 'Crea una forma vectorial elíptica o circular.', glyph: '●' },
      { id: 'polygon', name: 'Polygon Tool', shortcut: 'Q', description: 'Crea una forma vectorial poligonal.', glyph: '⬡' },
      { id: 'star', name: 'Star Tool', shortcut: 'Q', description: 'Crea una forma vectorial de estrella.', glyph: '★' },
    ],
  },
  {
    name: '6. Pluma',
    tools: [
      { id: 'pen', name: 'Pen Tool', shortcut: 'G', description: 'Traza máscaras y formas Bézier con puntos de ancla y curvas.', glyph: '✒' },
      { id: 'addVertex', name: 'Add Vertex Tool', shortcut: 'G', description: 'Añade un punto de vértice a un trazado o máscara existente.', glyph: '+' },
      { id: 'deleteVertex', name: 'Delete Vertex Tool', shortcut: 'G', description: 'Elimina un punto de vértice seleccionado del trazado.', glyph: '−' },
      { id: 'convertVertex', name: 'Convert Vertex Tool', shortcut: 'G', description: 'Convierte vértices entre esquinas y curvas Bézier.', glyph: '⌁' },
    ],
  },
  {
    name: '7. Texto',
    tools: [
      { id: 'horizontalType', name: 'Horizontal Type Tool', shortcut: 'Ctrl+T', description: 'Inserta texto horizontal editable en la composición.', glyph: 'T' },
      { id: 'verticalType', name: 'Vertical Type Tool', shortcut: 'Ctrl+T', description: 'Inserta texto vertical editable en la composición.', glyph: '𝖳' },
    ],
  },
  {
    name: '8. Pintura',
    tools: [
      { id: 'brush', name: 'Brush Tool', shortcut: 'Ctrl+B', description: 'Pinta trazos sobre el fotograma o la capa activa.', glyph: '🖌' },
      { id: 'cloneStamp', name: 'Clone Stamp Tool', shortcut: 'Ctrl+B', description: 'Muestrea píxeles de una zona y los pinta en otra.', glyph: '◉' },
      { id: 'eraser', name: 'Eraser Tool', shortcut: 'Ctrl+B', description: 'Borra trazos de pintura de la capa activa.', glyph: '◩' },
    ],
  },
  {
    name: '9. Roto',
    tools: [
      { id: 'rotoBrush', name: 'Roto Brush Tool', shortcut: 'Alt+W', description: 'Marca el sujeto para generar y propagar una selección con rotoscopia IA.', glyph: '◌' },
      { id: 'refineEdge', name: 'Refine Edge Tool', shortcut: 'Alt+W', description: 'Refina los bordes de la máscara de rotoscopia, como cabello o transparencias.', glyph: '◍' },
    ],
  },
  {
    name: '10. Puppet',
    tools: [
      { id: 'puppetPositionPin', name: 'Puppet Position Pin Tool', shortcut: 'P', description: 'Coloca pines de posición para deformar y animar una región.', glyph: '●' },
      { id: 'puppetStarch', name: 'Puppet Starch Tool', shortcut: 'P', description: 'Añade rigidez para conservar los detalles que no deben deformarse.', glyph: '✳' },
      { id: 'puppetOverlap', name: 'Puppet Overlap Tool', shortcut: 'P', description: 'Define qué zonas quedan delante o detrás durante la deformación.', glyph: '▤' },
      { id: 'puppetBendPin', name: 'Puppet Bend Pin Tool', shortcut: 'P', description: 'Añade pines de curvatura que controlan cómo se dobla la malla.', glyph: '⌒' },
    ],
  },
];

const CAMERA_TOOLS: AfterEffectsToolId[] = ['orbitCamera', 'trackXYCamera', 'trackZCamera'];
const SHAPE_TOOLS: AfterEffectsToolId[] = [
  'rectangleMask', 'roundedRectangleMask', 'ellipseMask', 'polygonMask', 'starMask',
  'rectangle', 'roundedRectangle', 'ellipse', 'polygon', 'star',
];
const PAINT_TOOLS: AfterEffectsToolId[] = ['brush', 'cloneStamp', 'eraser'];
const PEN_TOOLS: AfterEffectsToolId[] = ['pen', 'addVertex', 'deleteVertex', 'convertVertex'];
const TYPE_TOOLS: AfterEffectsToolId[] = ['horizontalType', 'verticalType'];
const ROTO_TOOLS: AfterEffectsToolId[] = ['rotoBrush', 'refineEdge'];
const PUPPET_TOOLS: AfterEffectsToolId[] = ['puppetPositionPin', 'puppetStarch', 'puppetOverlap', 'puppetBendPin'];

function nextGroupedTool(group: AfterEffectsToolId[], current: AfterEffectsToolId, fallback: AfterEffectsToolId): AfterEffectsToolId {
  const index = group.indexOf(current);
  return group[(index + 1) % group.length] ?? fallback;
}

export function getAfterEffectsToolForShortcut(event: KeyboardEvent, current: AfterEffectsToolId): AfterEffectsToolId | null {
  const key = event.key.toLowerCase();
  const command = event.ctrlKey || event.metaKey;
  if (command && key === 't') return nextGroupedTool(TYPE_TOOLS, current, 'horizontalType');
  if (command && key === 'b') {
    const index = PAINT_TOOLS.indexOf(current);
    return PAINT_TOOLS[(index + 1) % PAINT_TOOLS.length] ?? 'brush';
  }
  if (event.altKey && key === 'w') return nextGroupedTool(ROTO_TOOLS, current, 'rotoBrush');
  if (command || event.altKey || event.shiftKey) return null;
  const direct: Record<string, AfterEffectsToolId> = {
    v: 'selection', h: 'hand', z: 'zoom', w: 'rotation', y: 'panBehind',
  };
  if (direct[key]) return direct[key];
  if (key === 'g') return nextGroupedTool(PEN_TOOLS, current, 'pen');
  if (key === 'p') return nextGroupedTool(PUPPET_TOOLS, current, 'puppetPositionPin');
  if (key === 'c') {
    const index = CAMERA_TOOLS.indexOf(current);
    return CAMERA_TOOLS[(index + 1) % CAMERA_TOOLS.length] ?? CAMERA_TOOLS[0] ?? null;
  }
  if (key === 'q') {
    const index = SHAPE_TOOLS.indexOf(current);
    return SHAPE_TOOLS[(index + 1) % SHAPE_TOOLS.length] ?? SHAPE_TOOLS[0] ?? null;
  }
  return null;
}

interface AfterEffectsToolsToolbarProps {
  activeTool: AfterEffectsToolId;
  onToolSelect: (tool: AfterEffectsToolId) => void;
}

export default function AfterEffectsToolsToolbar({ activeTool, onToolSelect }: AfterEffectsToolsToolbarProps) {
  const [tooltip, setTooltip] = useState<{ tool: AfterEffectsToolDefinition; left: number; top: number } | null>(null);
  const showTooltip = (event: MouseEvent<HTMLButtonElement> | FocusEvent<HTMLButtonElement>, tool: AfterEffectsToolDefinition) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const tooltipWidth = 280;
    const left = rect.right + tooltipWidth + 12 <= window.innerWidth
      ? rect.right + 8
      : Math.max(12, rect.left - tooltipWidth - 8);
    const top = Math.max(12, Math.min(window.innerHeight - 118, rect.top + rect.height / 2 - 44));
    setTooltip({ tool, left, top });
  };

  return (
    <section className="mx-3 mt-3 rounded-lg border border-night-600 bg-night-850/90 p-3" aria-label="Barra de herramientas After Effects">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-white">Herramientas de composición</h2>
          <p className="mt-1 text-[10px] leading-relaxed text-gray-400">33 herramientas · selecciona una o usa su atajo</p>
        </div>
        <kbd className="rounded border border-night-600 bg-night-950 px-1.5 py-1 text-[9px] text-cyan-200">{activeTool}</kbd>
      </div>
      <div className="space-y-3">
        {AFTER_EFFECTS_TOOL_CATEGORIES.map((category) => (
          <section key={category.name} aria-label={category.name}>
            <h3 className="mb-1 border-b border-night-700 pb-1 text-[10px] font-semibold uppercase tracking-wider text-cyan-200/80">{category.name}</h3>
            <div className="space-y-1">
              {category.tools.map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  aria-pressed={activeTool === tool.id}
                  aria-describedby={tooltip?.tool.id === tool.id ? `after-effects-tooltip-${tool.id}` : undefined}
                  aria-label={`${tool.name}, ${tool.shortcut === '—' ? 'sin atajo asignado' : `atajo ${tool.shortcut}`}. ${tool.description}`}
                  onClick={() => onToolSelect(tool.id)}
                  onMouseEnter={(event) => showTooltip(event, tool)}
                  onMouseLeave={() => setTooltip(null)}
                  onFocus={(event) => showTooltip(event, tool)}
                  onBlur={() => setTooltip(null)}
                  className={`flex min-h-8 w-full items-center gap-2 rounded-md border px-2 py-1.5 text-left transition ${activeTool === tool.id ? 'border-neon-cyan/60 bg-neon-cyan/15 text-white' : 'border-transparent bg-night-900/60 text-gray-300 hover:border-night-500 hover:bg-night-800 hover:text-white'}`}
                >
                  <span aria-hidden="true" className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded bg-night-950 text-xs text-cyan-100">{tool.glyph}</span>
                  <span className="min-w-0 flex-1 text-[11px]">{tool.name}</span>
                  <kbd className="flex-shrink-0 rounded border border-night-600 bg-night-950 px-1.5 py-0.5 text-[9px] text-gray-400">{tool.shortcut}</kbd>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
      {tooltip && (
        <div
          id={`after-effects-tooltip-${tooltip.tool.id}`}
          role="tooltip"
          className="pointer-events-none fixed z-[9999] w-[280px] rounded-lg border border-cyan-300/40 bg-night-950 px-3 py-2.5 text-left shadow-2xl"
          style={{ left: tooltip.left, top: tooltip.top }}
        >
          <div className="flex items-start justify-between gap-3">
            <span className="text-xs font-semibold text-white">{tooltip.tool.name}</span>
            <kbd className="rounded border border-night-600 bg-night-850 px-1.5 py-0.5 text-[9px] text-cyan-200">{tooltip.tool.shortcut}</kbd>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-gray-300">{tooltip.tool.description}</p>
        </div>
      )}
    </section>
  );
}
