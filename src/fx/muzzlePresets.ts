import type { WeaponId } from './sound';

export type MuzzleCategory =
  | 'Pistolas'
  | 'Escopetas'
  | 'Rifles de Asalto'
  | 'Francotiradores'
  | 'Subfusiles'
  | 'Armas Pesadas'
  | 'Plasma';

export interface MuzzlePreset500 {
  id: string;
  index: number;
  name: string;
  category: MuzzleCategory;
  weapon: WeaponId;
  seed: number;
  starPoints: number;
  coreColor: string;
  outerColor: string;
  smokeColor: string;
  anamorphicStreak: number;
  sparkCount: number;
  smokeIntensity: number;
  casingCount: number;
  cameraShake: number;
  relightRadius: number;
  relightIntensity: number;
  scale: number;
  duration: number;
}

export const MUZZLE_CATEGORIES: MuzzleCategory[] = [
  'Pistolas',
  'Escopetas',
  'Rifles de Asalto',
  'Francotiradores',
  'Subfusiles',
  'Armas Pesadas',
  'Plasma',
];

interface CategoryBlueprint {
  category: MuzzleCategory;
  count: number;
  weapons: WeaponId[];
  models: string[];
  styles: string[];
  coreColors: string[];
  outerColors: string[];
  smokeColors: string[];
  starRange: [number, number];
  streakRange: [number, number];
  sparkRange: [number, number];
  smokeRange: [number, number];
  casingCount: number;
  shakeRange: [number, number];
  relightRadiusRange: [number, number];
  relightIntensityRange: [number, number];
  scaleRange: [number, number];
  durationRange: [number, number];
}

const BLUEPRINTS: CategoryBlueprint[] = [
  {
    category: 'Pistolas',
    count: 80,
    weapons: ['pistol9mm', 'acp45', 'revolver', 'silenced'],
    models: ['Glock 9mm', 'Beretta M9', 'Colt .45 ACP', 'Sig P226', 'Revolver .357', 'Magnum .44', 'USP Táctica', 'Desert Eagle', 'P320 Compacta', 'Silenciada 9mm'],
    styles: ['Clásico', 'Estrella Corta', 'Nocturno', 'Humo Denso', 'Alto Flash', 'Compacto', 'Chispas Finas', 'Táctico'],
    coreColors: ['#fffdf0', '#fff7d6', '#ffffff', '#fef9c3'],
    outerColors: ['#fbbf24', '#f59e0b', '#fb923c', '#fde047'],
    smokeColors: ['#d1d5db', '#9ca3af', '#cbd5e1'],
    starRange: [4, 7],
    streakRange: [0.65, 1.35],
    sparkRange: [8, 18],
    smokeRange: [0.35, 0.78],
    casingCount: 1,
    shakeRange: [0.22, 0.48],
    relightRadiusRange: [170, 250],
    relightIntensityRange: [0.48, 0.72],
    scaleRange: [0.7, 1.05],
    durationRange: [0.12, 0.2],
  },
  {
    category: 'Escopetas',
    count: 70,
    weapons: ['shotgun'],
    models: ['Pump 12G', 'Remington 870', 'Benelli M4', 'Recortada', 'Táctica Auto', 'Combat 12', 'Dragón Breath', 'Double Barrel', 'Spas-12', 'Breacher'],
    styles: ['Explosivo', 'Humo Pesado', 'Lluvia de Chispas', 'Núcleo Solar', 'Onda Ancha', 'Caliente', 'Cañón Corto'],
    coreColors: ['#fff7e0', '#ffffff', '#ffedd5', '#fef08a'],
    outerColors: ['#f97316', '#ea580c', '#ef4444', '#fb923c'],
    smokeColors: ['#9ca3af', '#78716c', '#a8a29e'],
    starRange: [6, 11],
    streakRange: [1.1, 2.05],
    sparkRange: [22, 42],
    smokeRange: [0.72, 1.18],
    casingCount: 1,
    shakeRange: [0.68, 0.98],
    relightRadiusRange: [250, 360],
    relightIntensityRange: [0.72, 0.98],
    scaleRange: [1.05, 1.52],
    durationRange: [0.18, 0.3],
  },
  {
    category: 'Rifles de Asalto',
    count: 90,
    weapons: ['ar15', 'ak47', 'assaultRifle'],
    models: ['M4A1', 'AK-47', 'AR-15', 'HK416', 'SCAR-L', 'AUG A3', 'AK-74M', 'G36C', 'FAMAS', 'Galil ACE'],
    styles: ['Pétalo Triple', 'Estrella Cruz', 'Bípode Fuego', 'Ráfaga Viva', 'Anamórfico', 'Compensador', 'Freno de Boca', 'Asalto Nocturno', 'Cine Acción'],
    coreColors: ['#fffbe6', '#ffffff', '#ffedd5', '#fef9c3'],
    outerColors: ['#fb923c', '#f59e0b', '#ea580c', '#fbbf24'],
    smokeColors: ['#cbd5e1', '#9ca3af', '#d6d3d1'],
    starRange: [5, 9],
    streakRange: [0.95, 1.85],
    sparkRange: [14, 28],
    smokeRange: [0.5, 0.92],
    casingCount: 2,
    shakeRange: [0.42, 0.7],
    relightRadiusRange: [210, 310],
    relightIntensityRange: [0.6, 0.85],
    scaleRange: [0.88, 1.28],
    durationRange: [0.14, 0.24],
  },
  {
    category: 'Francotiradores',
    count: 60,
    weapons: ['sniper50', 'sniper'],
    models: ['Barrett .50', 'AWM .338', 'CheyTac M200', 'SVD Dragunov', 'M24 Táctico', 'Intervention', 'SR-25', 'AS50', 'K98k Largo', 'Anti-Material'],
    styles: ['V-Blast Lateral', 'Supersónico', 'Onda de Choque', 'Lanza Larga', 'Destello Blanco', 'Humo Largo'],
    coreColors: ['#ffffff', '#fffef5', '#fefce8', '#e0f2fe'],
    outerColors: ['#fde047', '#fbbf24', '#fb923c', '#fef08a'],
    smokeColors: ['#e5e7eb', '#9ca3af', '#d1d5db'],
    starRange: [4, 8],
    streakRange: [1.5, 2.4],
    sparkRange: [16, 32],
    smokeRange: [0.65, 1.15],
    casingCount: 1,
    shakeRange: [0.75, 1.0],
    relightRadiusRange: [280, 380],
    relightIntensityRange: [0.78, 1.0],
    scaleRange: [1.12, 1.55],
    durationRange: [0.2, 0.32],
  },
  {
    category: 'Subfusiles',
    count: 70,
    weapons: ['smg'],
    models: ['MP5K', 'UZI Pro', 'P90', 'Vector .45', 'MP7A1', 'UMP45', 'Scorpion EVO', 'Mac-10', 'PP-19 Bizon', 'MP5SD'],
    styles: ['Ráfaga Rápida', 'Ágil', 'Compacto Vivo', 'Chispa Corta', 'Urbano', 'Táctico', 'Strobe'],
    coreColors: ['#fffde7', '#ffffff', '#fef3c7'],
    outerColors: ['#fbbf24', '#fb923c', '#facc15'],
    smokeColors: ['#d1d5db', '#9ca3af'],
    starRange: [4, 7],
    streakRange: [0.7, 1.3],
    sparkRange: [10, 22],
    smokeRange: [0.35, 0.72],
    casingCount: 2,
    shakeRange: [0.28, 0.5],
    relightRadiusRange: [160, 240],
    relightIntensityRange: [0.46, 0.7],
    scaleRange: [0.65, 0.98],
    durationRange: [0.12, 0.19],
  },
  {
    category: 'Armas Pesadas',
    count: 65,
    weapons: ['minigun', 'flintlock'],
    models: ['Minigun M134', 'Vulcan 20mm', 'M249 SAW', 'Browning .50', 'PKM Pesada', 'MG42 Clásica', 'Cañón Pedernal', 'Gattling', 'Flak Turret', 'LMG Mk48'],
    styles: ['Inferno Continuo', 'Lluvia Dorada', 'Doble Halo', 'Humo Volumétrico', 'Brutal', 'Saturación'],
    coreColors: ['#ffffff', '#fff7c2', '#ffedd5'],
    outerColors: ['#facc15', '#f97316', '#ef4444', '#ea580c'],
    smokeColors: ['#a8a29e', '#78716c', '#9ca3af'],
    starRange: [7, 12],
    streakRange: [1.35, 2.35],
    sparkRange: [26, 42],
    smokeRange: [0.8, 1.2],
    casingCount: 4,
    shakeRange: [0.72, 1.0],
    relightRadiusRange: [270, 380],
    relightIntensityRange: [0.78, 1.0],
    scaleRange: [1.15, 1.55],
    durationRange: [0.18, 0.3],
  },
  {
    category: 'Plasma',
    count: 65,
    weapons: ['sciFiPlasma', 'sciFiLaser'],
    models: ['Blaster Azul', 'Pulso Cian', 'Rifle Iónico', 'Cañón Fotón', 'Láser Carmesí', 'Arco Cuántico', 'Plasma Violeta', 'Railgun MK-II', 'Disruptor', 'Energía Verde'],
    styles: ['Hiper-Arco', 'Núcleo Puro', 'Anillo Pulso', 'Descarga', 'Sobrecarga', 'Anamórfico Sci-Fi'],
    coreColors: ['#ffffff', '#ecfeff', '#f5f3ff', '#fef2f2'],
    outerColors: ['#22d3ee', '#38bdf8', '#a855f7', '#f43f5e', '#34d399'],
    smokeColors: ['#67e8f9', '#c4b5fd', '#7dd3fc'],
    starRange: [5, 10],
    streakRange: [1.25, 2.4],
    sparkRange: [14, 34],
    smokeRange: [0.3, 0.65],
    casingCount: 0,
    shakeRange: [0.38, 0.78],
    relightRadiusRange: [220, 350],
    relightIntensityRange: [0.68, 0.96],
    scaleRange: [0.85, 1.4],
    durationRange: [0.16, 0.28],
  },
];

function seededUnit(seed: number): number {
  const raw = Math.sin(seed * 12.9898 + 78.233) * 43758.5453123;
  return raw - Math.floor(raw);
}

function lerpRange(range: [number, number], t: number): number {
  return range[0] + (range[1] - range[0]) * t;
}

function buildPresets(): MuzzlePreset500[] {
  const list: MuzzlePreset500[] = [];
  let globalIndex = 1;
  for (const bp of BLUEPRINTS) {
    for (let i = 0; i < bp.count; i += 1) {
      const seed = globalIndex * 1009 + i * 37 + bp.category.length * 19;
      const model = bp.models[i % bp.models.length];
      const style = bp.styles[Math.floor(i / bp.models.length) % bp.styles.length];
      const weapon = bp.weapons[i % bp.weapons.length];
      const variantNum = String(i + 1).padStart(2, '0');
      list.push({
        id: `mzf-${String(globalIndex).padStart(3, '0')}`,
        index: globalIndex,
        name: `${model} · ${style} #${variantNum}`,
        category: bp.category,
        weapon,
        seed,
        starPoints: Math.round(lerpRange(bp.starRange, seededUnit(seed + 1))),
        coreColor: bp.coreColors[Math.floor(seededUnit(seed + 2) * bp.coreColors.length)],
        outerColor: bp.outerColors[Math.floor(seededUnit(seed + 3) * bp.outerColors.length)],
        smokeColor: bp.smokeColors[Math.floor(seededUnit(seed + 4) * bp.smokeColors.length)],
        anamorphicStreak: Number(lerpRange(bp.streakRange, seededUnit(seed + 5)).toFixed(2)),
        sparkCount: Math.round(lerpRange(bp.sparkRange, seededUnit(seed + 6))),
        smokeIntensity: Number(lerpRange(bp.smokeRange, seededUnit(seed + 7)).toFixed(2)),
        casingCount: bp.casingCount,
        cameraShake: Number(lerpRange(bp.shakeRange, seededUnit(seed + 8)).toFixed(2)),
        relightRadius: Math.round(lerpRange(bp.relightRadiusRange, seededUnit(seed + 9))),
        relightIntensity: Number(lerpRange(bp.relightIntensityRange, seededUnit(seed + 10)).toFixed(2)),
        scale: Number(lerpRange(bp.scaleRange, seededUnit(seed + 11)).toFixed(2)),
        duration: Number(lerpRange(bp.durationRange, seededUnit(seed + 12)).toFixed(2)),
      });
      globalIndex += 1;
    }
  }
  return list;
}

/** Deterministic catalog of exactly 500 unique muzzle flash presets across 7 weapon categories. */
export const MUZZLE_PRESETS_500: MuzzlePreset500[] = buildPresets();

const muzzlePresetMap = new Map<string, MuzzlePreset500>(
  MUZZLE_PRESETS_500.map((preset) => [preset.id, preset]),
);

export const MUZZLE_PRESET_COUNTS: Record<MuzzleCategory, number> = MUZZLE_CATEGORIES.reduce(
  (acc, category) => {
    acc[category] = MUZZLE_PRESETS_500.filter((preset) => preset.category === category).length;
    return acc;
  },
  {} as Record<MuzzleCategory, number>,
);

export function getMuzzlePresetById(id: string | null | undefined): MuzzlePreset500 | undefined {
  if (!id) return undefined;
  return muzzlePresetMap.get(id);
}

export function filterMuzzlePresets(
  category: 'all' | MuzzleCategory,
  query = '',
): MuzzlePreset500[] {
  const q = query.trim().toLowerCase();
  return MUZZLE_PRESETS_500.filter((preset) => {
    if (category !== 'all' && preset.category !== category) return false;
    if (!q) return true;
    return `${preset.name} ${preset.category} ${preset.weapon} ${preset.id}`.toLowerCase().includes(q);
  });
}
