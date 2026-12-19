export interface FilterDef {
  id: string;
  label: string;
  hint: string;
}

export interface OverlayDef {
  id: string;
  label: string;
  hint: string;
}

export const FILTERS: FilterDef[] = [
  { id: 'none', label: 'Normal', hint: 'Sin filtro' },
  { id: 'tealOrange', label: 'Teal & Orange Blockbuster', hint: 'Teal shadows, warm skin tones, cinematic contrast' },
  { id: 'matrixGreen', label: 'Matrix Green', hint: 'Deep green blacks and phosphor highlights' },
  { id: 'neonNoir', label: 'John Wick Neon Noir', hint: 'Blue-black shadows with magenta and cyan neon' },
  { id: 'madMaxDesert', label: 'Mad Max Desert', hint: 'Amber sand, hard sunlight, and dry saturation' },
  { id: 'horrorCold', label: 'Horror Cold Desaturated', hint: 'Spectral blue cast, pale skin, restrained color' },
  { id: 'vintage35', label: 'Vintage 35mm', hint: 'Warm print tones, lifted blacks, soft halation' },
  { id: 'kodak2383', label: 'Kodak 2383 Print Film', hint: 'Cinema print curve with warm skin tones' },
  { id: 'bleachBypass', label: 'Bleach Bypass', hint: 'Low saturation, silver contrast, crisp texture' },
  { id: 'goldenHour', label: 'Golden Hour', hint: 'Honey shadows and late-sun highlights' },
  { id: 'arcticThriller', label: 'Arctic Thriller', hint: 'Steel blue mids with clean cyan shadows' },
  { id: 'cinematic', label: 'Cine Dramático', hint: 'Contraste frío de cine' },
  { id: 'cyberpunk', label: 'Cyberpunk Neón', hint: 'Magentas y cianes eléctricos' },
  { id: 'noir', label: 'Blanco y Negro Intenso', hint: 'Alto contraste monocromo' },
  { id: 'vhs', label: 'Retro VHS', hint: 'Analógico con distorsión' },
];

export const OVERLAYS: OverlayDef[] = [
  { id: 'none', label: 'Ninguno', hint: 'Sin efecto animado' },
  { id: 'sparkles', label: 'Destellos', hint: 'Partículas brillantes flotando' },
  { id: 'matrix', label: 'Lluvia Matrix', hint: 'Lluvia digital de caracteres' },
  { id: 'shake', label: 'Temblor de Cámara', hint: 'Sacudida al ritmo' },
  { id: 'zoom', label: 'Zoom Dinámico', hint: 'Zoom suave que respira' },
];

export type FilterId = (typeof FILTERS)[number]['id'];
export type OverlayId = (typeof OVERLAYS)[number]['id'];
