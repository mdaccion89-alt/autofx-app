import { getBurstShotCount, getBurstShotInterval, playCloakShimmer, playEnergyBladeHum, playExplosion, playEyeVfxHum, playFireWrapWhoosh, playGunshot, playHeartbeatPump, playLightningCrack, playPresetAccent, playShockwave, playSquibImpact, playTelekinesis, playTeleport, type WeaponBurstMode, type WeaponId } from './sound';
import { interpolatePlanarMesh, transformPlanarMesh } from './leoEngine.mjs';
import type { MochaTrackRecord } from './mochaOpenCvTracker';
import { getRealVfxAssetsVersion, getRealVfxPlate } from './realVfxAssets';
import {
  drawArmFireWrapEffect,
  drawEyeVfxEffect,
  drawImpactDustEffect,
  drawMuzzlePreset500Overlay,
  drawOpticalInvisibilityEffect,
  drawPumpedBloodEffect,
  drawPumpedFloorPool,
  drawSparkBurstEffect,
  type ArmPosePoint,
  type EyeVfxMode,
} from './v18Effects';

export type { EyeVfxMode, ArmPosePoint };
export { EYE_VFX_MODES } from './v18Effects';

export type VfxId =
  | 'muzzle'
  | 'teleport'
  | 'impact'
  | 'explosion'
  | 'aura'
  | 'telekinesis'
  | 'blood'
  | 'arterialPump'
  | 'pumpedBlood'
  | 'impactDust'
  | 'sparkBurst'
  | 'opticalInvisibility'
  | 'armFireWrap'
  | 'eyeVfx'
  | 'bulletHole'
  | 'zombieEyes'
  | 'greenVeins'
  | 'faceWound'
  | 'squibHit'
  | 'energyBlade'
  | 'lightning'
  | 'shockwave'
  | 'lensFlare'
  | 'cameraShake'
  | 'shatteredGlass'
  | 'flyingDebris'
  | 'dustPlume'
  | 'cinematicRain'
  | 'embers'
  | 'laserBeam'
  | 'forcePush'
  | 'muzzleSmoke'
  | 'fireSparks'
  | 'volumetricSmoke'
  | 'wallCracks'
  | 'bodyElectricity'
  | 'ashDisintegration'
  | 'cinemaBokeh'
  | 'speedEcho'
  | 'cloneScene'
  | 'objectRemoval'
  | 'paintStroke'
  | 'puppetPin'
  | 'pngOverlay'
  | 'title';

export interface VfxDef {
  id: VfxId;
  label: string;
  hint: string;
  /** Duración en segundos; Infinity = continuo tras activarse. */
  duration: number;
}

export const VFX_EFFECTS: VfxDef[] = [
  { id: 'muzzle', label: 'Fogonazo de Disparo', hint: 'Destello de arma, casquillos y sonido sintetizado', duration: 2.4 },
  { id: 'bulletHole', label: 'Agujero de Bala / Bullet Hole', hint: 'Crater oscuro con grietas que permanece en el fondo', duration: Infinity },
  { id: 'teleport', label: 'Teletransportación Sci-Fi', hint: 'Vórtice, rayos y onda expansiva · 1 s', duration: 1 },
  { id: 'impact', label: 'Impacto Cinemático', hint: 'Partículas, humo y golpe de zoom · 0.6 s', duration: 0.6 },
  { id: 'explosion', label: 'Explosión de Fuego y Humo', hint: 'Bola de fuego, chispas y sacudida · 1.2 s', duration: 1.2 },
  { id: 'aura', label: 'Aura de Energía / Poder', hint: 'Rayos y llamas continuos en el punto', duration: Infinity },
  { id: 'telekinesis', label: 'Telequinesis: Atracción', hint: 'Selecciona el objeto y después su destino · 1.8 s', duration: 1.8 },
  { id: 'objectRemoval', label: 'Borrador Mágico de Objetos (Object Removal)', hint: 'Rellena una región seleccionada con textura limpia del video', duration: Infinity },
  { id: 'blood', label: 'Sangre Cinemática', hint: 'Salpicadura orgánica con manchas persistentes integradas en la luz de la toma', duration: Infinity },
  { id: 'arterialPump', label: 'Herida Bombeando Sangre (Arterial Pump + Charco en Piso)', hint: 'Jets rítmicos con gravedad y charco persistente anclado al suelo', duration: Infinity },
  { id: 'squibHit', label: 'Impacto en Cuerpo (Squib Hit)', hint: 'Impacto con niebla de sangre, herida húmeda y seguimiento del torso', duration: Infinity },
];

VFX_EFFECTS.push(
  { id: 'zombieEyes', label: 'Ojos de Zombie', hint: 'Iris y esclerótica verde brillante, pegados a ambos ojos', duration: Infinity },
  { id: 'greenVeins', label: 'Venas Verdes', hint: 'Red tóxica pulsante que sigue la forma y giro del rostro', duration: Infinity },
  { id: 'faceWound', label: 'Agujero de Bala en Rostro', hint: 'Herida oscura con sangre que gotea desde el punto facial', duration: Infinity },
);

VFX_EFFECTS.push({ id: 'title', label: 'Títulos y Texto', hint: 'Títulos animados, subtítulos y créditos editables', duration: 4.5 });
VFX_EFFECTS.push({ id: 'pngOverlay', label: 'Imagen PNG / Tatuaje / Herida Real', hint: 'Superposición PNG transparente con seguimiento de superficie y fusión cinematográfica', duration: Infinity });

VFX_EFFECTS.push(
  { id: 'energyBlade', label: 'Sable de Luz / Energy Blade', hint: 'Núcleo brillante, estela de movimiento y zumbido de energía', duration: 2.8 },
  { id: 'lightning', label: 'Rayos / Relámpagos', hint: 'Arcos eléctricos ramificados con crujido de trueno', duration: 0.95 },
  { id: 'shockwave', label: 'Onda de Choque (Shockwave)', hint: 'Distorsión radial de pantalla con caída de graves', duration: 1.05 },
  { id: 'lensFlare', label: 'Destello Anamórfico (Lens Flare)', hint: 'Destello cinematográfico sincronizado con impactos fuertes', duration: 0.82 },
  { id: 'cameraShake', label: 'Temblor de Cámara (Camera Shake)', hint: 'Sacudida de cámara ligada al tiempo del impacto', duration: 0.72 },
);

export function getVfxNominalDuration(id: VfxId): number {
  if (id === 'paintStroke' || id === 'puppetPin') return Number.POSITIVE_INFINITY;
  return VFX_EFFECTS.find((effect) => effect.id === id)?.duration ?? 4.5;
}

export const DEFAULT_PERSISTENT_VFX_DURATION = 4.5;

export function getVfxDefaultDuration(id: VfxId, remainingDuration = DEFAULT_PERSISTENT_VFX_DURATION): number {
  const duration = getVfxNominalDuration(id);
  if (Number.isFinite(duration)) return Math.max(0.2, duration);
  const remaining = Number.isFinite(remainingDuration) && remainingDuration > 0
    ? remainingDuration
    : DEFAULT_PERSISTENT_VFX_DURATION;
  return Math.max(0.2, Math.min(DEFAULT_PERSISTENT_VFX_DURATION, remaining));
}

VFX_EFFECTS.push(
  { id: 'shatteredGlass', label: 'Shattered Glass', hint: 'Procedural radial cracks and flying shards', duration: 1.8 },
  { id: 'flyingDebris', label: 'Flying Debris', hint: 'Impact-driven fragments with gravity', duration: 1.6 },
  { id: 'dustPlume', label: 'Dust / Smoke Plume', hint: 'Layered rising volumetric puffs', duration: 2.8 },
  { id: 'cinematicRain', label: 'Cinematic Rain', hint: 'Seeded rain streaks with changing wind', duration: 2.6 },
  { id: 'embers', label: 'Embers / Ash', hint: 'Glowing embers and drifting ash', duration: 2.4 },
  { id: 'laserBeam', label: 'Laser Beam', hint: 'Energy core, bloom, and a seeded direction', duration: 0.8 },
  { id: 'forcePush', label: 'Force Push Wave', hint: 'Expanding pressure rings and radial dust', duration: 1.2 },
  { id: 'muzzleSmoke', label: 'Muzzle Smoke Trail', hint: 'Fine smoke drifting from the barrel', duration: 2.2 },
  { id: 'fireSparks', label: 'Fuego Realista y Chispas', hint: 'Llamas turbulentas con chispas balísticas', duration: Infinity },
  { id: 'volumetricSmoke', label: 'Humo Volumétrico Denso', hint: 'Capas de humo volumétrico con dispersión suave', duration: Infinity },
  { id: 'wallCracks', label: 'Grietas y Escombros en Pared', hint: 'Grietas fractales con escombros de impacto', duration: 4 },
  { id: 'bodyElectricity', label: 'Electricidad en el Cuerpo', hint: 'Arcos eléctricos adheridos al movimiento del cuerpo', duration: Infinity },
  { id: 'ashDisintegration', label: 'Desintegración en Cenizas', hint: 'Silueta que se fragmenta en cenizas y brasas', duration: 5 },
  { id: 'cinemaBokeh', label: 'Enfoque Cine / Bokeh AI', hint: 'Aísla al sujeto y desenfoca el fondo con bokeh cinematográfico', duration: Infinity },
  { id: 'speedEcho', label: 'Supervelocidad (Estela + Rayos)', hint: 'Estelas de movimiento con arcos eléctricos', duration: 2.4 },
  { id: 'cloneScene', label: 'Clonar Persona (Doble en Escena)', hint: 'Duplica al sujeto con una máscara de bordes suaves', duration: Infinity },
  { id: 'pumpedBlood', label: 'Sangre Bombeada (Pulso + Charco)', hint: 'Herida arterial con ritmo cardíaco real, chorros y charco en el suelo', duration: Infinity },
  { id: 'impactDust', label: 'Impacto Polvo y Escombros', hint: 'Nube de polvo y fragmentos con gravedad en pared o cuerpo', duration: 2.1 },
  { id: 'sparkBurst', label: 'Chispas de Impacto', hint: 'Lluvia metálica de chispas con núcleo incandescente', duration: 1.1 },
  { id: 'opticalInvisibility', label: 'Invisibilidad Óptica (Depredador)', hint: 'Camuflaje con refracción del fondo y aberración cromática', duration: Infinity },
  { id: 'armFireWrap', label: 'Candela en los Brazos', hint: 'Envuelve ambos brazos en fuego vivo con tracking corporal', duration: Infinity },
  { id: 'eyeVfx', label: 'Ojos VFX (6 Modos)', hint: 'Fuego, Láser, Energía Azul/Roja, Zombi y Brillo con estela', duration: Infinity },
);

const MOTION_TRACKABLE_VFX = new Set<VfxId>([
  'muzzle', 'teleport', 'impact', 'explosion', 'aura', 'telekinesis',
  'energyBlade', 'lightning', 'shockwave', 'lensFlare', 'shatteredGlass', 'flyingDebris',
  'dustPlume', 'cinematicRain', 'embers', 'laserBeam', 'forcePush', 'muzzleSmoke',
  'fireSparks', 'volumetricSmoke', 'wallCracks', 'ashDisintegration', 'impactDust', 'sparkBurst',
]);

export function isMotionTrackableVfx(id: VfxId | null): boolean {
  return id !== null && MOTION_TRACKABLE_VFX.has(id);
}

export interface WeaponDef {
  id: WeaponId;
  label: string;
  color: string;
  casingCount: number;
}

export type FiringAngle = 'front' | 'side' | 'left' | 'right' | 'back' | 'topDown';

export const FIRING_ANGLES: Array<{ id: FiringAngle; label: string }> = [
  { id: 'front', label: 'De Frente (Front)' },
  { id: 'left', label: 'De Lado Izquierdo (Left)' },
  { id: 'right', label: 'De Lado Derecho (Right)' },
  { id: 'back', label: 'De Espalda (Back Silhouette)' },
  { id: 'topDown', label: 'Desde Arriba (Top-Down)' },
];

export const WEAPONS: WeaponDef[] = [
  { id: 'pistol9mm', label: 'Pistola 9mm', color: '#fbbf24', casingCount: 1 },
  { id: 'assaultRifle', label: 'Rifle Asalto', color: '#fb923c', casingCount: 2 },
  { id: 'shotgun', label: 'Escopeta', color: '#f97316', casingCount: 1 },
  { id: 'sniper', label: 'Francotirador', color: '#fff7c2', casingCount: 1 },
  { id: 'sciFiLaser', label: 'Láser Sci-Fi', color: '#22d3ee', casingCount: 1 },
];

export interface VfxTelekinesisSource {
  x: number;
  y: number;
  radius: number;
  time: number;
  sprite: HTMLCanvasElement;
  motionTemplate?: Uint8Array;
}

WEAPONS.splice(0, WEAPONS.length,
  { id: 'pistol9mm', label: 'Pistola 9mm', color: '#fbbf24', casingCount: 1 },
  { id: 'acp45', label: '.45 ACP', color: '#f97316', casingCount: 1 },
  { id: 'revolver', label: 'Revolver', color: '#fbbf24', casingCount: 1 },
  { id: 'smg', label: 'Subfusil (SMG)', color: '#fb923c', casingCount: 2 },
  { id: 'ar15', label: 'AR-15', color: '#fdba74', casingCount: 2 },
  { id: 'ak47', label: 'AK-47', color: '#ea580c', casingCount: 2 },
  { id: 'shotgun', label: 'Escopeta', color: '#f97316', casingCount: 1 },
  { id: 'sniper50', label: 'Francotirador .50 Cal', color: '#fff7c2', casingCount: 1 },
  { id: 'minigun', label: 'Minigun', color: '#facc15', casingCount: 3 },
  { id: 'sciFiPlasma', label: 'Plasma Sci-Fi', color: '#22d3ee', casingCount: 0 },
  { id: 'flintlock', label: 'Pedernal (Flintlock)', color: '#d6a75e', casingCount: 0 },
  { id: 'silenced', label: 'Silenciada', color: '#a3e635', casingCount: 1 },
);

export interface MuzzleGeometry {
  id: 'starburst' | 'multiPetal' | 'suppressedFlash' | 'dragonBreath' | 'smokeHeavy' | 'electricArc';
}

export type VfxPresetCategory = 'muzzle-explosion' | 'blood-gore' | 'atmosphere-action';
export interface HollywoodVfxPreset {
  id: string;
  category: VfxPresetCategory;
  effect: VfxId;
  name: string;
  family: string;
  seed: number;
  weapon?: WeaponId;
  geometry?: MuzzleGeometry['id'];
  firingAngle?: FiringAngle;
  viscosity?: number;
  sprayAngle?: number;
  intensity: number;
  color: string;
  tags: string[];
}

export const REALTIME_AFTER_EFFECT_PRESETS: HollywoodVfxPreset[] = [
  { id: 'realtime-cinema-bokeh', category: 'atmosphere-action', effect: 'cinemaBokeh', name: 'Enfoque Cine / Bokeh AI', family: 'subject-bokeh', seed: 47001, intensity: 0.9, color: '#93c5fd', tags: ['bokeh', 'cinema', 'portrait'] },
  { id: 'realtime-speed-echo', category: 'atmosphere-action', effect: 'speedEcho', name: 'Supervelocidad (Estela + Rayos)', family: 'speed-echo', seed: 47002, intensity: 0.9, color: '#67e8f9', tags: ['speed', 'echo', 'electric'] },
  { id: 'realtime-clone-scene', category: 'atmosphere-action', effect: 'cloneScene', name: 'Clonar Persona (Doble en Escena)', family: 'split-clone', seed: 47003, intensity: 0.9, color: '#c4b5fd', tags: ['clone', 'split-screen', 'double'] },
  { id: 'realtime-realistic-fire', category: 'atmosphere-action', effect: 'fireSparks', name: 'Fuego Realista y Chispas', family: 'realistic-fire', seed: 47004, intensity: 0.95, color: '#fb923c', tags: ['fire', 'flame', 'sparks', 'cinema'] },
  { id: 'realtime-volumetric-smoke', category: 'atmosphere-action', effect: 'volumetricSmoke', name: 'Humo Volumétrico Denso', family: 'volumetric-smoke', seed: 47005, intensity: 0.9, color: '#9ca3af', tags: ['smoke', 'volumetric', 'haze'] },
  { id: 'realtime-slowmo-glass', category: 'atmosphere-action', effect: 'shatteredGlass', name: 'Vidrio Estallando (Slow-Mo Shards)', family: 'slowmo-shards', seed: 47006, intensity: 0.95, color: '#a5f3fc', tags: ['glass', 'slow motion', 'shards'] },
  { id: 'realtime-wall-cracks', category: 'atmosphere-action', effect: 'wallCracks', name: 'Grietas y Escombros en Pared', family: 'wall-fracture', seed: 47007, intensity: 0.88, color: '#d6d3d1', tags: ['wall', 'cracks', 'debris'] },
  { id: 'realtime-body-electricity', category: 'atmosphere-action', effect: 'bodyElectricity', name: 'Electricidad en el Cuerpo', family: 'body-electricity', seed: 47008, intensity: 0.92, color: '#67e8f9', tags: ['electricity', 'body', 'arcs'] },
  { id: 'realtime-ash-disintegration', category: 'atmosphere-action', effect: 'ashDisintegration', name: 'Desintegración en Cenizas', family: 'ash-disintegration', seed: 47009, intensity: 0.84, color: '#f97316', tags: ['ash', 'disintegration', 'embers'] },
];

const muzzleGeometries: Array<{ id: MuzzleGeometry['id']; label: string; color: string }> = [
  { id: 'starburst', label: 'Starburst', color: '#fbbf24' },
  { id: 'multiPetal', label: 'Multi-Petal', color: '#fb923c' },
  { id: 'suppressedFlash', label: 'Suppressed Flash', color: '#fef3c7' },
  { id: 'dragonBreath', label: 'Dragon-Breath', color: '#ef4444' },
  { id: 'smokeHeavy', label: 'Smoke-Heavy', color: '#9ca3af' },
  { id: 'electricArc', label: 'Electric Arc', color: '#22d3ee' },
];
const hollywoodAngles: FiringAngle[] = ['front', 'left', 'right', 'back', 'topDown'];
const explosionFamilies = [
  { id: 'fireball', label: 'Fireball', color: '#fb923c' },
  { id: 'concussive', label: 'Concussive Blast', color: '#fef3c7' },
  { id: 'incendiary', label: 'Incendiary Bloom', color: '#ef4444' },
  { id: 'sparkShower', label: 'Spark Shower', color: '#facc15' },
  { id: 'debrisBlast', label: 'Debris Blast', color: '#a8a29e' },
  { id: 'smokeBloom', label: 'Smoke Bloom', color: '#6b7280' },
  { id: 'plasmaBurst', label: 'Plasma Burst', color: '#a78bfa' },
  { id: 'moltenCore', label: 'Molten Core', color: '#f97316' },
];
const bloodFamilies = [
  { id: 'arterialSpray', label: 'Arterial Spray', color: '#dc2626' },
  { id: 'mistBurst', label: 'Mist Burst', color: '#b91c1c' },
  { id: 'wallSplatter', label: 'Wall Splatter', color: '#991b1b' },
  { id: 'exitWound', label: 'Gunshot Exit Wound', color: '#7f1d1d' },
  { id: 'nosebleed', label: 'Nosebleed / Mouth Blood', color: '#be123c' },
  { id: 'slashWound', label: 'Slash Wound', color: '#9f1239' },
  { id: 'drippingBlood', label: 'Dripping Blood', color: '#b91c1c' },
  { id: 'zombieIchor', label: 'Zombie Dark Ichor', color: '#365314' },
];

export const ARTERIAL_BLOOD_WOUND_PRESETS: HollywoodVfxPreset[] = [
  { id: 'arterial-wound-pulsing-jet', category: 'blood-gore', effect: 'arterialPump', name: 'Agujero Bombeo Arterial (Chorro Pulsante)', family: 'arterial-pulse-streams', seed: 48101, viscosity: 0.72, sprayAngle: 0, intensity: 1, color: '#8f071b', tags: ['arterial', 'pulsing', 'bullet wound', 'blood'] },
  { id: 'arterial-wound-slow-ooze', category: 'blood-gore', effect: 'arterialPump', name: 'Agujero Sangrando Lento (Escurrimiento Espeso)', family: 'slow-ooze', seed: 48102, viscosity: 1.65, sprayAngle: 90, intensity: 0.88, color: '#5b0613', tags: ['slow', 'ooze', 'thick', 'bullet wound', 'blood'] },
  { id: 'arterial-wound-double-chest', category: 'blood-gore', effect: 'arterialPump', name: 'Doble Impacto en Pecho (Bombeo Doble)', family: 'double-chest', seed: 48103, viscosity: 1, sprayAngle: 0, intensity: 0.94, color: '#780718', tags: ['double', 'chest', 'bullet wound', 'blood'] },
  { id: 'arterial-wound-neck-shoulder', category: 'blood-gore', effect: 'arterialPump', name: 'Herida de Cuello / Hombro (Spray + Goteo)', family: 'neck-shoulder-spray', seed: 48104, viscosity: 0.62, sprayAngle: 24, intensity: 0.96, color: '#a10b20', tags: ['neck', 'shoulder', 'mist', 'drip', 'bullet wound', 'blood'] },
  { id: 'arterial-wound-abdomen', category: 'blood-gore', effect: 'arterialPump', name: 'Disparo en Abdomen (Mancha Expansiva + Goteo)', family: 'abdomen-soak', seed: 48105, viscosity: 1.18, sprayAngle: 90, intensity: 0.9, color: '#6e0718', tags: ['abdomen', 'soak', 'drip', 'bullet wound', 'blood'] },
  { id: 'arterial-wound-head-trickle', category: 'blood-gore', effect: 'arterialPump', name: 'Agujero en Cabeza / Frente (Hilo de Sangre)', family: 'head-trickle', seed: 48106, viscosity: 0.9, sprayAngle: 90, intensity: 0.76, color: '#75091c', tags: ['head', 'forehead', 'trickle', 'bullet wound', 'blood'] },
];
const bloodViscosities = [0.55, 0.8, 1, 1.3, 1.65];
const atmosphereFamilies: Array<{ id: Extract<VfxId, 'shatteredGlass' | 'flyingDebris' | 'dustPlume' | 'cinematicRain' | 'embers' | 'laserBeam' | 'forcePush' | 'muzzleSmoke'>; label: string; color: string; tags: string[] }> = [
  { id: 'shatteredGlass', label: 'Shattered Glass', color: '#a5f3fc', tags: ['glass', 'crack', 'shard'] },
  { id: 'flyingDebris', label: 'Flying Debris', color: '#d6d3d1', tags: ['debris', 'impact', 'fragment'] },
  { id: 'dustPlume', label: 'Dust / Smoke Plume', color: '#9ca3af', tags: ['dust', 'smoke', 'plume'] },
  { id: 'cinematicRain', label: 'Cinematic Rain', color: '#60a5fa', tags: ['rain', 'storm', 'weather'] },
  { id: 'embers', label: 'Embers / Ash', color: '#fb923c', tags: ['ember', 'ash', 'fire'] },
  { id: 'laserBeam', label: 'Laser Beam', color: '#22d3ee', tags: ['laser', 'beam', 'sci-fi'] },
  { id: 'forcePush', label: 'Force Push Wave', color: '#c4b5fd', tags: ['force', 'wave', 'energy'] },
  { id: 'muzzleSmoke', label: 'Muzzle Smoke Trail', color: '#d1d5db', tags: ['smoke', 'gun', 'trail'] },
];

export const HOLLYWOOD_VFX_PRESETS: HollywoodVfxPreset[] = [
  ...ARTERIAL_BLOOD_WOUND_PRESETS,
  ...WEAPONS.flatMap((weapon) => muzzleGeometries.flatMap((geometry, geometryIndex) => hollywoodAngles.map((firingAngle, angleIndex) => ({
    id: `muzzle:${weapon.id}:${geometry.id}:${firingAngle}`,
    category: 'muzzle-explosion' as const,
    effect: 'muzzle' as const,
    name: `${weapon.label} · ${geometry.label} · ${firingAngle}`,
    family: geometry.id,
    seed: weapon.id.length * 7919 + geometryIndex * 131 + angleIndex * 977,
    weapon: weapon.id,
    geometry: geometry.id,
    firingAngle,
    intensity: 0.72 + ((geometryIndex * 3 + angleIndex) % 5) * 0.13,
    color: geometry.color,
    tags: ['muzzle', weapon.id, geometry.id, firingAngle],
  })))),
  ...explosionFamilies.flatMap((family, familyIndex) => Array.from({ length: 8 }, (_, variation) => ({
    id: `explosion:${family.id}:${variation + 1}`,
    category: 'muzzle-explosion' as const,
    effect: 'explosion' as const,
    name: `${family.label} · Preset ${String(variation + 1).padStart(2, '0')}`,
    family: family.id,
    seed: 10000 + familyIndex * 431 + variation * 83,
    intensity: 0.68 + variation * 0.08,
    color: family.color,
    tags: ['explosion', 'fireball', 'spark', family.id],
  }))),
  ...bloodFamilies.flatMap((family, familyIndex) => bloodViscosities.flatMap((viscosity, viscosityIndex) => Array.from({ length: 5 }, (_, angleIndex) => ({
    id: `blood:${family.id}:v${viscosityIndex + 1}:a${angleIndex + 1}`,
    category: 'blood-gore' as const,
    effect: 'blood' as const,
    name: `${family.label} · Viscosity ${viscosityIndex + 1} · ${angleIndex * 72}°`,
    family: family.id,
    seed: 20000 + familyIndex * 1009 + viscosityIndex * 137 + angleIndex * 29,
    viscosity,
    sprayAngle: angleIndex * 72,
    intensity: 0.72 + viscosityIndex * 0.13,
    color: family.color,
    tags: ['blood', 'gore', family.id, `viscosity ${viscosityIndex + 1}`, `angle ${angleIndex * 72}`],
  })))),
  ...atmosphereFamilies.flatMap((family, familyIndex) => Array.from({ length: 13 }, (_, variation) => ({
    id: `atmosphere:${family.id}:${variation + 1}`,
    category: 'atmosphere-action' as const,
    effect: family.id,
    name: `${family.label} · Take ${String(variation + 1).padStart(2, '0')}`,
    family: family.id,
    seed: 30000 + familyIndex * 1709 + variation * 67,
    intensity: 0.62 + (variation % 7) * 0.11,
    color: family.color,
    tags: family.tags,
  }))),
  ...REALTIME_AFTER_EFFECT_PRESETS,
];

const hollywoodPresetIndex = new Map(HOLLYWOOD_VFX_PRESETS.map((preset) => [preset.id, preset]));
export const HOLLYWOOD_VFX_PRESET_COUNTS = {
  muzzle: WEAPONS.length * muzzleGeometries.length * hollywoodAngles.length,
  explosion: explosionFamilies.length * 8,
  blood: bloodFamilies.length * bloodViscosities.length * 5 + ARTERIAL_BLOOD_WOUND_PRESETS.length,
  atmosphere: atmosphereFamilies.length * 13,
  total: HOLLYWOOD_VFX_PRESETS.length,
};

export function getHollywoodVfxPreset(id: string | undefined): HollywoodVfxPreset | undefined {
  return id ? hollywoodPresetIndex.get(id) : undefined;
}

export function normalizeWeaponId(id: WeaponId): WeaponId {
  if (id === 'assaultRifle') return 'ar15';
  if (id === 'sniper') return 'sniper50';
  if (id === 'sciFiLaser') return 'sciFiPlasma';
  return id;
}

export function normalizeFiringAngle(angle: FiringAngle | undefined): FiringAngle {
  return angle === 'side' ? 'right' : angle ?? 'right';
}

export interface VfxTelekinesis {
  targetX: number;
  targetY: number;
  radius: number;
  sprite: HTMLCanvasElement;
}

export interface FaceLandmarkPoint {
  x: number;
  y: number;
  z?: number;
}

export interface FaceVfxAnchor {
  faceX: number;
  faceY: number;
  clickX: number;
  clickY: number;
  landmarkIndex: number;
}

export interface FaceVfxTarget {
  landmarks: FaceLandmarkPoint[];
  landmarkIndex: number;
}

export interface PoseLandmarkPoint extends FaceLandmarkPoint {
  visibility?: number;
  presence?: number;
}

export type PoseBodySegment =
  | 'head'
  | 'shoulders'
  | 'hips'
  | 'leftTorso'
  | 'rightTorso'
  | 'leftUpperArm'
  | 'leftForearm'
  | 'rightUpperArm'
  | 'rightForearm'
  | 'leftThigh'
  | 'leftShin'
  | 'rightThigh'
  | 'rightShin';

export type BodyZoneId =
  | 'chest'
  | 'abdomen'
  | 'shoulders'
  | 'head'
  | 'leftUpperArm'
  | 'leftForearm'
  | 'rightUpperArm'
  | 'rightForearm'
  | 'leftThigh'
  | 'leftShin'
  | 'rightThigh'
  | 'rightShin';

export type VfxLayerOrder = 'auto' | 'front' | 'back';
export type VfxBlendMode = 'normal' | 'multiply' | 'screen' | 'lighter' | 'overlay' | 'soft-light';

/** A point bound to a skeletal segment using a ratio and signed perpendicular offset. */
export interface BodyVfxAnchor {
  segment: PoseBodySegment;
  ratio: number;
  normalOffset: number;
  initialSegmentLength: number;
  initialAngle: number;
  poseCenterX: number;
  poseCenterY: number;
  torsoUv?: { u: number; v: number };
  initialTorsoCorners?: [{ x: number; y: number }, { x: number; y: number }, { x: number; y: number }, { x: number; y: number }];
  /** Compact local grayscale patch used to stabilize a torso wound during a horizontal fall. */
  pixelPatch?: number[];
}

export interface BodyVfxTarget {
  x: number;
  y: number;
  rotation: number;
  scale: number;
  poseCenterX: number;
  poseCenterY: number;
  /** Canvas affine basis mapping the original torso patch into this frame. */
  affine?: [number, number, number, number];
  horizontal?: boolean;
}

export interface OpticalSurfaceFeature {
  x: number;
  y: number;
  /** Luma samples at full, half, and quarter resolution. */
  templates: number[][];
  /** Optional 48x48 source patch dimensions used by the assisted offline tracker. */
  patchRadius?: number;
  patchStep?: number;
}

export interface OpticalSurfaceAnchor {
  centerX: number;
  centerY: number;
  spanX: number;
  spanY: number;
  features: OpticalSurfaceFeature[];
}

export interface VfxSurfaceTarget {
  x: number;
  y: number;
  rotation: number;
  scale: number;
  confidence: number;
  /** Local affine Jacobian derived from the fitted perspective transform. */
  affine: [number, number, number, number];
  /** Eight free parameters of the fitted planar homography. */
  homography?: [number, number, number, number, number, number, number, number];
}

export interface VfxPlanarMesh {
  columns: 4;
  rows: 4;
  spanX: number;
  spanY: number;
  /** Destination positions for the row-major 4x4 surface grid. */
  points: Array<[number, number]>;
}

export interface VfxOcclusionMask {
  width: number;
  height: number;
  /** Alpha confidence bytes in row-major order, in the mesh's local surface space. */
  data: number[];
}

export interface OpticalSurfaceTrackerState {
  points: Array<{ x: number; y: number }>;
  target: VfxSurfaceTarget;
  lastVideoTime: number;
  misses: number;
}

export interface SurfaceLumaPyramid {
  levels: Array<{ data: Uint8Array; width: number; height: number; scale: number }>;
}

export interface VfxKeyframePath {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  startTime: number;
  duration: number;
  easing: 'linear' | 'easeInOut';
}

export interface VfxKeyframe {
  time: number;
  x: number;
  y: number;
  scale?: number;
  rotation?: number;
  /** Residual 2D surface warp after rotation/scale decomposition. */
  affine?: [number, number, number, number];
  /** Confidence reported by the offline optical/anatomical tracker. */
  confidence?: number;
  /** Perspective mesh and rotoscope matte baked for cached 60 FPS playback/export. */
  mesh?: VfxPlanarMesh;
  occlusionMask?: VfxOcclusionMask;
}

export interface VfxMark {
  id: number;
  vfx: VfxId;
  /** Coordenadas en píxeles del canvas. */
  x: number;
  y: number;
  /** Segundo del video donde se activa. */
  time: number;
  /** Visible timeline duration; persistent effects start with a short editable 4.5-second range. */
  duration?: number;
  /** Uniform manual scale, constrained to 0.2x–4x. */
  scale?: number;
  /** User transform applied around the effect center and persisted with the project. */
  rotation?: number;
  flipX?: boolean;
  flipY?: boolean;
  /** Local anchor displacement used by the Pan Behind tool without moving the visible mark. */
  anchorOffsetX?: number;
  anchorOffsetY?: number;
  /** Manual screen-space offset for face effects while their landmarks keep tracking. */
  faceOffsetX?: number;
  faceOffsetY?: number;
  /** Weapon selected when this muzzle flash was placed. */
  weapon?: WeaponId;
  /** Number of synchronized shots and shell ejections for this muzzle effect. */
  burstMode?: WeaponBurstMode;
  /** Camera perspective used to shape the flash and eject shell casings. */
  firingAngle?: FiringAngle;
  /** Selected procedural preset from the generated library. */
  presetId?: string;
  /** Selected preset ID from the 500-muzzle catalog (`mzf-001`..`mzf-500`). */
  muzzlePresetId?: string;
  /** Active Eye VFX mode when `vfx === 'eyeVfx'`. */
  eyeVfxMode?: EyeVfxMode;
  /** Fixed launch point so body-hit droplets detach while the wound remains tracked. */
  burstX?: number;
  burstY?: number;
  /** Track this mark's anchor against the moving video image. */
  motionTrack?: boolean;
  /** Blend this effect into the clicked surface using the surrounding frame's light and texture. */
  realisticBlend?: boolean;
  /** Datos del objeto recortado para el efecto de telequinesis. */
  telekinesis?: VfxTelekinesis;
  /** Face mesh identity and nearest clicked landmark, in normalized coordinates. */
  faceAnchor?: FaceVfxAnchor;
  /** Body effects bound to a torso or limb segment; absent anchors remain static in the scene. */
  bodyAnchor?: BodyVfxAnchor;
  /** Nine local image features used to keep clothing, skin, and face marks on their clicked surface. */
  surfaceTrack?: OpticalSurfaceAnchor;
  /** Static scene-space floor coordinates for the arterial-pump blood pool. */
  floorX?: number;
  floorY?: number;
  /** Region erased from each video frame using surrounding texture synthesis. */
  objectRemoval?: ObjectRemovalSelection;
  /** Editable text overlay rendered on the title track. */
  title?: VfxTitle;
  /** Imported transparent PNG, embedded in the project for offline playback and export. */
  pngOverlay?: { dataUrl: string; width: number; height: number; name?: string };
  /** Canvas brush, clone stamp, or eraser stroke persisted on the paint layer. */
  paintStroke?: VfxPaintStroke;
  /** Puppet pin rest point and pin behavior, animated through the mark's keyframes. */
  puppetPin?: { kind: 'position' | 'starch' | 'overlap' | 'bend'; restX: number; restY: number };
  /** Rotoscoped subject cutout mode; refineEdge uses a wider soft matte. */
  rotoMode?: 'rotoBrush' | 'refineEdge';
  rotoAnchorX?: number;
  rotoAnchorY?: number;
  /** Optional, deterministic two-point screen-space animation path. */
  keyframePath?: VfxKeyframePath;
  /** Timestamped transform samples used by the editable motion path. */
  keyframes?: VfxKeyframe[];
  /** Interpolated affine basis supplied at render time from the active keyframe. */
  affine?: [number, number, number, number];
  /** Keeps live optical, pose, and face trackers from overriding authored keyframes. */
  keyframeMode?: boolean;
  /** Baked OpenCV.js Mocha Pro 4-corner planar perspective track for warpPerspective compositing. */
  mochaTrack?: MochaTrackRecord;
  /** Layer depth override so body effects can stay guaranteed on top ('front') or behind ('back') the subject cutout. */
  layerOrder?: VfxLayerOrder;
  /** Persistent screen-space offset applied on top of a live bodyAnchor without breaking tracking. */
  bodyOffsetX?: number;
  bodyOffsetY?: number;
  /** Per-mark EMA stabilizer strength (0 = raw, up to 0.92 = heavily smoothed). */
  bodySmoothing?: number;
  /** When false, suppresses skeletal rotation/shear so the effect stays upright while following the body. */
  followRotation?: boolean;
  /** When false, keeps effect size constant instead of scaling dynamically with limb/torso distance. */
  followScale?: boolean;
  /** When false, relies purely on the 33-pt AI skeleton without optical fabric patch snapping. */
  hybridPixelLock?: boolean;
  /** Per-mark render opacity (0.05..1). */
  opacity?: number;
  /** Per-mark canvas blend mode for realistic compositing. */
  blendMode?: VfxBlendMode;
}

export function getVfxMarkDuration(mark: Pick<VfxMark, 'vfx' | 'duration' | 'title'>): number {
  if (mark.vfx === 'title') {
    const titleDuration = mark.title?.duration;
    return typeof titleDuration === 'number' && Number.isFinite(titleDuration)
      ? Math.max(0.2, titleDuration)
      : DEFAULT_PERSISTENT_VFX_DURATION;
  }
  return typeof mark.duration === 'number' && Number.isFinite(mark.duration)
    ? Math.max(0.2, mark.duration)
    : getVfxDefaultDuration(mark.vfx);
}

export function isVfxMarkActiveAtTime(mark: VfxMark, time: number): boolean {
  return Number.isFinite(time) && time >= mark.time && time <= mark.time + getVfxMarkDuration(mark);
}

function keyframeValue(frame: VfxKeyframe, key: 'x' | 'y' | 'scale' | 'rotation', mark: VfxMark): number {
  if (key === 'scale') return frame.scale ?? mark.scale ?? 1;
  if (key === 'rotation') return frame.rotation ?? mark.rotation ?? 0;
  return frame[key];
}

function keyframeAffine(frame: VfxKeyframe | undefined): [number, number, number, number] | undefined {
  return frame?.affine ? [...frame.affine] as [number, number, number, number] : undefined;
}

function keyframeMesh(frame: VfxKeyframe | undefined): VfxPlanarMesh | undefined {
  return frame?.mesh;
}

function keyframeOcclusionMask(frame: VfxKeyframe | undefined): VfxOcclusionMask | undefined {
  return frame?.occlusionMask;
}

function interpolateKeyframeOcclusionMask(
  start: VfxKeyframe,
  end: VfxKeyframe,
  progress: number,
): VfxOcclusionMask | undefined {
  const from = start.occlusionMask;
  const to = end.occlusionMask;
  if (!from) return to;
  if (!to || from.width !== to.width || from.height !== to.height || from.data.length !== to.data.length) return from;
  const t = Math.max(0, Math.min(1, progress));
  return {
    width: from.width,
    height: from.height,
    data: from.data.map((value, index) => Math.round(value + ((to.data[index] ?? value) - value) * t)),
  };
}

/** Converts two-point paths in older projects and ensures every mark has a starting key. */
export function normalizeVfxMarkKeyframes(mark: VfxMark): VfxMark {
  const authored = mark.keyframes?.filter((frame) => Number.isFinite(frame.time) && Number.isFinite(frame.x) && Number.isFinite(frame.y));
  let keyframes: VfxKeyframe[];
  if (authored?.length) {
    keyframes = authored.map((frame) => ({ ...frame })).sort((left, right) => left.time - right.time);
  } else if (mark.keyframePath) {
    const path = mark.keyframePath;
    keyframes = [
      { time: Math.min(mark.time, path.startTime), x: path.startX, y: path.startY, scale: mark.scale ?? 1, rotation: mark.rotation ?? 0 },
      { time: path.startTime, x: path.startX, y: path.startY, scale: mark.scale ?? 1, rotation: mark.rotation ?? 0 },
      { time: path.startTime + Math.max(0, path.duration), x: path.endX, y: path.endY, scale: mark.scale ?? 1, rotation: mark.rotation ?? 0 },
    ].sort((left, right) => left.time - right.time);
  } else {
    keyframes = [{ time: mark.time, x: mark.x, y: mark.y, scale: mark.scale ?? 1, rotation: mark.rotation ?? 0 }];
  }

  const unique: VfxKeyframe[] = [];
  for (const frame of keyframes) {
    const previous = unique[unique.length - 1];
    if (previous && Math.abs(previous.time - frame.time) < 1 / 120) unique[unique.length - 1] = frame;
    else unique.push(frame);
  }
  return {
    ...mark,
    keyframes: unique,
    ...(mark.keyframePath ? { keyframeMode: true } : {}),
  };
}

function unwrapAngleNear(angle: number, reference: number): number {
  return reference + ((angle - reference + 540) % 360) - 180;
}

function getRotationSegmentValues(
  frames: readonly VfxKeyframe[],
  index: number,
  mark: VfxMark,
): { previous: number; start: number; end: number; next: number } {
  const start = frames[index];
  const end = frames[index + 1];
  if (!start || !end) {
    const value = start ? keyframeValue(start, 'rotation', mark) : mark.rotation ?? 0;
    return { previous: value, start: value, end: value, next: value };
  }
  const startValue = keyframeValue(start, 'rotation', mark);
  const endValue = unwrapAngleNear(keyframeValue(end, 'rotation', mark), startValue);
  const previousFrame = frames[index - 1];
  const nextFrame = frames[index + 2];
  const previous = previousFrame
    ? unwrapAngleNear(keyframeValue(previousFrame, 'rotation', mark), startValue)
    : startValue;
  const next = nextFrame
    ? unwrapAngleNear(keyframeValue(nextFrame, 'rotation', mark), endValue)
    : endValue;
  return { previous, start: startValue, end: endValue, next };
}

function interpolateKeyframeValue(
  frames: readonly VfxKeyframe[],
  index: number,
  progress: number,
  key: 'x' | 'y' | 'scale' | 'rotation',
  mark: VfxMark,
  rotations?: { previous: number; start: number; end: number; next: number },
): number {
  const start = frames[index];
  const end = frames[index + 1];
  if (!start || !end) return start ? keyframeValue(start, key, mark) : keyframeValue({ time: mark.time, x: mark.x, y: mark.y }, key, mark);
  const startValue = key === 'rotation' ? rotations?.start ?? keyframeValue(start, key, mark) : keyframeValue(start, key, mark);
  const endValue = key === 'rotation' ? rotations?.end ?? keyframeValue(end, key, mark) : keyframeValue(end, key, mark);
  const previous = frames[index - 1];
  const next = frames[index + 2];
  const segmentDuration = Math.max(1e-6, end.time - start.time);
  const previousValue = previous
    ? key === 'rotation' ? rotations?.previous ?? keyframeValue(previous, key, mark) : keyframeValue(previous, key, mark)
    : startValue;
  const nextValue = next
    ? key === 'rotation' ? rotations?.next ?? keyframeValue(next, key, mark) : keyframeValue(next, key, mark)
    : endValue;
  const previousDuration = previous ? Math.max(1e-6, end.time - previous.time) : segmentDuration;
  const nextDuration = next ? Math.max(1e-6, next.time - start.time) : segmentDuration;
  const startTangent = (endValue - previousValue) / previousDuration;
  const endTangent = (nextValue - startValue) / nextDuration;
  const t2 = progress * progress;
  const t3 = t2 * progress;
  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = t3 - 2 * t2 + progress;
  const h01 = -2 * t3 + 3 * t2;
  const h11 = t3 - t2;
  return h00 * startValue + h10 * segmentDuration * startTangent + h01 * endValue + h11 * segmentDuration * endTangent;
}

function interpolateKeyframeAffine(frames: readonly VfxKeyframe[], index: number, progress: number): [number, number, number, number] | undefined {
  const start = frames[index];
  const end = frames[index + 1];
  if (!start || !end || (!start.affine && !end.affine)) return undefined;
  const identity: [number, number, number, number] = [1, 0, 0, 1];
  const component = (frame: VfxKeyframe | undefined, axis: number) => frame?.affine?.[axis] ?? identity[axis] ?? 0;
  const duration = Math.max(1e-6, end.time - start.time);
  const previous = frames[index - 1];
  const next = frames[index + 2];
  const previousDuration = previous ? Math.max(1e-6, end.time - previous.time) : duration;
  const nextDuration = next ? Math.max(1e-6, next.time - start.time) : duration;
  const t2 = progress * progress;
  const t3 = t2 * progress;
  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = t3 - 2 * t2 + progress;
  const h01 = -2 * t3 + 3 * t2;
  const h11 = t3 - t2;
  return identity.map((_unused, axis) => {
    const startValue = component(start, axis);
    const endValue = component(end, axis);
    const previousValue = previous ? component(previous, axis) : startValue;
    const nextValue = next ? component(next, axis) : endValue;
    const startTangent = (endValue - previousValue) / previousDuration;
    const endTangent = (nextValue - startValue) / nextDuration;
    return h00 * startValue + h10 * duration * startTangent + h01 * endValue + h11 * duration * endTangent;
  }) as [number, number, number, number];
}

export function getVfxMarkTransformAtTime(mark: VfxMark, time: number): {
  x: number;
  y: number;
  scale: number;
  rotation: number;
  affine?: [number, number, number, number];
  confidence?: number;
  mesh?: VfxPlanarMesh;
  occlusionMask?: VfxOcclusionMask;
} {
  const frames = mark.keyframes;
  // A lone default key is only the saved transform seed. Keep using the live
  // mark coordinates so existing optical, pose, and face trackers still feed
  // their per-frame positions into the renderer until the user authors motion.
  if (frames?.length === 1 && !mark.keyframeMode && !mark.keyframePath) {
    return {
      x: mark.x,
      y: mark.y,
      scale: mark.scale ?? 1,
      rotation: mark.rotation ?? 0,
      ...(keyframeAffine(frames[0]) ? { affine: keyframeAffine(frames[0]) } : {}),
      ...(frames[0]?.confidence !== undefined ? { confidence: frames[0].confidence } : {}),
      ...(keyframeMesh(frames[0]) ? { mesh: keyframeMesh(frames[0]) } : {}),
      ...(keyframeOcclusionMask(frames[0]) ? { occlusionMask: keyframeOcclusionMask(frames[0]) } : {}),
    };
  }
  if (!frames?.length) {
    const path = mark.keyframePath;
    if (!path) return { x: mark.x, y: mark.y, scale: mark.scale ?? 1, rotation: mark.rotation ?? 0 };
    const progress = path.duration > 0 ? Math.max(0, Math.min(1, (time - path.startTime) / path.duration)) : time < path.startTime ? 0 : 1;
    const eased = path.easing === 'linear' ? progress : progress * progress * (3 - 2 * progress);
    return {
      x: path.startX + (path.endX - path.startX) * eased,
      y: path.startY + (path.endY - path.startY) * eased,
      scale: mark.scale ?? 1,
      rotation: mark.rotation ?? 0,
    };
  }
  if (time <= (frames[0]?.time ?? mark.time)) {
    const first = frames[0];
    return first ? {
      x: first.x,
      y: first.y,
      scale: Math.max(0.2, Math.min(4, keyframeValue(first, 'scale', mark))),
      rotation: keyframeValue(first, 'rotation', mark),
      ...(keyframeAffine(first) ? { affine: keyframeAffine(first) } : {}),
      ...(first.confidence !== undefined ? { confidence: first.confidence } : {}),
      ...(keyframeMesh(first) ? { mesh: keyframeMesh(first) } : {}),
      ...(keyframeOcclusionMask(first) ? { occlusionMask: keyframeOcclusionMask(first) } : {}),
    } : { x: mark.x, y: mark.y, scale: mark.scale ?? 1, rotation: mark.rotation ?? 0 };
  }
  const last = frames[frames.length - 1];
  if (!last || time >= last.time) return last ? {
    x: last.x,
    y: last.y,
    scale: Math.max(0.2, Math.min(4, keyframeValue(last, 'scale', mark))),
    rotation: keyframeValue(last, 'rotation', mark),
    ...(keyframeAffine(last) ? { affine: keyframeAffine(last) } : {}),
    ...(last.confidence !== undefined ? { confidence: last.confidence } : {}),
    ...(keyframeMesh(last) ? { mesh: keyframeMesh(last) } : {}),
    ...(keyframeOcclusionMask(last) ? { occlusionMask: keyframeOcclusionMask(last) } : {}),
  } : { x: mark.x, y: mark.y, scale: mark.scale ?? 1, rotation: mark.rotation ?? 0 };

  let low = 0;
  let high = frames.length - 1;
  while (low + 1 < high) {
    const middle = Math.floor((low + high) * 0.5);
    if ((frames[middle]?.time ?? Number.NEGATIVE_INFINITY) <= time) low = middle;
    else high = middle;
  }
  const index = low;
  const start = frames[index];
  const end = frames[index + 1];
  if (!start || !end) return { x: mark.x, y: mark.y, scale: mark.scale ?? 1, rotation: mark.rotation ?? 0 };
  const progress = Math.max(0, Math.min(1, (time - start.time) / Math.max(1e-6, end.time - start.time)));
  const rotations = getRotationSegmentValues(frames, index, mark);
  const mesh = interpolatePlanarMesh(start.mesh, end.mesh, progress);
  const occlusionMask = interpolateKeyframeOcclusionMask(start, end, progress);
  return {
    x: interpolateKeyframeValue(frames, index, progress, 'x', mark),
    y: interpolateKeyframeValue(frames, index, progress, 'y', mark),
    scale: Math.max(0.2, Math.min(4, interpolateKeyframeValue(frames, index, progress, 'scale', mark))),
    rotation: interpolateKeyframeValue(frames, index, progress, 'rotation', mark, rotations),
    ...(interpolateKeyframeAffine(frames, index, progress) ? { affine: interpolateKeyframeAffine(frames, index, progress) } : {}),
    ...(mesh ? { mesh } : {}),
    ...(occlusionMask ? { occlusionMask } : {}),
    ...(start.confidence !== undefined || end.confidence !== undefined
      ? { confidence: (start.confidence ?? 0) + ((end.confidence ?? 0) - (start.confidence ?? 0)) * progress }
      : {}),
  };
}

export function getVfxMarkPositionAtTime(mark: VfxMark, time: number): { x: number; y: number } {
  const transform = getVfxMarkTransformAtTime(mark, time);
  return { x: transform.x, y: transform.y };
}

export function getVfxMarkVelocityAtTime(mark: VfxMark, time: number): { x: number; y: number } {
  if (!mark.keyframeMode && !mark.keyframePath && (mark.keyframes?.length ?? 0) < 2) return { x: 0, y: 0 };
  const halfFrame = 1 / 60;
  const before = getVfxMarkTransformAtTime(mark, time - halfFrame);
  const after = getVfxMarkTransformAtTime(mark, time + halfFrame);
  const elapsed = halfFrame * 2;
  return { x: (after.x - before.x) / elapsed, y: (after.y - before.y) / elapsed };
}

export function hasVfxMotionKeyframes(mark: VfxMark): boolean {
  return !!mark.keyframeMode || !!mark.keyframePath || (mark.keyframes?.length ?? 0) > 1;
}

/** True when a mark should keep following its live 33-pt skeletal anchor (unaffected by manual rotation/scale tweaks). */
export function isBodyAnchorLive(mark: VfxMark): boolean {
  return !!mark.bodyAnchor && !mark.mochaTrack && !mark.keyframeMode && !mark.keyframePath;
}

export function upsertVfxMarkKeyframe(mark: VfxMark, frame: VfxKeyframe): VfxMark {
  const normalized = mark.keyframes?.length ? mark.keyframes : normalizeVfxMarkKeyframes(mark).keyframes ?? [];
  const nextFrames = normalized.map((candidate) => ({ ...candidate }));
  const matchingIndex = nextFrames.findIndex((candidate) => Math.abs(candidate.time - frame.time) < 1 / 120);
  const sampledTransform = getVfxMarkTransformAtTime(mark, frame.time);
  const targetScale = frame.scale ?? sampledTransform.scale;
  const targetRotation = frame.rotation ?? sampledTransform.rotation;
  const sourceMesh = frame.mesh ?? sampledTransform.mesh;
  const mesh = sourceMesh
    ? transformPlanarMesh(
        sourceMesh,
        { x: sampledTransform.x, y: sampledTransform.y },
        { x: frame.x, y: frame.y },
        targetScale / Math.max(0.2, sampledTransform.scale),
        targetRotation - sampledTransform.rotation,
      )
    : undefined;
  const nextFrame: VfxKeyframe = {
    ...frame,
    confidence: frame.confidence ?? sampledTransform.confidence,
    ...(mesh ? { mesh } : {}),
    ...((frame.occlusionMask ?? sampledTransform.occlusionMask)
      ? { occlusionMask: frame.occlusionMask ?? sampledTransform.occlusionMask }
      : {}),
  };
  if (matchingIndex >= 0) nextFrames[matchingIndex] = nextFrame;
  else nextFrames.push(nextFrame);
  nextFrames.sort((left, right) => left.time - right.time);
  const first = nextFrames[0] ?? frame;
  const { keyframePath: _legacyPath, ...withoutLegacyPath } = mark;
  return {
    ...withoutLegacyPath,
    x: first.x,
    y: first.y,
    scale: first.scale ?? mark.scale ?? 1,
    rotation: first.rotation ?? mark.rotation ?? 0,
    keyframes: nextFrames,
    keyframeMode: true,
  };
}

export function replaceVfxMarkKeyframes(mark: VfxMark, frames: readonly VfxKeyframe[]): VfxMark {
  if (!frames.length) return mark;
  const startTime = frames[0]?.time ?? mark.time;
  const endTime = frames[frames.length - 1]?.time ?? startTime;
  const preserved = (mark.keyframes?.length ? mark.keyframes : normalizeVfxMarkKeyframes(mark).keyframes ?? [])
    .filter((frame) => frame.time < startTime - 1 / 120 || frame.time > endTime + 1 / 120);
  const combined = [...preserved.map((frame) => ({ ...frame })), ...frames.map((frame) => ({ ...frame }))]
    .sort((left, right) => left.time - right.time);
  const first = combined[0] ?? frames[0]!;
  const { keyframePath: _legacyPath, ...withoutLegacyPath } = mark;
  return {
    ...withoutLegacyPath,
    x: first.x,
    y: first.y,
    scale: first.scale ?? mark.scale ?? 1,
    rotation: first.rotation ?? mark.rotation ?? 0,
    keyframes: combined,
    keyframeMode: true,
  };
}

export type VfxTitlePreset = 'lowerThird' | 'viralSubtitle' | 'cinematic' | 'credits';
export type VfxTitleFontStyle = 'clean' | 'neon' | 'threeD' | 'outline';
export type VfxTitleAnimation = 'typewriter' | 'fade' | 'pop' | 'slide';

export interface VfxTitle {
  preset: VfxTitlePreset;
  text: string;
  subtitle: string;
  fontStyle: VfxTitleFontStyle;
  color: string;
  accentColor: string;
  animation: VfxTitleAnimation;
  fontSize: number;
  shadow: boolean;
  duration: number;
}

export interface ObjectRemovalSelection {
  mode: 'brush' | 'rectangle' | 'roundedRectangle' | 'ellipse' | 'polygon' | 'star';
  points: Array<{ x: number; y: number }>;
  smoothPoints?: number[];
  radius: number;
  feather: number;
}

export interface VfxPaintStroke {
  mode: 'brush' | 'cloneStamp' | 'eraser';
  points: Array<{ x: number; y: number }>;
  radius: number;
  color: string;
  sourceOffsetX?: number;
  sourceOffsetY?: number;
}

export function isFaceVfx(id: VfxId | null): boolean {
  return id === 'zombieEyes' || id === 'greenVeins' || id === 'faceWound' || id === 'eyeVfx';
}

export function isBodyTrackedVfx(id: VfxId | null): id is 'blood' | 'squibHit' | 'arterialPump' | 'bodyElectricity' {
  return id === 'blood' || id === 'squibHit' || id === 'arterialPump' || id === 'bodyElectricity';
}

/** Effects whose position should follow the actual pixels under the placement click using planar optical tracking (LK + NCC + Homography). */
export function isOpticalSurfaceVfx(id: VfxId | null): boolean {
  return id === 'bulletHole' || id === 'blood' || id === 'squibHit' || id === 'arterialPump'
    || id === 'pumpedBlood' || id === 'impactDust' || id === 'sparkBurst'
    || id === 'bodyElectricity' || id === 'greenVeins' || id === 'faceWound' || id === 'muzzle'
    || id === 'wallCracks' || id === 'impact' || id === 'explosion' || id === 'fireSparks'
    || id === 'volumetricSmoke' || id === 'dustPlume' || id === 'muzzleSmoke'
    || id === 'shatteredGlass' || id === 'flyingDebris' || id === 'embers'
    || id === 'energyBlade' || id === 'lightning' || id === 'shockwave' || id === 'laserBeam'
    || id === 'forcePush' || id === 'aura' || id === 'teleport' || id === 'lensFlare'
    || id === 'ashDisintegration';
}

/** Wounds remain locked only when explicitly authored with static PNG overlays without tracking. */
export function isStaticLockedWoundVfx(id: VfxId | null): boolean {
  return id === 'pngOverlay';
}

/** Mocha-style planar optical tracking stays enabled for all world-space surface, impact, fire, energy, blood, and weapon effects. */
export function isOpticalSurfaceTrackableVfx(id: VfxId | null): boolean {
  return isOpticalSurfaceVfx(id) && !isStaticLockedWoundVfx(id);
}

const POSE_BODY_SEGMENTS: Array<{ id: PoseBodySegment; start: number; end: number }> = [
  { id: 'head', start: 7, end: 8 },
  { id: 'shoulders', start: 11, end: 12 },
  { id: 'hips', start: 23, end: 24 },
  { id: 'leftTorso', start: 11, end: 23 },
  { id: 'rightTorso', start: 12, end: 24 },
  { id: 'leftUpperArm', start: 11, end: 13 },
  { id: 'leftForearm', start: 13, end: 15 },
  { id: 'rightUpperArm', start: 12, end: 14 },
  { id: 'rightForearm', start: 14, end: 16 },
  { id: 'leftThigh', start: 23, end: 25 },
  { id: 'leftShin', start: 25, end: 27 },
  { id: 'rightThigh', start: 24, end: 26 },
  { id: 'rightShin', start: 26, end: 28 },
];

function isVisiblePosePoint(point: PoseLandmarkPoint | undefined): point is PoseLandmarkPoint {
  return !!point && (point.visibility === undefined || point.visibility >= 0.25)
    && (point.presence === undefined || point.presence >= 0.25)
    && Number.isFinite(point.x) && Number.isFinite(point.y);
}

export function isPoseHorizontal(landmarks: PoseLandmarkPoint[]): boolean {
  const leftShoulder = landmarks[11];
  const rightShoulder = landmarks[12];
  const leftHip = landmarks[23];
  const rightHip = landmarks[24];
  if (![leftShoulder, rightShoulder, leftHip, rightHip].every(isVisiblePosePoint)) return false;
  const shoulderX = (leftShoulder.x + rightShoulder.x) * 0.5;
  const shoulderY = (leftShoulder.y + rightShoulder.y) * 0.5;
  const hipX = (leftHip.x + rightHip.x) * 0.5;
  const hipY = (leftHip.y + rightHip.y) * 0.5;
  return Math.abs(hipX - shoulderX) > Math.abs(hipY - shoulderY) * 1.12;
}

export function estimateBodyFloorLine(landmarks: PoseLandmarkPoint[], height: number): number | null {
  const feet = [27, 28, 29, 30, 31, 32]
    .map((index) => landmarks[index])
    .filter(isVisiblePosePoint);
  if (feet.length === 0) return null;
  return Math.min(height, Math.max(...feet.map((point) => point.y)) + Math.max(8, height * 0.015));
}

function getPoseCenter(landmarks: PoseLandmarkPoint[]): { x: number; y: number } | null {
  const torsoPoints = [landmarks[11], landmarks[12], landmarks[23], landmarks[24]].filter(isVisiblePosePoint);
  const visiblePoints = torsoPoints.length >= 2 ? torsoPoints : landmarks.filter(isVisiblePosePoint);
  if (visiblePoints.length < 2) return null;
  return {
    x: visiblePoints.reduce((sum, point) => sum + point.x, 0) / visiblePoints.length,
    y: visiblePoints.reduce((sum, point) => sum + point.y, 0) / visiblePoints.length,
  };
}

type TorsoQuad = [{ x: number; y: number }, { x: number; y: number }, { x: number; y: number }, { x: number; y: number }];

function getTorsoQuad(landmarks: PoseLandmarkPoint[]): TorsoQuad | null {
  const leftShoulder = landmarks[11];
  const rightShoulder = landmarks[12];
  const rightHip = landmarks[24];
  const leftHip = landmarks[23];
  if (![leftShoulder, rightShoulder, rightHip, leftHip].every(isVisiblePosePoint)) return null;
  return [leftShoulder, rightShoulder, rightHip, leftHip];
}

function torsoQuadPoint(corners: TorsoQuad, u: number, v: number): { x: number; y: number } {
  const [topLeft, topRight, bottomRight, bottomLeft] = corners;
  const topWeight = 1 - v;
  const bottomWeight = v;
  return {
    x: topLeft.x * (1 - u) * topWeight + topRight.x * u * topWeight + bottomRight.x * u * bottomWeight + bottomLeft.x * (1 - u) * bottomWeight,
    y: topLeft.y * (1 - u) * topWeight + topRight.y * u * topWeight + bottomRight.y * u * bottomWeight + bottomLeft.y * (1 - u) * bottomWeight,
  };
}

function torsoQuadBasis(corners: TorsoQuad, u: number, v: number): { u: { x: number; y: number }; v: { x: number; y: number } } {
  const [topLeft, topRight, bottomRight, bottomLeft] = corners;
  return {
    u: {
      x: (topRight.x - topLeft.x) * (1 - v) + (bottomRight.x - bottomLeft.x) * v,
      y: (topRight.y - topLeft.y) * (1 - v) + (bottomRight.y - bottomLeft.y) * v,
    },
    v: {
      x: (bottomLeft.x - topLeft.x) * (1 - u) + (bottomRight.x - topRight.x) * u,
      y: (bottomLeft.y - topLeft.y) * (1 - u) + (bottomRight.y - topRight.y) * u,
    },
  };
}

function closestTorsoUv(corners: TorsoQuad, x: number, y: number): { u: number; v: number; distance: number } {
  let u = 0.5;
  let v = 0.5;
  for (let iteration = 0; iteration < 10; iteration += 1) {
    const point = torsoQuadPoint(corners, u, v);
    const basis = torsoQuadBasis(corners, u, v);
    const errorX = point.x - x;
    const errorY = point.y - y;
    const determinant = basis.u.x * basis.v.y - basis.v.x * basis.u.y;
    if (Math.abs(determinant) < 0.0001) break;
    const deltaU = (errorX * basis.v.y - errorY * basis.v.x) / determinant;
    const deltaV = (basis.u.x * errorY - basis.u.y * errorX) / determinant;
    u = Math.max(-0.5, Math.min(1.5, u - deltaU));
    v = Math.max(-0.5, Math.min(1.5, v - deltaV));
    if (Math.hypot(deltaU, deltaV) < 0.0001) break;
  }
  const clampedU = Math.max(0, Math.min(1, u));
  const clampedV = Math.max(0, Math.min(1, v));
  const closest = torsoQuadPoint(corners, clampedU, clampedV);
  return { u: clampedU, v: clampedV, distance: Math.hypot(closest.x - x, closest.y - y) };
}

function torsoAffineBetween(initial: TorsoQuad, current: TorsoQuad, u: number, v: number): [number, number, number, number] | undefined {
  const from = torsoQuadBasis(initial, u, v);
  const to = torsoQuadBasis(current, u, v);
  const determinant = from.u.x * from.v.y - from.v.x * from.u.y;
  if (Math.abs(determinant) < 1) return undefined;
  const inverseDeterminant = 1 / determinant;
  const a = (to.u.x * from.v.y - to.v.x * from.u.y) * inverseDeterminant;
  const c = (-to.u.x * from.v.x + to.v.x * from.u.x) * inverseDeterminant;
  const b = (to.u.y * from.v.y - to.v.y * from.u.y) * inverseDeterminant;
  const d = (-to.u.y * from.v.x + to.v.y * from.u.x) * inverseDeterminant;
  if (![a, b, c, d].every(Number.isFinite)) return undefined;
  const det = a * d - b * c;
  // Prevent mirror flips or runaway stretch when a person turns full profile
  if (det <= 0.18 || det >= 4.5) return undefined;
  const sx = Math.max(0.45, Math.min(2.2, Math.hypot(a, b)));
  const sy = Math.max(0.45, Math.min(2.2, Math.hypot(c, d)));
  const scaleA = sx / Math.max(1e-4, Math.hypot(a, b));
  const scaleC = sy / Math.max(1e-4, Math.hypot(c, d));
  return [a * scaleA, b * scaleA, c * scaleC, d * scaleC];
}

export const BODY_SEGMENT_LABELS_ES: Record<PoseBodySegment, string> = {
  head: 'Cabeza',
  shoulders: 'Hombros',
  hips: 'Cadera',
  leftTorso: 'Pecho / Torso',
  rightTorso: 'Pecho / Torso',
  leftUpperArm: 'Brazo Izq.',
  leftForearm: 'Antebrazo Izq.',
  rightUpperArm: 'Brazo Der.',
  rightForearm: 'Antebrazo Der.',
  leftThigh: 'Muslo Izq.',
  leftShin: 'Pierna Izq.',
  rightThigh: 'Muslo Der.',
  rightShin: 'Pierna Der.',
};

export const BODY_ZONE_OPTIONS: Array<{ id: BodyZoneId; label: string }> = [
  { id: 'head', label: 'Cabeza' },
  { id: 'shoulders', label: 'Hombros' },
  { id: 'chest', label: 'Pecho' },
  { id: 'abdomen', label: 'Abdomen' },
  { id: 'leftUpperArm', label: 'Brazo I.' },
  { id: 'rightUpperArm', label: 'Brazo D.' },
  { id: 'leftForearm', label: 'Antebr. I.' },
  { id: 'rightForearm', label: 'Antebr. D.' },
  { id: 'leftThigh', label: 'Muslo I.' },
  { id: 'rightThigh', label: 'Muslo D.' },
  { id: 'leftShin', label: 'Pierna I.' },
  { id: 'rightShin', label: 'Pierna D.' },
];

export const MIRROR_BODY_SEGMENT: Partial<Record<PoseBodySegment, PoseBodySegment>> = {
  leftTorso: 'rightTorso',
  rightTorso: 'leftTorso',
  leftUpperArm: 'rightUpperArm',
  rightUpperArm: 'leftUpperArm',
  leftForearm: 'rightForearm',
  rightForearm: 'leftForearm',
  leftThigh: 'rightThigh',
  rightThigh: 'leftThigh',
  leftShin: 'rightShin',
  rightShin: 'leftShin',
};

/** Creates a body anchor snapped cleanly to an explicit anatomical zone from detected MediaPipe 33-pt poses. */
export function createBodyAnchorForZone(
  poses: PoseLandmarkPoint[][],
  zone: BodyZoneId,
  referenceX: number,
  referenceY: number,
  width: number,
  height: number,
): BodyVfxAnchor | null {
  const nearest = findTrackedBodyPose(poses, referenceX, referenceY, width, height)
    ?? (poses.length > 0 ? (() => {
      const c = getPoseCenter(poses[0]);
      return c ? { landmarks: poses[0], centerX: c.x, centerY: c.y } : null;
    })() : null);
  if (!nearest) return null;
  const { landmarks, centerX, centerY } = nearest;

  if (zone === 'chest' || zone === 'abdomen') {
    const torso = getTorsoQuad(landmarks);
    if (!torso) return null;
    const u = 0.5;
    const v = zone === 'chest' ? 0.28 : 0.7;
    const leftShoulder = landmarks[11];
    const rightShoulder = landmarks[12];
    const dx = rightShoulder.x - leftShoulder.x;
    const dy = rightShoulder.y - leftShoulder.y;
    const length = Math.max(8, Math.hypot(dx, dy));
    return {
      segment: zone === 'chest' ? 'shoulders' : 'hips',
      ratio: 0.5,
      normalOffset: 0,
      initialSegmentLength: length,
      initialAngle: Math.atan2(dy, dx),
      poseCenterX: centerX,
      poseCenterY: centerY,
      torsoUv: { u, v },
      initialTorsoCorners: [
        { x: torso[0].x, y: torso[0].y },
        { x: torso[1].x, y: torso[1].y },
        { x: torso[2].x, y: torso[2].y },
        { x: torso[3].x, y: torso[3].y },
      ],
    };
  }

  const segmentId: PoseBodySegment = zone;
  const def = POSE_BODY_SEGMENTS.find((s) => s.id === segmentId);
  if (!def) return null;
  const start = segmentId === 'head'
    ? (isVisiblePosePoint(landmarks[7]) ? landmarks[7] : landmarks[3])
    : landmarks[def.start];
  const end = segmentId === 'head'
    ? (isVisiblePosePoint(landmarks[8]) ? landmarks[8] : landmarks[6])
    : landmarks[def.end];
  if (!isVisiblePosePoint(start) || !isVisiblePosePoint(end)) return null;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy);
  if (length < 6) return null;
  return {
    segment: segmentId,
    ratio: 0.5,
    normalOffset: 0,
    initialSegmentLength: length,
    initialAngle: Math.atan2(dy, dx),
    poseCenterX: centerX,
    poseCenterY: centerY,
  };
}

/** Mirrors a body anchor to the opposite limb or opposite torso side for symmetric VFX placement. */
export function mirrorBodyAnchor(
  anchor: BodyVfxAnchor,
  poses?: PoseLandmarkPoint[][],
): BodyVfxAnchor {
  if (anchor.torsoUv) {
    return {
      ...anchor,
      torsoUv: { u: Math.max(0, Math.min(1, 1 - anchor.torsoUv.u)), v: anchor.torsoUv.v },
      normalOffset: -anchor.normalOffset,
    };
  }
  const mirroredSegment = MIRROR_BODY_SEGMENT[anchor.segment] ?? anchor.segment;
  let initialAngle = anchor.initialAngle;
  let initialSegmentLength = anchor.initialSegmentLength;
  if (poses && poses.length > 0 && mirroredSegment !== anchor.segment) {
    const def = POSE_BODY_SEGMENTS.find((s) => s.id === mirroredSegment);
    const pose = poses[0];
    if (def && pose) {
      const s = pose[def.start];
      const e = pose[def.end];
      if (isVisiblePosePoint(s) && isVisiblePosePoint(e)) {
        const len = Math.hypot(e.x - s.x, e.y - s.y);
        if (len >= 6) {
          initialSegmentLength = len;
          initialAngle = Math.atan2(e.y - s.y, e.x - s.x);
        }
      }
    }
  }
  return {
    ...anchor,
    segment: mirroredSegment,
    normalOffset: -anchor.normalOffset,
    initialAngle,
    initialSegmentLength,
  };
}

export function isBodyTrackableVfx(id: VfxId | null): boolean {
  if (!id) return false;
  return id !== 'title' && id !== 'objectRemoval' && id !== 'cinemaBokeh' && id !== 'cloneScene' && id !== 'wallCracks' && id !== 'shatteredGlass';
}

/** Associates a pose with the nearest previously tracked torso center. */
export function findTrackedBodyPose(
  poses: PoseLandmarkPoint[][],
  centerX: number,
  centerY: number,
  width: number,
  height: number,
): { landmarks: PoseLandmarkPoint[]; centerX: number; centerY: number } | null {
  let best: { landmarks: PoseLandmarkPoint[]; centerX: number; centerY: number } | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const landmarks of poses) {
    const center = getPoseCenter(landmarks);
    if (!center) continue;
    const distance = Math.hypot(center.x - centerX, center.y - centerY);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = { landmarks, centerX: center.x, centerY: center.y };
    }
  }
  const recoveryRadius = Math.max(96, Math.min(600, Math.hypot(width, height) * 0.42));
  return best && bestDistance <= recoveryRadius ? best : null;
}

/** Binds a click to the nearest visible torso/limb segment when it is close enough. */
export function createBodyVfxAnchor(
  poses: PoseLandmarkPoint[][],
  x: number,
  y: number,
  width: number,
  height: number,
): BodyVfxAnchor | null {
  let best: {
    segment: PoseBodySegment;
    ratio: number;
    normalOffset: number;
    length: number;
    angle: number;
    distance: number;
    centerX: number;
    centerY: number;
    bodyHeight: number;
  } | null = null;
  let bestTorso: {
    corners: TorsoQuad;
    u: number;
    v: number;
    distance: number;
    centerX: number;
    centerY: number;
    bodyHeight: number;
  } | null = null;

  for (const landmarks of poses) {
    const center = getPoseCenter(landmarks);
    if (!center) continue;
    const visible = landmarks.filter(isVisiblePosePoint);
    const bodyHeight = visible.length > 1
      ? Math.max(1, Math.max(...visible.map((point) => point.y)) - Math.min(...visible.map((point) => point.y)))
      : height * 0.2;
    const torsoCorners = getTorsoQuad(landmarks);
    if (torsoCorners) {
      const torsoUv = closestTorsoUv(torsoCorners, x, y);
      if (!bestTorso || torsoUv.distance < bestTorso.distance) {
        bestTorso = {
          corners: torsoCorners,
          u: torsoUv.u,
          v: torsoUv.v,
          distance: torsoUv.distance,
          centerX: center.x,
          centerY: center.y,
          bodyHeight,
        };
      }
    }
    for (const segment of POSE_BODY_SEGMENTS) {
      const start = landmarks[segment.start];
      const end = landmarks[segment.end];
      if (!isVisiblePosePoint(start) || !isVisiblePosePoint(end)) continue;
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const length = Math.hypot(dx, dy);
      if (length < 8) continue;
      const ratio = Math.max(0, Math.min(1, ((x - start.x) * dx + (y - start.y) * dy) / (length * length)));
      const closestX = start.x + dx * ratio;
      const closestY = start.y + dy * ratio;
      const distance = Math.hypot(x - closestX, y - closestY);
      if (!best || distance < best.distance) {
        const normalX = -dy / length;
        const normalY = dx / length;
        best = {
          segment: segment.id,
          ratio,
          normalOffset: ((x - closestX) * normalX + (y - closestY) * normalY) / length,
          length,
          angle: Math.atan2(dy, dx),
          distance,
          centerX: center.x,
          centerY: center.y,
          bodyHeight,
        };
      }
    }
  }

  if (bestTorso) {
    const torsoAttachDistance = Math.max(52, Math.min(Math.min(width, height) * 0.28, bestTorso.bodyHeight * 0.30));
    if (bestTorso.distance <= torsoAttachDistance) {
      const shoulderDx = bestTorso.corners[1].x - bestTorso.corners[0].x;
      const shoulderDy = bestTorso.corners[1].y - bestTorso.corners[0].y;
      return {
        segment: 'leftTorso',
        ratio: bestTorso.v,
        normalOffset: 0,
        initialSegmentLength: Math.hypot(shoulderDx, shoulderDy),
        initialAngle: Math.atan2(shoulderDy, shoulderDx),
        poseCenterX: bestTorso.centerX,
        poseCenterY: bestTorso.centerY,
        torsoUv: { u: bestTorso.u, v: bestTorso.v },
        initialTorsoCorners: bestTorso.corners.map((point) => ({ ...point })) as TorsoQuad,
      };
    }
  }

  const maxAttachDistance = best ? Math.max(48, Math.min(Math.min(width, height) * 0.26, best.bodyHeight * 0.26)) : 0;
  if (!best || best.distance > maxAttachDistance) return null;
  return {
    segment: best.segment,
    ratio: best.ratio,
    normalOffset: best.normalOffset,
    initialSegmentLength: best.length,
    initialAngle: best.angle,
    poseCenterX: best.centerX,
    poseCenterY: best.centerY,
  };
}

/** Resolves the saved segment ratio against the smoothed pose for this frame. */
export function resolveBodyVfxAnchor(
  landmarks: PoseLandmarkPoint[],
  anchor: BodyVfxAnchor,
): BodyVfxTarget | null {
  if (anchor.torsoUv && anchor.initialTorsoCorners) {
    const currentTorso = getTorsoQuad(landmarks);
    const center = getPoseCenter(landmarks);
    if (!currentTorso || !center) return null;
    const u = Math.max(0, Math.min(1, anchor.torsoUv.u));
    const v = Math.max(0, Math.min(1, anchor.torsoUv.v));
    const position = torsoQuadPoint(currentTorso, u, v);
    const affine = torsoAffineBetween(anchor.initialTorsoCorners, currentTorso, u, v);
    let fallbackRotation = 0;
    let fallbackScale = 1;
    if (!affine) {
      const initTopDx = anchor.initialTorsoCorners[1].x - anchor.initialTorsoCorners[0].x;
      const initTopDy = anchor.initialTorsoCorners[1].y - anchor.initialTorsoCorners[0].y;
      const curTopDx = currentTorso[1].x - currentTorso[0].x;
      const curTopDy = currentTorso[1].y - currentTorso[0].y;
      const initH = Math.hypot(
        (anchor.initialTorsoCorners[2].x + anchor.initialTorsoCorners[3].x) * 0.5 - (anchor.initialTorsoCorners[0].x + anchor.initialTorsoCorners[1].x) * 0.5,
        (anchor.initialTorsoCorners[2].y + anchor.initialTorsoCorners[3].y) * 0.5 - (anchor.initialTorsoCorners[0].y + anchor.initialTorsoCorners[1].y) * 0.5,
      );
      const curH = Math.hypot(
        (currentTorso[2].x + currentTorso[3].x) * 0.5 - (currentTorso[0].x + currentTorso[1].x) * 0.5,
        (currentTorso[2].y + currentTorso[3].y) * 0.5 - (currentTorso[0].y + currentTorso[1].y) * 0.5,
      );
      fallbackRotation = Math.atan2(curTopDy, curTopDx) - Math.atan2(initTopDy, initTopDx);
      fallbackScale = Math.max(0.45, Math.min(2.2, curH / Math.max(1, initH)));
    }
    return {
      x: position.x,
      y: position.y,
      rotation: fallbackRotation,
      scale: fallbackScale,
      poseCenterX: center.x,
      poseCenterY: center.y,
      affine,
      horizontal: isPoseHorizontal(landmarks),
    };
  }
  const segment = POSE_BODY_SEGMENTS.find((candidate) => candidate.id === anchor.segment);
  const start = anchor.segment === 'head'
    ? (isVisiblePosePoint(landmarks[7]) ? landmarks[7] : landmarks[3])
    : (segment ? landmarks[segment.start] : undefined);
  const end = anchor.segment === 'head'
    ? (isVisiblePosePoint(landmarks[8]) ? landmarks[8] : landmarks[6])
    : (segment ? landmarks[segment.end] : undefined);
  const center = getPoseCenter(landmarks);
  if (!isVisiblePosePoint(start) || !isVisiblePosePoint(end) || !center) return null;

  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy);
  if (length < 6) return null;
  const ratio = Math.max(0, Math.min(1, anchor.ratio));
  const normalX = -dy / length;
  const normalY = dx / length;
  const offset = anchor.normalOffset * length;
  return {
    x: start.x + dx * ratio + normalX * offset,
    y: start.y + dy * ratio + normalY * offset,
    rotation: Math.atan2(dy, dx) - anchor.initialAngle,
    scale: length / Math.max(1, anchor.initialSegmentLength),
    poseCenterX: center.x,
    poseCenterY: center.y,
    horizontal: isPoseHorizontal(landmarks),
  };
}

/** Exponential smoothing stabilizes landmarks between sparse PoseLandmarker inferences. */
export function smoothPoseLandmarks(
  previous: PoseLandmarkPoint[][],
  incoming: PoseLandmarkPoint[][],
  alpha = 0.46,
): PoseLandmarkPoint[][] {
  const usedPrevious = new Set<number>();
  const smoothedByPreviousIndex: Array<PoseLandmarkPoint[] | null> = Array.from({ length: previous.length }, () => null);
  const unmatched: PoseLandmarkPoint[][] = [];
  for (const pose of incoming) {
    const center = getPoseCenter(pose);
    let nearestIndex = -1;
    let nearestDistance = Number.POSITIVE_INFINITY;
    if (center) previous.forEach((candidate, index) => {
      if (usedPrevious.has(index)) return;
      const previousCenter = getPoseCenter(candidate);
      if (!previousCenter) return;
      const distance = Math.hypot(center.x - previousCenter.x, center.y - previousCenter.y);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestIndex = index;
      }
    });

    if (nearestIndex < 0 || nearestDistance > 360) {
      unmatched.push(pose.map((point) => ({ ...point })));
      continue;
    }
    usedPrevious.add(nearestIndex);
    const oldPose = previous[nearestIndex];
    smoothedByPreviousIndex[nearestIndex] = pose.map((point, pointIndex) => {
      const oldPoint = oldPose[pointIndex];
      if (!oldPoint) return { ...point };
      const movement = Math.hypot(point.x - oldPoint.x, point.y - oldPoint.y);
      // Eliminate rubbery lag: lock directly when moving, damp only tiny sub-pixel jitter
      const adaptiveAlpha = movement > 10 ? 1 : movement > 3 ? Math.max(alpha, 0.86) : Math.max(alpha, 0.72);
      return {
        ...point,
        x: oldPoint.x + (point.x - oldPoint.x) * adaptiveAlpha,
        y: oldPoint.y + (point.y - oldPoint.y) * adaptiveAlpha,
        ...(point.z === undefined ? {} : { z: (oldPoint.z ?? point.z) + (point.z - (oldPoint.z ?? point.z)) * adaptiveAlpha }),
      };
    });
  }
  return [...smoothedByPreviousIndex.filter((pose): pose is PoseLandmarkPoint[] => pose !== null), ...unmatched];
}

export function interpolatePoseLandmarks(
  from: PoseLandmarkPoint[][],
  to: PoseLandmarkPoint[][],
  progress: number,
): PoseLandmarkPoint[][] {
  const amount = Math.max(0, Math.min(1, progress));
  return to.map((pose, poseIndex) => pose.map((point, pointIndex) => {
    const source = from[poseIndex]?.[pointIndex] ?? point;
    return {
      ...point,
      x: source.x + (point.x - source.x) * amount,
      y: source.y + (point.y - source.y) * amount,
      ...(point.z === undefined ? {} : { z: (source.z ?? point.z) + (point.z - (source.z ?? point.z)) * amount }),
    };
  }));
}

function getFaceBoundsCenter(landmarks: FaceLandmarkPoint[]): { x: number; y: number } | null {
  if (landmarks.length === 0) return null;
  let minX = 1;
  let minY = 1;
  let maxX = 0;
  let maxY = 0;
  for (const point of landmarks) {
    minX = Math.min(minX, point.x);
    minY = Math.min(minY, point.y);
    maxX = Math.max(maxX, point.x);
    maxY = Math.max(maxY, point.y);
  }
  return { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
}

/** Creates a face identity and nearest landmark for a clicked point on the video canvas. */
export function createFaceVfxAnchor(
  faces: FaceLandmarkPoint[][],
  x: number,
  y: number,
  width: number,
  height: number,
): FaceVfxAnchor {
  const clickX = x / Math.max(1, width);
  const clickY = y / Math.max(1, height);
  let nearestFace: FaceLandmarkPoint[] | null = null;
  let nearestCenter = { x: clickX, y: clickY };
  let nearestDistance = Number.POSITIVE_INFINITY;

  for (const face of faces) {
    const center = getFaceBoundsCenter(face);
    if (!center) continue;
    const dx = (center.x - clickX) * width;
    const dy = (center.y - clickY) * height;
    const distance = dx * dx + dy * dy;
    if (distance < nearestDistance) {
      nearestFace = face;
      nearestCenter = center;
      nearestDistance = distance;
    }
  }

  let landmarkIndex = -1;
  if (nearestFace) {
    let closestDistance = Number.POSITIVE_INFINITY;
    nearestFace.forEach((point, index) => {
      const dx = (point.x - clickX) * width;
      const dy = (point.y - clickY) * height;
      const distance = dx * dx + dy * dy;
      if (distance < closestDistance) {
        closestDistance = distance;
        landmarkIndex = index;
      }
    });
  }

  return { faceX: nearestCenter.x, faceY: nearestCenter.y, clickX, clickY, landmarkIndex };
}

/** Picks the current face mesh nearest to a tracker's last normalized face center. */
export function findTrackedFace(
  faces: FaceLandmarkPoint[][],
  targetX: number,
  targetY: number,
  width: number,
  height: number,
): { landmarks: FaceLandmarkPoint[]; centerX: number; centerY: number } | null {
  let best: { landmarks: FaceLandmarkPoint[]; centerX: number; centerY: number } | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const landmarks of faces) {
    const center = getFaceBoundsCenter(landmarks);
    if (!center) continue;
    const dx = (center.x - targetX) * width;
    const dy = (center.y - targetY) * height;
    const distance = dx * dx + dy * dy;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = { landmarks, centerX: center.x, centerY: center.y };
    }
  }
  return best;
}

export function vfxLabel(id: VfxId): string {
  if (id === 'paintStroke') return 'Paint Stroke';
  if (id === 'puppetPin') return 'Puppet Pin';
  return VFX_EFFECTS.find((v) => v.id === id)?.label ?? id;
}

export function vfxColor(id: VfxId): string {
  switch (id) {
    case 'muzzle':
      return '#fbbf24';
    case 'teleport':
      return '#a855f7';
    case 'impact':
      return '#ef4444';
    case 'explosion':
      return '#f97316';
    case 'aura':
      return '#22d3ee';
    case 'telekinesis':
      return '#38bdf8';
    case 'blood':
      return '#991b1b';
    case 'arterialPump':
      return '#7f1d1d';
    case 'bulletHole':
      return '#4b5563';
    case 'zombieEyes':
      return '#86efac';
    case 'greenVeins':
      return '#22c55e';
    case 'faceWound':
      return '#b91c1c';
    case 'squibHit':
      return '#dc2626';
    case 'energyBlade':
      return '#67e8f9';
    case 'lightning':
      return '#c4b5fd';
    case 'shockwave':
      return '#93c5fd';
    case 'lensFlare':
      return '#fde68a';
    case 'cameraShake':
      return '#f472b6';
    case 'shatteredGlass':
      return '#a5f3fc';
    case 'flyingDebris':
      return '#d6d3d1';
    case 'dustPlume':
    case 'muzzleSmoke':
    case 'volumetricSmoke':
      return '#9ca3af';
    case 'fireSparks':
      return '#fb923c';
    case 'wallCracks':
      return '#a8a29e';
    case 'bodyElectricity':
      return '#67e8f9';
    case 'ashDisintegration':
      return '#d6d3d1';
    case 'objectRemoval':
      return '#34d399';
    case 'paintStroke':
      return '#ef4444';
    case 'puppetPin':
      return '#f0abfc';
    case 'title':
      return '#e879f9';
    case 'cinematicRain':
      return '#60a5fa';
    case 'embers':
      return '#fb923c';
    case 'laserBeam':
      return '#22d3ee';
    case 'forcePush':
      return '#c4b5fd';
    case 'cinemaBokeh':
      return '#93c5fd';
    case 'speedEcho':
      return '#67e8f9';
    case 'cloneScene':
      return '#c4b5fd';
    case 'pngOverlay':
      return '#f0abfc';
    case 'pumpedBlood':
      return '#be123c';
    case 'impactDust':
      return '#d6d3d1';
    case 'sparkBurst':
      return '#fbbf24';
    case 'opticalInvisibility':
      return '#67e8f9';
    case 'armFireWrap':
      return '#f97316';
    case 'eyeVfx':
      return '#f43f5e';
  }
}

export interface VfxBounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export function getVfxScale(mark: VfxMark): number {
  return Math.max(0.2, Math.min(4, mark.scale ?? 1));
}

export function getVfxPresetForMark(mark: VfxMark): HollywoodVfxPreset | undefined {
  return getHollywoodVfxPreset(mark.presetId);
}

function getMarkSeed(mark: VfxMark, salt = 0): number {
  const preset = getVfxPresetForMark(mark);
  return (preset?.seed ?? mark.id * 1031) + mark.id * 17 + salt;
}

/** Returns the on-canvas transform bounds used by the selection frame and resize handles. */
export function getVfxBounds(
  mark: VfxMark,
  width: number,
  height: number,
  faceTarget?: FaceVfxTarget,
): VfxBounds {
  const fallbackSize: Record<VfxId, [number, number]> = {
    muzzle: mark.weapon === 'sniper' || mark.weapon === 'sciFiLaser' ? [150, 76] : mark.weapon === 'assaultRifle' ? [142, 110] : [94, 88],
    teleport: [210, 210],
    impact: [130, 130],
    explosion: [230, 230],
    aura: [190, 190],
    telekinesis: [Math.max(100, (mark.telekinesis?.radius ?? 52) * 2.5), Math.max(100, (mark.telekinesis?.radius ?? 52) * 2.5)],
    blood: [150, 150],
    arterialPump: [210, 190],
    bulletHole: [76, 76],
    zombieEyes: [130, 155],
    greenVeins: [150, 180],
    faceWound: [58, 58],
    squibHit: [132, 138],
    energyBlade: [270, 340],
    lightning: [260, 300],
    shockwave: [460, 460],
    lensFlare: [460, 100],
    cameraShake: [96, 96],
    shatteredGlass: [280, 280],
    flyingDebris: [230, 230],
    dustPlume: [300, 380],
    cinematicRain: [Math.min(width, height) * 0.56, Math.min(width, height) * 0.68],
    embers: [230, 280],
    laserBeam: [Math.max(width, height), 70],
    forcePush: [360, 360],
    muzzleSmoke: [150, 220],
    fireSparks: [260, 340],
    volumetricSmoke: [380, 420],
    wallCracks: [280, 280],
    bodyElectricity: [280, 400],
    ashDisintegration: [360, 440],
    cinemaBokeh: [width, height],
    speedEcho: [280, 240],
    cloneScene: [width, height],
    objectRemoval: [120, 120],
    paintStroke: [120, 120],
    puppetPin: [48, 48],
    pngOverlay: [160, 160],
    title: [640, 160],
    pumpedBlood: [210, 190],
    impactDust: [220, 220],
    sparkBurst: [210, 210],
    opticalInvisibility: [280, 420],
    armFireWrap: [320, 320],
    eyeVfx: [160, 130],
  };
  let bounds: VfxBounds;
  if (faceTarget && isFaceVfx(mark.vfx) && faceTarget.landmarks.length > 0) {
    const points = mark.vfx === 'faceWound' && faceTarget.landmarks[faceTarget.landmarkIndex]
      ? [faceTarget.landmarks[faceTarget.landmarkIndex]]
      : faceTarget.landmarks;
    const padding = mark.vfx === 'faceWound' ? 30 : 12;
    bounds = {
      left: Math.min(...points.map((point) => point.x * width)) - padding,
      top: Math.min(...points.map((point) => point.y * height)) - padding,
      right: Math.max(...points.map((point) => point.x * width)) + padding,
      bottom: Math.max(...points.map((point) => point.y * height)) + padding,
    };
  } else if (mark.vfx === 'telekinesis' && mark.telekinesis) {
    const radius = mark.telekinesis.radius;
    bounds = {
      left: Math.min(mark.x, mark.telekinesis.targetX) - radius,
      top: Math.min(mark.y, mark.telekinesis.targetY) - radius,
      right: Math.max(mark.x, mark.telekinesis.targetX) + radius,
      bottom: Math.max(mark.y, mark.telekinesis.targetY) + radius,
    };
  } else if (mark.vfx === 'objectRemoval' && mark.objectRemoval?.points.length) {
    const selection = mark.objectRemoval;
    const padding = selection.mode === 'brush' ? selection.radius : 0;
    bounds = {
      left: Math.min(...selection.points.map((point) => point.x)) - padding,
      top: Math.min(...selection.points.map((point) => point.y)) - padding,
      right: Math.max(...selection.points.map((point) => point.x)) + padding,
      bottom: Math.max(...selection.points.map((point) => point.y)) + padding,
    };
  } else if (mark.vfx === 'paintStroke' && mark.paintStroke?.points.length) {
    const stroke = mark.paintStroke;
    const padding = Math.max(2, stroke.radius);
    bounds = {
      left: Math.min(...stroke.points.map((point) => point.x)) - padding,
      top: Math.min(...stroke.points.map((point) => point.y)) - padding,
      right: Math.max(...stroke.points.map((point) => point.x)) + padding,
      bottom: Math.max(...stroke.points.map((point) => point.y)) + padding,
    };
  } else if (mark.vfx === 'title' && mark.title) {
    const title = mark.title;
    const longestLine = Math.max(1, ...title.text.split(/\n/).map((line) => line.length));
    const fontSize = Math.max(12, title.fontSize);
    const boxWidth = title.preset === 'viralSubtitle'
      ? Math.min(width * 0.9, Math.max(360, longestLine * fontSize * 0.68 + 48))
      : title.preset === 'credits'
        ? Math.min(width * 0.82, Math.max(420, longestLine * fontSize * 0.62 + 24))
        : Math.min(width * 0.88, Math.max(220, longestLine * fontSize * 0.7 + (title.preset === 'lowerThird' ? 92 : 44)));
    const lineCount = Math.max(1, title.text.split(/\n/).length);
    const boxHeight = title.preset === 'credits'
      ? Math.min(height * 0.72, Math.max(250, lineCount * fontSize * 1.55))
      : Math.max(fontSize * (lineCount + (title.subtitle ? 1 : 0)) * 1.45 + 24, title.preset === 'lowerThird' ? 96 : 74);
    bounds = {
      left: mark.x - boxWidth / 2,
      top: mark.y - boxHeight / 2,
      right: mark.x + boxWidth / 2,
      bottom: mark.y + boxHeight / 2,
    };
  } else if (mark.vfx === 'pngOverlay' && mark.pngOverlay) {
    const overlayWidth = Math.max(1, mark.pngOverlay.width);
    const overlayHeight = Math.max(1, mark.pngOverlay.height);
    bounds = {
      left: mark.x - overlayWidth / 2,
      top: mark.y - overlayHeight / 2,
      right: mark.x + overlayWidth / 2,
      bottom: mark.y + overlayHeight / 2,
    };
  } else {
    const [boxWidth, boxHeight] = fallbackSize[mark.vfx];
    bounds = {
      left: mark.x - boxWidth / 2,
      top: mark.y - boxHeight / 2,
      right: mark.x + boxWidth / 2,
      bottom: mark.y + boxHeight / 2,
    };
  }

  const scale = getVfxScale(mark);
  return {
    left: mark.x + (bounds.left - mark.x) * scale + (mark.faceOffsetX ?? 0) * scale,
    top: mark.y + (bounds.top - mark.y) * scale + (mark.faceOffsetY ?? 0) * scale,
    right: mark.x + (bounds.right - mark.x) * scale + (mark.faceOffsetX ?? 0) * scale,
    bottom: mark.y + (bounds.bottom - mark.y) * scale + (mark.faceOffsetY ?? 0) * scale,
  };
}

export interface VfxSelectionGeometry {
  center: { x: number; y: number };
  corners: [{ x: number; y: number }, { x: number; y: number }, { x: number; y: number }, { x: number; y: number }];
  rotationHandle: { x: number; y: number };
}

/** Selection outline and rotation handle after optical surface, rotation, and flip transforms. */
export function getVfxSelectionGeometry(
  mark: VfxMark,
  width: number,
  height: number,
  faceTarget?: FaceVfxTarget,
  bodyTarget?: BodyVfxTarget | VfxSurfaceTarget,
): VfxSelectionGeometry {
  const bounds = getVfxBounds(mark, width, height, faceTarget);
  const center = { x: mark.x, y: mark.y };
  const radians = (mark.rotation ?? 0) * Math.PI / 180;
  const cosine = Math.cos(radians);
  const sine = Math.sin(radians);
  const sourceCorners = [
    { x: bounds.left, y: bounds.top },
    { x: bounds.right, y: bounds.top },
    { x: bounds.right, y: bounds.bottom },
    { x: bounds.left, y: bounds.bottom },
  ] as const;
  const corners = sourceCorners.map((point) => {
    let x = point.x - center.x;
    let y = point.y - center.y;
    x *= mark.flipX ? -1 : 1;
    y *= mark.flipY ? -1 : 1;
    [x, y] = [x * cosine - y * sine, x * sine + y * cosine];
    const surfaceAffine = bodyTarget?.affine ?? mark.affine;
    if (surfaceAffine) {
      const [a, b, c, d] = surfaceAffine;
      [x, y] = [a * x + c * y, b * x + d * y];
    } else if (bodyTarget) {
      const bodyCosine = Math.cos(bodyTarget.rotation);
      const bodySine = Math.sin(bodyTarget.rotation);
      const bodyX = x * bodyTarget.scale;
      const bodyY = y * bodyTarget.scale;
      [x, y] = [bodyX * bodyCosine - bodyY * bodySine, bodyX * bodySine + bodyY * bodyCosine];
    }
    return { x: center.x + x, y: center.y + y };
  }) as unknown as VfxSelectionGeometry['corners'];
  const topMidpoint = { x: (corners[0].x + corners[1].x) / 2, y: (corners[0].y + corners[1].y) / 2 };
  const outwardX = topMidpoint.x - center.x;
  const outwardY = topMidpoint.y - center.y;
  const outwardLength = Math.max(1, Math.hypot(outwardX, outwardY));
  const rotationHandle = {
    x: topMidpoint.x + outwardX / outwardLength * 28,
    y: topMidpoint.y + outwardY / outwardLength * 28,
  };
  return { center, corners, rotationHandle };
}

function transformMarkPoint(point: { x: number; y: number }, mark: VfxMark, offsetX = 0, offsetY = 0): { x: number; y: number } {
  const centerX = mark.x + offsetX;
  const centerY = mark.y + offsetY;
  let x = point.x + offsetX - centerX;
  let y = point.y + offsetY - centerY;
  x *= mark.flipX ? -1 : 1;
  y *= mark.flipY ? -1 : 1;
  const angle = (mark.rotation ?? 0) * Math.PI / 180;
  return {
    x: centerX + x * Math.cos(angle) - y * Math.sin(angle),
    y: centerY + x * Math.sin(angle) + y * Math.cos(angle),
  };
}

function applyVfxTransform(ctx: CanvasRenderingContext2D, mark: VfxMark, target?: BodyVfxTarget | VfxSurfaceTarget): void {
  const followRotation = mark.followRotation !== false;
  const followScale = mark.followScale !== false;
  const anchorX = (target?.x ?? mark.x) + (mark.anchorOffsetX ?? 0);
  const anchorY = (target?.y ?? mark.y) + (mark.anchorOffsetY ?? 0);
  ctx.translate(anchorX, anchorY);
  const surfaceAffine = target?.affine ?? mark.affine;
  if (surfaceAffine && followRotation && followScale) {
    const [a, b, c, d] = surfaceAffine;
    ctx.transform(a, b, c, d, 0, 0);
  } else if (surfaceAffine && (followRotation || followScale)) {
    const [a, b, c, d] = surfaceAffine;
    const scaleX = Math.max(0.45, Math.min(2.2, Math.hypot(a, b)));
    const scaleY = Math.max(0.45, Math.min(2.2, Math.hypot(c, d)));
    const uniformScale = (scaleX + scaleY) * 0.5;
    if (followRotation) ctx.rotate(Math.atan2(b, a));
    if (followScale) ctx.scale(uniformScale, uniformScale);
  } else if (target) {
    if (followRotation) ctx.rotate(target.rotation);
    if (followScale) ctx.scale(target.scale, target.scale);
  }
  ctx.rotate((mark.rotation ?? 0) * Math.PI / 180);
  ctx.scale(mark.flipX ? -1 : 1, mark.flipY ? -1 : 1);
  ctx.scale(getVfxScale(mark), getVfxScale(mark));
  ctx.translate(-anchorX, -anchorY);
}

interface ObjectRemovalCanvases {
  mask: HTMLCanvasElement;
  feathered: HTMLCanvasElement;
  previousBounds: { left: number; top: number; right: number; bottom: number } | null;
  sourcePixels: Uint8ClampedArray;
}

const objectRemovalCanvases = new WeakMap<HTMLCanvasElement, ObjectRemovalCanvases>();

function getSmoothedMaskPoints(points: Array<{ x: number; y: number }>, smoothPoints?: number[]): Array<{ x: number; y: number }> {
  if (points.length < 3 || !smoothPoints?.length) return points;
  const smoothSet = new Set(smoothPoints);
  const smoothed: Array<{ x: number; y: number }> = [];
  for (let index = 0; index < points.length; index += 1) {
    const current = points[index]!;
    if (!smoothSet.has(index)) {
      smoothed.push(current);
      continue;
    }
    const previous = points[(index - 1 + points.length) % points.length]!;
    const next = points[(index + 1) % points.length]!;
    const start = { x: (previous.x + current.x) * 0.5, y: (previous.y + current.y) * 0.5 };
    const end = { x: (current.x + next.x) * 0.5, y: (current.y + next.y) * 0.5 };
    const steps = 6;
    for (let step = 0; step <= steps; step += 1) {
      const t = step / steps;
      const inverse = 1 - t;
      smoothed.push({
        x: inverse * inverse * start.x + 2 * inverse * t * current.x + t * t * end.x,
        y: inverse * inverse * start.y + 2 * inverse * t * current.y + t * t * end.y,
      });
    }
  }
  return smoothed;
}

/**
 * Fills a selected video region from clean surrounding patches. Eight donor
 * directions are scored against the visible boundary, then feathered into the
 * original frame so seams do not become a hard cutout.
 */
export function applyObjectRemovalMask(
  ctx: CanvasRenderingContext2D,
  mark: VfxMark,
  transform: DOMMatrix,
  offsetX = 0,
  offsetY = 0,
): void {
  const selection = mark.objectRemoval;
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;
  if (!selection?.points.length || width < 2 || height < 2) return;

  const rawSelectionPoints = selection.mode === 'rectangle' && selection.points.length >= 2
    ? [
        { x: selection.points[0].x, y: selection.points[0].y },
        { x: selection.points[1].x, y: selection.points[0].y },
        { x: selection.points[1].x, y: selection.points[1].y },
        { x: selection.points[0].x, y: selection.points[1].y },
      ]
    : selection.points;
  const selectionPoints = selection.mode === 'brush'
    ? rawSelectionPoints
    : getSmoothedMaskPoints(rawSelectionPoints, selection.smoothPoints);
  const points = selectionPoints.map((point) => {
    const rotated = transformMarkPoint(point, mark, offsetX, offsetY);
    return new DOMPoint(rotated.x, rotated.y).matrixTransform(transform);
  });
  const transformScale = Math.max(0.1, Math.hypot(transform.a, transform.b));
  const radius = selection.mode === 'brush' ? Math.max(2, selection.radius * transformScale) : 0;
  const feather = Math.max(2, selection.feather * transformScale);
  const rawBounds = {
    left: Math.min(...points.map((point) => point.x)) - radius,
    top: Math.min(...points.map((point) => point.y)) - radius,
    right: Math.max(...points.map((point) => point.x)) + radius,
    bottom: Math.max(...points.map((point) => point.y)) + radius,
  };
  const bounds = {
    left: Math.max(0, rawBounds.left - feather * 3),
    top: Math.max(0, rawBounds.top - feather * 3),
    right: Math.min(width, rawBounds.right + feather * 3),
    bottom: Math.min(height, rawBounds.bottom + feather * 3),
  };
  if (bounds.right - bounds.left < 2 || bounds.bottom - bounds.top < 2) return;

  let canvases = objectRemovalCanvases.get(ctx.canvas);
  if (!canvases) {
    const mask = document.createElement('canvas');
    const feathered = document.createElement('canvas');
    canvases = { mask, feathered, previousBounds: null, sourcePixels: new Uint8ClampedArray(0) };
    objectRemovalCanvases.set(ctx.canvas, canvases);
  }
  for (const canvas of [canvases.mask, canvases.feathered]) {
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      canvases.previousBounds = null;
    }
  }
  const maskCtx = canvases.mask.getContext('2d');
  const featherCtx = canvases.feathered.getContext('2d');
  if (!maskCtx || !featherCtx) return;

  maskCtx.setTransform(1, 0, 0, 1, 0, 0);
  const previousBounds = canvases.previousBounds;
  const clearLeft = Math.max(0, Math.floor(Math.min(bounds.left, previousBounds?.left ?? bounds.left)));
  const clearTop = Math.max(0, Math.floor(Math.min(bounds.top, previousBounds?.top ?? bounds.top)));
  const clearRight = Math.min(width, Math.ceil(Math.max(bounds.right, previousBounds?.right ?? bounds.right)));
  const clearBottom = Math.min(height, Math.ceil(Math.max(bounds.bottom, previousBounds?.bottom ?? bounds.bottom)));
  maskCtx.clearRect(clearLeft, clearTop, clearRight - clearLeft, clearBottom - clearTop);
  featherCtx.setTransform(1, 0, 0, 1, 0, 0);
  featherCtx.clearRect(clearLeft, clearTop, clearRight - clearLeft, clearBottom - clearTop);
  canvases.previousBounds = bounds;
  maskCtx.setTransform(1, 0, 0, 1, 0, 0);
  maskCtx.fillStyle = '#fff';
  maskCtx.strokeStyle = '#fff';
  maskCtx.lineCap = 'round';
  maskCtx.lineJoin = 'round';
  if (selection.mode === 'rectangle' && points.length >= 2) {
    maskCtx.beginPath();
    maskCtx.moveTo(points[0].x, points[0].y);
    for (let index = 1; index < points.length; index += 1) maskCtx.lineTo(points[index].x, points[index].y);
    maskCtx.closePath();
    maskCtx.fill();
  } else {
    maskCtx.lineWidth = radius * 2;
    maskCtx.beginPath();
    maskCtx.moveTo(points[0].x, points[0].y);
    if (points.length === 1) {
      maskCtx.arc(points[0].x, points[0].y, radius, 0, Math.PI * 2);
      maskCtx.fill();
    } else {
      for (let index = 1; index < points.length; index += 1) maskCtx.lineTo(points[index].x, points[index].y);
      maskCtx.stroke();
    }
  }

  featherCtx.filter = `blur(${feather}px)`;
  featherCtx.drawImage(canvases.mask, clearLeft, clearTop, clearRight - clearLeft, clearBottom - clearTop, clearLeft, clearTop, clearRight - clearLeft, clearBottom - clearTop);
  featherCtx.filter = 'none';

  const maxDimension = Math.max(rawBounds.right - rawBounds.left, rawBounds.bottom - rawBounds.top);
  const padding = Math.ceil(maxDimension + feather * 3 + 8);
  const left = Math.max(0, Math.floor(bounds.left - padding));
  const top = Math.max(0, Math.floor(bounds.top - padding));
  const right = Math.min(width, Math.ceil(bounds.right + padding));
  const bottom = Math.min(height, Math.ceil(bounds.bottom + padding));
  const patchWidth = right - left;
  const patchHeight = bottom - top;
  if (patchWidth < 2 || patchHeight < 2) return;

  const source = ctx.getImageData(left, top, patchWidth, patchHeight);
  if (canvases.sourcePixels.length !== source.data.length) canvases.sourcePixels = new Uint8ClampedArray(source.data.length);
  const sourcePixels = canvases.sourcePixels;
  sourcePixels.set(source.data);
  const maskPixels = maskCtx.getImageData(left, top, patchWidth, patchHeight).data;
  const featherPixels = featherCtx.getImageData(left, top, patchWidth, patchHeight).data;
  const boxWidth = Math.max(4, rawBounds.right - rawBounds.left);
  const boxHeight = Math.max(4, rawBounds.bottom - rawBounds.top);
  const localLeft = Math.max(0, Math.floor(rawBounds.left - left));
  const localTop = Math.max(0, Math.floor(rawBounds.top - top));
  const localRight = Math.min(patchWidth - 1, Math.ceil(rawBounds.right - left));
  const localBottom = Math.min(patchHeight - 1, Math.ceil(rawBounds.bottom - top));
  const directions: Array<[number, number]> = [
    [-1, 0], [1, 0], [0, -1], [0, 1],
    [-1, -1], [1, -1], [-1, 1], [1, 1],
  ];
  const neighbors: Array<[number, number]> = [[-2, 0], [2, 0], [0, -2], [0, 2]];
  const boxCenterX = (rawBounds.left + rawBounds.right) / 2 - left;
  const boxCenterY = (rawBounds.top + rawBounds.bottom) / 2 - top;

  for (let y = localTop; y <= localBottom; y += 1) {
    for (let x = localLeft; x <= localRight; x += 1) {
      const pixelIndex = (y * patchWidth + x) * 4;
      const featherAlpha = featherPixels[pixelIndex + 3] / 255;
      if (featherAlpha <= 0.015) continue;

      let bestIndex = -1;
      let bestScore = Number.POSITIVE_INFINITY;
      const leftDistance = x - (rawBounds.left - left);
      const rightDistance = (rawBounds.right - left) - x;
      const topDistance = y - (rawBounds.top - top);
      const bottomDistance = (rawBounds.bottom - top) - y;
      const isCore = maskPixels[pixelIndex + 3] > 32;
      let hasOpenNeighbor = false;
      if (isCore) {
        for (const [neighborX, neighborY] of neighbors) {
          const contextX = x + neighborX;
          const contextY = y + neighborY;
          if (contextX < 0 || contextX >= patchWidth || contextY < 0 || contextY >= patchHeight) continue;
          if (maskPixels[(contextY * patchWidth + contextX) * 4 + 3] <= 32) {
            hasOpenNeighbor = true;
            break;
          }
        }
      }
      if (isCore && !hasOpenNeighbor) {
        let directionX = -1;
        let directionY = 0;
        let nearestDistance = leftDistance;
        if (rightDistance < nearestDistance) { directionX = 1; directionY = 0; nearestDistance = rightDistance; }
        if (topDistance < nearestDistance) { directionX = 0; directionY = -1; nearestDistance = topDistance; }
        if (bottomDistance < nearestDistance) { directionX = 0; directionY = 1; }
        const donorX = Math.round(x + directionX * (boxWidth + 4));
        const donorY = Math.round(y + directionY * (boxHeight + 4));
        if (donorX >= 0 && donorX < patchWidth && donorY >= 0 && donorY < patchHeight) {
          const donorIndex = (donorY * patchWidth + donorX) * 4;
          if (maskPixels[donorIndex + 3] <= 32) bestIndex = donorIndex;
        }
      }

      if (bestIndex < 0) for (const [directionX, directionY] of directions) {
        const donorX = Math.round(x + directionX * (boxWidth + 4));
        const donorY = Math.round(y + directionY * (boxHeight + 4));
        if (donorX < 0 || donorX >= patchWidth || donorY < 0 || donorY >= patchHeight) continue;
        const donorIndex = (donorY * patchWidth + donorX) * 4;
        if (maskPixels[donorIndex + 3] > 32) continue;

        let score = Math.max(0, -((x - boxCenterX) * directionX + (y - boxCenterY) * directionY)) * 0.2;
        let comparisons = 0;
        for (const [neighborX, neighborY] of neighbors) {
          const contextX = x + neighborX;
          const contextY = y + neighborY;
          const sampleX = donorX + neighborX;
          const sampleY = donorY + neighborY;
          if (contextX < 0 || contextX >= patchWidth || contextY < 0 || contextY >= patchHeight) continue;
          if (sampleX < 0 || sampleX >= patchWidth || sampleY < 0 || sampleY >= patchHeight) continue;
          const contextIndex = (contextY * patchWidth + contextX) * 4;
          const sampleIndex = (sampleY * patchWidth + sampleX) * 4;
          if (maskPixels[contextIndex + 3] > 32 || maskPixels[sampleIndex + 3] > 32) continue;
          score += Math.abs(sourcePixels[contextIndex] - sourcePixels[sampleIndex])
            + Math.abs(sourcePixels[contextIndex + 1] - sourcePixels[sampleIndex + 1])
            + Math.abs(sourcePixels[contextIndex + 2] - sourcePixels[sampleIndex + 2]);
          comparisons += 1;
        }
        score = comparisons > 0 ? score / comparisons : score + 30;
        if (score < bestScore) {
          bestScore = score;
          bestIndex = donorIndex;
        }
      }
      if (bestIndex < 0) continue;

      const keepAlpha = 1 - featherAlpha;
      for (let channel = 0; channel < 4; channel += 1) {
        source.data[pixelIndex + channel] = sourcePixels[pixelIndex + channel] * keepAlpha
          + sourcePixels[bestIndex + channel] * featherAlpha;
      }
    }
  }
  ctx.putImageData(source, left, top);
}

function drawObjectRemovalOutline(ctx: CanvasRenderingContext2D, mark: VfxMark, transform?: DOMMatrix): void {
  const selection = mark.objectRemoval;
  if (!selection?.points.length) return;
  ctx.save();
  if (transform) ctx.transform(transform.a, transform.b, transform.c, transform.d, transform.e, transform.f);
  ctx.translate(mark.x, mark.y);
  ctx.rotate((mark.rotation ?? 0) * Math.PI / 180);
  ctx.scale(mark.flipX ? -1 : 1, mark.flipY ? -1 : 1);
  ctx.translate(-mark.x, -mark.y);
  ctx.strokeStyle = '#34d399';
  ctx.fillStyle = 'rgba(52,211,153,0.12)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 5]);
  ctx.beginPath();
  if (selection.mode === 'rectangle' && selection.points.length >= 2) {
    const first = selection.points[0];
    const second = selection.points[1];
    ctx.rect(first.x, first.y, second.x - first.x, second.y - first.y);
    ctx.fill();
    ctx.stroke();
  } else if (selection.mode !== 'brush' && selection.points.length >= 3) {
    const points = getSmoothedMaskPoints(selection.points, selection.smoothPoints);
    ctx.moveTo(points[0].x, points[0].y);
    for (let index = 1; index < points.length; index += 1) {
      ctx.lineTo(points[index].x, points[index].y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.lineWidth = selection.radius * 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.moveTo(selection.points[0].x, selection.points[0].y);
    if (selection.points.length === 1) {
      ctx.arc(selection.points[0].x, selection.points[0].y, selection.radius, 0, Math.PI * 2);
      ctx.fill();
    } else {
      for (let index = 1; index < selection.points.length; index += 1) {
        ctx.lineTo(selection.points[index].x, selection.points[index].y);
      }
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);
  ctx.strokeStyle = '#d1fae5';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

export interface MotionMatch {
  x: number;
  y: number;
  /** Mean absolute difference per grayscale pixel (0–255). */
  sad: number;
}

export interface ScaleMotionMatch extends MotionMatch {
  scale: number;
}

export interface ChromaKeyConfig {
  keyColor: string;
  similarity: number;
  edgeSmoothness: number;
}

function hexToRgb(color: string): [number, number, number] {
  const match = /^#?([\da-f]{6})$/i.exec(color);
  if (!match) return [0, 255, 0];
  const value = Number.parseInt(match[1], 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function smoothStep(edge0: number, edge1: number, value: number): number {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Removes pixels close to a sampled key color and softens the transition at its edge. */
export function applyChromaKey(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: ChromaKeyConfig,
): void {
  const image = ctx.getImageData(0, 0, width, height);
  const [keyR, keyG, keyB] = hexToRgb(config.keyColor).map((channel) => channel / 255) as [number, number, number];
  const keyY = 0.299 * keyR + 0.587 * keyG + 0.114 * keyB;
  const keyU = -0.147 * keyR - 0.289 * keyG + 0.436 * keyB;
  const keyV = 0.615 * keyR - 0.515 * keyG - 0.1 * keyB;
  const keyChroma = Math.hypot(keyU, keyV);
  const threshold = 0.025 + (Math.max(0, Math.min(100, config.similarity)) / 100) * 0.22;
  const feather = 0.002 + (Math.max(0, Math.min(100, config.edgeSmoothness)) / 100) * 0.12;

  for (let index = 0; index < image.data.length; index += 4) {
    const red = image.data[index] / 255;
    const green = image.data[index + 1] / 255;
    const blue = image.data[index + 2] / 255;
    const y = 0.299 * red + 0.587 * green + 0.114 * blue;
    const u = -0.147 * red - 0.289 * green + 0.436 * blue;
    const v = 0.615 * red - 0.515 * green - 0.1 * blue;
    const pixelChroma = Math.hypot(u, v);
    const chromaDistance = keyChroma < 0.05
      ? Math.hypot(red - keyR, green - keyG, blue - keyB) / Math.sqrt(3)
      : pixelChroma < 0.035
        ? 1
        : Math.hypot(u / pixelChroma - keyU / keyChroma, v / pixelChroma - keyV / keyChroma) * 0.35
          + Math.abs(pixelChroma - keyChroma) * 0.25
          + Math.abs(y - keyY) * 0.1;
    const retainedAlpha = smoothStep(threshold, threshold + feather, chromaDistance);
    image.data[index + 3] = Math.round(image.data[index + 3] * retainedAlpha);
  }

  ctx.putImageData(image, 0, 0);
}

/** Samples an RGB color from the current rendered video frame. */
export function sampleChromaColor(frame: ImageData, x: number, y: number): string | null {
  const pixelX = Math.max(0, Math.min(frame.width - 1, Math.round(x)));
  const pixelY = Math.max(0, Math.min(frame.height - 1, Math.round(y)));
  const index = (pixelY * frame.width + pixelX) * 4;
  const toHex = (value: number) => Math.round(value).toString(16).padStart(2, '0');
  return `#${toHex(frame.data[index])}${toHex(frame.data[index + 1])}${toHex(frame.data[index + 2])}`;
}

const MOTION_PATCH_SIZE = 32;
const MOTION_PATCH_HALF = MOTION_PATCH_SIZE / 2;

/** Converts one video frame to luma for inexpensive SAD block matching. */
export function createMotionLuma(frame: ImageData): Uint8Array {
  const luma = new Uint8Array(frame.width * frame.height);
  for (let pixel = 0, source = 0; pixel < luma.length; pixel += 1, source += 4) {
    luma[pixel] = (frame.data[source] * 77 + frame.data[source + 1] * 150 + frame.data[source + 2] * 29) >> 8;
  }
  return luma;
}

const SURFACE_PATCH_RADIUS = 3;
const SURFACE_PATCH_SIZE = SURFACE_PATCH_RADIUS * 2 + 1;

function downsampleLuma(
  source: Uint8Array,
  width: number,
  height: number,
  reusable?: Uint8Array,
): { data: Uint8Array; width: number; height: number } {
  const nextWidth = Math.max(1, Math.floor(width / 2));
  const nextHeight = Math.max(1, Math.floor(height / 2));
  const data = reusable?.length === nextWidth * nextHeight ? reusable : new Uint8Array(nextWidth * nextHeight);
  for (let y = 0; y < nextHeight; y += 1) {
    for (let x = 0; x < nextWidth; x += 1) {
      const sourceIndex = (y * 2) * width + x * 2;
      data[y * nextWidth + x] = Math.round((source[sourceIndex]
        + source[sourceIndex + 1]
        + source[sourceIndex + width]
        + source[sourceIndex + width + 1]) * 0.25);
    }
  }
  return { data, width: nextWidth, height: nextHeight };
}

let reusableSurfaceLumaPyramid: SurfaceLumaPyramid | null = null;

/** Creates a quarter/half/full grayscale pyramid for sub-pixel surface tracking. */
export function createSurfaceLumaPyramid(frame: ImageData): SurfaceLumaPyramid {
  const halfWidth = Math.max(1, Math.floor(frame.width / 2));
  const halfHeight = Math.max(1, Math.floor(frame.height / 2));
  const quarterWidth = Math.max(1, Math.floor(halfWidth / 2));
  const quarterHeight = Math.max(1, Math.floor(halfHeight / 2));
  const existing = reusableSurfaceLumaPyramid;
  if (!existing || existing.levels[0]?.width !== frame.width || existing.levels[0]?.height !== frame.height) {
    reusableSurfaceLumaPyramid = {
      levels: [
        { data: new Uint8Array(frame.width * frame.height), width: frame.width, height: frame.height, scale: 1 },
        { data: new Uint8Array(halfWidth * halfHeight), width: halfWidth, height: halfHeight, scale: 2 },
        { data: new Uint8Array(quarterWidth * quarterHeight), width: quarterWidth, height: quarterHeight, scale: 4 },
      ],
    };
  }
  const pyramid = reusableSurfaceLumaPyramid!;
  const full = pyramid.levels[0]!;
  for (let pixel = 0, source = 0; pixel < full.data.length; pixel += 1, source += 4) {
    full.data[pixel] = (frame.data[source] * 77 + frame.data[source + 1] * 150 + frame.data[source + 2] * 29) >> 8;
  }
  const half = pyramid.levels[1]!;
  downsampleLuma(full.data, full.width, full.height, half.data);
  const quarter = pyramid.levels[2]!;
  downsampleLuma(half.data, half.width, half.height, quarter.data);
  return pyramid;
}

function sampleLumaBilinear(level: SurfaceLumaPyramid['levels'][number], x: number, y: number): number {
  const px = Math.max(0, Math.min(level.width - 1, x));
  const py = Math.max(0, Math.min(level.height - 1, y));
  const x0 = Math.floor(px);
  const y0 = Math.floor(py);
  const x1 = Math.min(level.width - 1, x0 + 1);
  const y1 = Math.min(level.height - 1, y0 + 1);
  const dx = px - x0;
  const dy = py - y0;
  const top = level.data[y0 * level.width + x0] * (1 - dx) + level.data[y0 * level.width + x1] * dx;
  const bottom = level.data[y1 * level.width + x0] * (1 - dx) + level.data[y1 * level.width + x1] * dx;
  return top * (1 - dy) + bottom * dy;
}

function captureSurfacePatch(
  level: SurfaceLumaPyramid['levels'][number],
  x: number,
  y: number,
  radius = SURFACE_PATCH_RADIUS,
  step = 1,
): number[] {
  const size = radius * 2 + 1;
  const patch = new Array<number>(size * size);
  for (let py = -radius; py <= radius; py += 1) {
    for (let px = -radius; px <= radius; px += 1) {
      patch[(py + radius) * size + px + radius]
        = Math.round(sampleLumaBilinear(level, x + px * step / level.scale, y + py * step / level.scale));
    }
  }
  return patch;
}

function getOpticalSurfaceSpan(id: VfxId): { x: number; y: number } {
  if (id === 'pngOverlay') return { x: 48, y: 48 };
  if (id === 'greenVeins') return { x: 96, y: 110 };
  if (id === 'faceWound') return { x: 44, y: 44 };
  if (id === 'bulletHole') return { x: 44, y: 44 };
  if (id === 'squibHit' || id === 'arterialPump') return { x: 72, y: 64 };
  if (id === 'bodyElectricity') return { x: 84, y: 94 };
  return { x: 68, y: 60 };
}

/**
 * Shi-Tomasi minimum-eigenvalue corner score on the level-0 luma image.
 * Used to snap outer planar tracking points onto real corners/texture instead of flat featureless pixels.
 */
function scoreCornerEnergy(level: SurfaceLumaPyramid['levels'][number], x: number, y: number): number {
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (let py = -2; py <= 2; py += 1) {
    for (let px = -2; px <= 2; px += 1) {
      const gx = sampleLumaBilinear(level, x + px + 1, y + py) - sampleLumaBilinear(level, x + px - 1, y + py);
      const gy = sampleLumaBilinear(level, x + px, y + py + 1) - sampleLumaBilinear(level, x + px, y + py - 1);
      sxx += gx * gx;
      syy += gy * gy;
      sxy += gx * gy;
    }
  }
  const trace = sxx + syy;
  const disc = Math.sqrt(Math.max(0, (sxx - syy) * (sxx - syy) + 4 * sxy * sxy));
  return (trace - disc) * 0.5;
}

function snapToBestCorner(
  level: SurfaceLumaPyramid['levels'][number],
  targetX: number,
  targetY: number,
  searchRadius = 10,
): { x: number; y: number } {
  let bestX = targetX;
  let bestY = targetY;
  let bestScore = scoreCornerEnergy(level, targetX, targetY);
  const minX = 4;
  const maxX = Math.max(4, level.width - 5);
  const minY = 4;
  const maxY = Math.max(4, level.height - 5);
  for (let dy = -searchRadius; dy <= searchRadius; dy += 2) {
    const cy = Math.round(targetY + dy);
    if (cy < minY || cy > maxY) continue;
    for (let dx = -searchRadius; dx <= searchRadius; dx += 2) {
      const cx = Math.round(targetX + dx);
      if (cx < minX || cx > maxX) continue;
      const score = scoreCornerEnergy(level, cx, cy);
      if (score > bestScore * 1.04) {
        bestScore = score;
        bestX = cx;
        bestY = cy;
      }
    }
  }
  return { x: bestX, y: bestY };
}

/** Captures a texture-snapped 3x3 grid of corner features from the exact clean frame at the placement click. */
export function createOpticalSurfaceAnchor(frame: ImageData, x: number, y: number, id: VfxId, featurePatchSpan = 0): OpticalSurfaceAnchor | null {
  if (frame.width < SURFACE_PATCH_SIZE || frame.height < SURFACE_PATCH_SIZE) return null;
  const pyramid = createSurfaceLumaPyramid(frame);
  const level0 = pyramid.levels[0];
  const patchRadius = featurePatchSpan > 0 ? 8 : SURFACE_PATCH_RADIUS;
  const patchStep = featurePatchSpan > 0 ? featurePatchSpan / (patchRadius * 2) : 1;
  const span = getOpticalSurfaceSpan(id);
  const centerX = Math.max(0, Math.min(frame.width - 1, x));
  const centerY = Math.max(0, Math.min(frame.height - 1, y));
  const features: OpticalSurfaceFeature[] = [];
  for (const gridY of [-1, 0, 1]) {
    for (const gridX of [-1, 0, 1]) {
      const rawX = Math.max(0, Math.min(frame.width - 1, centerX + gridX * span.x * 0.5));
      const rawY = Math.max(0, Math.min(frame.height - 1, centerY + gridY * span.y * 0.5));
      const snapped = (gridX === 0 && gridY === 0) || !level0
        ? { x: rawX, y: rawY }
        : snapToBestCorner(level0, rawX, rawY, 10);
      const featureX = Math.max(0, Math.min(frame.width - 1, snapped.x));
      const featureY = Math.max(0, Math.min(frame.height - 1, snapped.y));
      features.push({
        x: featureX,
        y: featureY,
        patchRadius,
        patchStep,
        templates: pyramid.levels.map((level) => captureSurfacePatch(level, featureX / level.scale, featureY / level.scale, patchRadius, patchStep)),
      });
    }
  }
  return { centerX, centerY, spanX: span.x, spanY: span.y, features };
}

export function createInitialOpticalSurfaceState(anchor: OpticalSurfaceAnchor, videoTime: number): OpticalSurfaceTrackerState {
  return {
    points: anchor.features.map(({ x, y }) => ({ x, y })),
    target: {
      x: anchor.centerX,
      y: anchor.centerY,
      rotation: 0,
      scale: 1,
      confidence: 1,
      affine: [1, 0, 0, 1],
      homography: [1, 0, 0, 0, 1, 0, 0, 0],
    },
    lastVideoTime: videoTime,
    misses: 0,
  };
}

function trackSurfacePointLK(
  pyramid: SurfaceLumaPyramid,
  feature: OpticalSurfaceFeature,
  previousPoint: { x: number; y: number },
): { x: number; y: number } {
  const patchRadius = feature.patchRadius ?? SURFACE_PATCH_RADIUS;
  const patchSize = patchRadius * 2 + 1;
  const patchStep = feature.patchStep ?? 1;
  let estimateX = previousPoint.x / 4;
  let estimateY = previousPoint.y / 4;
  for (let levelIndex = pyramid.levels.length - 1; levelIndex >= 0; levelIndex -= 1) {
    const level = pyramid.levels[levelIndex];
    if (!level) continue;
    const template = feature.templates[levelIndex];
    if (!template || template.length !== patchSize * patchSize) continue;
    if (levelIndex !== pyramid.levels.length - 1) {
      estimateX *= 2;
      estimateY *= 2;
    }
    for (let iteration = 0; iteration < 5; iteration += 1) {
      let hxx = 0;
      let hxy = 0;
      let hyy = 0;
      let bx = 0;
      let by = 0;
      for (let py = -patchRadius; py <= patchRadius; py += 1) {
        for (let px = -patchRadius; px <= patchRadius; px += 1) {
          const currentX = estimateX + px * patchStep / level.scale;
          const currentY = estimateY + py * patchStep / level.scale;
          const current = sampleLumaBilinear(level, currentX, currentY);
          const gx = (sampleLumaBilinear(level, currentX + 1, currentY) - sampleLumaBilinear(level, currentX - 1, currentY)) * 0.5;
          const gy = (sampleLumaBilinear(level, currentX, currentY + 1) - sampleLumaBilinear(level, currentX, currentY - 1)) * 0.5;
          const templateIndex = (py + patchRadius) * patchSize + px + patchRadius;
          const residual = template[templateIndex] - current;
          hxx += gx * gx;
          hxy += gx * gy;
          hyy += gy * gy;
          bx += gx * residual;
          by += gy * residual;
        }
      }
      const determinant = hxx * hyy - hxy * hxy;
      if (determinant < 0.0001) break;
      const deltaX = Math.max(-2.5, Math.min(2.5, (hyy * bx - hxy * by) / determinant));
      const deltaY = Math.max(-2.5, Math.min(2.5, (hxx * by - hxy * bx) / determinant));
      estimateX += deltaX;
      estimateY += deltaY;
      if (deltaX * deltaX + deltaY * deltaY < 0.0025) break;
    }
  }
  return { x: estimateX, y: estimateY };
}

function scoreSurfaceNcc(
  level: SurfaceLumaPyramid['levels'][number],
  template: number[],
  centerX: number,
  centerY: number,
  patchRadius = SURFACE_PATCH_RADIUS,
  patchStep = 1,
): number {
  let templateSum = 0;
  let sampleSum = 0;
  let templateSquares = 0;
  let sampleSquares = 0;
  let cross = 0;
  const patchSize = patchRadius * 2 + 1;
  for (let index = 0; index < template.length; index += 1) {
    const px = (index % patchSize - patchRadius) * patchStep / level.scale;
    const py = (Math.floor(index / patchSize) - patchRadius) * patchStep / level.scale;
    const reference = template[index] ?? 0;
    const sample = sampleLumaBilinear(level, centerX + px, centerY + py);
    templateSum += reference;
    sampleSum += sample;
    templateSquares += reference * reference;
    sampleSquares += sample * sample;
    cross += reference * sample;
  }
  const count = template.length;
  const covariance = cross - templateSum * sampleSum / count;
  const templateVariance = templateSquares - templateSum * templateSum / count;
  const sampleVariance = sampleSquares - sampleSum * sampleSum / count;
  const denominator = Math.sqrt(Math.max(0, templateVariance * sampleVariance));
  return denominator > 0.001 ? covariance / denominator : -1;
}

function refineSurfacePeakSubpixel(
  level: SurfaceLumaPyramid['levels'][number],
  template: number[],
  x: number,
  y: number,
  centerScore: number,
  patchRadius = SURFACE_PATCH_RADIUS,
  patchStep = 1,
): { x: number; y: number } {
  const step = 0.5;
  const left = scoreSurfaceNcc(level, template, x - step, y, patchRadius, patchStep);
  const right = scoreSurfaceNcc(level, template, x + step, y, patchRadius, patchStep);
  const top = scoreSurfaceNcc(level, template, x, y - step, patchRadius, patchStep);
  const bottom = scoreSurfaceNcc(level, template, x, y + step, patchRadius, patchStep);
  const xDenominator = left - 2 * centerScore + right;
  const yDenominator = top - 2 * centerScore + bottom;
  const offsetX = Math.abs(xDenominator) > 1e-5 ? step * 0.5 * (left - right) / xDenominator : 0;
  const offsetY = Math.abs(yDenominator) > 1e-5 ? step * 0.5 * (top - bottom) / yDenominator : 0;
  return {
    x: x + Math.max(-step * 0.5, Math.min(step * 0.5, offsetX)),
    y: y + Math.max(-step * 0.5, Math.min(step * 0.5, offsetY)),
  };
}

function refineSurfacePointNcc(
  pyramid: SurfaceLumaPyramid,
  feature: OpticalSurfaceFeature,
  estimate: { x: number; y: number },
): { x: number; y: number; confidence: number } {
  const full = pyramid.levels[0];
  const template = feature.templates[0];
  const patchRadius = feature.patchRadius ?? SURFACE_PATCH_RADIUS;
  const patchStep = feature.patchStep ?? 1;
  if (!full || !template) return { ...estimate, confidence: -1 };
  let bestX = estimate.x;
  let bestY = estimate.y;
  let best = -1;
  for (let offsetY = -1.5; offsetY <= 1.501; offsetY += 0.5) {
    for (let offsetX = -1.5; offsetX <= 1.501; offsetX += 0.5) {
      const candidateX = estimate.x + offsetX;
      const candidateY = estimate.y + offsetY;
      const score = scoreSurfaceNcc(full, template, candidateX, candidateY, patchRadius, patchStep);
      if (score > best) {
        best = score;
        bestX = candidateX;
        bestY = candidateY;
      }
    }
  }
  const peak = refineSurfacePeakSubpixel(full, template, bestX, bestY, best, patchRadius, patchStep);
  return { ...peak, confidence: best };
}

function recoverSurfacePointNcc(
  pyramid: SurfaceLumaPyramid,
  feature: OpticalSurfaceFeature,
  around: { x: number; y: number },
): { x: number; y: number; confidence: number } {
  const coarse = pyramid.levels[2];
  const coarseTemplate = feature.templates[2];
  const full = pyramid.levels[0];
  const fullTemplate = feature.templates[0];
  const patchRadius = feature.patchRadius ?? SURFACE_PATCH_RADIUS;
  const patchStep = feature.patchStep ?? 1;
  if (!coarse || !coarseTemplate || !full || !fullTemplate) return { ...around, confidence: -1 };
  const centerX = around.x / coarse.scale;
  const centerY = around.y / coarse.scale;
  let coarseX = centerX;
  let coarseY = centerY;
  let coarseBest = -1;
  for (let y = -16; y <= 16; y += 1) {
    for (let x = -16; x <= 16; x += 1) {
      const candidateX = centerX + x;
      const candidateY = centerY + y;
      const score = scoreSurfaceNcc(coarse, coarseTemplate, candidateX, candidateY, patchRadius, patchStep);
      if (score > coarseBest) {
        coarseBest = score;
        coarseX = candidateX;
        coarseY = candidateY;
      }
    }
  }
  const fullX = coarseX * coarse.scale;
  const fullY = coarseY * coarse.scale;
  let bestX = fullX;
  let bestY = fullY;
  let best = -1;
  for (let y = -6; y <= 6; y += 0.5) {
    for (let x = -6; x <= 6; x += 0.5) {
      const candidateX = fullX + x;
      const candidateY = fullY + y;
      const score = scoreSurfaceNcc(full, fullTemplate, candidateX, candidateY, patchRadius, patchStep);
      if (score > best) {
        best = score;
        bestX = candidateX;
        bestY = candidateY;
      }
    }
  }
  const peak = refineSurfacePeakSubpixel(full, fullTemplate, bestX, bestY, best, patchRadius, patchStep);
  return { ...peak, confidence: best };
}

function solveNormalEquations(rows: Array<{ values: number[]; result: number; weight: number }>, parameterCount: number): number[] | null {
  const matrix = Array.from({ length: parameterCount }, () => new Array<number>(parameterCount + 1).fill(0));
  for (const row of rows) {
    for (let left = 0; left < parameterCount; left += 1) {
      const leftValue = row.values[left] ?? 0;
      matrix[left]![parameterCount] += leftValue * row.result * row.weight;
      for (let right = 0; right < parameterCount; right += 1) {
        matrix[left]![right] += leftValue * (row.values[right] ?? 0) * row.weight;
      }
    }
  }
  for (let column = 0; column < parameterCount; column += 1) {
    let pivot = column;
    for (let row = column + 1; row < parameterCount; row += 1) {
      if (Math.abs(matrix[row]![column]) > Math.abs(matrix[pivot]![column])) pivot = row;
    }
    if (Math.abs(matrix[pivot]![column]) < 1e-8) return null;
    [matrix[pivot], matrix[column]] = [matrix[column]!, matrix[pivot]!];
    const divisor = matrix[column]![column];
    for (let index = column; index <= parameterCount; index += 1) matrix[column]![index] /= divisor;
    for (let row = 0; row < parameterCount; row += 1) {
      if (row === column) continue;
      const factor = matrix[row]![column];
      for (let index = column; index <= parameterCount; index += 1) matrix[row]![index] -= factor * matrix[column]![index];
    }
  }
  return matrix.map((row) => row[parameterCount] ?? 0);
}

function fitOpticalSurfaceTransform(
  anchor: OpticalSurfaceAnchor,
  matches: Array<{ x: number; y: number; point: { x: number; y: number }; confidence: number }>,
): { x: number; y: number; affine: [number, number, number, number]; homography: [number, number, number, number, number, number, number, number]; confidence: number } | null {
  if (matches.length < 4) return null;
  const rows: Array<{ values: number[]; result: number; weight: number }> = [];
  for (const match of matches) {
    const x = match.x - anchor.centerX;
    const y = match.y - anchor.centerY;
    const u = match.point.x - anchor.centerX;
    const v = match.point.y - anchor.centerY;
    const weight = Math.max(0.05, match.confidence * match.confidence);
    rows.push({ values: [x, y, 1, 0, 0, 0, -u * x, -u * y], result: u, weight });
    rows.push({ values: [0, 0, 0, x, y, 1, -v * x, -v * y], result: v, weight });
  }
  const homography = solveNormalEquations(rows, 8);
  if (homography) {
    const [h0, h1, h2, h3, h4, h5, h6, h7] = homography;
    const a = h0 - h2 * h6;
    const c = h1 - h2 * h7;
    const b = h3 - h5 * h6;
    const d = h4 - h5 * h7;
    const determinant = a * d - b * c;
    const scaleX = Math.hypot(a, b);
    const scaleY = Math.hypot(c, d);
    const shearRatio = Math.max(scaleX, scaleY) / Math.max(0.001, Math.min(scaleX, scaleY));
    if (
      [a, b, c, d, h2, h5].every(Number.isFinite)
      && determinant > 0.2
      && determinant < 5.0
      && scaleX > 0.4 && scaleX < 2.4
      && scaleY > 0.4 && scaleY < 2.4
      && shearRatio < 2.8
    ) {
      return {
        x: anchor.centerX + h2,
        y: anchor.centerY + h5,
        affine: [a, b, c, d],
        homography: [h0, h1, h2, h3, h4, h5, h6, h7],
        confidence: matches.reduce((sum, match) => sum + match.confidence, 0) / matches.length,
      };
    }
  }

  const affineRows: Array<{ values: number[]; result: number; weight: number }> = [];
  for (const match of matches) {
    const x = match.x - anchor.centerX;
    const y = match.y - anchor.centerY;
    const u = match.point.x - anchor.centerX;
    const v = match.point.y - anchor.centerY;
    const weight = Math.max(0.05, match.confidence * match.confidence);
    affineRows.push({ values: [x, y, 1, 0, 0, 0], result: u, weight });
    affineRows.push({ values: [0, 0, 0, x, y, 1], result: v, weight });
  }
  const affine = solveNormalEquations(affineRows, 6);
  if (!affine) return null;
  const [a, c, tx, b, d, ty] = affine;
  const determinant = a * d - b * c;
  const scaleX = Math.hypot(a, b);
  const scaleY = Math.hypot(c, d);
  const shearRatio = Math.max(scaleX, scaleY) / Math.max(0.001, Math.min(scaleX, scaleY));
  if (
    ![a, b, c, d, tx, ty].every(Number.isFinite)
    || determinant <= 0.2
    || determinant >= 5.0
    || scaleX < 0.4 || scaleX > 2.4
    || scaleY < 0.4 || scaleY > 2.4
    || shearRatio >= 2.8
  ) return null;
  return {
    x: anchor.centerX + tx,
    y: anchor.centerY + ty,
    affine: [a, b, c, d],
    homography: [a, c, tx, b, d, ty, 0, 0],
    confidence: matches.reduce((sum, match) => sum + match.confidence, 0) / matches.length,
  };
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = values.slice().sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) * 0.5
    : sorted[middle] ?? 0;
}

function wrapRadians(angle: number): number {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}

function smoothOpticalSurfaceTarget(
  previous: VfxSurfaceTarget,
  next: Omit<VfxSurfaceTarget, 'rotation' | 'scale'>,
  anchor: OpticalSurfaceAnchor,
): VfxSurfaceTarget {
  // Adaptive velocity-aware locking: eliminates rubber-band lag on moving targets
  // while still suppressing sub-pixel jitter on stationary shots.
  const deadzone = 0.18;
  const surfaceRadius = Math.max(1, Math.hypot(anchor.spanX, anchor.spanY) * 0.5);
  const centerDeltaX = next.x - previous.x;
  const centerDeltaY = next.y - previous.y;
  const centerDistance = Math.hypot(centerDeltaX, centerDeltaY);
  const alpha = centerDistance > 2.5 && next.confidence >= 0.5
    ? 0.94
    : centerDistance > 0.65 && next.confidence >= 0.42
      ? 0.84
      : next.confidence >= 0.55
        ? 0.72
        : 0.48;
  const movedCenter = centerDistance > deadzone;
  const x = movedCenter ? previous.x + centerDeltaX * alpha : previous.x;
  const y = movedCenter ? previous.y + centerDeltaY * alpha : previous.y;

  const oldAffine = previous.affine;
  const rawAffine = next.affine;
  const halfWidth = anchor.spanX * 0.5;
  const halfHeight = anchor.spanY * 0.5;
  let maximumCornerMovement = 0;
  for (const cornerX of [-halfWidth, halfWidth]) {
    for (const cornerY of [-halfHeight, halfHeight]) {
      const deltaX = ((rawAffine[0] - oldAffine[0]) * cornerX) + ((rawAffine[2] - oldAffine[2]) * cornerY);
      const deltaY = ((rawAffine[1] - oldAffine[1]) * cornerX) + ((rawAffine[3] - oldAffine[3]) * cornerY);
      maximumCornerMovement = Math.max(maximumCornerMovement, Math.hypot(deltaX, deltaY));
    }
  }
  const transformAlpha = Math.max(0.6, alpha * 0.92);
  let affine: [number, number, number, number] = maximumCornerMovement > deadzone
    ? [
        oldAffine[0] + (rawAffine[0] - oldAffine[0]) * transformAlpha,
        oldAffine[1] + (rawAffine[1] - oldAffine[1]) * transformAlpha,
        oldAffine[2] + (rawAffine[2] - oldAffine[2]) * transformAlpha,
        oldAffine[3] + (rawAffine[3] - oldAffine[3]) * transformAlpha,
      ]
    : [...oldAffine];

  const affineRotation = Math.atan2(affine[1] - affine[2], affine[0] + affine[3]);
  const rotationDelta = wrapRadians(affineRotation - previous.rotation);
  const rotation = Math.abs(rotationDelta) * surfaceRadius > deadzone
    ? previous.rotation + rotationDelta * transformAlpha
    : previous.rotation;
  const affineScale = Math.sqrt(Math.abs(affine[0] * affine[3] - affine[1] * affine[2]));
  const scaleDelta = affineScale - previous.scale;
  const scale = Math.abs(scaleDelta) * surfaceRadius > deadzone
    ? previous.scale + scaleDelta * transformAlpha
    : previous.scale;
  const correctedRotation = wrapRadians(rotation - affineRotation);
  const cosine = Math.cos(correctedRotation);
  const sine = Math.sin(correctedRotation);
  affine = [
    cosine * affine[0] - sine * affine[1],
    sine * affine[0] + cosine * affine[1],
    cosine * affine[2] - sine * affine[3],
    sine * affine[2] + cosine * affine[3],
  ];
  const correctedScale = Math.sqrt(Math.abs(affine[0] * affine[3] - affine[1] * affine[2]));
  const scaleRatio = correctedScale > 1e-6 ? scale / correctedScale : 1;
  affine = affine.map((value) => value * scaleRatio) as [number, number, number, number];

  const oldHomography = previous.homography ?? [1, 0, 0, 0, 1, 0, 0, 0];
  const rawHomography = next.homography ?? oldHomography;
  const homography = oldHomography.map((value, index) => value + ((rawHomography[index] ?? value) - value) * transformAlpha) as VfxSurfaceTarget['homography'];
  return { x, y, affine, rotation, scale, confidence: next.confidence, ...(homography ? { homography } : {}) };
}

/** Tracks all nine corner-snapped points with pyramidal Lucas–Kanade, then refines and fits a local perspective surface. */
export function trackOpticalSurface(
  pyramid: SurfaceLumaPyramid,
  anchor: OpticalSurfaceAnchor,
  previous: OpticalSurfaceTrackerState,
  videoTime: number,
  forceWideSearch = false,
): OpticalSurfaceTrackerState {
  if (Math.abs(videoTime - previous.lastVideoTime) < 0.0001 || anchor.features.length !== 9) return previous;
  const points = previous.points.slice();
  const candidates: Array<{
    index: number;
    x: number;
    y: number;
    point: { x: number; y: number };
    dx: number;
    dy: number;
    confidence: number;
  }> = [];
  for (let index = 0; index < anchor.features.length; index += 1) {
    const feature = anchor.features[index];
    const previousPoint = previous.points[index];
    if (!feature || !previousPoint) continue;
    const lk = trackSurfacePointLK(pyramid, feature, previousPoint);
    let refined = refineSurfacePointNcc(pyramid, feature, lk);
    if (forceWideSearch || refined.confidence < 0.44) {
      const recovered = recoverSurfacePointNcc(pyramid, feature, previousPoint);
      if (recovered.confidence > refined.confidence) refined = recovered;
    }
    if (refined.confidence < 0.30 || !Number.isFinite(refined.x) || !Number.isFinite(refined.y)) continue;
    candidates.push({
      index,
      x: feature.x,
      y: feature.y,
      point: { x: refined.x, y: refined.y },
      dx: refined.x - previousPoint.x,
      dy: refined.y - previousPoint.y,
      confidence: refined.confidence,
    });
  }
  const medianDx = median(candidates.map((candidate) => candidate.dx));
  const medianDy = median(candidates.map((candidate) => candidate.dy));
  const deviations = candidates.map((candidate) => Math.hypot(candidate.dx - medianDx, candidate.dy - medianDy));
  const medianDeviation = median(deviations);
  const deviationMad = median(deviations.map((deviation) => Math.abs(deviation - medianDeviation)));
  const outlierLimit = Math.max(2.2, medianDeviation + Math.max(1.9, deviationMad * 2.8));
  const matches: Array<{ x: number; y: number; point: { x: number; y: number }; confidence: number }> = [];
  for (const candidate of candidates) {
    const displacementDeviation = Math.hypot(candidate.dx - medianDx, candidate.dy - medianDy);
    if (displacementDeviation > outlierLimit) continue;
    points[candidate.index] = candidate.point;
    matches.push({ x: candidate.x, y: candidate.y, point: candidate.point, confidence: candidate.confidence });
  }
  const fitted = fitOpticalSurfaceTransform(anchor, matches);
  if (!fitted) {
    return { ...previous, points, lastVideoTime: videoTime, misses: previous.misses + 1 };
  }
  const fittedTarget: Omit<VfxSurfaceTarget, 'rotation' | 'scale'> = {
    x: fitted.x,
    y: fitted.y,
    confidence: fitted.confidence,
    affine: fitted.affine,
    homography: fitted.homography,
  };
  const target = smoothOpticalSurfaceTarget(previous.target, fittedTarget, anchor);
  return { points, target, lastVideoTime: videoTime, misses: 0 };
}

/** Samples the 24 × 24 grayscale template centered on the user's click. */
export function captureMotionTemplate(frame: ImageData, x: number, y: number): Uint8Array | null {
  if (frame.width < MOTION_PATCH_SIZE || frame.height < MOTION_PATCH_SIZE) return null;
  const template = new Uint8Array(MOTION_PATCH_SIZE * MOTION_PATCH_SIZE);
  const centerX = Math.round(x);
  const centerY = Math.round(y);

  for (let py = 0; py < MOTION_PATCH_SIZE; py += 1) {
    const sourceY = Math.max(0, Math.min(frame.height - 1, centerY - MOTION_PATCH_HALF + py));
    for (let px = 0; px < MOTION_PATCH_SIZE; px += 1) {
      const sourceX = Math.max(0, Math.min(frame.width - 1, centerX - MOTION_PATCH_HALF + px));
      const source = (sourceY * frame.width + sourceX) * 4;
      template[py * MOTION_PATCH_SIZE + px] =
        (frame.data[source] * 77 + frame.data[source + 1] * 150 + frame.data[source + 2] * 29) >> 8;
    }
  }
  return template;
}

/** Searches a 45 px neighborhood with coarse-to-fine sum-of-absolute-differences matching. */
export function findMotionMatch(
  luma: Uint8Array,
  width: number,
  height: number,
  template: Uint8Array,
  x: number,
  y: number,
  searchRadius = 64,
): MotionMatch | null {
  if (template.length !== MOTION_PATCH_SIZE * MOTION_PATCH_SIZE || width < MOTION_PATCH_SIZE || height < MOTION_PATCH_SIZE) {
    return null;
  }

  let templateSum = 0;
  let templateSquares = 0;
  for (const value of template) {
    templateSum += value;
    templateSquares += value * value;
  }
  const templateVariance = templateSquares / template.length - (templateSum / template.length) ** 2;
  if (templateVariance < 100) return null;

  const originX = Math.round(x);
  const originY = Math.round(y);
  const minX = Math.max(0, originX - searchRadius);
  const maxX = Math.min(width - 1, originX + searchRadius);
  const minY = Math.max(0, originY - searchRadius);
  const maxY = Math.min(height - 1, originY + searchRadius);
  let bestX = originX;
  let bestY = originY;
  let bestSad = Number.POSITIVE_INFINITY;

  const scoreAt = (candidateX: number, candidateY: number): number => {
    const dx = candidateX - originX;
    const dy = candidateY - originY;
    if (dx * dx + dy * dy > searchRadius * searchRadius) return Number.POSITIVE_INFINITY;
    let sad = 0;
    for (let py = 0; py < MOTION_PATCH_SIZE; py += 1) {
      const sourceY = Math.max(0, Math.min(height - 1, candidateY - MOTION_PATCH_HALF + py));
      const sourceRow = sourceY * width;
      const templateRow = py * MOTION_PATCH_SIZE;
      for (let px = 0; px < MOTION_PATCH_SIZE; px += 1) {
        const sourceX = Math.max(0, Math.min(width - 1, candidateX - MOTION_PATCH_HALF + px));
        sad += Math.abs(luma[sourceRow + sourceX] - template[templateRow + px]);
        if (sad >= bestSad) return sad;
      }
    }
    return sad;
  };

  const coarseStep = 3;
  for (let candidateY = minY; candidateY <= maxY; candidateY += coarseStep) {
    for (let candidateX = minX; candidateX <= maxX; candidateX += coarseStep) {
      const sad = scoreAt(candidateX, candidateY);
      if (sad < bestSad) {
        bestSad = sad;
        bestX = candidateX;
        bestY = candidateY;
      }
    }
  }

  const coarseX = bestX;
  const coarseY = bestY;
  for (let candidateY = Math.max(minY, coarseY - coarseStep); candidateY <= Math.min(maxY, coarseY + coarseStep); candidateY += 1) {
    for (let candidateX = Math.max(minX, coarseX - coarseStep); candidateX <= Math.min(maxX, coarseX + coarseStep); candidateX += 1) {
      const sad = scoreAt(candidateX, candidateY);
      if (sad < bestSad) {
        bestSad = sad;
        bestX = candidateX;
        bestY = candidateY;
      }
    }
  }

  return Number.isFinite(bestSad)
    ? { x: bestX, y: bestY, sad: bestSad / (MOTION_PATCH_SIZE * MOTION_PATCH_SIZE) }
    : null;
}

/** SAD block match with a small scale pyramid for patches on a moving body surface. */
export function findScaleMotionMatch(
  luma: Uint8Array,
  width: number,
  height: number,
  template: Uint8Array,
  x: number,
  y: number,
  previousScale = 1,
  searchRadius = 64,
): ScaleMotionMatch | null {
  if (template.length !== MOTION_PATCH_SIZE * MOTION_PATCH_SIZE || width < MOTION_PATCH_SIZE || height < MOTION_PATCH_SIZE) {
    return null;
  }
  let templateSum = 0;
  let templateSquares = 0;
  for (const value of template) {
    templateSum += value;
    templateSquares += value * value;
  }
  const templateVariance = templateSquares / template.length - (templateSum / template.length) ** 2;
  if (templateVariance < 100) return null;

  const originX = Math.round(x);
  const originY = Math.round(y);
  const minX = Math.max(0, originX - searchRadius);
  const maxX = Math.min(width - 1, originX + searchRadius);
  const minY = Math.max(0, originY - searchRadius);
  const maxY = Math.min(height - 1, originY + searchRadius);
  const baseScales = [0.78, 0.9, 1, 1.12, 1.28, 1.46];
  const scales = [...new Set(baseScales.map((scale) => Math.max(0.55, Math.min(2, scale * previousScale))))];
  let bestX = originX;
  let bestY = originY;
  let bestScale = previousScale;
  let bestSad = Number.POSITIVE_INFINITY;
  let bestScore = Number.POSITIVE_INFINITY;

  const scoreAt = (candidateX: number, candidateY: number, scale: number, stride: number): number => {
    const dx = candidateX - originX;
    const dy = candidateY - originY;
    if (dx * dx + dy * dy > searchRadius * searchRadius) return Number.POSITIVE_INFINITY;
    let sad = 0;
    let samples = 0;
    for (let py = 1; py < MOTION_PATCH_SIZE - 1; py += stride) {
      const sourceY = Math.max(0, Math.min(height - 1, Math.round(candidateY + (py - MOTION_PATCH_HALF + 0.5) * scale)));
      const sourceRow = sourceY * width;
      for (let px = 1; px < MOTION_PATCH_SIZE - 1; px += stride) {
        const sourceX = Math.max(0, Math.min(width - 1, Math.round(candidateX + (px - MOTION_PATCH_HALF + 0.5) * scale)));
        sad += Math.abs(luma[sourceRow + sourceX] - template[py * MOTION_PATCH_SIZE + px]);
        samples += 1;
      }
    }
    return sad / Math.max(1, samples);
  };

  const consider = (candidateX: number, candidateY: number, scale: number, stride: number) => {
    const sad = scoreAt(candidateX, candidateY, scale, stride);
    const displacement = Math.hypot(candidateX - originX, candidateY - originY);
    const continuityPenalty = Math.abs(scale - previousScale) * 3.5 + displacement * 0.12;
    const score = sad + continuityPenalty;
    if (score < bestScore) {
      bestScore = score;
      bestSad = sad;
      bestX = candidateX;
      bestY = candidateY;
      bestScale = scale;
    }
  };

  for (let candidateY = minY; candidateY <= maxY; candidateY += 4) {
    for (let candidateX = minX; candidateX <= maxX; candidateX += 4) {
      for (const scale of scales) consider(candidateX, candidateY, scale, 3);
    }
  }

  if (!Number.isFinite(bestSad)) return null;
  const coarseX = bestX;
  const coarseY = bestY;
  const coarseScale = bestScale;
  for (let candidateY = Math.max(minY, coarseY - 3); candidateY <= Math.min(maxY, coarseY + 3); candidateY += 1) {
    for (let candidateX = Math.max(minX, coarseX - 3); candidateX <= Math.min(maxX, coarseX + 3); candidateX += 1) {
      for (let scale = Math.max(0.55, coarseScale - 0.12); scale <= Math.min(2, coarseScale + 0.12); scale += 0.04) {
        consider(candidateX, candidateY, scale, 1);
      }
    }
  }
  return { x: bestX, y: bestY, scale: bestScale, sad: bestSad };
}

/** Plays the synthesized sound associated with a VFX mark, when one is defined. */
export function playVfxSound(id: VfxId, weapon?: WeaponId, seed = 0, family = '', burstMode: WeaponBurstMode = 'single'): void {
  switch (id) {
    case 'muzzle':
      playGunshot(weapon ?? 'pistol9mm', seed, burstMode);
      break;
    case 'explosion':
      playExplosion(seed, family);
      break;
    case 'teleport':
      playTeleport();
      break;
    case 'telekinesis':
      playTelekinesis();
      break;
    case 'squibHit':
      playSquibImpact();
      break;
    case 'blood':
      playPresetAccent('blood', seed, family);
      break;
    case 'shatteredGlass':
    case 'flyingDebris':
    case 'dustPlume':
    case 'cinematicRain':
    case 'embers':
    case 'laserBeam':
    case 'forcePush':
    case 'muzzleSmoke':
      playPresetAccent(id, seed, family);
      break;
    case 'energyBlade':
      playEnergyBladeHum();
      break;
    case 'lightning':
      playLightningCrack();
      break;
    case 'shockwave':
      playShockwave();
      break;
    case 'pumpedBlood':
    case 'arterialPump':
      playHeartbeatPump();
      break;
    case 'impactDust':
      playPresetAccent('dustPlume', seed, family);
      break;
    case 'sparkBurst':
      playPresetAccent('embers', seed, family);
      break;
    case 'opticalInvisibility':
      playCloakShimmer();
      break;
    case 'armFireWrap':
      playFireWrapWhoosh();
      break;
    case 'eyeVfx':
      playEyeVfxHum(family || 'fire');
      break;
    case 'impact':
    case 'aura':
    case 'objectRemoval':
    case 'title':
    case 'bulletHole':
    case 'zombieEyes':
    case 'greenVeins':
    case 'faceWound':
    case 'lensFlare':
    case 'cameraShake':
      break;
  }
}

/* ---------- Utilidades deterministas ---------- */

function fract(x: number): number {
  return x - Math.floor(x);
}

/** Ruido determinista: mismo valor para la misma semilla (ideal para exportar). */
function rnd(seed: number): number {
  return fract(Math.sin(seed * 127.1 + 311.7) * 43758.5453);
}

function organicNoise(seed: number, angle: number, frequency: number): number {
  const phase = ((angle / (Math.PI * 2)) * frequency) % frequency;
  const index = Math.floor(phase);
  const blend = phase - index;
  const smooth = blend * blend * (3 - 2 * blend);
  const left = rnd(seed + index * 37 + frequency * 101) * 2 - 1;
  const right = rnd(seed + ((index + 1) % frequency) * 37 + frequency * 101) * 2 - 1;
  return left + (right - left) * smooth;
}

/** Deterministic multi-octave radial edge displacement for torn, non-vector contours. */
function traceFractalEllipse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radiusX: number,
  radiusY: number,
  seed: number,
  roughness = 0.2,
  segments = 64,
  rotation = 0,
): void {
  const cosine = Math.cos(rotation);
  const sine = Math.sin(rotation);
  ctx.beginPath();
  for (let index = 0; index < segments; index += 1) {
    const angle = (index / segments) * Math.PI * 2;
    const noise = organicNoise(seed, angle, 3) * 0.48
      + organicNoise(seed + 1, angle, 7) * 0.27
      + organicNoise(seed + 2, angle, 15) * 0.16
      + organicNoise(seed + 3, angle, 29) * 0.09;
    const radial = Math.max(0.52, 1 + noise * roughness);
    const localX = Math.cos(angle) * radiusX * radial;
    const localY = Math.sin(angle) * radiusY * radial;
    const pointX = x + localX * cosine - localY * sine;
    const pointY = y + localX * sine + localY * cosine;
    if (index === 0) ctx.moveTo(pointX, pointY);
    else ctx.lineTo(pointX, pointY);
  }
  ctx.closePath();
}

function boltPath(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  segs: number,
  jitter: number,
  seed: number,
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const px = -dy / len;
  const py = dx / len;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const off = (rnd(seed + i) - 0.5) * 2 * jitter;
    ctx.lineTo(x0 + dx * t + px * off, y0 + dy * t + py * off);
  }
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

/* ---------- Efectos individuales ---------- */

function drawBurstStar(
  ctx: CanvasRenderingContext2D,
  points: number,
  outerX: number,
  outerY: number,
  innerX: number,
  innerY: number,
): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const outer = i % 2 === 0;
    const px = Math.cos(angle) * (outer ? outerX : innerX);
    const py = Math.sin(angle) * (outer ? outerY : innerY);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

const muzzlePlasmaTextures = new Map<string, HTMLCanvasElement>();

function smoothRamp(edge0: number, edge1: number, value: number): number {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function makeMuzzlePlasmaTexture(geometry: MuzzleGeometry['id'], seed: number): HTMLCanvasElement {
  const key = `${geometry}:${seed}`;
  const cached = muzzlePlasmaTextures.get(key);
  if (cached) return cached;

  const texture = document.createElement('canvas');
  texture.width = 144;
  texture.height = 104;
  const context = texture.getContext('2d');
  if (!context) return texture;
  const image = context.createImageData(texture.width, texture.height);
  const width = texture.width;
  const height = texture.height;
  const stops = [
    { at: 0, color: [255, 255, 248] },
    { at: 0.28, color: [255, 244, 176] },
    { at: 0.56, color: [255, 166, 38] },
    { at: 0.82, color: [232, 65, 20] },
    { at: 1, color: [116, 17, 18] },
  ];

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const u = x / (width - 1);
      const v = (y / (height - 1) - 0.5) * 2;
      const noise = rnd(seed + x * 17.31 + y * 61.7);
      const grain = rnd(seed * 0.73 + x * 113.1 + y * 29.7);
      const turbulence = (noise - 0.5) * 0.28 + (grain - 0.5) * 0.1
        + Math.sin(u * 27 + Math.sin(v * 13 + seed) * 2.1) * 0.075;
      const phase = u * Math.PI * 2;
      let widthProfile = 0.23 + u * 0.62;
      if (geometry === 'starburst') widthProfile *= 0.84 + 0.16 * Math.cos(phase * 7 + seed);
      if (geometry === 'multiPetal') widthProfile *= 0.78 + 0.22 * Math.max(0, Math.cos(phase * 5 + seed * 0.3));
      if (geometry === 'suppressedFlash') widthProfile *= 0.4;
      if (geometry === 'dragonBreath') widthProfile *= 0.72 + u * 0.28;
      if (geometry === 'smokeHeavy') widthProfile *= 0.92 + 0.12 * Math.sin(phase * 3 + seed);
      if (geometry === 'electricArc') widthProfile *= 0.65 + 0.28 * Math.abs(Math.sin(phase * 11 + turbulence * 25));

      const centerY = 0.5 + Math.sin(phase * 2.2 + seed) * (geometry === 'dragonBreath' ? 0.035 : 0.02);
      const edgeDistance = Math.abs(y / (height - 1) - centerY) * 2 / Math.max(0.08, widthProfile);
      const raggedEdge = 1 + turbulence * (geometry === 'electricArc' ? 2.5 : 1.5);
      const plumeMask = 1 - smoothRamp(0.72, 1.24 + turbulence * 0.24, edgeDistance / raggedEdge);
      const ignition = smoothRamp(-0.04, 0.12, u);
      const tailFade = 1 - smoothRamp(0.74 + turbulence * 0.12, 1.04, u);
      const alpha = Math.max(0, Math.min(1, plumeMask * ignition * tailFade * (0.86 + grain * 0.14)));
      const heat = Math.max(0, Math.min(1, u * 0.68 + edgeDistance * 0.2 + Math.max(0, turbulence) * 0.4));
      let lower = stops[0];
      let upper = stops[1];
      for (let stop = 1; stop < stops.length; stop += 1) {
        if (heat <= stops[stop].at) {
          lower = stops[stop - 1];
          upper = stops[stop];
          break;
        }
        lower = stops[stop];
        upper = stops[stop];
      }
      const mix = upper.at === lower.at ? 0 : (heat - lower.at) / (upper.at - lower.at);
      const index = (y * width + x) * 4;
      image.data[index] = lower.color[0] + (upper.color[0] - lower.color[0]) * mix;
      image.data[index + 1] = lower.color[1] + (upper.color[1] - lower.color[1]) * mix;
      image.data[index + 2] = lower.color[2] + (upper.color[2] - lower.color[2]) * mix;
      image.data[index + 3] = alpha * 255;
    }
  }
  context.putImageData(image, 0, 0);
  muzzlePlasmaTextures.set(key, texture);
  if (muzzlePlasmaTextures.size > 36) {
    const oldestKey = muzzlePlasmaTextures.keys().next().value;
    if (oldestKey) muzzlePlasmaTextures.delete(oldestKey);
  }
  return texture;
}

function drawPresetMuzzleGeometry(
  ctx: CanvasRenderingContext2D,
  geometry: MuzzleGeometry['id'],
  fade: number,
  color: string,
  seed: number,
  angle: FiringAngle,
  weapon: WeaponId,
): void {
  void color;
  const texture = makeMuzzlePlasmaTexture(geometry, seed);
  const length = weapon === 'shotgun' || weapon === 'sniper50' || weapon === 'sniper' ? 142 : 118;
  const width = geometry === 'suppressedFlash' ? 40 : geometry === 'smokeHeavy' ? 112 : 86;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = fade;
  if (angle === 'front') ctx.scale(0.62, 1.12);
  if (angle === 'back') ctx.scale(0.68, 0.92);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(texture, -15, -width / 2, length, width);

  const coreRadius = (weapon === 'shotgun' ? 24 : 18) * (angle === 'front' ? 1.08 : 1);
  const hotCore = ctx.createRadialGradient(2, 0, 0, 2, 0, coreRadius);
  hotCore.addColorStop(0, 'rgba(255,255,255,0.98)');
  hotCore.addColorStop(0.24, 'rgba(255,255,235,0.88)');
  hotCore.addColorStop(0.62, 'rgba(255,219,112,0.34)');
  hotCore.addColorStop(1, 'rgba(255,153,36,0)');
  ctx.fillStyle = hotCore;
  ctx.beginPath();
  ctx.arc(2, 0, coreRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMuzzleSpike(
  ctx: CanvasRenderingContext2D,
  angle: number,
  length: number,
  halfWidth: number,
  seed: number,
  coreColor: string,
  midColor: string,
  outerColor: string,
  alpha: number,
): void {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const nx = -sin;
  const ny = cos;
  const wobble = (rnd(seed + 7) - 0.5) * halfWidth * 0.65;
  const midL = length * (0.42 + rnd(seed + 3) * 0.16);
  const tipX = cos * length + nx * wobble;
  const tipY = sin * length + ny * wobble;
  const c1x = cos * midL + nx * (halfWidth * 1.15);
  const c1y = sin * midL + ny * (halfWidth * 1.15);
  const c2x = cos * midL - nx * (halfWidth * 1.15);
  const c2y = sin * midL - ny * (halfWidth * 1.15);

  const grad = ctx.createLinearGradient(0, 0, tipX, tipY);
  grad.addColorStop(0, coreColor);
  grad.addColorStop(0.26, midColor);
  grad.addColorStop(0.72, outerColor);
  grad.addColorStop(1, 'rgba(180, 42, 8, 0)');

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(nx * halfWidth * 0.45, ny * halfWidth * 0.45);
  ctx.quadraticCurveTo(c1x, c1y, tipX, tipY);
  ctx.quadraticCurveTo(c2x, c2y, -nx * halfWidth * 0.45, -ny * halfWidth * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMachDiamondSpear(
  ctx: CanvasRenderingContext2D,
  length: number,
  maxRadius: number,
  diamonds: number,
  fade: number,
  plasma: boolean,
): void {
  ctx.save();
  const spear = ctx.createLinearGradient(-4, 0, length, 0);
  if (plasma) {
    spear.addColorStop(0, `rgba(255,255,255,${0.95 * fade})`);
    spear.addColorStop(0.25, `rgba(165,243,252,${0.86 * fade})`);
    spear.addColorStop(0.7, `rgba(56,189,248,${0.48 * fade})`);
    spear.addColorStop(1, 'rgba(14,165,233,0)');
  } else {
    spear.addColorStop(0, `rgba(255,255,248,${0.96 * fade})`);
    spear.addColorStop(0.2, `rgba(255,235,148,${0.88 * fade})`);
    spear.addColorStop(0.58, `rgba(255,145,38,${0.56 * fade})`);
    spear.addColorStop(0.86, `rgba(218,62,16,${0.26 * fade})`);
    spear.addColorStop(1, 'rgba(140,22,4,0)');
  }
  ctx.fillStyle = spear;
  ctx.beginPath();
  ctx.moveTo(-4, -maxRadius * 0.34);
  ctx.quadraticCurveTo(length * 0.28, -maxRadius * 1.15, length, 0);
  ctx.quadraticCurveTo(length * 0.28, maxRadius * 1.15, -4, maxRadius * 0.34);
  ctx.closePath();
  ctx.fill();

  // Supersonic Mach shock diamonds down the core of the jet
  ctx.globalCompositeOperation = 'lighter';
  for (let d = 0; d < diamonds; d += 1) {
    const t = (d + 0.55) / (diamonds + 0.65);
    const dx = t * length * 0.86;
    const dw = Math.max(4, (length / (diamonds + 1)) * 0.42 * (1 - t * 0.32));
    const dh = Math.max(2.2, maxRadius * 0.46 * (1 - t * 0.45));
    const a = (1 - t * 0.48) * fade * 0.85;
    ctx.fillStyle = plasma ? `rgba(224,242,254,${a})` : `rgba(255,252,226,${a})`;
    ctx.beginPath();
    ctx.moveTo(dx - dw, 0);
    ctx.lineTo(dx, -dh);
    ctx.lineTo(dx + dw, 0);
    ctx.lineTo(dx, dh);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

interface WeaponFlashProfile {
  duration: number;
  forwardLen: number;
  forwardWid: number;
  sideVents: number;
  sideVentAngle: number;
  sideVentLen: number;
  starCount: number;
  starLen: number;
  machDiamonds: number;
  cylinderVent: boolean;
  smokeCloudBoost: number;
  sparkBoost: number;
  anamorphicMul: number;
  coreTint: string;
  midTint: string;
  outerTint: string;
  streakRgb: string;
  plateAlpha: number;
}

function getWeaponFlashProfile(weapon: WeaponId): WeaponFlashProfile {
  switch (weapon) {
    case 'revolver':
      return {
        duration: 0.19, forwardLen: 122, forwardWid: 26,
        sideVents: 2, sideVentAngle: 1.57, sideVentLen: 46,
        starCount: 6, starLen: 68, machDiamonds: 1, cylinderVent: true,
        smokeCloudBoost: 1.25, sparkBoost: 1.35, anamorphicMul: 0.72,
        coreTint: 'rgba(255,255,244,0.98)', midTint: 'rgba(255,214,102,0.92)', outerTint: 'rgba(234,88,12,0.58)',
        streakRgb: '255,198,96', plateAlpha: 0.62,
      };
    case 'acp45':
      return {
        duration: 0.17, forwardLen: 112, forwardWid: 28,
        sideVents: 2, sideVentAngle: 1.22, sideVentLen: 38,
        starCount: 5, starLen: 66, machDiamonds: 1, cylinderVent: false,
        smokeCloudBoost: 1.05, sparkBoost: 1.05, anamorphicMul: 0.68,
        coreTint: 'rgba(255,255,242,0.98)', midTint: 'rgba(255,200,82,0.92)', outerTint: 'rgba(220,76,18,0.58)',
        streakRgb: '255,190,82', plateAlpha: 0.64,
      };
    case 'smg':
      return {
        duration: 0.13, forwardLen: 96, forwardWid: 22,
        sideVents: 2, sideVentAngle: 1.05, sideVentLen: 42,
        starCount: 6, starLen: 56, machDiamonds: 2, cylinderVent: false,
        smokeCloudBoost: 0.9, sparkBoost: 1.25, anamorphicMul: 0.65,
        coreTint: 'rgba(255,255,250,0.98)', midTint: 'rgba(255,228,128,0.92)', outerTint: 'rgba(249,115,22,0.54)',
        streakRgb: '255,212,110', plateAlpha: 0.56,
      };
    case 'ar15':
    case 'assaultRifle':
      return {
        duration: 0.16, forwardLen: 148, forwardWid: 26,
        sideVents: 4, sideVentAngle: 1.08, sideVentLen: 64,
        starCount: 5, starLen: 88, machDiamonds: 3, cylinderVent: false,
        smokeCloudBoost: 1.0, sparkBoost: 1.25, anamorphicMul: 0.95,
        coreTint: 'rgba(255,255,248,0.98)', midTint: 'rgba(255,224,112,0.9)', outerTint: 'rgba(234,88,12,0.58)',
        streakRgb: '255,200,104', plateAlpha: 0.68,
      };
    case 'ak47':
      return {
        duration: 0.18, forwardLen: 162, forwardWid: 36,
        sideVents: 4, sideVentAngle: 0.94, sideVentLen: 82,
        starCount: 7, starLen: 102, machDiamonds: 3, cylinderVent: false,
        smokeCloudBoost: 1.28, sparkBoost: 1.55, anamorphicMul: 1.08,
        coreTint: 'rgba(255,252,232,0.98)', midTint: 'rgba(255,184,56,0.95)', outerTint: 'rgba(220,52,12,0.68)',
        streakRgb: '255,156,58', plateAlpha: 0.66,
      };
    case 'shotgun':
      return {
        duration: 0.25, forwardLen: 215, forwardWid: 62,
        sideVents: 2, sideVentAngle: 0.72, sideVentLen: 104,
        starCount: 9, starLen: 126, machDiamonds: 2, cylinderVent: false,
        smokeCloudBoost: 1.95, sparkBoost: 2.05, anamorphicMul: 1.25,
        coreTint: 'rgba(255,252,235,0.98)', midTint: 'rgba(255,172,48,0.95)', outerTint: 'rgba(196,42,10,0.72)',
        streakRgb: '255,146,48', plateAlpha: 0.74,
      };
    case 'sniper':
    case 'sniper50':
      return {
        duration: 0.22, forwardLen: 225, forwardWid: 34,
        sideVents: 4, sideVentAngle: 2.18, sideVentLen: 132,
        starCount: 4, starLen: 112, machDiamonds: 4, cylinderVent: false,
        smokeCloudBoost: 1.65, sparkBoost: 1.5, anamorphicMul: 1.5,
        coreTint: 'rgba(255,255,255,1)', midTint: 'rgba(255,244,172,0.92)', outerTint: 'rgba(249,115,22,0.58)',
        streakRgb: '255,232,148', plateAlpha: 0.56,
      };
    case 'minigun':
      return {
        duration: 0.16, forwardLen: 178, forwardWid: 44,
        sideVents: 6, sideVentAngle: 1.15, sideVentLen: 92,
        starCount: 10, starLen: 114, machDiamonds: 3, cylinderVent: false,
        smokeCloudBoost: 1.5, sparkBoost: 2.1, anamorphicMul: 1.22,
        coreTint: 'rgba(255,255,245,1)', midTint: 'rgba(255,212,72,0.95)', outerTint: 'rgba(234,68,14,0.68)',
        streakRgb: '255,186,62', plateAlpha: 0.65,
      };
    case 'silenced':
      return {
        duration: 0.09, forwardLen: 46, forwardWid: 10,
        sideVents: 0, sideVentAngle: 0, sideVentLen: 0,
        starCount: 3, starLen: 24, machDiamonds: 0, cylinderVent: false,
        smokeCloudBoost: 0.85, sparkBoost: 0.35, anamorphicMul: 0.22,
        coreTint: 'rgba(255,250,224,0.82)', midTint: 'rgba(255,196,108,0.48)', outerTint: 'rgba(180,82,24,0.22)',
        streakRgb: '220,180,120', plateAlpha: 0.22,
      };
    case 'flintlock':
      return {
        duration: 0.3, forwardLen: 170, forwardWid: 56,
        sideVents: 2, sideVentAngle: 1.65, sideVentLen: 48,
        starCount: 7, starLen: 88, machDiamonds: 0, cylinderVent: true,
        smokeCloudBoost: 2.6, sparkBoost: 1.9, anamorphicMul: 0.62,
        coreTint: 'rgba(255,246,204,0.94)', midTint: 'rgba(255,168,48,0.88)', outerTint: 'rgba(190,64,14,0.62)',
        streakRgb: '255,168,68', plateAlpha: 0.58,
      };
    case 'sciFiLaser':
    case 'sciFiPlasma':
      return {
        duration: 0.19, forwardLen: 172, forwardWid: 30,
        sideVents: 4, sideVentAngle: 1.18, sideVentLen: 72,
        starCount: 8, starLen: 92, machDiamonds: 4, cylinderVent: false,
        smokeCloudBoost: 0.35, sparkBoost: 1.4, anamorphicMul: 1.65,
        coreTint: 'rgba(255,255,255,1)', midTint: 'rgba(103,232,249,0.94)', outerTint: 'rgba(14,165,233,0.62)',
        streakRgb: '56,189,248', plateAlpha: 0,
      };
    default: // pistol9mm
      return {
        duration: 0.15, forwardLen: 102, forwardWid: 24,
        sideVents: 2, sideVentAngle: 1.28, sideVentLen: 36,
        starCount: 5, starLen: 60, machDiamonds: 1, cylinderVent: false,
        smokeCloudBoost: 0.9, sparkBoost: 1.0, anamorphicMul: 0.6,
        coreTint: 'rgba(255,255,246,0.98)', midTint: 'rgba(255,214,96,0.92)', outerTint: 'rgba(234,88,12,0.56)',
        streakRgb: '255,198,92', plateAlpha: 0.62,
      };
  }
}

type MuzzlePlateSelection = {
  plateId: 'muzzlePistol' | 'muzzleFlash' | 'muzzleShotgun' | 'muzzleSniper' | 'muzzleFront';
  originX: number;
  originY: number;
  scaleMul: number;
};

function selectMuzzlePlate(weapon: WeaponId, frontMode: boolean): MuzzlePlateSelection {
  if (frontMode) {
    return {
      plateId: 'muzzleFront',
      originX: 0.5,
      originY: 0.5,
      scaleMul: weapon === 'silenced' ? 0.5 : weapon === 'shotgun' ? 1.48 : weapon === 'sniper' || weapon === 'sniper50' ? 1.4 : weapon === 'minigun' ? 1.32 : 1.08,
    };
  }
  switch (weapon) {
    case 'sniper':
    case 'sniper50':
      return { plateId: 'muzzleSniper', originX: 0.44, originY: 0.58, scaleMul: 1.5 };
    case 'shotgun':
      return { plateId: 'muzzleShotgun', originX: 0.11, originY: 0.56, scaleMul: 1.42 };
    case 'flintlock':
      return { plateId: 'muzzleShotgun', originX: 0.11, originY: 0.56, scaleMul: 1.15 };
    case 'silenced':
      return { plateId: 'muzzlePistol', originX: 0.2, originY: 0.52, scaleMul: 0.42 };
    case 'pistol9mm':
    case 'acp45':
    case 'revolver':
    case 'smg':
      return {
        plateId: 'muzzlePistol',
        originX: 0.2,
        originY: 0.52,
        scaleMul: weapon === 'revolver' ? 1.18 : weapon === 'acp45' ? 1.1 : weapon === 'smg' ? 0.98 : 1.02,
      };
    case 'minigun':
      return { plateId: 'muzzleFlash', originX: 0.165, originY: 0.5, scaleMul: 1.32 };
    case 'ak47':
      return { plateId: 'muzzleFlash', originX: 0.165, originY: 0.5, scaleMul: 1.2 };
    default: // ar15 / assaultRifle
      return { plateId: 'muzzleFlash', originX: 0.165, originY: 0.5, scaleMul: 1.1 };
  }
}

function drawMuzzleFlash(ctx: CanvasRenderingContext2D, mark: VfxMark, elapsed: number, width: number, height: number): void {
  const weapon = mark.weapon ?? 'pistol9mm';
  const profile = getWeaponFlashProfile(weapon);
  const flashDuration = profile.duration;
  const spillDuration = Math.min(0.08, flashDuration * 0.46);
  const fade = Math.max(0, 1 - elapsed / flashDuration);
  const plasmaVent = weapon === 'sciFiLaser' || weapon === 'sciFiPlasma';
  const rawAngle = mark.firingAngle ?? 'right';
  const angle = rawAngle === 'left' || rawAngle === 'right' ? 'side' : rawAngle === 'topDown' ? 'front' : rawAngle;
  const preset = getVfxPresetForMark(mark);
  const seed = getMarkSeed(mark);
  const defaultGeometry: MuzzleGeometry['id'] = weapon === 'silenced'
    ? 'suppressedFlash'
    : weapon === 'shotgun' || weapon === 'flintlock'
      ? 'dragonBreath'
      : plasmaVent
        ? 'electricArc'
        : weapon === 'minigun'
          ? 'multiPetal'
          : 'starburst';

  // Ambient screen illumination spill synced to peak flash frame
  if (elapsed < spillDuration) {
    const spill = Math.max(0, 1 - elapsed / spillDuration);
    const lightReach = Math.max(width, height) * (angle === 'front' ? 0.52 : angle === 'back' ? 0.36 : 0.42) * (weapon === 'silenced' ? 0.28 : 1);
    const lightDir = rawAngle === 'left' ? -1 : rawAngle === 'back' ? -0.3 : angle === 'front' ? 0 : 1;
    const lightX = mark.x + lightDir * lightReach * 0.12;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const warmth = ctx.createRadialGradient(lightX, mark.y, 0, lightX, mark.y, lightReach);
    warmth.addColorStop(0, plasmaVent ? `rgba(207,250,254,${0.32 * spill})` : `rgba(255,236,188,${0.38 * spill})`);
    warmth.addColorStop(0.18, plasmaVent ? `rgba(34,211,238,${0.2 * spill})` : `rgba(255,156,56,${0.22 * spill})`);
    warmth.addColorStop(0.5, plasmaVent ? `rgba(8,145,178,${0.08 * spill})` : `rgba(221,72,22,${0.08 * spill})`);
    warmth.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = warmth;
    ctx.fillRect(-width, -height, width * 3, height * 3);
    ctx.restore();
  }

  if (elapsed >= flashDuration) return;

  ctx.save();
  ctx.translate(mark.x, mark.y);
  // Accurate mirroring for BOTH firing positions (left <-> right), front, back & topDown
  if (rawAngle === 'left') ctx.scale(-1, 1);
  if (rawAngle === 'topDown') ctx.rotate(Math.PI * 0.5);
  ctx.rotate((rnd(seed + 3) - 0.5) * (weapon === 'silenced' ? 0.08 : 0.22));

  const scaleAnim = 0.8 + fade * 0.28;
  const frontMode = angle === 'front';
  const backMode = angle === 'back';
  const plateSelection = selectMuzzlePlate(weapon, frontMode);
  const realMuzzle = !plasmaVent && profile.plateAlpha > 0 ? getRealVfxPlate(plateSelection.plateId) : null;

  // 1) Supersonic shockwave pressure ring
  const waveProgress = Math.min(1, elapsed / Math.min(0.16, flashDuration * 0.92));
  const waveAlpha = (1 - waveProgress) * (weapon === 'silenced' ? 0.2 : 0.46);
  if (waveAlpha > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = plasmaVent ? `rgba(165,243,252,${waveAlpha})` : `rgba(255,226,174,${waveAlpha})`;
    ctx.lineWidth = (frontMode ? 2.4 : 1.8) * (1 - waveProgress * 0.55);
    ctx.beginPath();
    if (frontMode) {
      const r = 10 + waveProgress * profile.forwardLen * 0.42;
      ctx.ellipse(0, 0, r, r * 0.94, 0, 0, Math.PI * 2);
    } else if (backMode) {
      const r = 14 + waveProgress * profile.forwardLen * 0.3;
      ctx.ellipse(-6, 0, r * 0.78, r * 1.1, 0, 0, Math.PI * 2);
    } else {
      const rx = 16 + waveProgress * profile.forwardLen * 0.52;
      const ry = 8 + waveProgress * profile.forwardWid * 0.85;
      ctx.ellipse(22 + waveProgress * 28, 0, rx, ry, 0, -Math.PI * 0.46, Math.PI * 0.46);
      ctx.ellipse(22 + waveProgress * 28, 0, rx, ry, 0, Math.PI * 0.54, Math.PI * 1.46);
    }
    ctx.stroke();
    ctx.restore();
  }

  // 2) Warm saturated outer fireball atmosphere (screen)
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const bloomR = (frontMode ? profile.forwardWid * 2.25 : profile.forwardLen * 0.62) * scaleAnim;
  const bloomGrad = ctx.createRadialGradient(frontMode ? 0 : profile.forwardLen * 0.22, 0, 2, frontMode ? 0 : profile.forwardLen * 0.22, 0, bloomR);
  bloomGrad.addColorStop(0, profile.coreTint);
  bloomGrad.addColorStop(0.28, profile.midTint);
  bloomGrad.addColorStop(0.68, profile.outerTint);
  bloomGrad.addColorStop(1, 'rgba(120,20,4,0)');
  ctx.globalAlpha = Math.min(0.88, fade * (realMuzzle ? 0.62 : 1.0));
  ctx.fillStyle = bloomGrad;
  ctx.beginPath();
  if (frontMode) {
    ctx.arc(0, 0, bloomR, 0, Math.PI * 2);
  } else {
    ctx.ellipse(profile.forwardLen * 0.24, 0, bloomR, profile.forwardWid * 1.38 * scaleAnim, 0, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.restore();

  // 3) HERO: Real photographic cinema muzzle flash plate aligned at exact barrel origin!
  if (realMuzzle) {
    const baseLen = (frontMode ? profile.starLen * 2.35 : profile.forwardLen * 1.48) * plateSelection.scaleMul * scaleAnim;
    const drawW = Math.max(48, baseLen * (backMode ? 0.8 : 1));
    const drawH = drawW * (realMuzzle.height / Math.max(1, realMuzzle.width));
    const ox = -drawW * plateSelection.originX;
    const oy = -drawH * plateSelection.originY;
    const flipY = !frontMode && rnd(seed + 19) > 0.5;
    const plateOpacity = weapon === 'silenced' ? 0.42 : Math.min(1, fade * 1.28);

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (frontMode) {
      ctx.rotate(rnd(seed + 23) * Math.PI * 2);
    } else if (flipY) {
      ctx.scale(1, -1);
    }
    // Primary full-detail photographic blast
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = plateOpacity;
    ctx.drawImage(realMuzzle, ox, oy, drawW, drawH);

    // Extra rotated/tighter hot-core pass on heavy weapons (shotgun / minigun / AK-47 / .50 cal)
    if (weapon === 'shotgun' || weapon === 'minigun' || weapon === 'ak47' || weapon === 'sniper' || weapon === 'sniper50') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(0.68, fade * 0.65);
      if (frontMode) ctx.rotate(0.55);
      else ctx.scale(1, -1);
      const w2 = drawW * 0.82;
      const h2 = drawH * 0.88;
      ctx.drawImage(realMuzzle, -w2 * plateSelection.originX, -h2 * plateSelection.originY, w2, h2);
      ctx.restore();
    }
    ctx.restore();

    // Subtle supersonic Mach diamonds for heavy rifles / .50 cal layered gently inside the plume
    if (!frontMode && !backMode && (weapon === 'sniper' || weapon === 'sniper50' || weapon === 'ar15' || weapon === 'assaultRifle')) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.46;
      drawMachDiamondSpear(ctx, profile.forwardLen * 0.9 * scaleAnim, profile.forwardWid * 0.68 * scaleAnim, profile.machDiamonds, fade, false);
      ctx.restore();
    }

    // Authentic Revolver cylinder-gap / Flintlock pan flash slightly behind the barrel!
    if (profile.cylinderVent && !frontMode && !backMode) {
      const gapPlate = getRealVfxPlate('muzzlePistol');
      ctx.save();
      ctx.translate(weapon === 'flintlock' ? -36 : -44, weapon === 'flintlock' ? -4 : 2);
      if (gapPlate) {
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = Math.min(0.85, fade * 0.82);
        const gw = (weapon === 'flintlock' ? 56 : 48) * scaleAnim;
        const gh = gw * (gapPlate.height / Math.max(1, gapPlate.width));
        ctx.save();
        ctx.rotate(-Math.PI * 0.5);
        ctx.drawImage(gapPlate, -gw * 0.2, -gh * 0.5, gw, gh);
        ctx.restore();
        ctx.save();
        ctx.rotate(Math.PI * 0.5);
        ctx.drawImage(gapPlate, -gw * 0.2, -gh * 0.5, gw, gh);
        ctx.restore();
      }
      ctx.globalCompositeOperation = 'lighter';
      const gapGlow = ctx.createRadialGradient(0, 0, 1, 0, 0, 22 * scaleAnim);
      gapGlow.addColorStop(0, `rgba(255,255,235,${0.9 * fade})`);
      gapGlow.addColorStop(0.5, `rgba(255,174,56,${0.48 * fade})`);
      gapGlow.addColorStop(1, 'rgba(220,72,16,0)');
      ctx.fillStyle = gapGlow;
      ctx.beginPath();
      ctx.arc(0, 0, 22 * scaleAnim, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else {
    // Procedural fallback (used for Sci-Fi Plasma/Laser OR while plates decode)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (frontMode) {
      const count = profile.starCount + (weapon === 'shotgun' ? 2 : 0);
      for (let i = 0; i < count; i += 1) {
        const a = (i / count) * Math.PI * 2 + rnd(seed + i * 17) * 0.32 + elapsed * 1.4;
        const len = profile.starLen * (0.72 + rnd(seed + i * 29) * 0.56) * scaleAnim;
        const hw = (profile.forwardWid * 0.38) * (0.65 + rnd(seed + i * 13) * 0.52);
        drawMuzzleSpike(ctx, a, len, hw, seed + i * 19, profile.coreTint, profile.midTint, profile.outerTint, fade * 0.92);
      }
    } else if (backMode) {
      for (let i = 0; i < profile.starCount; i += 1) {
        const a = ((i / Math.max(1, profile.starCount - 1)) - 0.5) * Math.PI * 1.65 + (rnd(seed + i * 11) - 0.5) * 0.24;
        const len = profile.starLen * 0.78 * (0.7 + rnd(seed + i * 23) * 0.5) * scaleAnim;
        drawMuzzleSpike(ctx, a, len, profile.forwardWid * 0.3, seed + i * 13, profile.coreTint, profile.midTint, profile.outerTint, fade * 0.85);
      }
    } else {
      drawMachDiamondSpear(ctx, profile.forwardLen * scaleAnim, profile.forwardWid * scaleAnim, profile.machDiamonds, fade, plasmaVent);
      const fwdSpikes = Math.max(2, Math.floor(profile.starCount * 0.65));
      for (let i = 0; i < fwdSpikes; i += 1) {
        const a = (rnd(seed + 41 + i * 17) - 0.5) * (weapon === 'shotgun' ? 1.15 : 0.72);
        const len = profile.forwardLen * (0.48 + rnd(seed + 53 + i * 11) * 0.42) * scaleAnim;
        const hw = profile.forwardWid * (0.2 + rnd(seed + 61 + i * 7) * 0.16);
        drawMuzzleSpike(ctx, a, len, hw, seed + i * 31, profile.coreTint, profile.midTint, profile.outerTint, fade * 0.86);
      }
      if (profile.sideVents > 0) {
        const pairs = Math.ceil(profile.sideVents / 2);
        for (let p = 0; p < pairs; p += 1) {
          const ventOffset = p === 0 ? 0 : 12 * p;
          const spreadAngle = profile.sideVentAngle + (rnd(seed + 71 + p * 19) - 0.5) * 0.14;
          const ventLen = profile.sideVentLen * (p === 0 ? 1 : 0.72) * scaleAnim;
          const ventHw = Math.max(7, profile.forwardWid * (weapon === 'sniper' || weapon === 'sniper50' ? 0.52 : 0.42));
          for (const sign of [-1, 1]) {
            ctx.save();
            ctx.translate(ventOffset, 0);
            drawMuzzleSpike(ctx, sign * spreadAngle, ventLen, ventHw, seed + 97 + p * 11 + sign, profile.coreTint, profile.midTint, profile.outerTint, fade * 0.9);
            ctx.restore();
          }
        }
      }
    }
    ctx.restore();
    if (plasmaVent || weapon === 'minigun') {
      drawPresetMuzzleGeometry(ctx, preset?.geometry ?? defaultGeometry, fade * 0.65 * (preset?.intensity ?? 1), plasmaVent ? '#67e8f9' : '#ff9a2f', seed, angle, weapon);
    }
  }

  // 4) Incandescent blinding white-hot muzzle origin core
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const coreR = Math.max(10, profile.forwardWid * (frontMode ? 0.92 : 0.76) * scaleAnim * (weapon === 'silenced' ? 0.55 : 1));
  const coreGrad = ctx.createRadialGradient(frontMode ? 0 : 4, 0, 0.5, frontMode ? 0 : 4, 0, coreR);
  coreGrad.addColorStop(0, `rgba(255,255,255,${Math.min(1, fade * 1.35)})`);
  coreGrad.addColorStop(0.28, profile.coreTint);
  coreGrad.addColorStop(0.62, profile.midTint);
  coreGrad.addColorStop(1, 'rgba(255,110,20,0)');
  ctx.globalAlpha = Math.min(1, fade * (weapon === 'silenced' ? 0.55 : 1.05));
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(frontMode ? 0 : 4, 0, coreR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 6) Cinema anamorphic horizontal lens streak scaled per weapon class
  if (elapsed < Math.min(0.14, flashDuration * 0.85) && profile.anamorphicMul > 0.3) {
    const flareFade = Math.max(0, 1 - elapsed / Math.min(0.14, flashDuration * 0.85));
    const streakWidth = Math.max(150, width * 0.38 * profile.anamorphicMul) * (0.65 + 0.35 * flareFade);
    const streakH = (weapon === 'sniper' || weapon === 'sniper50' || plasmaVent ? 5.2 : 3.2) * flareFade;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const anamorphic = ctx.createLinearGradient(-streakWidth * 0.5, 0, streakWidth * 0.5, 0);
    anamorphic.addColorStop(0, 'rgba(0,0,0,0)');
    anamorphic.addColorStop(0.32, `rgba(${profile.streakRgb},${0.24 * flareFade})`);
    anamorphic.addColorStop(0.47, `rgba(255,248,225,${0.8 * flareFade})`);
    anamorphic.addColorStop(0.5, `rgba(255,255,255,${0.95 * flareFade})`);
    anamorphic.addColorStop(0.53, `rgba(255,240,200,${0.8 * flareFade})`);
    anamorphic.addColorStop(0.68, `rgba(${profile.streakRgb},${0.22 * flareFade})`);
    anamorphic.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = anamorphic;
    ctx.fillRect(-streakWidth * 0.5, -streakH * 0.5, streakWidth, streakH);
    ctx.restore();
  }

  ctx.restore();

  // Optical lens ghosts mirrored across optical axis for heavy / plasma weapons
  if (elapsed < 0.13 && profile.anamorphicMul >= 0.92) {
    const ghostFade = Math.max(0, 1 - elapsed / 0.13);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const dx = width * 0.5 - mark.x;
    const dy = height * 0.5 - mark.y;
    const ghosts: Array<[number, number, string]> = [
      [0.35, 16, plasmaVent ? '103,232,249' : '255,204,112'],
      [0.72, 26, plasmaVent ? '196,181,253' : '255,148,74'],
      [1.18, 12, plasmaVent ? '186,230,253' : '253,230,138'],
      [1.46, 34, plasmaVent ? '56,189,248' : '255,115,48'],
    ];
    for (const [factor, radius, rgb] of ghosts) {
      const gx = mark.x + dx * factor;
      const gy = mark.y + dy * factor;
      const g = ctx.createRadialGradient(gx, gy, radius * 0.2, gx, gy, radius);
      g.addColorStop(0, `rgba(${rgb},${0.06 * ghostFade})`);
      g.addColorStop(0.75, `rgba(${rgb},${0.16 * ghostFade})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(gx, gy, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawMuzzleSparks(ctx: CanvasRenderingContext2D, mark: VfxMark, elapsed: number, width: number, height: number): void {
  const life = 0.48;
  if (elapsed < 0 || elapsed >= life) return;
  const fade = 1 - elapsed / life;
  const weapon = mark.weapon ?? 'pistol9mm';
  const profile = getWeaponFlashProfile(weapon);
  const rawAngle = mark.firingAngle ?? 'right';
  const isRadial = rawAngle === 'front';
  const forward = rawAngle === 'left'
    ? Math.PI
    : rawAngle === 'back'
      ? Math.PI * 0.92
      : rawAngle === 'topDown'
        ? Math.PI * 0.5
        : 0;
  const intensity = getVfxPresetForMark(mark)?.intensity ?? 1;
  const plasmaVent = weapon === 'sciFiLaser' || weapon === 'sciFiPlasma';
  const sparkCount = Math.round(32 * profile.sparkBoost);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (let i = 0; i < sparkCount; i += 1) {
    const seed = getMarkSeed(mark, 811 + i * 37);
    const angle = isRadial
      ? rnd(seed) * Math.PI * 2
      : forward + (rnd(seed) - 0.5) * (rawAngle === 'topDown' ? 1.55 : weapon === 'shotgun' ? 1.48 : 1.05);
    const speed = (180 + rnd(seed + 2) * 660) * intensity * (0.78 + profile.sparkBoost * 0.16);
    const drag = 1 - Math.min(0.6, elapsed * 1.15);
    const vx = Math.cos(angle) * speed * drag;
    const vy = Math.sin(angle) * speed * drag - 26;
    const x = mark.x + vx * elapsed;
    const y = mark.y + vy * elapsed + 0.5 * 680 * elapsed * elapsed;
    if (x < -24 || x > width + 24 || y < -24 || y > height + 24) continue;
    const radius = 0.65 + rnd(seed + 5) * 1.85;
    const trailTime = Math.max(0, elapsed - (0.02 + rnd(seed + 7) * 0.024));
    const trailX = mark.x + vx * trailTime;
    const trailY = mark.y + vy * trailTime + 0.5 * 680 * trailTime * trailTime;
    ctx.strokeStyle = plasmaVent
      ? `rgba(84,${210 + Math.round(rnd(seed + 11) * 45)},255,${fade * 0.88})`
      : `rgba(255,${132 + Math.round(rnd(seed + 11) * 112)},${38 + Math.round(rnd(seed + 13) * 40)},${fade * 0.85})`;
    ctx.lineWidth = radius * 1.3;
    ctx.beginPath();
    ctx.moveTo(trailX, trailY);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.fillStyle = `rgba(255,255,${220 + Math.round(rnd(seed + 17) * 35)},${fade})`;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMuzzleSmoke(ctx: CanvasRenderingContext2D, mark: VfxMark, elapsed: number): void {
  if (elapsed < 0.025 || elapsed > 2.15) return;
  const weapon = mark.weapon ?? 'pistol9mm';
  const profile = getWeaponFlashProfile(weapon);
  const ageFade = Math.max(0, 1 - elapsed / 2.15);
  const rawAngle = mark.firingAngle ?? 'right';
  const isFront = rawAngle === 'front';
  const dirX = rawAngle === 'left' ? -1 : rawAngle === 'back' ? -0.52 : rawAngle === 'topDown' || isFront ? 0 : 1;
  const dirY = rawAngle === 'topDown' ? 1 : 0;
  const seed = getMarkSeed(mark, 1291);
  const count = Math.round(16 * Math.min(1.6, Math.max(0.65, profile.smokeCloudBoost)));
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  for (let i = 0; i < count; i += 1) {
    const puffAge = elapsed - i * 0.055;
    if (puffAge < 0 || puffAge > 1.65) continue;
    const spreadAngle = rnd(seed + i * 31) * Math.PI * 2;
    const forwardDrift = 18 + rnd(seed + i * 13) * 44 * profile.smokeCloudBoost;
    const radialOffset = isFront ? (8 + puffAge * (24 + rnd(seed + i * 17) * 26)) : 0;
    const x = mark.x
      + dirX * (6 + puffAge * forwardDrift)
      + Math.cos(spreadAngle) * radialOffset
      + Math.sin(puffAge * 4.5 + i) * 7;
    const y = mark.y
      + dirY * puffAge * 26
      + Math.sin(spreadAngle) * radialOffset * 0.85
      - puffAge * (16 + rnd(seed + i * 19) * 22)
      + Math.sin(puffAge * 3.8 + i * 0.7) * 6;
    const radius = (8 + puffAge * (22 + rnd(seed + i * 23) * 16)) * Math.min(1.5, Math.max(0.75, profile.smokeCloudBoost * 0.85));
    const hotLit = Math.max(0, 1 - puffAge / 0.24) * (weapon === 'silenced' ? 0.2 : 0.72);
    const puffFade = ageFade * Math.max(0, 1 - puffAge / 1.7) * (0.095 + rnd(seed + i * 29) * 0.08) * Math.min(1.45, profile.smokeCloudBoost);
    const cloud = ctx.createRadialGradient(x - radius * 0.18, y - radius * 0.14, 0, x, y, radius);
    if (hotLit > 0.05) {
      cloud.addColorStop(0, `rgba(${Math.round(210 + 45 * hotLit)},${Math.round(176 + 18 * hotLit)},${Math.round(145 - 35 * hotLit)},${puffFade * 1.15})`);
    } else {
      cloud.addColorStop(0, `rgba(202,196,186,${puffFade})`);
    }
    cloud.addColorStop(0.45, `rgba(136,132,126,${puffFade * 0.72})`);
    cloud.addColorStop(0.8, `rgba(82,80,78,${puffFade * 0.28})`);
    cloud.addColorStop(1, 'rgba(54,52,52,0)');
    ctx.fillStyle = cloud;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

const RIFLE_CASING_WEAPONS = new Set<WeaponId>(['ar15', 'assaultRifle', 'ak47', 'sniper', 'sniper50', 'minigun']);

function drawShellCasings(ctx: CanvasRenderingContext2D, mark: VfxMark, elapsed: number, height: number): void {
  const weapon = mark.weapon ?? 'pistol9mm';
  if (weapon === 'sciFiLaser' || weapon === 'sciFiPlasma' || weapon === 'flintlock') return;
  const rawAngle = mark.firingAngle ?? 'right';
  const angle = rawAngle === 'left' || rawAngle === 'right' ? 'side' : rawAngle === 'topDown' ? 'front' : rawAngle;
  const count = getBurstShotCount(mark.burstMode);
  const shotInterval = getBurstShotInterval(weapon);
  const shotgunHull = weapon === 'shotgun';
  const heavy50 = weapon === 'minigun' || weapon === 'sniper50' || weapon === 'sniper';
  const rifleCase = RIFLE_CASING_WEAPONS.has(weapon);
  const silenced = weapon === 'silenced';
  const gravity = 980;
  const groundY = height - 4;
  // Barrel-to-breech offset so brass visibly ejects BEHIND the muzzle flash in BOTH left and right positions!
  const breechOffsetX = rawAngle === 'left' ? 42 : rawAngle === 'right' || rawAngle === 'side' ? -42 : 0;
  const breechOffsetY = rawAngle === 'topDown' ? -30 : 4;

  for (let i = 0; i < count; i += 1) {
    const shotElapsed = elapsed - i * shotInterval;
    if (shotElapsed < 0) continue;
    const seed = mark.id * 31 + i * 17;
    const altDir = i % 2 === 0 ? 1 : -1;
    const perspectiveScale = angle === 'back' ? 0.8 : angle === 'front' ? 1.15 : 1.06;
    const initialX = mark.x + breechOffsetX + (rnd(seed) - 0.5) * 6 + (angle === 'front' ? 10 : angle === 'back' ? -6 : 0);
    const initialY = mark.y + breechOffsetY + (rnd(seed + 1) - 0.5) * 5;

    // Tiny crisp white-hot breech smoke puff right as the bolt kicks the casing out
    if (shotElapsed < 0.34) {
      const pFade = Math.max(0, 1 - shotElapsed / 0.34);
      const px = initialX;
      const py = initialY - shotElapsed * 28;
      const pr = 6 + shotElapsed * 24;
      ctx.save();
      const puff = ctx.createRadialGradient(px, py, 0.5, px, py, pr);
      puff.addColorStop(0, `rgba(225,220,210,${0.32 * pFade})`);
      puff.addColorStop(0.55, `rgba(148,144,138,${0.16 * pFade})`);
      puff.addColorStop(1, 'rgba(100,96,92,0)');
      ctx.fillStyle = puff;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Authentic ejection side: left-facing shooter kicks brass up & back (right), right-facing kicks up & back (left)
    const ejectionDirection = rawAngle === 'left'
      ? 1
      : rawAngle === 'right' || rawAngle === 'side'
        ? -1
        : angle === 'back'
          ? altDir
          : 1;

    // Subtle crisp hot breech sparks popping out with the spent casing
    if (shotElapsed < 0.2) {
      const spFade = Math.max(0, 1 - shotElapsed / 0.2);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let sp = 0; sp < 4; sp += 1) {
        const spAng = Math.atan2(-180 - rnd(seed + 40 + sp) * 140, ejectionDirection * (90 + rnd(seed + 50 + sp) * 110));
        const spSpeed = 160 + rnd(seed + 60 + sp) * 180;
        const sx = initialX + Math.cos(spAng) * spSpeed * shotElapsed;
        const sy = initialY + Math.sin(spAng) * spSpeed * shotElapsed + 260 * shotElapsed * shotElapsed;
        ctx.fillStyle = sp % 2 === 0 ? `rgba(255,252,210,${0.95 * spFade})` : `rgba(255,168,56,${0.85 * spFade})`;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0.9, 1.8 * spFade), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    const baseVx = (silenced ? 96 : shotgunHull ? 152 : heavy50 ? 182 : 162) + rnd(seed + 2) * 86;
    const velocityX = ejectionDirection * (angle === 'side' ? baseVx : baseVx * 0.88);
    const velocityY = angle === 'front'
      ? -225 - rnd(seed + 3) * 105
      : angle === 'back'
        ? -265 - rnd(seed + 3) * 95
        : -(silenced ? 205 : shotgunHull ? 285 : 325) - rnd(seed + 3) * 125;

    const impactTime = Math.max(0, (-velocityY + Math.sqrt(Math.max(0, velocityY * velocityY + 2 * gravity * Math.max(10, groundY - initialY)))) / gravity);
    const impactVy = velocityY + gravity * impactTime;
    const bounce1Vy = -impactVy * 0.4;
    const bounce1Dur = (-2 * bounce1Vy) / gravity;
    const bounce2Vy = bounce1Vy * 0.42;
    const bounce2Dur = (-2 * bounce2Vy) / gravity;

    const spinRate = ejectionDirection * (silenced ? 15 : shotgunHull ? 18 : 24 + rnd(seed + 4) * 15);
    const sampleCasingPose = (t: number): { x: number; y: number; rotation: number } => {
      if (t <= impactTime) {
        return {
          x: initialX + velocityX * t,
          y: initialY + velocityY * t + 0.5 * gravity * t * t,
          rotation: t * spinRate,
        };
      }
      const after1 = t - impactTime;
      const impactX = initialX + velocityX * impactTime;
      if (after1 <= bounce1Dur) {
        return {
          x: impactX + velocityX * 0.62 * after1,
          y: groundY + bounce1Vy * after1 + 0.5 * gravity * after1 * after1,
          rotation: impactTime * spinRate + after1 * spinRate * 1.25,
        };
      }
      const after2 = after1 - bounce1Dur;
      const b1EndX = impactX + velocityX * 0.62 * bounce1Dur;
      if (after2 <= bounce2Dur) {
        return {
          x: b1EndX + velocityX * 0.36 * after2,
          y: groundY + bounce2Vy * after2 + 0.5 * gravity * after2 * after2,
          rotation: impactTime * spinRate + bounce1Dur * spinRate * 1.25 + after2 * spinRate * 0.85,
        };
      }
      const rest = after2 - bounce2Dur;
      return {
        x: b1EndX + velocityX * 0.36 * bounce2Dur + velocityX * 0.08 * Math.min(rest, 0.35),
        y: groundY,
        rotation: Math.PI * 0.5 + (rnd(seed + 9) - 0.5) * 0.22,
      };
    };

    const pose = sampleCasingPose(shotElapsed);
    const { x, y, rotation } = pose;

    if (shotElapsed > 2.8 || x < -32 || x > ctx.canvas.width + 32 || y < -32 || y > height + 20) continue;

    // 3D end-over-end tumble foreshortening!
    const tumblePhase = shotElapsed * (7.2 + rnd(seed + 6) * 4.8) + seed;
    const foreshorten = Math.max(0.3, Math.abs(Math.cos(tumblePhase)));
    const showingMouth = Math.sin(tumblePhase) > 0.35 && shotElapsed < impactTime + bounce1Dur;
    const hotRimFade = Math.max(0, 1 - shotElapsed / 0.2);
    const length = (shotgunHull ? 31 : heavy50 ? 30 : rifleCase ? 24 : 17.5 + rnd(seed + 5) * 2.5) * perspectiveScale;
    const radius = (shotgunHull ? 5.8 : heavy50 ? 5.6 : rifleCase ? 4.3 : 3.8) * perspectiveScale;
    const drawLen = length * (0.38 + 0.62 * foreshorten);

    // 3-step shutter motion-blur ghost trail while airborne & spinning fast
    if (shotElapsed < impactTime + bounce1Dur * 0.72) {
      ctx.save();
      for (let g = 3; g >= 1; g -= 1) {
        const gt = Math.max(0, shotElapsed - g * 0.011);
        const gp = sampleCasingPose(gt);
        ctx.save();
        ctx.translate(gp.x, gp.y);
        ctx.rotate(gp.rotation);
        ctx.globalAlpha = 0.24 / g;
        ctx.fillStyle = shotgunHull ? '#dc2626' : '#f7d478';
        ctx.beginPath();
        ctx.roundRect(-radius * 0.9, -drawLen * 0.48, radius * 1.8, drawLen * 0.96, radius * 0.4);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    // Subtle soft ground shadow when near bottom edge
    if (groundY - y < 56) {
      const shFade = Math.max(0, 1 - (groundY - y) / 56) * 0.46;
      ctx.save();
      ctx.fillStyle = `rgba(0,0,0,${shFade})`;
      ctx.beginPath();
      ctx.ellipse(x, groundY + 1, drawLen * 0.5, Math.max(1.8, radius * 0.45), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    // Warm rotating specular highlight position based on spin angle
    const glintOffset = Math.sin(tumblePhase * 1.35) * radius * 0.48;

    if (shotgunHull) {
      // Ribbed crimson-red 12-gauge plastic hull + tall gleaming brass head + open crimped mouth
      const hullGrad = ctx.createLinearGradient(-radius, 0, radius, 0);
      hullGrad.addColorStop(0, '#5a0e22');
      hullGrad.addColorStop(0.32, '#c81e3a');
      hullGrad.addColorStop(0.56, '#991b2e');
      hullGrad.addColorStop(1, '#3f0716');
      ctx.fillStyle = hullGrad;
      ctx.beginPath();
      ctx.roundRect(-radius, -drawLen * 0.5, radius * 2, drawLen, radius * 0.45);
      ctx.fill();

      // Subtle vertical plastic ribbing
      ctx.strokeStyle = 'rgba(255,190,190,0.18)';
      ctx.lineWidth = 0.65;
      for (const rx of [-0.45, 0, 0.45]) {
        ctx.beginPath();
        ctx.moveTo(rx * radius, -drawLen * 0.42);
        ctx.lineTo(rx * radius, drawLen * 0.24);
        ctx.stroke();
      }

      // Gleaming brass headstamp base
      const brassH = Math.max(4, drawLen * 0.34);
      const brassGrad = ctx.createLinearGradient(-radius - 0.6, 0, radius + 0.6, 0);
      brassGrad.addColorStop(0, '#6e4c14');
      brassGrad.addColorStop(0.35, '#f6d170');
      brassGrad.addColorStop(0.65, '#c9922d');
      brassGrad.addColorStop(1, '#583b0e');
      ctx.fillStyle = brassGrad;
      ctx.fillRect(-radius - 0.5, drawLen * 0.5 - brassH, radius * 2 + 1, brassH);

      // Thick extractor rim + silver primer dot
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(-radius - 1.1, drawLen * 0.5 - 2.4, radius * 2 + 2.2, 2.4);

      if (showingMouth) {
        ctx.fillStyle = '#18060a';
        ctx.beginPath();
        ctx.ellipse(0, -drawLen * 0.48, radius * 0.85, Math.max(1.2, radius * 0.34), 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Flying dark plastic shotgun wad right behind the barrel on shot frame!
      if (i === 0 && shotElapsed < 0.38) {
        const wadX = mark.x + (rawAngle === 'left' ? -1 : 1) * (40 + shotElapsed * 380);
        const wadY = mark.y - shotElapsed * 45 + 0.5 * 520 * shotElapsed * shotElapsed;
        ctx.restore();
        ctx.save();
        ctx.translate(wadX, wadY);
        ctx.rotate(shotElapsed * 14);
        ctx.fillStyle = `rgba(38,38,42,${Math.max(0, 1 - shotElapsed / 0.38) * 0.88})`;
        ctx.fillRect(-4.5, -2.6, 9, 5.2);
        ctx.restore();
        continue;
      }
    } else if (rifleCase) {
      // Authentic bottlenecked tapered brass casing (5.56 / 7.62 / .50 BMG)
      const bodyGrad = ctx.createLinearGradient(-radius, 0, radius, 0);
      bodyGrad.addColorStop(0, heavy50 ? '#5c4110' : '#6c4912');
      bodyGrad.addColorStop(0.28, heavy50 ? '#f3cb68' : '#f8d67a');
      bodyGrad.addColorStop(0.55, heavy50 ? '#b9892a' : '#c6912e');
      bodyGrad.addColorStop(1, '#4b330c');
      ctx.beginPath();
      ctx.moveTo(-radius, drawLen * 0.5);
      ctx.lineTo(-radius * 0.88, -drawLen * 0.04);
      ctx.lineTo(-radius * 0.52, -drawLen * 0.28);
      ctx.lineTo(-radius * 0.52, -drawLen * 0.5);
      ctx.lineTo(radius * 0.52, -drawLen * 0.5);
      ctx.lineTo(radius * 0.52, -drawLen * 0.28);
      ctx.lineTo(radius * 0.88, -drawLen * 0.04);
      ctx.lineTo(radius, drawLen * 0.5);
      ctx.closePath();
      ctx.fillStyle = bodyGrad;
      ctx.fill();

      // Dynamic rotating specular glint line along the brass
      ctx.fillStyle = 'rgba(255,250,224,0.78)';
      ctx.fillRect(glintOffset - 0.55, -drawLen * 0.24, 1.1, drawLen * 0.68);

      // Extractor groove + thick gleaming rim
      ctx.fillStyle = 'rgba(42,26,6,0.72)';
      ctx.fillRect(-radius * 0.96, drawLen * 0.5 - 3.8, radius * 1.92, 1.3);
      ctx.fillStyle = '#fbe18c';
      ctx.fillRect(-radius * 1.16, drawLen * 0.5 - 2.5, radius * 2.32, 2.5);

      if (showingMouth) {
        ctx.fillStyle = '#1c1206';
        ctx.beginPath();
        ctx.ellipse(0, -drawLen * 0.49, radius * 0.5, Math.max(0.9, radius * 0.24), 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Straight-wall gleaming brass pistol casing (9mm / .45 ACP / .357)
      const pGrad = ctx.createLinearGradient(-radius, 0, radius, 0);
      pGrad.addColorStop(0, '#624110');
      pGrad.addColorStop(0.3, '#fae08a');
      pGrad.addColorStop(0.6, '#c78f28');
      pGrad.addColorStop(1, '#4c320b');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.roundRect(-radius, -drawLen * 0.5, radius * 2, drawLen, radius * 0.45);
      ctx.fill();

      // Shifting specular brass streak
      ctx.fillStyle = 'rgba(255,252,228,0.82)';
      ctx.fillRect(glintOffset - 0.5, -drawLen * 0.42, 1.0, drawLen * 0.72);

      // Extractor groove & rim + spent silver primer glint when tumbling base-toward-camera
      ctx.fillStyle = 'rgba(42,26,6,0.68)';
      ctx.fillRect(-radius * 0.92, drawLen * 0.5 - 3.4, radius * 1.84, 1.1);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(-radius * 1.16, drawLen * 0.5 - 2.3, radius * 2.32, 2.3);

      if (showingMouth) {
        ctx.fillStyle = '#1f1407';
        ctx.beginPath();
        ctx.ellipse(0, -drawLen * 0.48, radius * 0.78, Math.max(1.0, radius * 0.3), 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Warm orange muzzle-light rim reflection on the freshly ejected casing!
    if (hotRimFade > 0.05) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(255,196,92,${hotRimFade * 0.72})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.15, drawLen * 0.52, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Tiny sharp metallic star glint when spinning broadside to light
    if (foreshorten > 0.88 && shotElapsed < 0.75 && Math.sin(tumblePhase * 2) > 0.4) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,252,225,0.85)';
      ctx.beginPath();
      ctx.arc(glintOffset, -drawLen * 0.08, Math.max(1.2, radius * 0.48), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawMuzzle(
  ctx: CanvasRenderingContext2D,
  mark: VfxMark,
  elapsed: number,
  width: number,
  height: number,
  velocity: { x: number; y: number } = { x: 0, y: 0 },
): void {
  const weapon = mark.weapon ?? 'pistol9mm';
  const profile = getWeaponFlashProfile(weapon);
  const shotCount = getBurstShotCount(mark.burstMode);
  const shotInterval = getBurstShotInterval(weapon);
  const speed = Math.hypot(velocity.x, velocity.y);
  for (let shotIndex = 0; shotIndex < shotCount; shotIndex += 1) {
    const shotElapsed = elapsed - shotIndex * shotInterval;
    if (shotElapsed < 0 || shotElapsed >= 0.48) continue;
    if (shotElapsed < profile.duration) {
      // Sub-frame motion streak copies when panning or recoiling fast
      if (speed > 60) {
        ctx.save();
        const samples = 3;
        for (let s = samples; s >= 1; s -= 1) {
          ctx.save();
          ctx.globalAlpha = 0.22 / s;
          ctx.translate(-velocity.x * 0.014 * s, -velocity.y * 0.014 * s);
          drawMuzzleFlash(ctx, mark, shotElapsed, width, height);
          ctx.restore();
        }
        ctx.restore();
      }
      drawMuzzleFlash(ctx, mark, shotElapsed, width, height);
      if (mark.muzzlePresetId) {
        const rawAngle = mark.firingAngle ?? 'right';
        const frontMode = rawAngle === 'front' || rawAngle === 'topDown';
        const sel = selectMuzzlePlate(weapon, frontMode);
        const hasRealMuzzlePlate = weapon !== 'sciFiLaser' && weapon !== 'sciFiPlasma' && !!getRealVfxPlate(sel.plateId);
        drawMuzzlePreset500Overlay(ctx, mark, shotElapsed, width, hasRealMuzzlePlate);
      }
    }
    drawMuzzleSparks(ctx, mark, shotElapsed, width, height);
  }
  drawMuzzleSmoke(ctx, mark, elapsed);
  drawShellCasings(ctx, mark, elapsed, height);
}

function drawBulletHole(ctx: CanvasRenderingContext2D, mark: VfxMark, lighting?: SurfaceLightingSample): void {
  const realHole = getRealVfxPlate('bulletHole');
  if (realHole) {
    const seed = mark.id * 19;
    const size = 44 + rnd(seed + 2) * 14;
    ctx.save();
    ctx.translate(mark.x, mark.y);
    ctx.rotate(rnd(seed + 1) * Math.PI * 2);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(realHole, -size / 2, -size / 2, size, size);
    ctx.restore();
    return;
  }
  const seed = mark.id * 19;
  const radius = 7 + rnd(seed) * 2.5;
  ctx.save();
  ctx.translate(mark.x, mark.y);
  ctx.rotate(rnd(seed + 1) * Math.PI * 2);

  const soot = ctx.createRadialGradient(0, 0, radius * 0.45, 0, 0, radius * 2.8);
  soot.addColorStop(0, 'rgba(5, 6, 8, 0.76)');
  soot.addColorStop(0.45, 'rgba(12, 13, 15, 0.42)');
  soot.addColorStop(1, 'rgba(10, 10, 12, 0)');
  ctx.fillStyle = soot;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 2.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(38, 39, 41, 0.96)';
  const rimRed = lighting ? Math.round(54 + lighting.red * 0.25) : 135;
  const rimGreen = lighting ? Math.round(50 + lighting.green * 0.22) : 132;
  const rimBlue = lighting ? Math.round(47 + lighting.blue * 0.2) : 123;
  ctx.strokeStyle = `rgba(${rimRed}, ${rimGreen}, ${rimBlue}, 0.8)`;
  ctx.lineWidth = 2.2;
  traceFractalEllipse(ctx, 0, 0, radius, radius * 0.84, seed + 11, 0.34, 48);
  ctx.fill();
  ctx.stroke();

  const crater = ctx.createRadialGradient(-2, -2, 0.4, 0, 0, radius * 1.05);
  crater.addColorStop(0, '#000000');
  crater.addColorStop(0.54, '#050608');
  crater.addColorStop(0.78, '#1a1b1f');
  crater.addColorStop(0.92, '#3a3836');
  crater.addColorStop(1, 'rgba(6,7,9,0.92)');
  ctx.fillStyle = crater;
  traceFractalEllipse(ctx, 0, 0, radius * 0.96, radius * 0.8, seed + 41, 0.22, 42);
  ctx.fill();

  // Inner depth shadow rim for embedded parallax feel
  ctx.save();
  ctx.strokeStyle = 'rgba(0,0,0,0.88)';
  ctx.lineWidth = 1.8;
  ctx.shadowColor = 'rgba(0,0,0,0.95)';
  ctx.shadowBlur = 4;
  traceFractalEllipse(ctx, 0.7, 0.7, radius * 0.82, radius * 0.68, seed + 53, 0.18, 36);
  ctx.stroke();
  ctx.restore();

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < 9; i += 1) {
    const angle = (i / 9) * Math.PI * 2 + (rnd(seed + i * 5) - 0.5) * 0.42;
    const length = radius * (1.3 + rnd(seed + i * 7) * 1.4);
    const kink = radius * (0.22 + rnd(seed + i * 11) * 0.28);
    const side = rnd(seed + i * 13) > 0.5 ? 1 : -1;
    const endX = Math.cos(angle) * length;
    const endY = Math.sin(angle) * length;
    ctx.strokeStyle = 'rgba(4, 5, 6, 0.96)';
    ctx.lineWidth = 1.1 + rnd(seed + i * 17) * 1.1;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * radius * 0.72, Math.sin(angle) * radius * 0.72);
    ctx.lineTo(Math.cos(angle) * (radius + kink) - Math.sin(angle) * kink * side, Math.sin(angle) * (radius + kink) + Math.cos(angle) * kink * side);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    if (i % 2 === 0) {
      ctx.strokeStyle = 'rgba(132, 128, 118, 0.58)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * radius * 0.8, Math.sin(angle) * radius * 0.8);
      ctx.lineTo(Math.cos(angle) * (radius + kink) - Math.sin(angle) * kink * side, Math.sin(angle) * (radius + kink) + Math.cos(angle) * kink * side);
      ctx.stroke();
    }
  }

  for (let i = 0; i < 5; i += 1) {
    const angle = rnd(seed + 100 + i) * Math.PI * 2;
    const distance = radius * (1.05 + rnd(seed + 110 + i) * 1.25);
    const chipSize = 0.8 + rnd(seed + 120 + i) * 1.4;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(12, 13, 15, 0.9)' : 'rgba(185, 178, 161, 0.72)';
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * distance, Math.sin(angle) * distance);
    ctx.lineTo(Math.cos(angle + 0.6) * (distance + chipSize), Math.sin(angle + 0.6) * (distance + chipSize));
    ctx.lineTo(Math.cos(angle - 0.45) * (distance + chipSize * 0.5), Math.sin(angle - 0.45) * (distance + chipSize * 0.5));
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawTeleport(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  e: number,
  w: number,
  h: number,
): void {
  void w;
  void h;
  const alpha = e < 0.15 ? e / 0.15 : e > 0.85 ? (1 - e) / 0.15 : 1;
  const seedBase = Math.floor(e * 30);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Vórtice de anillos giratorios
  for (let ring = 0; ring < 3; ring++) {
    const rr = 24 + ring * 18 + Math.sin(e * 10 + ring) * 6;
    ctx.strokeStyle =
      ring % 2 ? `rgba(168,85,247,${0.8 * alpha})` : `rgba(59,130,246,${0.8 * alpha})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y, rr, rr * 0.72, e * 7 + ring, 0, Math.PI * 1.4);
    ctx.stroke();
  }

  // Rayos eléctricos
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const a = rnd(seedBase * 9 + i) * Math.PI * 2;
    const len = 60 + rnd(seedBase * 7 + i * 3) * 60;
    ctx.strokeStyle = `rgba(150,200,255,${0.85 * alpha})`;
    boltPath(ctx, x, y, x + Math.cos(a) * len, y + Math.sin(a) * len, 6, 14, seedBase * 31 + i);
  }

  // Destello cegador central
  if (e < 0.35) {
    const fa = 1 - e / 0.35;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 70);
    g.addColorStop(0, `rgba(255,255,255,${0.95 * fa * alpha})`);
    g.addColorStop(0.5, `rgba(170,170,255,${0.6 * fa * alpha})`);
    g.addColorStop(1, 'rgba(120,80,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 70, 0, Math.PI * 2);
    ctx.fill();
  }

  // Onda expansiva
  const wr = 20 + e * 280;
  ctx.strokeStyle = `rgba(140,180,255,${(1 - e) * 0.7})`;
  ctx.lineWidth = 3 + 4 * (1 - e);
  ctx.beginPath();
  ctx.ellipse(x, y, wr, wr * 0.6, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Chispas ascendentes
  for (let i = 0; i < 18; i++) {
    const sx = x + (rnd(i * 3.7) - 0.5) * 80;
    const sy = y - e * (140 + rnd(i * 9.1) * 200);
    ctx.fillStyle = `rgba(185,145,255,${alpha * (1 - e)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawImpact(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  e: number,
  w: number,
  h: number,
): void {
  void w;
  void h;
  const fade = 1 - e / 0.6;

  // Partículas oscuras / carmesí con gravedad
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + rnd(i) * 0.5;
    const sp = 160 + rnd(i * 3.3) * 280;
    const px = x + Math.cos(a) * sp * e;
    const py = y + Math.sin(a) * sp * e * 0.8 + 0.5 * 1300 * e * e;
    ctx.fillStyle = i % 3 !== 0 ? `rgba(190,30,40,${fade})` : `rgba(30,28,30,${fade})`;
    ctx.beginPath();
    ctx.arc(px, py, 2 + rnd(i * 7.7) * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Humo
  for (let i = 0; i < 8; i++) {
    const px = x + (rnd(i * 11) - 0.5) * 50 + Math.sin(i * 2) * 20 * e;
    const py = y - e * (40 + rnd(i * 5) * 50);
    const r = 18 + e * 60;
    const g = ctx.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(70,60,60,${0.4 * fade})`);
    g.addColorStop(1, 'rgba(40,35,35,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawExplosion(
  ctx: CanvasRenderingContext2D,
  mark: VfxMark,
  e: number,
  w: number,
  h: number,
): void {
  const preset = getVfxPresetForMark(mark);
  const x = mark.x;
  const y = mark.y;
  const seed = getMarkSeed(mark, 701);
  const family = preset?.family ?? 'fireball';
  const intensity = preset?.intensity ?? 1;
  const isPlasma = family === 'plasmaBurst';
  const isSmoke = family === 'smokeBloom';
  const colors = isPlasma
    ? ['255,255,255', '167,139,250', '91,33,182', '30,27,75']
    : family === 'moltenCore'
      ? ['255,255,210', '251,146,60', '220,38,38', '69,10,10']
      : ['255,255,230', '255,190,60', '255,90,25', '120,20,10'];
  const fade = Math.max(0, 1 - e / 1.2) * intensity;
  const growth = Math.min(1, e / 0.35);
  const fr = (30 + 170 * (1 - Math.pow(1 - growth, 2))) * (0.78 + (preset?.seed ?? 0) % 5 * 0.09);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // Bola de fuego expansiva
  const early = e < 0.5 ? 1 - e / 0.5 : 0;
  const core = ctx.createRadialGradient(x, y, 0, x, y, fr);
  core.addColorStop(0, `rgba(${colors[0]},${0.95 * Math.max(early, 0.15 * fade)})`);
  core.addColorStop(0.35, `rgba(${colors[1]},${0.85 * fade})`);
  core.addColorStop(0.7, `rgba(${colors[2]},${0.6 * fade})`);
  core.addColorStop(1, `rgba(${colors[3]},0)`);
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, fr, 0, Math.PI * 2);
  ctx.fill();

  // Chispas incandescentes con gravedad
  const sparkCount = Math.min(32, family === 'sparkShower' ? 62 : family === 'smokeBloom' ? 14 : family === 'concussive' ? 42 : 30);
  for (let i = 0; i < sparkCount; i++) {
    const a = (i / sparkCount) * Math.PI * 2 + rnd(seed + i * 1.7);
    const sp = (220 + rnd(seed + i * 5.1) * 380) * intensity;
    const px = x + Math.cos(a) * sp * e;
    const py = y + Math.sin(a) * sp * e + 0.5 * 900 * e * e;
    ctx.fillStyle = `rgba(${isPlasma ? 110 : 255},${(150 + rnd(seed + i) * 80) | 0},${isPlasma ? 255 : 60},${fade})`;
    ctx.beginPath();
    ctx.arc(px, py, 1.5 + rnd(seed + i * 3) * (family === 'sparkShower' ? 3 : 2), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Humo denso que sube
  const smokeCount = family === 'smokeBloom' ? 18 : 10;
  for (let i = 0; i < smokeCount; i++) {
    const px = x + (rnd(seed + i * 13) - 0.5) * (isSmoke ? 150 : 90);
    const py = y - e * (70 + rnd(seed + i * 17) * 90);
    const r = 25 + e * (isSmoke ? 135 : 95);
    const g = ctx.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(${isSmoke ? '72,72,78' : '55,48,45'},${(isSmoke ? 0.58 : 0.45) * fade})`);
    g.addColorStop(1, 'rgba(30,26,24,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Iluminación cálida de la escena
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const glow = ctx.createRadialGradient(x, y, 0, x, y, Math.max(w, h) * 0.9);
  glow.addColorStop(0, `rgba(${isPlasma ? '100,90,255' : '255,160,50'},${0.45 * fade})`);
  glow.addColorStop(1, `rgba(${isPlasma ? '80,50,220' : '255,120,30'},0)`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/* ---------- Sistema Híbrido Profesional (Fuego/Humo Loop + Fallback Procedural, Energía 4-Pass Glow) ---------- */

export type HybridVfxAssetKey = 'fireLoop' | 'smokeLoop' | 'embersLoop';

export interface HybridVfxAssetDescriptor {
  url: string;
  type: 'video' | 'sprite';
  cols?: number;
  rows?: number;
  fps?: number;
}

interface LoadedHybridAsset {
  descriptor: HybridVfxAssetDescriptor;
  video?: HTMLVideoElement;
  image?: HTMLImageElement;
  ready: boolean;
  failed: boolean;
}

const hybridAssetRegistry = new Map<HybridVfxAssetKey, LoadedHybridAsset>();
let hybridManifestLoaded = false;
let hybridManifestPromise: Promise<void> | null = null;
let hybridBufferCanvas: HTMLCanvasElement | null = null;
let hybridBufferCtx: CanvasRenderingContext2D | null = null;

function getHybridBuffer(width: number, height: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  if (!hybridBufferCanvas) {
    hybridBufferCanvas = document.createElement('canvas');
    hybridBufferCtx = hybridBufferCanvas.getContext('2d');
  }
  if (!hybridBufferCtx) return null;
  const w = Math.max(64, Math.min(2048, Math.round(width)));
  const h = Math.max(64, Math.min(2048, Math.round(height)));
  if (hybridBufferCanvas.width !== w || hybridBufferCanvas.height !== h) {
    hybridBufferCanvas.width = w;
    hybridBufferCanvas.height = h;
  }
  hybridBufferCtx.setTransform(1, 0, 0, 1, 0, 0);
  hybridBufferCtx.clearRect(0, 0, w, h);
  return { canvas: hybridBufferCanvas, ctx: hybridBufferCtx };
}

function hydrateHybridAsset(key: HybridVfxAssetKey, descriptor: HybridVfxAssetDescriptor): void {
  if (typeof document === 'undefined' || !descriptor.url) return;
  const existing = hybridAssetRegistry.get(key);
  if (existing && existing.descriptor.url === descriptor.url && !existing.failed) return;
  const entry: LoadedHybridAsset = { descriptor, ready: false, failed: false };
  hybridAssetRegistry.set(key, entry);
  if (descriptor.type === 'video') {
    const video = document.createElement('video');
    video.src = descriptor.url;
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = 'anonymous';
    video.preload = 'auto';
    video.addEventListener('canplay', () => {
      entry.ready = true;
      void video.play().catch(() => {});
    }, { once: true });
    video.addEventListener('error', () => {
      entry.failed = true;
      entry.ready = false;
    }, { once: true });
    entry.video = video;
  } else {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => { entry.ready = true; };
    image.onerror = () => { entry.failed = true; entry.ready = false; };
    image.src = descriptor.url;
    entry.image = image;
  }
}

export function registerHybridVfxAsset(key: HybridVfxAssetKey, descriptor: HybridVfxAssetDescriptor): void {
  hydrateHybridAsset(key, descriptor);
}

function ensureHybridManifestLoaded(): void {
  if (hybridManifestLoaded || hybridManifestPromise || typeof fetch === 'undefined' || typeof window === 'undefined') return;
  const manifestUrl = new URL('vfx/manifest.json', new URL(import.meta.env?.BASE_URL ?? './', window.location.href)).href;
  hybridManifestPromise = fetch(manifestUrl)
    .then((response) => (response.ok ? response.json() : null))
    .then((payload: { assets?: Partial<Record<HybridVfxAssetKey, HybridVfxAssetDescriptor>> } | null) => {
      hybridManifestLoaded = true;
      const assets = payload?.assets;
      if (!assets) return;
      (['fireLoop', 'smokeLoop', 'embersLoop'] as HybridVfxAssetKey[]).forEach((key) => {
        const desc = assets[key];
        if (!desc?.url) return;
        const resolvedUrl = new URL(desc.url, manifestUrl).href;
        hydrateHybridAsset(key, { ...desc, url: resolvedUrl });
      });
    })
    .catch(() => {
      hybridManifestLoaded = true;
    })
    .finally(() => {
      hybridManifestPromise = null;
    });
}

function hash2D(ix: number, iy: number, seed: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2D(ix, iy, seed);
  const b = hash2D(ix + 1, iy, seed);
  const c = hash2D(ix, iy + 1, seed);
  const d = hash2D(ix + 1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbmTurbulence(x: number, y: number, seed: number): number {
  let value = 0;
  let amplitude = 0.55;
  let frequency = 1;
  for (let octave = 0; octave < 3; octave += 1) {
    value += amplitude * Math.abs(valueNoise2D(x * frequency, y * frequency, seed + octave * 13.37) * 2 - 1);
    frequency *= 2.04;
    amplitude *= 0.48;
  }
  return value;
}

function drawHybridLoopSource(
  bufCtx: CanvasRenderingContext2D,
  assetKey: HybridVfxAssetKey,
  elapsed: number,
  drawWidth: number,
  drawHeight: number,
): boolean {
  const entry = hybridAssetRegistry.get(assetKey);
  if (!entry || !entry.ready || entry.failed) return false;
  if (entry.video && entry.video.readyState >= 2) {
    const duration = entry.video.duration;
    if (Number.isFinite(duration) && duration > 0.1) {
      const targetTime = elapsed % duration;
      if (Math.abs(entry.video.currentTime - targetTime) > 0.25) {
        try { entry.video.currentTime = targetTime; } catch { /* Keep current decoded frame. */ }
      }
    }
    bufCtx.drawImage(entry.video, -drawWidth * 0.5, -drawHeight * 0.82, drawWidth, drawHeight);
    return true;
  }
  if (entry.image && entry.image.naturalWidth > 0) {
    const cols = Math.max(1, entry.descriptor.cols ?? 1);
    const rows = Math.max(1, entry.descriptor.rows ?? 1);
    const totalFrames = cols * rows;
    const fps = entry.descriptor.fps ?? 24;
    const frameIndex = Math.floor(elapsed * fps) % totalFrames;
    const col = frameIndex % cols;
    const row = Math.floor(frameIndex / cols);
    const sw = entry.image.naturalWidth / cols;
    const sh = entry.image.naturalHeight / rows;
    bufCtx.drawImage(entry.image, col * sw, row * sh, sw, sh, -drawWidth * 0.5, -drawHeight * 0.82, drawWidth, drawHeight);
    return true;
  }
  return false;
}

function drawProceduralTurbulentFire(
  bufCtx: CanvasRenderingContext2D,
  elapsed: number,
  seed: number,
  intensity: number,
  vx: number,
  vy: number,
): void {
  const flicker = 0.84 + 0.16 * Math.sin(elapsed * 19 + seed) + 0.08 * Math.sin(elapsed * 37 + seed * 1.3);
  const trailBias = Math.max(-42, Math.min(42, -vx * 0.09));
  const liftBias = Math.max(-28, Math.min(28, -vy * 0.06));
  bufCtx.save();
  bufCtx.globalCompositeOperation = 'lighter';

  // Core turbulent flame tongues driven by multi-octave noise
  for (let tongue = 0; tongue < 18; tongue += 1) {
    const phase = (elapsed * (0.85 + rnd(seed + tongue * 11) * 0.55) + rnd(seed + tongue * 17)) % 1;
    const turb = fbmTurbulence(tongue * 0.7 + elapsed * 1.8, phase * 3.1 - elapsed * 2.6, seed);
    const sway = (turb - 0.5) * (36 + phase * 42) + Math.sin(elapsed * 4.5 + tongue * 1.7) * (8 + phase * 16) + trailBias * phase;
    const x = sway + (rnd(seed + tongue * 23) - 0.5) * 44 * (1 - phase * 0.35);
    const y = -phase * (175 + rnd(seed + tongue * 29) * 85) + liftBias * phase;
    const rx = (20 + rnd(seed + tongue * 31) * 28 + turb * 12) * (1 - phase * 0.42) * intensity;
    const ry = (34 + rnd(seed + tongue * 37) * 42 + turb * 18) * (1 - phase * 0.28) * intensity;
    const flame = bufCtx.createRadialGradient(x, y + ry * 0.18, 1, x, y, Math.max(rx, ry));
    if (phase < 0.32) {
      flame.addColorStop(0, `rgba(255,252,235,${0.72 * flicker})`);
      flame.addColorStop(0.28, `rgba(255,205,78,${0.56 * flicker})`);
      flame.addColorStop(0.65, `rgba(255,98,22,${0.32 * flicker})`);
      flame.addColorStop(1, 'rgba(90,12,2,0)');
    } else {
      flame.addColorStop(0, `rgba(255,196,72,${0.54 * flicker})`);
      flame.addColorStop(0.35, `rgba(240,86,20,${0.36 * flicker})`);
      flame.addColorStop(0.72, `rgba(140,26,10,${0.18 * flicker})`);
      flame.addColorStop(1, 'rgba(40,6,2,0)');
    }
    bufCtx.fillStyle = flame;
    traceFractalEllipse(bufCtx, x, y, rx, ry, seed + tongue * 43 + Math.floor(elapsed * 8) * 0.17, 0.28, 32, (sway * 0.008));
    bufCtx.fill();
  }

  // Hot white-yellow core plume anchored directly to the hand/object point
  const core = bufCtx.createRadialGradient(0, -18, 2, 0, -28, 62 * intensity);
  core.addColorStop(0, `rgba(255,255,255,${0.78 * flicker})`);
  core.addColorStop(0.3, `rgba(255,220,110,${0.52 * flicker})`);
  core.addColorStop(0.7, `rgba(255,105,28,${0.22 * flicker})`);
  core.addColorStop(1, 'rgba(255,80,10,0)');
  bufCtx.fillStyle = core;
  bufCtx.beginPath();
  bufCtx.ellipse(0, -24, 46 * intensity, 68 * intensity, 0, 0, Math.PI * 2);
  bufCtx.fill();

  // Ballistic glowing embers with turbulent curl
  for (let spark = 0; spark < 42; spark += 1) {
    const cycle = (elapsed * (0.9 + rnd(seed + spark * 13) * 0.45) + rnd(seed + spark * 47) * 1.6) % 1.6;
    const angle = -Math.PI / 2 + (rnd(seed + spark * 53) - 0.5) * 1.4;
    const speed = 78 + rnd(seed + spark * 59) * 190;
    const turb = fbmTurbulence(spark * 0.4, cycle * 2.4, seed + 5) - 0.5;
    const sx = Math.cos(angle) * speed * cycle + turb * 65 * cycle + trailBias * cycle * 0.85;
    const sy = Math.sin(angle) * speed * cycle + 0.5 * 145 * cycle * cycle + liftBias * cycle * 0.5;
    const alpha = Math.max(0, (1 - cycle / 1.6) * (0.7 + rnd(seed + spark * 61) * 0.3));
    const px = sx - (Math.cos(angle) * 6 + trailBias * 0.14);
    const py = sy - (Math.sin(angle) * 6 + 3);
    bufCtx.strokeStyle = spark % 4 === 0
      ? `rgba(255,255,230,${alpha})`
      : `rgba(255,${135 + Math.round(rnd(seed + spark * 67) * 95)},55,${alpha})`;
    bufCtx.lineWidth = 0.9 + rnd(seed + spark * 71) * 1.9;
    bufCtx.beginPath();
    bufCtx.moveTo(px, py);
    bufCtx.lineTo(sx, sy);
    bufCtx.stroke();
  }
  bufCtx.restore();
}

function drawProceduralTurbulentSmoke(
  bufCtx: CanvasRenderingContext2D,
  elapsed: number,
  seed: number,
  intensity: number,
  vx: number,
  vy: number,
  warmTint = false,
): void {
  const trailBias = Math.max(-68, Math.min(68, -vx * 0.16));
  const liftBias = Math.max(-36, Math.min(36, -vy * 0.08));
  bufCtx.save();
  bufCtx.globalCompositeOperation = 'screen';
  for (let layer = 0; layer < 22; layer += 1) {
    const phase = (elapsed * (0.16 + rnd(seed + layer * 7) * 0.14) + rnd(seed + layer * 13)) % 1;
    const turb = fbmTurbulence(layer * 0.63 + elapsed * 0.45, phase * 2.3 - elapsed * 0.7, seed + 19);
    const drift = (turb - 0.5) * (46 + phase * 68) + Math.sin(elapsed * 0.9 + layer * 2.1) * (18 + phase * 28) + trailBias * phase;
    const x = drift + (rnd(seed + layer * 19) - 0.5) * (38 + phase * 42);
    const y = -phase * (235 + rnd(seed + layer * 23) * 125) + liftBias * phase;
    const radius = (34 + rnd(seed + layer * 29) * 46 + phase * 34) * intensity;
    const opacity = (0.14 + rnd(seed + layer * 31) * 0.09) * Math.sin(Math.min(1, phase * 1.1) * Math.PI);
    const puff = bufCtx.createRadialGradient(x - radius * 0.16, y - radius * 0.22, 2, x, y, radius);
    if (warmTint && phase < 0.38) {
      puff.addColorStop(0, `rgba(255,190,120,${opacity * 0.85})`);
      puff.addColorStop(0.45, `rgba(175,135,112,${opacity * 0.65})`);
      puff.addColorStop(0.85, `rgba(82,78,86,${opacity * 0.28})`);
      puff.addColorStop(1, 'rgba(20,20,24,0)');
    } else {
      puff.addColorStop(0, `rgba(220,226,236,${opacity})`);
      puff.addColorStop(0.46, `rgba(138,148,162,${opacity * 0.72})`);
      puff.addColorStop(0.84, `rgba(68,76,88,${opacity * 0.34})`);
      puff.addColorStop(1, 'rgba(20,24,30,0)');
    }
    bufCtx.fillStyle = puff;
    traceFractalEllipse(bufCtx, x, y, radius * (0.9 + turb * 0.35), radius * (0.68 + turb * 0.28), seed + layer * 41, 0.22, 28, Math.sin(elapsed * 0.38 + layer) * 0.25);
    bufCtx.fill();
  }
  bufCtx.restore();
}

function drawHybridFireAndSmoke(
  ctx: CanvasRenderingContext2D,
  mark: VfxMark,
  elapsed: number,
  seed: number,
  intensity: number,
  assetKey: HybridVfxAssetKey,
  velocity: { x: number; y: number },
  kind: 'fire' | 'smoke' | 'embers',
): void {
  ensureHybridManifestLoaded();
  const bufferSize = kind === 'smoke' ? 520 : 420;
  const buf = getHybridBuffer(bufferSize, bufferSize);
  if (!buf) return;
  const cx = buf.canvas.width * 0.5;
  const cy = buf.canvas.height * 0.82;
  const speed = Math.hypot(velocity.x, velocity.y);
  const velocityTilt = Math.max(-0.62, Math.min(0.62, -velocity.x / 520));
  const stretch = 1 + Math.min(0.45, speed / 950);

  buf.ctx.save();
  buf.ctx.translate(cx, cy);
  buf.ctx.rotate(velocityTilt);
  buf.ctx.scale(1 / Math.sqrt(stretch), stretch);
  const usedMedia = drawHybridLoopSource(buf.ctx, assetKey, elapsed, bufferSize * 0.9, bufferSize * 0.9);
  if (!usedMedia) {
    if (kind === 'fire') {
      drawProceduralTurbulentSmoke(buf.ctx, elapsed, seed + 101, intensity * 0.72, velocity.x, velocity.y, true);
      drawProceduralTurbulentFire(buf.ctx, elapsed, seed, intensity, velocity.x, velocity.y);
    } else if (kind === 'smoke') {
      drawProceduralTurbulentSmoke(buf.ctx, elapsed, seed, intensity, velocity.x, velocity.y, false);
    } else {
      drawProceduralTurbulentFire(buf.ctx, elapsed, seed, intensity * 0.65, velocity.x, velocity.y);
    }
  }
  buf.ctx.restore();

  // Pass 1: screen composite over black-background loop / procedural turbulent fire & smoke
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = kind === 'smoke' ? 0.86 : 0.98;
  ctx.drawImage(buf.canvas, mark.x - cx, mark.y - cy);
  ctx.restore();

  // Pass 2: second bloom pass with blur(20px) + lighter for cinematic glow/halation
  ctx.save();
  ctx.filter = 'blur(20px)';
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = kind === 'smoke' ? 0.24 : 0.68;
  ctx.drawImage(buf.canvas, mark.x - cx, mark.y - cy);
  ctx.filter = 'none';
  ctx.restore();
}

function buildBoltPolyline(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  segs: number,
  jitter: number,
  seed: number,
): Array<[number, number]> {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const px = -dy / len;
  const py = dx / len;
  const points: Array<[number, number]> = [[x0, y0]];
  for (let i = 1; i < segs; i += 1) {
    const t = i / segs;
    const envelope = Math.sin(t * Math.PI);
    const off = (rnd(seed + i * 1.37) - 0.5) * 2 * jitter * (0.4 + 0.6 * envelope);
    points.push([x0 + dx * t + px * off, y0 + dy * t + py * off]);
  }
  points.push([x1, y1]);
  return points;
}

function tracePolyline(ctx: CanvasRenderingContext2D, points: Array<[number, number]>): void {
  if (points.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) {
    ctx.lineTo(points[i][0], points[i][1]);
  }
  ctx.stroke();
}

/**
 * 4-pass Exponential Glow for procedural electric arcs & plasma beams:
 *   Pass 1: Wide outer halo ('screen')
 *   Pass 2: Mid saturated electric glow ('screen')
 *   Pass 3: Tight bright plasma sheath ('lighter')
 *   Pass 4: Pure white core '#FFFFFF' ('lighter')
 */
function drawExponentialGlowBolt(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  segs: number,
  jitter: number,
  seed: number,
  baseWidth: number,
  outerColor: string,
  midColor: string,
  innerColor: string,
  alphaScale = 1,
): void {
  const points = buildBoltPolyline(x0, y0, x1, y1, segs, jitter, seed);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Pass 1: Wide outer exponential halo (screen)
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = 0.24 * alphaScale;
  ctx.strokeStyle = outerColor;
  ctx.shadowColor = outerColor;
  ctx.shadowBlur = 32;
  ctx.lineWidth = baseWidth * 7.2;
  tracePolyline(ctx, points);

  // Pass 2: Mid saturated glow (screen)
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = 0.52 * alphaScale;
  ctx.strokeStyle = midColor;
  ctx.shadowColor = midColor;
  ctx.shadowBlur = 18;
  ctx.lineWidth = baseWidth * 3.4;
  tracePolyline(ctx, points);

  // Pass 3: Tight intense plasma sheath (lighter)
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.85 * alphaScale;
  ctx.strokeStyle = innerColor;
  ctx.shadowColor = innerColor;
  ctx.shadowBlur = 9;
  ctx.lineWidth = baseWidth * 1.65;
  tracePolyline(ctx, points);

  // Pass 4: Pure white core #FFFFFF (lighter)
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.98 * alphaScale;
  ctx.strokeStyle = '#FFFFFF';
  ctx.shadowColor = '#FFFFFF';
  ctx.shadowBlur = 4;
  ctx.lineWidth = Math.max(1.1, baseWidth * 0.65);
  tracePolyline(ctx, points);

  ctx.restore();
}

/** Flickering interactive skin lighting using 'color-dodge' around active emitters. */
function drawFlickeringSkinLight(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rgb: string,
  baseIntensity: number,
  elapsed: number,
  seed: number,
): void {
  const flicker = 0.52 + 0.3 * Math.abs(Math.sin(elapsed * 47 + seed)) + 0.18 * Math.sin(elapsed * 93 + seed * 1.7);
  const intensity = Math.max(0, Math.min(0.85, baseIntensity * flicker));
  ctx.save();
  ctx.globalCompositeOperation = 'color-dodge';
  const glow = ctx.createRadialGradient(x, y, 2, x, y, radius);
  glow.addColorStop(0, `rgba(255,255,255,${intensity * 0.65})`);
  glow.addColorStop(0.26, `rgba(${rgb},${intensity * 0.58})`);
  glow.addColorStop(0.65, `rgba(${rgb},${intensity * 0.18})`);
  glow.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Physics-driven electric sparks with gravity, exponential drag, and velocity streaks. */
function drawPhysicsSparks(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  elapsed: number,
  seed: number,
  count: number,
  rgb: string,
  vx = 0,
  vy = 0,
): void {
  const drag = 2.6;
  const gravity = 460;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i += 1) {
    const lifeDuration = 0.35 + rnd(seed + i * 17) * 0.55;
    const t = (elapsed + rnd(seed + i * 29) * lifeDuration) % lifeDuration;
    const norm = t / lifeDuration;
    const angle = rnd(seed + i * 31) * Math.PI * 2;
    const speed = 95 + rnd(seed + i * 37) * 260;
    const ivx = Math.cos(angle) * speed - vx * 0.35;
    const ivy = Math.sin(angle) * speed - 65 - vy * 0.35;
    const expTerm = (1 - Math.exp(-drag * t)) / drag;
    const px = x + ivx * expTerm;
    const py = y + ivy * expTerm + 0.5 * gravity * t * t;
    const cvx = ivx * Math.exp(-drag * t);
    const cvy = ivy * Math.exp(-drag * t) + gravity * t;
    const tailScale = 0.022 + rnd(seed + i * 41) * 0.018;
    const alpha = Math.pow(1 - norm, 1.35) * (0.7 + rnd(seed + i * 43) * 0.3);
    ctx.strokeStyle = norm < 0.3 ? `rgba(255,255,255,${alpha})` : `rgba(${rgb},${alpha})`;
    ctx.lineWidth = (1 - norm * 0.65) * (1.2 + rnd(seed + i * 53) * 1.6);
    ctx.beginPath();
    ctx.moveTo(px - cvx * tailScale, py - cvy * tailScale);
    ctx.lineTo(px, py);
    ctx.stroke();
  }
  ctx.restore();
}

function drawAura(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  velocity: { x: number; y: number } = { x: 0, y: 0 },
): void {
  const seedBase = Math.floor(t * 24);
  const pulse = 1 + 0.14 * Math.sin(t * 4.8);
  const trailX = Math.max(-36, Math.min(36, -velocity.x * 0.07));
  const trailY = Math.max(-36, Math.min(36, -velocity.y * 0.07));
  ctx.save();

  // Interactive flickering skin illumination via color-dodge
  drawFlickeringSkinLight(ctx, x, y, 165 * pulse, '139,92,246', 0.42, t, seedBase * 0.37);

  // Outer energy bloom (screen)
  ctx.globalCompositeOperation = 'screen';
  const g = ctx.createRadialGradient(x + trailX * 0.3, y + trailY * 0.3, 4, x, y, 128 * pulse);
  g.addColorStop(0, 'rgba(255,255,255,0.42)');
  g.addColorStop(0.28, 'rgba(139,92,246,0.34)');
  g.addColorStop(0.68, 'rgba(34,211,238,0.16)');
  g.addColorStop(1, 'rgba(34,211,238,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, 128 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // 4-pass Exponential Glow orbiting lightning arcs
  for (let i = 0; i < 6; i += 1) {
    const a = t * (i % 2 ? 2.6 : -2.1) + i * (Math.PI / 3) + Math.sin(t * 7 + i) * 0.42;
    const len = 54 + Math.sin(t * 11 + i * 2) * 24;
    const x0 = x + Math.cos(a) * 18;
    const y0 = y + Math.sin(a) * 18;
    const x1 = x + Math.cos(a) * len + trailX * 0.55;
    const y1 = y + Math.sin(a) * len + trailY * 0.55;
    drawExponentialGlowBolt(
      ctx,
      x0,
      y0,
      x1,
      y1,
      7,
      12,
      seedBase * 17 + i * 31,
      1.6,
      i % 2 ? '#5b21b6' : '#0284c7',
      i % 2 ? '#a855f7' : '#22d3ee',
      i % 2 ? '#e9d5ff' : '#cffafe',
      0.88,
    );
  }

  // Rising plasma tongues
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * Math.PI * 2 + t * 0.9;
    const bx = x + Math.cos(a) * 58;
    const by = y + Math.sin(a) * 46;
    const fh = 22 + 16 * Math.abs(Math.sin(t * 6 + i * 1.3));
    const fg = ctx.createLinearGradient(bx, by, bx + trailX * 0.3, by - fh);
    fg.addColorStop(0, 'rgba(255,255,255,0.72)');
    fg.addColorStop(0.28, i % 2 ? 'rgba(168,85,247,0.82)' : 'rgba(34,211,238,0.82)');
    fg.addColorStop(1, 'rgba(124,58,237,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(bx - 6, by);
    ctx.quadraticCurveTo(bx + trailX * 0.25, by - fh * 1.65, bx + 6, by);
    ctx.closePath();
    ctx.fill();
  }

  drawPhysicsSparks(ctx, x, y, t, 4409, 26, '125,211,252', velocity.x, velocity.y);
  ctx.restore();
}

/** Captures a circular, transparent cutout centered on the clicked object. */
export function captureTelekinesisPatch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
): HTMLCanvasElement {
  const size = Math.max(2, Math.ceil(radius * 2));
  const sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const spriteCtx = sprite.getContext('2d');
  if (!spriteCtx) return sprite;

  spriteCtx.save();
  spriteCtx.beginPath();
  spriteCtx.arc(size / 2, size / 2, radius, 0, Math.PI * 2);
  spriteCtx.clip();
  spriteCtx.drawImage(ctx.canvas, x - radius, y - radius, radius * 2, radius * 2, 0, 0, size, size);
  spriteCtx.restore();
  return sprite;
}

/** Fills the source circle by copying pixels from the nearby area around it. */
function fillTelekinesisHole(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
): void {
  const reach = radius * 2;
  const left = Math.max(0, Math.floor(x - reach));
  const top = Math.max(0, Math.floor(y - reach));
  const right = Math.min(ctx.canvas.width, Math.ceil(x + reach));
  const bottom = Math.min(ctx.canvas.height, Math.ceil(y + reach));
  const width = right - left;
  const height = bottom - top;
  if (width <= 0 || height <= 0) return;

  try {
    const patch = ctx.getImageData(left, top, width, height);
    const sourcePixels = new Uint8ClampedArray(patch.data);
    const centerX = x - left;
    const centerY = y - top;

    for (let py = 0; py < height; py += 1) {
      for (let px = 0; px < width; px += 1) {
        const dx = px - centerX;
        const dy = py - centerY;
        const distance = Math.hypot(dx, dy);
        if (distance > radius) continue;

        const angle = distance > 0 ? Math.atan2(dy, dx) : 0;
        const sourceDistance = radius * 1.4 + (radius - distance) * 0.35;
        const sourceX = Math.max(0, Math.min(width - 1, Math.round(centerX + Math.cos(angle) * sourceDistance)));
        const sourceY = Math.max(0, Math.min(height - 1, Math.round(centerY + Math.sin(angle) * sourceDistance)));
        const destinationIndex = (py * width + px) * 4;
        const sourceIndex = (sourceY * width + sourceX) * 4;
        patch.data[destinationIndex] = sourcePixels[sourceIndex];
        patch.data[destinationIndex + 1] = sourcePixels[sourceIndex + 1];
        patch.data[destinationIndex + 2] = sourcePixels[sourceIndex + 2];
        patch.data[destinationIndex + 3] = sourcePixels[sourceIndex + 3];
      }
    }

    ctx.putImageData(patch, left, top);
  } catch {
    // Ignore unreadable canvases; the cutout can still animate over the source.
  }
}

function drawTelekinesisSprite(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement,
  x: number,
  y: number,
  radius: number,
  rotation: number,
  alpha: number,
  blur = 0,
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.filter = blur > 0 ? `blur(${blur}px)` : 'none';
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.drawImage(sprite, -radius, -radius, radius * 2, radius * 2);
  ctx.restore();
}

function drawTelekinesis(ctx: CanvasRenderingContext2D, mark: VfxMark, elapsed: number): void {
  const effect = mark.telekinesis;
  if (!effect) return;

  const { targetX, targetY, radius, sprite } = effect;
  const flightDuration = 1.05;
  fillTelekinesisHole(ctx, mark.x, mark.y, radius);

  if (elapsed < flightDuration) {
    const progress = Math.max(0, elapsed / flightDuration);
    const eased = 1 - Math.pow(1 - progress, 2.4);
    const x = mark.x + (targetX - mark.x) * eased;
    const y = mark.y + (targetY - mark.y) * eased;
    const rotation = eased * Math.PI * 2.2;

    for (let trail = 5; trail >= 1; trail -= 1) {
      const trailProgress = Math.max(0, progress - trail * 0.035);
      const trailEase = 1 - Math.pow(1 - trailProgress, 2.4);
      drawTelekinesisSprite(
        ctx,
        sprite,
        mark.x + (targetX - mark.x) * trailEase,
        mark.y + (targetY - mark.y) * trailEase,
        radius,
        trailEase * Math.PI * 2.2,
        0.22 - trail * 0.025,
        trail * 0.65,
      );
    }
    drawTelekinesisSprite(ctx, sprite, x, y, radius, rotation, 1);
  }

  const ringElapsed = elapsed - flightDuration;
  if (ringElapsed < 0 || ringElapsed > 1.25) return;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let ring = 0; ring < 3; ring += 1) {
    const phase = (ringElapsed + ring * 0.2) / 1.1;
    if (phase < 0 || phase > 1) continue;
    const ringRadius = radius * (0.5 + phase * 2.6);
    ctx.strokeStyle = ring % 2 === 0
      ? `rgba(70,210,255,${0.75 * (1 - phase)})`
      : `rgba(170,100,255,${0.65 * (1 - phase)})`;
    ctx.lineWidth = Math.max(1, 4 * (1 - phase));
    ctx.beginPath();
    ctx.ellipse(targetX, targetY, ringRadius, ringRadius * 0.72, phase * 0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCinematicBlood(ctx: CanvasRenderingContext2D, mark: VfxMark, elapsed: number, particleBudget = 40): number {
  const preset = getVfxPresetForMark(mark);
  const family = preset?.family ?? 'wallSplatter';
  const viscosity = preset?.viscosity ?? 1;
  const sprayAngle = (preset?.sprayAngle ?? -90) * Math.PI / 180;
  const gravity = 620 * (1.7 - Math.min(1.65, viscosity) * 0.38);
  const particleCount = Math.min(particleBudget, family === 'mistBurst' ? 40 : family === 'drippingBlood' ? 18 : 40);
  const spread = family === 'arterialSpray' ? 0.75 : family === 'slashWound' ? 2.8 : family === 'nosebleed' || family === 'drippingBlood' ? 0.38 : Math.PI * 2;
  const darkIchor = family === 'zombieIchor';
  const baseColor = darkIchor ? '64, 90, 12' : '104, 5, 22';
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';

  // A low-density red aerosol hangs around the impact before settling out of frame.
  if (elapsed < 1.12) {
    const mistFade = Math.max(0, 1 - elapsed / 1.12);
    const cloudRadius = 28 + elapsed * 76;
    const haze = ctx.createRadialGradient(mark.x, mark.y, 2, mark.x, mark.y, cloudRadius);
    haze.addColorStop(0, darkIchor ? `rgba(118,148,55,${0.09 * mistFade})` : `rgba(180,42,55,${0.11 * mistFade})`);
    haze.addColorStop(0.54, darkIchor ? `rgba(87,105,37,${0.045 * mistFade})` : `rgba(133,27,43,${0.05 * mistFade})`);
    haze.addColorStop(1, 'rgba(100,12,22,0)');
    ctx.fillStyle = haze;
    ctx.beginPath();
    ctx.arc(mark.x, mark.y, cloudRadius, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 72; i += 1) {
      const seed = getMarkSeed(mark, i * 41 + 2201);
      const direction = sprayAngle + (rnd(seed) - 0.5) * spread + (rnd(seed + 2) - 0.5) * 0.5;
      const speed = 18 + rnd(seed + 4) * 105;
      const mistTime = Math.min(elapsed, 0.9 + rnd(seed + 6) * 0.18);
      const x = mark.x + Math.cos(direction) * speed * mistTime;
      const y = mark.y + Math.sin(direction) * speed * mistTime + 0.5 * 48 * mistTime * mistTime;
      const radius = 0.35 + rnd(seed + 8) * 1.1;
      const alpha = mistFade * (0.14 + rnd(seed + 10) * 0.2);
      ctx.fillStyle = darkIchor
        ? `rgba(116,145,51,${alpha})`
        : `rgba(${143 + Math.round(rnd(seed + 12) * 70)},${13 + Math.round(rnd(seed + 14) * 15)},${25 + Math.round(rnd(seed + 16) * 18)},${alpha})`;
      ctx.beginPath();
      ctx.ellipse(x, y, radius * 1.2, radius * 0.82, direction, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = `rgba(${baseColor}, 0.88)`;
  traceFractalEllipse(ctx, mark.x, mark.y, 7 + viscosity * 2, 5 + viscosity, getMarkSeed(mark, 401), 0.32, 48, family === 'slashWound' ? -0.12 : 0.3);
  ctx.fill();

  if (family === 'exitWound' || family === 'wallSplatter') {
    const crater = ctx.createRadialGradient(mark.x, mark.y, 1, mark.x, mark.y, 28 * viscosity);
    crater.addColorStop(0, `rgba(${baseColor},0.82)`);
    crater.addColorStop(0.42, `rgba(${baseColor},0.38)`);
    crater.addColorStop(1, `rgba(${baseColor},0)`);
    ctx.fillStyle = crater;
    traceFractalEllipse(ctx, mark.x, mark.y, 28 * viscosity, 28 * viscosity, getMarkSeed(mark, 419), 0.17, 72);
    ctx.fill();
  }

  // Wet specular streaks catch light across the pooling stain and the torn center.
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.shadowColor = darkIchor ? 'rgba(207,239,133,0.7)' : 'rgba(255,170,178,0.82)';
  ctx.shadowBlur = 4 + viscosity * 2;
  ctx.strokeStyle = darkIchor ? 'rgba(220,246,166,0.54)' : 'rgba(255,203,207,0.72)';
  ctx.lineCap = 'round';
  for (let highlight = 0; highlight < 4; highlight += 1) {
    const seed = getMarkSeed(mark, highlight * 73 + 3101);
    const angle = rnd(seed) * Math.PI * 2;
    const offsetX = Math.cos(angle) * (2 + rnd(seed + 3) * 5);
    const offsetY = Math.sin(angle) * (1 + rnd(seed + 5) * 3);
    const length = 2 + rnd(seed + 7) * (4 + viscosity * 5);
    ctx.globalAlpha = Math.max(0.12, 0.72 - highlight * 0.12);
    ctx.lineWidth = 0.6 + rnd(seed + 11) * 1.05;
    ctx.beginPath();
    ctx.moveTo(mark.x + offsetX - length, mark.y + offsetY - 1.2);
    ctx.quadraticCurveTo(mark.x + offsetX, mark.y + offsetY - 2.4, mark.x + offsetX + length, mark.y + offsetY - 0.5);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.78;
  ctx.fillStyle = darkIchor ? 'rgba(235,255,183,0.74)' : 'rgba(255,226,227,0.84)';
  ctx.beginPath();
  ctx.ellipse(mark.x - 2.4, mark.y - 2.2, 2.2 + viscosity * 0.8, 0.75 + viscosity * 0.24, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const settled = elapsed >= 1.9;
  const stainCount = settled ? Math.min(8, particleBudget) : particleCount;
  for (let i = 0; i < stainCount; i += 1) {
    const particle = particlePool[i];
    const seed = getMarkSeed(mark, i * 17 + 101);
    const direction = sprayAngle + (i / stainCount - 0.5) * spread + (rnd(seed) - 0.5) * 0.28;
    const speed = (family === 'mistBurst' ? 42 : 70) + rnd(seed + 3) * (family === 'arterialSpray' ? 330 : 245) / Math.max(0.7, viscosity);
    particle.rotation = direction + Math.PI / 2;
    particle.vx = Math.cos(direction) * speed;
    particle.vy = Math.sin(direction) * speed - (family === 'nosebleed' || family === 'drippingBlood' ? 15 : 28);
    const flightTime = (family === 'mistBurst' ? 0.18 : 0.3) + rnd(seed + 7) * 0.95 * viscosity;
    const particleTime = Math.min(elapsed, flightTime);
    particle.x = mark.x + particle.vx * particleTime;
    particle.y = mark.y + particle.vy * particleTime + 0.5 * gravity * particleTime * particleTime;
    particle.radius = (family === 'mistBurst' ? 0.7 : 1.2) + rnd(seed + 11) * 3.8 * viscosity;
    const shade = 58 + Math.round(rnd(seed + 13) * 48);

    ctx.fillStyle = darkIchor ? `rgba(${shade}, ${76 + Math.round(rnd(seed + 19) * 50)}, 8, 0.9)` : `rgba(${shade}, 3, 18, 0.92)`;
    if (!settled && elapsed < flightTime) {
      const previousTime = Math.max(0, particleTime - 0.055);
      const previousX = mark.x + particle.vx * previousTime;
      const previousY = mark.y + particle.vy * previousTime + 0.5 * gravity * previousTime * previousTime;
      ctx.strokeStyle = darkIchor ? 'rgba(73,92,17,0.72)' : 'rgba(105, 4, 21, 0.74)';
      ctx.lineWidth = particle.radius * 0.8;
      ctx.beginPath();
      ctx.moveTo(previousX, previousY);
      ctx.lineTo(particle.x, particle.y);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.ellipse(particle.x, particle.y, particle.radius * 1.35, particle.radius * 0.72, particle.rotation, 0, Math.PI * 2);
    ctx.fill();
    if (rnd(seed + 23) > 0.48) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = darkIchor ? 'rgba(220,250,155,0.62)' : 'rgba(255,200,205,0.74)';
      ctx.beginPath();
      ctx.ellipse(particle.x - particle.radius * 0.28, particle.y - particle.radius * 0.24, Math.max(0.35, particle.radius * 0.42), Math.max(0.22, particle.radius * 0.19), particle.rotation, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (elapsed >= flightTime) {
      ctx.fillStyle = 'rgba(138, 10, 30, 0.48)';
      ctx.beginPath();
      ctx.ellipse(particle.x - particle.radius * 0.25, particle.y - particle.radius * 0.18, particle.radius * 0.55, particle.radius * 0.24, particle.rotation, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
  return particleCount;
}

function drawAtmosphereAction(
  ctx: CanvasRenderingContext2D,
  mark: VfxMark,
  elapsed: number,
  width: number,
  height: number,
  velocity: { x: number; y: number } = { x: 0, y: 0 },
): void {
  const seed = getMarkSeed(mark, 1907);
  const intensity = getVfxPresetForMark(mark)?.intensity ?? 1;
  const progress = Math.max(0, Math.min(1, elapsed / 2.8));
  const fade = 1 - progress;
  ctx.save();
  switch (mark.vfx) {
    case 'shatteredGlass': {
      const slowMotion = getVfxPresetForMark(mark)?.family === 'slowmo-shards';
      const shardTimeScale = slowMotion ? 0.34 : 1;
      ctx.globalCompositeOperation = 'screen';
      ctx.strokeStyle = `rgba(210,248,255,${0.78 * fade})`;
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 14; i += 1) {
        const angle = i * Math.PI * 2 / 14 + (rnd(seed + i) - 0.5) * 0.15;
        const length = 42 + rnd(seed + i * 7) * 95;
        boltPath(ctx, mark.x, mark.y, mark.x + Math.cos(angle) * length, mark.y + Math.sin(angle) * length, 5, 12, seed + i * 23);
        if (i % 2 === 0) {
          const branch = length * (0.35 + rnd(seed + i * 13) * 0.35);
          const branchAngle = angle + (rnd(seed + i * 31) > 0.5 ? 1 : -1) * (0.45 + rnd(seed + i * 47) * 0.55);
          boltPath(ctx, mark.x + Math.cos(angle) * branch, mark.y + Math.sin(angle) * branch, mark.x + Math.cos(angle) * branch + Math.cos(branchAngle) * 30, mark.y + Math.sin(angle) * branch + Math.sin(branchAngle) * 30, 3, 6, seed + i * 67);
        }
      }
      for (let i = 0; i < 26; i += 1) {
        const shardAngle = rnd(seed + i * 11) * Math.PI * 2;
        const speed = (slowMotion ? 108 : 65) + rnd(seed + i * 19) * (slowMotion ? 140 : 210);
        const t = Math.min(elapsed * shardTimeScale, (slowMotion ? 2.1 : 1.25) + rnd(seed + i * 29) * (slowMotion ? 1.1 : 0.6));
        const x = mark.x + Math.cos(shardAngle) * speed * t;
        const y = mark.y + Math.sin(shardAngle) * speed * t + 0.5 * 550 * t * t;
        if (x < -12 || x > width + 12 || y < -12 || y > height + 12) continue;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(shardAngle + elapsed * (rnd(seed + i) - 0.5) * 4);
        ctx.fillStyle = `rgba(198,245,255,${fade * 0.7})`;
        ctx.beginPath();
        ctx.moveTo(-2, -5 - rnd(seed + i * 3) * 6);
        ctx.lineTo(2, -1);
        ctx.lineTo(-1, 6 + rnd(seed + i * 5) * 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'fireSparks': {
      drawHybridFireAndSmoke(ctx, mark, elapsed, seed, intensity, 'fireLoop', velocity, 'fire');
      drawFlickeringSkinLight(ctx, mark.x, mark.y - 24, 195 * intensity, '255,140,42', 0.36, elapsed, seed);
      break;
    }
    case 'volumetricSmoke': {
      drawHybridFireAndSmoke(ctx, mark, elapsed, seed, intensity, 'smokeLoop', velocity, 'smoke');
      break;
    }
    case 'wallCracks': {
      const crackProgress = Math.min(1, elapsed / 0.22);
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.strokeStyle = `rgba(24,22,21,${0.84 * crackProgress})`;
      ctx.lineWidth = 2.4;
      for (let crack = 0; crack < 13; crack += 1) {
        const angle = crack / 13 * Math.PI * 2 + (rnd(seed + crack * 7) - 0.5) * 0.24;
        const length = 42 + rnd(seed + crack * 11) * 122;
        boltPath(ctx, mark.x, mark.y, mark.x + Math.cos(angle) * length, mark.y + Math.sin(angle) * length, 4, 9, seed + crack * 31);
        if (crack % 2 === 0) {
          const branchDistance = length * (0.35 + rnd(seed + crack * 17) * 0.34);
          const branchAngle = angle + (rnd(seed + crack * 23) > 0.5 ? 1 : -1) * (0.55 + rnd(seed + crack * 29) * 0.72);
          const branchX = mark.x + Math.cos(angle) * branchDistance;
          const branchY = mark.y + Math.sin(angle) * branchDistance;
          boltPath(ctx, branchX, branchY, branchX + Math.cos(branchAngle) * length * 0.46, branchY + Math.sin(branchAngle) * length * 0.46, 3, 7, seed + crack * 47);
        }
      }
      ctx.strokeStyle = `rgba(202,190,175,${0.36 * crackProgress})`;
      ctx.lineWidth = 0.9;
      boltPath(ctx, mark.x - 1, mark.y - 1, mark.x + 4, mark.y + 3, 3, 7, seed + 891);
      ctx.restore();
      for (let chip = 0; chip < 20; chip += 1) {
        const life = Math.min(elapsed, 0.35 + rnd(seed + chip * 53) * 0.35);
        const angle = rnd(seed + chip * 59) * Math.PI * 2;
        const speed = 28 + rnd(seed + chip * 61) * 130;
        const x = mark.x + Math.cos(angle) * speed * life;
        const y = mark.y + Math.sin(angle) * speed * life + life * life * 320;
        const alpha = Math.max(0, 1 - life / 0.78);
        ctx.fillStyle = `rgba(148,139,126,${alpha})`;
        ctx.fillRect(x, y, 2 + rnd(seed + chip * 67) * 4, 2 + rnd(seed + chip * 71) * 3);
      }
      break;
    }
    case 'bodyElectricity': {
      const pulse = 0.65 + 0.35 * Math.sin(elapsed * 18 + seed);
      const trailX = Math.max(-44, Math.min(44, -velocity.x * 0.08));
      const trailY = Math.max(-44, Math.min(44, -velocity.y * 0.08));
      drawFlickeringSkinLight(ctx, mark.x, mark.y, 155 * intensity, '86,216,255', 0.46, elapsed, seed);
      for (let arc = 0; arc < 9; arc += 1) {
        const angle = elapsed * (arc % 2 === 0 ? 0.42 : -0.34) + arc * Math.PI * 2 / 9;
        const reachX = Math.cos(angle) * (48 + rnd(seed + arc * 11) * 44) + trailX * 0.65;
        const reachY = Math.sin(angle) * (72 + rnd(seed + arc * 17) * 62) + trailY * 0.65;
        const arcSeed = seed + arc * 43 + Math.floor(elapsed * 22);
        drawExponentialGlowBolt(
          ctx,
          mark.x + Math.cos(angle) * 10,
          mark.y + Math.sin(angle) * 12,
          mark.x + reachX,
          mark.y + reachY,
          6,
          11,
          arcSeed,
          1.4 + pulse * 0.6,
          '#0369a1',
          '#22d3ee',
          '#a5f3fc',
          0.9 * pulse,
        );
      }
      drawPhysicsSparks(ctx, mark.x, mark.y, elapsed, seed + 881, 24, '103,232,249', velocity.x, velocity.y);
      break;
    }
    case 'ashDisintegration': {
      const dissolve = Math.min(1, elapsed / 5);
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      const bodyGlow = ctx.createRadialGradient(mark.x, mark.y, 8, mark.x, mark.y, 92 * intensity);
      bodyGlow.addColorStop(0, `rgba(88,84,82,${0.28 * (1 - dissolve * 0.62)})`);
      bodyGlow.addColorStop(0.68, `rgba(57,55,54,${0.14 * (1 - dissolve * 0.62)})`);
      bodyGlow.addColorStop(1, 'rgba(36,34,33,0)');
      ctx.fillStyle = bodyGlow;
      ctx.beginPath();
      ctx.ellipse(mark.x, mark.y, 58, 105, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'screen';
      for (let ash = 0; ash < 56; ash += 1) {
        const life = (elapsed * (0.22 + rnd(seed + ash * 11) * 0.3) + rnd(seed + ash * 17)) % 1;
        const rise = life * (130 + rnd(seed + ash * 23) * 120);
        const dissolveOffset = dissolve * (20 + rnd(seed + ash * 29) * 48);
        const x = mark.x + (rnd(seed + ash * 31) - 0.5) * (44 + dissolveOffset) + Math.sin(elapsed + ash) * 4;
        const y = mark.y + (rnd(seed + ash * 37) - 0.5) * 120 - rise;
        const radius = 0.8 + rnd(seed + ash * 41) * 2.3;
        const alpha = (0.75 - life * 0.55) * Math.max(0.12, dissolve);
        ctx.fillStyle = ash % 7 === 0 ? `rgba(255,138,48,${alpha})` : `rgba(157,153,147,${alpha * 0.72})`;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      break;
    }
    case 'flyingDebris':
      for (let i = 0; i < 36; i += 1) {
        const angle = rnd(seed + i * 11) * Math.PI * 2;
        const speed = 55 + rnd(seed + i * 17) * 260;
        const t = Math.min(elapsed, 1.3 + rnd(seed + i * 23) * 0.7);
        const x = mark.x + Math.cos(angle) * speed * t;
        const y = mark.y + Math.sin(angle) * speed * t + 0.5 * 720 * t * t;
        if (x < -18 || x > width + 18 || y < -18 || y > height + 18) continue;
        const radius = 1.5 + rnd(seed + i * 31) * 6;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle + t * (rnd(seed + i * 5) - 0.5) * 6);
        ctx.fillStyle = i % 5 === 0 ? `rgba(255,166,64,${fade})` : `rgba(105,102,97,${fade * 0.9})`;
        ctx.fillRect(-radius * 0.7, -radius * 0.35, radius * 1.4, radius * 0.7);
        ctx.restore();
      }
      break;
    case 'dustPlume':
      for (let i = 0; i < 22; i += 1) {
        const phase = Math.min(1, elapsed / (1.4 + rnd(seed + i * 13) * 1.2));
        const x = mark.x + (rnd(seed + i * 17) - 0.5) * (32 + phase * 150);
        const y = mark.y - phase * (70 + rnd(seed + i * 23) * 240) + (rnd(seed + i * 31) - 0.5) * 28;
        const radius = (18 + rnd(seed + i * 37) * 54 + phase * 32) * intensity;
        const puff = ctx.createRadialGradient(x, y, 0, x, y, radius);
        puff.addColorStop(0, `rgba(99,92,86,${0.2 * fade})`);
        puff.addColorStop(0.7, `rgba(130,122,113,${0.11 * fade})`);
        puff.addColorStop(1, 'rgba(120,110,100,0)');
        ctx.fillStyle = puff;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'cinematicRain': {
      const radiusX = Math.min(width, height) * 0.28;
      const radiusY = Math.min(width, height) * 0.34;
      ctx.strokeStyle = `rgba(190,220,255,${0.42 * intensity})`;
      ctx.lineWidth = 1 + intensity * 0.7;
      const wind = (rnd(seed) - 0.5) * 56;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(mark.x, mark.y, radiusX, radiusY, 0, 0, Math.PI * 2);
      ctx.clip();
      for (let i = 0; i < 96; i += 1) {
        const cycle = ((elapsed * (340 + rnd(seed + i * 7) * 240) + rnd(seed + i * 13) * radiusY * 2) % (radiusY * 2)) - radiusY;
        const x = mark.x + (rnd(seed + i * 19) * 2 - 1) * radiusX + wind * cycle / Math.max(1, radiusY);
        const y = mark.y + cycle;
        const length = 8 + rnd(seed + i * 23) * 20;
        ctx.globalAlpha = (0.45 + rnd(seed + i * 29) * 0.45) * (0.65 + 0.35 * fade);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + wind * 0.04, y + length);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }
    case 'embers':
      drawHybridFireAndSmoke(ctx, mark, elapsed, seed, intensity * Math.max(0.35, fade), 'embersLoop', velocity, 'embers');
      break;
    case 'laserBeam': {
      const angle = rnd(seed) * Math.PI * 2;
      const length = Math.max(width, height) * 1.25;
      const x1 = mark.x - Math.cos(angle) * length;
      const y1 = mark.y - Math.sin(angle) * length;
      const x2 = mark.x + Math.cos(angle) * length;
      const y2 = mark.y + Math.sin(angle) * length;
      drawFlickeringSkinLight(ctx, mark.x, mark.y, 180 * intensity, '86,216,255', 0.45 * fade, elapsed, seed);
      drawExponentialGlowBolt(ctx, x1, y1, x2, y2, 16, 1.5, seed + Math.floor(elapsed * 20), 2.8 * intensity, '#4c1d95', '#22d3ee', '#cffafe', fade);
      drawPhysicsSparks(ctx, mark.x, mark.y, elapsed, seed + 307, 18, '103,232,249', velocity.x, velocity.y);
      break;
    }
    case 'forcePush':
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < 4; i += 1) {
        const ringProgress = (progress + i * 0.12) % 1;
        const radius = 22 + ringProgress * (190 + i * 12) * intensity;
        ctx.strokeStyle = `rgba(196,181,253,${(1 - ringProgress) * 0.66})`;
        ctx.lineWidth = 2 + (1 - ringProgress) * 7;
        ctx.beginPath();
        ctx.ellipse(mark.x, mark.y, radius, radius * (0.8 + rnd(seed + i) * 0.18), rnd(seed + i * 7), 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let i = 0; i < 28; i += 1) {
        const angle = rnd(seed + i * 13) * Math.PI * 2;
        const distance = 24 + progress * (150 + rnd(seed + i * 17) * 130);
        const x = mark.x + Math.cos(angle) * distance;
        const y = mark.y + Math.sin(angle) * distance;
        ctx.fillStyle = `rgba(196,181,253,${fade * 0.7})`;
        ctx.beginPath();
        ctx.arc(x, y, 1 + rnd(seed + i * 19) * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'muzzleSmoke':
      for (let i = 0; i < 16; i += 1) {
        const phase = Math.max(0, elapsed - i * 0.09);
        const x = mark.x + phase * (26 + rnd(seed + i * 11) * 32);
        const y = mark.y - phase * (10 + rnd(seed + i * 17) * 20) + Math.sin(phase * 3 + i) * 5;
        const radius = 8 + phase * (20 + rnd(seed + i * 23) * 19);
        const cloud = ctx.createRadialGradient(x, y, 0, x, y, radius);
        cloud.addColorStop(0, `rgba(111,112,113,${0.19 * fade})`);
        cloud.addColorStop(0.62, `rgba(166,164,160,${0.1 * fade})`);
        cloud.addColorStop(1, 'rgba(120,120,120,0)');
        ctx.fillStyle = cloud;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
  }
  ctx.restore();
}

function drawWeldedBodyBurst(ctx: CanvasRenderingContext2D, mark: VfxMark, elapsed: number, particleBudget: number): number {
  if (elapsed < 0 || elapsed >= 0.15 || particleBudget <= 0) return 0;
  // Compute TRUE transformed screen position BEFORE resetting the transform so the burst stays welded to the moving body!
  const screenOrigin = new DOMPoint(mark.x, mark.y).matrixTransform(ctx.getTransform());
  const burstX = screenOrigin.x;
  const burstY = screenOrigin.y;
  const age = Math.max(0, Math.min(1, elapsed / 0.15));
  const fade = 1 - age;
  const realBurst = getRealVfxPlate('bloodBurst');
  if (realBurst) {
    const baseScale = Math.max(0.5, mark.scale ?? 1);
    const size = (48 + Math.pow(age, 0.55) * 145) * baseScale;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.translate(burstX, burstY);
    ctx.rotate(rnd(mark.id * 43 + 7) * Math.PI * 2);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = Math.max(0, Math.min(1, (1 - age * age) * 0.96));
    ctx.drawImage(realBurst, -size / 2, -size / 2, size, size);
    ctx.restore();
    return 1;
  }
  const mistCount = Math.min(12, particleBudget);
  const dropletCount = Math.min(18, particleBudget - mistCount);
  const gravity = 760;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // Subtle dark aerosol mist (no bright neon additive glow)
  ctx.globalCompositeOperation = 'source-over';
  for (let index = 0; index < mistCount; index += 1) {
    const seed = mark.id * 191 + index * 29;
    const angle = index / Math.max(1, mistCount) * Math.PI * 2 + (rnd(seed) - 0.5) * 0.45;
    const distance = (95 + rnd(seed + 3) * 320) * elapsed;
    const x = burstX + Math.cos(angle) * distance;
    const y = burstY + Math.sin(angle) * distance - 12 * elapsed;
    const puffR = (4 + rnd(seed + 7) * 9) * (0.4 + age * 0.9);
    const mistGrad = ctx.createRadialGradient(x, y, 0.2, x, y, puffR);
    mistGrad.addColorStop(0, `rgba(62, 5, 10, ${fade * 0.34})`);
    mistGrad.addColorStop(1, 'rgba(30, 3, 6, 0)');
    ctx.fillStyle = mistGrad;
    ctx.beginPath();
    ctx.arc(x, y, puffR, 0, Math.PI * 2);
    ctx.fill();
  }
  // Sharp dark ballistic droplets
  for (let index = 0; index < dropletCount; index += 1) {
    const seed = mark.id * 313 + index * 37;
    const angle = index / Math.max(1, dropletCount) * Math.PI * 2 + (rnd(seed) - 0.5) * 0.38;
    const speed = 180 + rnd(seed + 2) * 520;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed - 28;
    const x = burstX + vx * elapsed;
    const y = burstY + vy * elapsed + 0.5 * gravity * elapsed * elapsed;
    const radius = 0.7 + rnd(seed + 9) * 2.1;
    const priorTime = Math.max(0, elapsed - 0.028);
    ctx.strokeStyle = `rgba(56, 2, 10, ${fade * 0.78})`;
    ctx.lineWidth = Math.max(0.6, radius * 0.65);
    ctx.beginPath();
    ctx.moveTo(burstX + vx * priorTime, burstY + vy * priorTime + 0.5 * gravity * priorTime * priorTime);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.fillStyle = `rgba(${34 + Math.round(rnd(seed + 13) * 38)}, 2, 7, ${fade * 0.94})`;
    ctx.beginPath();
    ctx.ellipse(x, y, radius * 1.35, radius * 0.75, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  return mistCount + dropletCount;
}

function drawWeldedBodyBlood(ctx: CanvasRenderingContext2D, mark: VfxMark, elapsed: number, particleBudget = 40): number {
  if (elapsed < 0.15) return drawWeldedBodyBurst(ctx, mark, elapsed, particleBudget);
  const realBlood = getRealVfxPlate('bloodSplatter');
  if (realBlood) {
    const seed = getMarkSeed(mark, 401);
    const size = 96 + rnd(seed + 1) * 28;
    ctx.save();
    ctx.translate(mark.x, mark.y + size * 0.04);
    ctx.rotate((rnd(seed + 3) - 0.5) * 0.45);
    if (rnd(seed + 5) > 0.5) ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(realBlood, -size / 2, -size / 2, size, size);
    ctx.restore();
    return 0;
  }
  const seed = getMarkSeed(mark, 401);
  const stainWidth = 28 + rnd(seed + 1) * 10;
  const stainHeight = 20 + rnd(seed + 2) * 9;
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';

  // Soft outer capillary wicking halo (irregular, feathered into fabric)
  const wick = ctx.createRadialGradient(mark.x, mark.y + 4, 2, mark.x, mark.y + 4, stainWidth * 1.48);
  wick.addColorStop(0, 'rgba(38, 2, 6, 0.94)');
  wick.addColorStop(0.45, 'rgba(62, 3, 10, 0.78)');
  wick.addColorStop(0.76, 'rgba(46, 2, 8, 0.34)');
  wick.addColorStop(1, 'rgba(28, 1, 4, 0)');
  ctx.fillStyle = wick;
  traceFractalEllipse(ctx, mark.x, mark.y + 3, stainWidth * 1.42, stainHeight * 1.48, seed + 13, 0.34, 68, 0.08);
  ctx.fill();

  // Primary soaked stain mass with organic jagged edge
  const bodyGrad = ctx.createRadialGradient(mark.x - 1, mark.y - 1, 1, mark.x, mark.y + 1, stainWidth * 0.96);
  bodyGrad.addColorStop(0, 'rgba(18, 1, 3, 0.98)');
  bodyGrad.addColorStop(0.48, 'rgba(58, 2, 9, 0.92)');
  bodyGrad.addColorStop(0.84, 'rgba(74, 4, 12, 0.72)');
  bodyGrad.addColorStop(1, 'rgba(36, 2, 6, 0)');
  ctx.fillStyle = bodyGrad;
  traceFractalEllipse(ctx, mark.x, mark.y, stainWidth * 0.92, stainHeight * 0.88, seed + 31, 0.42, 72);
  ctx.fill();

  // Natural gravity-led fabric wicking runs (mostly downward!)
  ctx.lineCap = 'round';
  for (let index = 0; index < 7; index += 1) {
    const angle = Math.PI * 0.25 + (index / 6) * Math.PI * 0.5 + (rnd(seed + index * 13) - 0.5) * 0.22;
    const length = 7 + rnd(seed + index * 19) * 20;
    const startX = mark.x + Math.cos(angle) * stainWidth * 0.46;
    const startY = mark.y + Math.sin(angle) * stainHeight * 0.42;
    const endX = startX + Math.cos(angle) * length * 0.55 + (rnd(seed + index * 29) - 0.5) * 5;
    const endY = startY + Math.abs(Math.sin(angle)) * length;
    ctx.strokeStyle = `rgba(38, 2, 7, ${0.65 + rnd(seed + index * 7) * 0.25})`;
    ctx.lineWidth = 1.0 + rnd(seed + index * 23) * 2.4;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(
      (startX + endX) * 0.5 + (rnd(seed + index * 37) - 0.5) * 3,
      (startY + endY) * 0.5,
      endX,
      endY,
    );
    ctx.stroke();
  }

  // Fine satellite spatter specks around stain perimeter
  for (let index = 0; index < 14; index += 1) {
    const angle = rnd(seed + index * 31) * Math.PI * 2;
    const distance = stainWidth * (0.68 + rnd(seed + index * 37) * 0.72);
    const radius = 0.6 + rnd(seed + index * 41) * 2.2;
    ctx.fillStyle = `rgba(${28 + Math.round(rnd(seed + index * 43) * 34)}, 2, 7, ${0.48 + rnd(seed + index * 47) * 0.36})`;
    ctx.beginPath();
    ctx.ellipse(
      mark.x + Math.cos(angle) * distance,
      mark.y + Math.sin(angle) * distance * 0.82,
      radius * 1.15,
      radius * 0.72,
      angle,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }

  // Deep dark coagulated center cavity (NO pink sticker oval!)
  ctx.fillStyle = 'rgba(10, 1, 2, 0.96)';
  traceFractalEllipse(ctx, mark.x, mark.y, 5.2, 3.8, seed + 47, 0.42, 40, -0.14);
  ctx.fill();
  ctx.restore();
  return 0;
}

function drawSquibHit(ctx: CanvasRenderingContext2D, mark: VfxMark, elapsed: number, particleBudget = 24): number {
  if (elapsed < 0.15) return drawWeldedBodyBurst(ctx, mark, elapsed, particleBudget);
  const realWound = getRealVfxPlate('gunshotWound');
  if (realWound) {
    const seed = getMarkSeed(mark, 709);
    const size = 66 + rnd(seed + 1) * 18;
    const realSplatter = getRealVfxPlate('bloodSplatter');
    ctx.save();
    ctx.translate(mark.x, mark.y);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (realSplatter) {
      const spSize = size * 1.48;
      ctx.save();
      ctx.globalAlpha = 0.62;
      ctx.rotate((rnd(seed + 9) - 0.5) * 0.65);
      ctx.drawImage(realSplatter, -spSize / 2, -spSize * 0.42, spSize, spSize);
      ctx.restore();
    }
    ctx.rotate(rnd(seed + 3) * Math.PI * 2);
    ctx.drawImage(realWound, -size / 2, -size / 2, size, size);
    ctx.restore();
    return 0;
  }
  const seed = getMarkSeed(mark, 709);
  const stainX = 24 + rnd(seed + 1) * 8;
  const stainY = 18 + rnd(seed + 2) * 7;
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';

  // Charred gunpowder/soot contact ring around fabric tear
  const soot = ctx.createRadialGradient(mark.x, mark.y, 1, mark.x, mark.y, stainX * 1.55);
  soot.addColorStop(0, 'rgba(6, 3, 4, 0.88)');
  soot.addColorStop(0.42, 'rgba(28, 3, 7, 0.72)');
  soot.addColorStop(0.75, 'rgba(42, 2, 7, 0.28)');
  soot.addColorStop(1, 'rgba(20, 1, 3, 0)');
  ctx.fillStyle = soot;
  traceFractalEllipse(ctx, mark.x, mark.y + 2, stainX * 1.52, stainY * 1.48, seed + 3, 0.36, 64, 0.12);
  ctx.fill();

  // Deep arterial soak core (dark realistic blood, not bright candy red)
  const core = ctx.createRadialGradient(mark.x, mark.y, 1, mark.x, mark.y + 1, stainX);
  core.addColorStop(0, 'rgba(12, 1, 2, 0.99)');
  core.addColorStop(0.32, 'rgba(46, 2, 8, 0.95)');
  core.addColorStop(0.68, 'rgba(72, 3, 11, 0.82)');
  core.addColorStop(1, 'rgba(38, 1, 5, 0)');
  ctx.fillStyle = core;
  traceFractalEllipse(ctx, mark.x, mark.y, stainX, stainY, seed + 19, 0.44, 68);
  ctx.fill();

  // Short downward fabric drips
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i += 1) {
    const dx = (i - 2) * 5.2 + (rnd(seed + i * 11) - 0.5) * 3;
    const len = 8 + rnd(seed + i * 17) * 18;
    ctx.strokeStyle = `rgba(34, 2, 6, ${0.72 + rnd(seed + i * 23) * 0.22})`;
    ctx.lineWidth = 0.9 + rnd(seed + i * 29) * 1.8;
    ctx.beginPath();
    ctx.moveTo(mark.x + dx, mark.y + stainY * 0.24);
    ctx.lineTo(mark.x + dx + (rnd(seed + i * 31) - 0.5) * 2.5, mark.y + stainY * 0.24 + len);
    ctx.stroke();
  }

  // Ragged torn cloth entry cavity with subtle frayed dark threads (NO cartoon pink oval)
  ctx.fillStyle = 'rgba(4, 2, 3, 0.99)';
  traceFractalEllipse(ctx, mark.x, mark.y, 6.2, 4.4, seed + 7, 0.52, 42);
  ctx.fill();
  ctx.strokeStyle = 'rgba(84, 52, 48, 0.45)';
  ctx.lineWidth = 0.85;
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2 + rnd(seed + i * 41) * 0.45;
    const r0 = 3.8;
    const r1 = 6.8 + rnd(seed + i * 43) * 3.8;
    ctx.beginPath();
    ctx.moveTo(mark.x + Math.cos(a) * r0, mark.y + Math.sin(a) * r0 * 0.72);
    ctx.lineTo(mark.x + Math.cos(a) * r1, mark.y + Math.sin(a) * r1 * 0.72);
    ctx.stroke();
  }
  ctx.restore();
  return 0;
}

function drawArterialPumpJets(ctx: CanvasRenderingContext2D, mark: VfxMark, elapsed: number, duration: number): void {
  if (elapsed < 0 || elapsed > duration) return;
  const preset = getVfxPresetForMark(mark);
  const family = preset?.family ?? 'arterial-pulse-streams';
  const floorY = Math.min(ctx.canvas.height - 2, mark.floorY ?? ctx.canvas.height * 0.84);
  const emitters = family === 'double-chest' ? [mark.x - 14, mark.x + 14] : [mark.x];
  const gravity = 590;
  const pulsePeriod = family === 'arterial-pulse-streams' || family === 'double-chest' ? 0.68
    : family === 'neck-shoulder-spray' ? 0.16
      : family === 'abdomen-soak' ? 0.34
        : family === 'head-trickle' ? 0.38 : 0.46;
  const dropsPerPulse = family === 'arterial-pulse-streams' ? 10
    : family === 'double-chest' ? 7
      : family === 'neck-shoulder-spray' ? 2
        : family === 'abdomen-soak' ? 3
          : family === 'head-trickle' ? 1 : 2;
  const dropLifetime = family === 'arterial-pulse-streams' || family === 'double-chest' ? 1.65 : 1.9;
  const currentPulse = Math.floor(elapsed / pulsePeriod);
  const pulseCount = Math.ceil(dropLifetime / pulsePeriod) + 1;

  const drawDrop = (x: number, y: number, vx: number, vy: number, age: number, radius: number, seed: number, opacity: number) => {
    if (age < 0 || age > dropLifetime) return;
    const nextAge = Math.max(0, age - 0.04);
    const rawY = y + vy * age + 0.5 * gravity * age * age;
    const landed = rawY >= floorY;
    const pointY = landed ? floorY - radius * 0.2 : rawY;
    const pointX = Math.max(2, Math.min(ctx.canvas.width - 2, x + vx * age));
    const previousY = Math.min(floorY, y + vy * nextAge + 0.5 * gravity * nextAge * nextAge);
    const previousX = Math.max(2, Math.min(ctx.canvas.width - 2, x + vx * nextAge));
    const fade = Math.min(1, age * 7) * Math.max(0, 1 - Math.max(0, age - dropLifetime * 0.72) / (dropLifetime * 0.28));
    ctx.strokeStyle = `rgba(91, 2, 15, ${opacity * fade * (landed ? 0.42 : 0.82)})`;
    ctx.lineWidth = radius * (landed ? 0.8 : 0.72);
    ctx.beginPath();
    ctx.moveTo(previousX, previousY);
    ctx.lineTo(pointX, pointY);
    ctx.stroke();
    ctx.fillStyle = `rgba(${74 + Math.round(rnd(seed + 5) * 33)}, 2, 14, ${opacity * fade * 0.94})`;
    ctx.beginPath();
    ctx.ellipse(pointX, pointY, radius * (landed ? 1.8 : 0.84), radius * (landed ? 0.62 : 1.6), landed ? 0 : Math.atan2(vy + gravity * age, vx) + Math.PI / 2, 0, Math.PI * 2);
    ctx.fill();
    if (!landed && radius > 2.1) {
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = `rgba(255, 174, 177, ${opacity * fade * 0.28})`;
      ctx.beginPath();
      ctx.ellipse(pointX - radius * 0.2, pointY - radius * 0.32, radius * 0.25, radius * 0.65, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
  };

  const drawTaperedStream = (x: number, y: number, length: number, thickness: number, seed: number, opacity = 0.88) => {
    if (length <= 1) return;
    const endY = Math.min(floorY, y + length);
    const actualLength = endY - y;
    if (actualLength <= 1) return;
    const swayA = (rnd(seed + 1) - 0.5) * 4;
    const swayB = (rnd(seed + 2) - 0.5) * 7;
    const swayC = (rnd(seed + 3) - 0.5) * 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = `rgba(72, 2, 14, ${opacity})`;
    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + swayA, y + actualLength * 0.34, x + swayB, y + actualLength * 0.66);
    ctx.quadraticCurveTo(x + swayC, y + actualLength * 0.9, x + swayC, endY);
    ctx.stroke();
    ctx.strokeStyle = `rgba(207, 38, 55, ${opacity * 0.36})`;
    ctx.lineWidth = Math.max(0.55, thickness * 0.22);
    ctx.beginPath();
    ctx.moveTo(x - thickness * 0.18, y + 2);
    ctx.quadraticCurveTo(x + swayA - thickness * 0.18, y + actualLength * 0.34, x + swayB - thickness * 0.18, y + actualLength * 0.66);
    ctx.quadraticCurveTo(x + swayC - thickness * 0.18, y + actualLength * 0.9, x + swayC - thickness * 0.18, endY - 1);
    ctx.stroke();
  };

  ctx.save();
  ctx.globalCompositeOperation = 'source-over';

  if (family === 'arterial-pulse-streams' || family === 'double-chest') {
    for (let emitterIndex = 0; emitterIndex < emitters.length; emitterIndex += 1) {
      const emitterX = emitters[emitterIndex];
      for (let pulseOffset = 0; pulseOffset < pulseCount; pulseOffset += 1) {
        const pulseIndex = currentPulse - pulseOffset;
        if (pulseIndex < 0) continue;
        const pulseSeed = getMarkSeed(mark, pulseIndex * 101 + 819 + emitterIndex * 131);
        for (let index = 0; index < dropsPerPulse; index += 1) {
          const delay = rnd(pulseSeed + index * 23) * 0.11;
          const age = elapsed - pulseIndex * pulsePeriod - delay;
          const spread = (index / Math.max(1, dropsPerPulse - 1) - 0.5) * (family === 'double-chest' ? 0.46 : 0.72);
          const angle = -Math.PI / 2 + spread + (rnd(pulseSeed + index * 11) - 0.5) * 0.08;
          const speed = 190 + rnd(pulseSeed + index * 17) * (family === 'double-chest' ? 210 : 260);
          drawDrop(emitterX, mark.y + 1, Math.cos(angle) * speed, Math.sin(angle) * speed, age, 1.1 + rnd(pulseSeed + index * 29) * 2.2, pulseSeed + index * 31, 0.96);
        }
      }
    }
  } else {
    for (const [emitterIndex, emitterX] of emitters.entries()) {
      if (family === 'slow-ooze') {
        drawTaperedStream(emitterX, mark.y + 6, 18 + elapsed * 20, 4.1, getMarkSeed(mark, 840 + emitterIndex), 0.92);
      } else if (family === 'neck-shoulder-spray') {
        if (elapsed <= 0.72) {
          const mistSeed = getMarkSeed(mark, 910 + emitterIndex);
          for (let index = 0; index < 22; index += 1) {
            const angle = -Math.PI / 2 + (rnd(mistSeed + index * 3) - 0.5) * 1.65;
            const speed = 90 + rnd(mistSeed + index * 7) * 250;
            drawDrop(emitterX, mark.y, Math.cos(angle) * speed, Math.sin(angle) * speed, elapsed - rnd(mistSeed + index * 11) * 0.06, 0.65 + rnd(mistSeed + index * 13) * 1.1, mistSeed + index, 0.62);
          }
        }
        drawTaperedStream(emitterX, mark.y + 5, 20 + elapsed * 19, 3.4, getMarkSeed(mark, 920 + emitterIndex), 0.9);
      } else if (family === 'abdomen-soak') {
        const soak = Math.min(1, elapsed / 4.5);
        const stainRadiusX = 10 + soak * 28;
        const stainRadiusY = 6 + soak * 18;
        const stain = ctx.createRadialGradient(emitterX, mark.y + 8, 1, emitterX, mark.y + 8, stainRadiusX);
        stain.addColorStop(0, `rgba(54, 2, 12, ${0.72 * soak})`);
        stain.addColorStop(0.68, `rgba(92, 4, 17, ${0.44 * soak})`);
        stain.addColorStop(1, 'rgba(50, 0, 8, 0)');
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = stain;
        traceFractalEllipse(ctx, emitterX, mark.y + 9, stainRadiusX, stainRadiusY, getMarkSeed(mark, 930 + emitterIndex), 0.24, 42, 0.08);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        drawTaperedStream(emitterX, mark.y + 12, 12 + elapsed * 17, 3.1, getMarkSeed(mark, 940 + emitterIndex), 0.88);
      } else {
        drawTaperedStream(emitterX, mark.y + 4, 14 + elapsed * 22, 1.65, getMarkSeed(mark, 950 + emitterIndex), 0.86);
      }

      for (let pulseOffset = 0; pulseOffset < pulseCount; pulseOffset += 1) {
        const pulseIndex = currentPulse - pulseOffset;
        if (pulseIndex < 0) continue;
        const pulseSeed = getMarkSeed(mark, pulseIndex * 101 + 977 + emitterIndex * 131);
        for (let index = 0; index < dropsPerPulse; index += 1) {
          const age = elapsed - pulseIndex * pulsePeriod - rnd(pulseSeed + index * 19) * 0.08;
          const drift = (rnd(pulseSeed + index * 23) - 0.5) * (family === 'head-trickle' ? 7 : 15);
          const speed = family === 'slow-ooze' ? 38 + rnd(pulseSeed + index * 29) * 42
            : family === 'head-trickle' ? 58 + rnd(pulseSeed + index * 29) * 38
              : 76 + rnd(pulseSeed + index * 29) * 64;
          drawDrop(emitterX + drift, mark.y + 5, drift * 0.16, speed, age, family === 'slow-ooze' ? 2.1 : family === 'head-trickle' ? 1.1 : 1.65, pulseSeed + index, family === 'head-trickle' ? 0.8 : 0.94);
        }
      }
    }
  }
  ctx.restore();
}

function drawArterialFloorPool(ctx: CanvasRenderingContext2D, mark: VfxMark, elapsed: number): void {
  const poolAge = Math.max(0, elapsed - 1.05);
  if (poolAge <= 0) return;
  const x = mark.floorX ?? mark.x;
  const y = mark.floorY ?? ctx.canvas.height * 0.84;
  const lighting = sampleSurfaceLighting(ctx, x, y);
  const growth = Math.min(1, Math.sqrt(poolAge / 3.2));
  const radiusX = 12 + growth * 72;
  const radiusY = 4 + growth * 20;
  const seed = getMarkSeed(mark, 9901);
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = lighting ? 0.6 + (1 - lighting.luminance) * 0.24 : 0.78;
  const contact = ctx.createRadialGradient(x, y, 0, x, y, radiusX * 1.35);
  contact.addColorStop(0, 'rgba(38, 2, 10, 0.62)');
  contact.addColorStop(0.72, 'rgba(65, 3, 14, 0.42)');
  contact.addColorStop(1, 'rgba(35, 2, 8, 0)');
  ctx.fillStyle = contact;
  traceFractalEllipse(ctx, x, y, radiusX * 1.35, radiusY * 1.9, seed + 1, 0.22, 64);
  ctx.fill();

  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  const pool = ctx.createRadialGradient(x - radiusX * 0.2, y - radiusY * 0.35, 1, x, y, radiusX);
  pool.addColorStop(0, 'rgba(112, 5, 24, 0.9)');
  pool.addColorStop(0.42, 'rgba(72, 2, 17, 0.88)');
  pool.addColorStop(0.78, 'rgba(45, 1, 10, 0.82)');
  pool.addColorStop(1, 'rgba(30, 1, 6, 0.72)');
  ctx.fillStyle = pool;
  ctx.globalAlpha = lighting ? 0.76 + (1 - lighting.luminance) * 0.16 : 0.88;
  traceFractalEllipse(ctx, x, y, radiusX, radiusY, seed + 7, 0.3, 72);
  ctx.fill();

  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = lighting ? 0.12 + lighting.highlight * 0.38 : 0.2 + growth * 0.15;
  ctx.fillStyle = 'rgba(255, 192, 197, 0.72)';
  traceFractalEllipse(ctx, x - radiusX * 0.18, y - radiusY * 0.38, radiusX * 0.46, Math.max(1, radiusY * 0.16), seed + 13, 0.18, 42, -0.08);
  ctx.fill();
  ctx.restore();
}

function facePoint(
  landmarks: FaceLandmarkPoint[],
  index: number,
  width: number,
  height: number,
): { x: number; y: number } | null {
  const point = landmarks[index];
  return point ? { x: point.x * width, y: point.y * height } : null;
}

function drawZombieEye(
  ctx: CanvasRenderingContext2D,
  landmarks: FaceLandmarkPoint[],
  width: number,
  height: number,
  indices: [number, number, number, number, number],
): void {
  const [outerIndex, innerIndex, topIndex, bottomIndex, irisIndex] = indices;
  const outer = facePoint(landmarks, outerIndex, width, height);
  const inner = facePoint(landmarks, innerIndex, width, height);
  const top = facePoint(landmarks, topIndex, width, height);
  const bottom = facePoint(landmarks, bottomIndex, width, height);
  if (!outer || !inner || !top || !bottom) return;

  const eyeWidth = Math.hypot(inner.x - outer.x, inner.y - outer.y);
  const eyeHeight = Math.max(2, Math.hypot(bottom.x - top.x, bottom.y - top.y));
  const iris = facePoint(landmarks, irisIndex, width, height) ?? {
    x: (outer.x + inner.x) / 2,
    y: (outer.y + inner.y) / 2,
  };
  const irisRadius = Math.max(2.5, Math.min(eyeHeight * 0.72, eyeWidth * 0.2));

  ctx.save();
  ctx.shadowColor = '#4ade80';
  ctx.shadowBlur = Math.max(8, eyeWidth * 0.6);
  ctx.fillStyle = 'rgba(232, 255, 232, 0.96)';
  ctx.beginPath();
  ctx.moveTo(outer.x, outer.y);
  ctx.quadraticCurveTo(top.x, top.y, inner.x, inner.y);
  ctx.quadraticCurveTo(bottom.x, bottom.y, outer.x, outer.y);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(14, 52, 26, 0.88)';
  ctx.lineWidth = Math.max(0.8, eyeWidth * 0.035);
  ctx.stroke();
  ctx.clip();

  ctx.strokeStyle = 'rgba(155, 32, 47, 0.56)';
  ctx.lineWidth = Math.max(0.55, eyeWidth * 0.012);
  for (const side of [-1, 1]) {
    const startX = outer.x + (inner.x - outer.x) * 0.08;
    const startY = outer.y + (inner.y - outer.y) * 0.08;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(
      iris.x + side * eyeWidth * 0.13,
      iris.y - eyeHeight * 0.18,
      iris.x + side * eyeWidth * 0.32,
      iris.y - eyeHeight * 0.08,
    );
    ctx.stroke();
  }

  const irisGlow = ctx.createRadialGradient(iris.x, iris.y, 0, iris.x, iris.y, irisRadius * 1.8);
  irisGlow.addColorStop(0, '#f0fff4');
  irisGlow.addColorStop(0.22, '#bef264');
  irisGlow.addColorStop(0.7, '#22c55e');
  irisGlow.addColorStop(1, 'rgba(20, 83, 45, 0.15)');
  ctx.fillStyle = irisGlow;
  ctx.beginPath();
  ctx.arc(iris.x, iris.y, irisRadius * 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(5, 62, 27, 0.92)';
  ctx.lineWidth = Math.max(0.7, irisRadius * 0.12);
  ctx.beginPath();
  ctx.arc(iris.x, iris.y, irisRadius * 0.92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(190, 255, 87, 0.8)';
  ctx.lineWidth = Math.max(0.45, irisRadius * 0.055);
  for (let spoke = 0; spoke < 12; spoke += 1) {
    const angle = (spoke / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(iris.x + Math.cos(angle) * irisRadius * 0.58, iris.y + Math.sin(angle) * irisRadius * 0.58);
    ctx.lineTo(iris.x + Math.cos(angle) * irisRadius * 0.86, iris.y + Math.sin(angle) * irisRadius * 0.86);
    ctx.stroke();
  }

  ctx.fillStyle = '#06110b';
  ctx.beginPath();
  ctx.ellipse(iris.x, iris.y, irisRadius * 0.38, irisRadius * 1.05, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(248, 255, 220, 0.92)';
  ctx.beginPath();
  ctx.arc(iris.x - irisRadius * 0.34, iris.y - irisRadius * 0.42, Math.max(0.7, irisRadius * 0.12), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawZombieEyes(
  ctx: CanvasRenderingContext2D,
  landmarks: FaceLandmarkPoint[],
  width: number,
  height: number,
): void {
  ctx.save();
  drawZombieEye(ctx, landmarks, width, height, [33, 133, 159, 145, 468]);
  drawZombieEye(ctx, landmarks, width, height, [362, 263, 386, 374, 473]);
  ctx.restore();
}

function drawGreenVeins(
  ctx: CanvasRenderingContext2D,
  landmarks: FaceLandmarkPoint[],
  width: number,
  height: number,
  elapsed: number,
  id: number,
): void {
  const paths = [
    [10, 109, 67, 103, 54, 21],
    [10, 338, 297, 332, 284, 251],
    [50, 101, 118, 205, 187, 123],
    [280, 330, 347, 425, 411, 352],
    [109, 108, 69, 104, 68],
    [338, 337, 299, 333, 298],
    [50, 117, 111, 116],
    [280, 346, 340, 345],
  ];
  const pulse = 0.58 + (Math.sin(elapsed * 4.1 + id) + 1) * 0.2;
  const faceWidth = Math.max(50, (Math.max(...landmarks.map((point) => point.x)) - Math.min(...landmarks.map((point) => point.x))) * width);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = pulse;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = '#22ff52';
  ctx.shadowBlur = Math.max(7, faceWidth * 0.07);

  const veinPaths = paths
    .map((path) => path.map((index) => facePoint(landmarks, index, width, height)))
    .filter((points): points is Array<{ x: number; y: number } | null> => points.length > 1 && points.every((point) => point !== null));
  const strokeVeins = () => {
    for (const points of veinPaths) {
      const first = points[0];
      const last = points[points.length - 1];
      if (!first || !last) continue;
      ctx.beginPath();
      ctx.moveTo(first.x, first.y);
      for (let index = 1; index < points.length - 1; index += 1) {
        const point = points[index];
        const next = points[index + 1];
        if (!point || !next) continue;
        ctx.quadraticCurveTo(point.x, point.y, (point.x + next.x) / 2, (point.y + next.y) / 2);
      }
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    }
  };

  ctx.strokeStyle = 'rgba(2, 70, 23, 0.9)';
  ctx.lineWidth = Math.max(2.6, faceWidth * 0.02);
  strokeVeins();
  ctx.strokeStyle = 'rgba(47, 255, 83, 0.92)';
  ctx.lineWidth = Math.max(1.15, faceWidth * 0.008);
  strokeVeins();

  for (const path of paths) {
    const points = path.map((index) => facePoint(landmarks, index, width, height));
    if (points.some((point) => point === null)) continue;
    ctx.beginPath();
    points.forEach((point, index) => {
      if (!point) return;
      if (index === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(180, 255, 140, 0.75)';
  ctx.lineWidth = Math.max(0.65, faceWidth * 0.0035);
  for (const [start, end] of [[67, 103], [297, 332], [118, 205], [347, 425]]) {
    const from = facePoint(landmarks, start, width, height);
    const to = facePoint(landmarks, end, width, height);
    if (!from || !to) continue;
    const branchX = from.x + (to.x - from.x) * 0.48;
    const branchY = from.y + (to.y - from.y) * 0.48;
    const sign = start < 200 ? -1 : 1;
    ctx.beginPath();
    ctx.moveTo(branchX, branchY);
    ctx.lineTo(branchX + sign * faceWidth * 0.07, branchY + faceWidth * 0.045);
    ctx.lineTo(branchX + sign * faceWidth * 0.12, branchY + faceWidth * 0.035);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFaceWound(
  ctx: CanvasRenderingContext2D,
  point: { x: number; y: number },
  faceWidth: number,
  id: number,
): void {
  const realWound = getRealVfxPlate('gunshotWound');
  if (realWound) {
    const size = Math.max(26, Math.min(72, faceWidth * 0.28));
    ctx.save();
    ctx.translate(point.x, point.y);
    ctx.rotate(rnd(id * 17 + 3) * Math.PI * 2);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(realWound, -size / 2, -size / 2, size, size);
    ctx.restore();
    return;
  }
  const radius = Math.max(3, Math.min(11, faceWidth * 0.035));
  ctx.save();
  ctx.translate(point.x, point.y);

  const bruising = ctx.createRadialGradient(0, 0, radius * 0.35, 0, 0, radius * 2.7);
  bruising.addColorStop(0, 'rgba(8, 3, 6, 0.98)');
  bruising.addColorStop(0.42, 'rgba(63, 9, 20, 0.85)');
  bruising.addColorStop(0.72, 'rgba(122, 15, 31, 0.5)');
  bruising.addColorStop(1, 'rgba(75, 8, 20, 0)');
  ctx.fillStyle = bruising;
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 2.7, radius * 2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#120509';
  ctx.strokeStyle = 'rgba(177, 42, 54, 0.9)';
  ctx.lineWidth = Math.max(1, radius * 0.2);
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 0.9, radius * 0.7, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(2, 2, 4, 0.95)';
  ctx.beginPath();
  ctx.ellipse(-radius * 0.12, -radius * 0.08, radius * 0.55, radius * 0.42, -0.18, 0, Math.PI * 2);
  ctx.fill();

  for (let drip = 0; drip < 3; drip += 1) {
    const offset = (drip - 1) * radius * 0.38;
    const length = radius * (1.7 + rnd(id * 31 + drip * 17 + 810) * 1.15);
    ctx.strokeStyle = `rgba(128, 8, 28, ${0.78 - drip * 0.12})`;
    ctx.lineWidth = Math.max(1, radius * (0.14 - drip * 0.025));
    ctx.beginPath();
    ctx.moveTo(offset, radius * 0.52);
    ctx.bezierCurveTo(offset - radius * 0.16, radius + length * 0.35, offset + radius * 0.18, radius + length * 0.65, offset, radius + length);
    ctx.stroke();
    ctx.fillStyle = 'rgba(148, 11, 31, 0.85)';
    ctx.beginPath();
    ctx.arc(offset, radius + length, Math.max(1, radius * 0.12), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function createApproximateFaceLandmarks(mark: VfxMark, width: number, height: number): FaceLandmarkPoint[] {
  const faceWidth = Math.max(42, Math.min(width * 0.11, height * 0.22));
  const faceHeight = faceWidth * 1.28;
  const landmarks = Array.from({ length: 478 }, (_, index) => {
    const angle = (index / 478) * Math.PI * 2;
    const radius = 0.78 + rnd(index * 47 + mark.id * 3) * 0.2;
    return {
      x: Math.max(0, Math.min(1, (mark.x + Math.cos(angle) * faceWidth * 0.48 * radius) / width)),
      y: Math.max(0, Math.min(1, (mark.y + Math.sin(angle) * faceHeight * 0.48 * radius) / height)),
    };
  });
  const set = (index: number, x: number, y: number) => {
    landmarks[index] = {
      x: Math.max(0, Math.min(1, (mark.x + faceWidth * x) / width)),
      y: Math.max(0, Math.min(1, (mark.y + faceWidth * y) / height)),
    };
  };

  set(10, 0, -0.53); set(109, -0.36, -0.43); set(67, -0.39, -0.3); set(103, -0.44, -0.12); set(54, -0.44, 0.08); set(21, -0.38, 0.27);
  set(338, 0.36, -0.43); set(297, 0.39, -0.3); set(332, 0.44, -0.12); set(284, 0.44, 0.08); set(251, 0.38, 0.27);
  set(50, -0.45, -0.04); set(101, -0.42, 0.02); set(118, -0.4, 0.12); set(205, -0.34, 0.25); set(187, -0.26, 0.4); set(123, -0.12, 0.5);
  set(280, 0.45, -0.04); set(330, 0.42, 0.02); set(347, 0.4, 0.12); set(425, 0.34, 0.25); set(411, 0.26, 0.4); set(352, 0.12, 0.5);
  set(108, -0.3, -0.34); set(69, -0.25, -0.27); set(104, -0.18, -0.28); set(337, 0.3, -0.34); set(299, 0.25, -0.27); set(333, 0.18, -0.28);
  set(117, -0.34, 0.03); set(111, -0.29, 0.16); set(116, -0.2, 0.27); set(346, 0.34, 0.03); set(340, 0.29, 0.16); set(345, 0.2, 0.27);

  set(33, -0.31, -0.085); set(133, -0.08, -0.085); set(159, -0.27, -0.12); set(145, -0.27, -0.05); set(468, -0.195, -0.085);
  set(362, 0.08, -0.085); set(263, 0.31, -0.085); set(386, 0.27, -0.12); set(374, 0.27, -0.05); set(473, 0.195, -0.085);
  return landmarks;
}

function drawFaceVfx(
  ctx: CanvasRenderingContext2D,
  mark: VfxMark,
  elapsed: number,
  width: number,
  height: number,
  target: FaceVfxTarget,
): void {
  const landmarks = target.landmarks;
  if (landmarks.length === 0) return;
  if (mark.vfx === 'zombieEyes') {
    drawZombieEyes(ctx, landmarks, width, height);
    return;
  }
  if (mark.vfx === 'greenVeins') {
    drawGreenVeins(ctx, landmarks, width, height, elapsed, mark.id);
    return;
  }

  const point = target.landmarkIndex < 0
    ? { x: mark.x, y: mark.y }
    : facePoint(landmarks, target.landmarkIndex, width, height);
  if (!point) return;
  const faceWidth = (Math.max(...landmarks.map((item) => item.x)) - Math.min(...landmarks.map((item) => item.x))) * width;
  drawFaceWound(ctx, point, faceWidth, mark.id);
}

function drawEnergyBlade(ctx: CanvasRenderingContext2D, mark: VfxMark, elapsed: number): void {
  const life = Math.max(0, Math.min(1, elapsed / 0.16, (2.8 - elapsed) / 0.28));
  if (life <= 0) return;
  const sway = Math.sin(elapsed * 5.8 + mark.id) * 0.035;
  ctx.save();
  ctx.translate(mark.x, mark.y);
  ctx.rotate(-0.22 + sway);

  // Interactive flickering skin illumination around the hilt
  drawFlickeringSkinLight(ctx, 8, -100, 145, '56,216,255', 0.44 * life, elapsed, mark.id * 17);

  ctx.globalCompositeOperation = 'lighter';
  for (let trail = 4; trail >= 1; trail -= 1) {
    ctx.save();
    ctx.rotate(-trail * 0.038);
    ctx.globalAlpha = life * (0.04 + (5 - trail) * 0.02);
    ctx.strokeStyle = trail % 2 ? '#22d3ee' : '#c4b5fd';
    ctx.lineWidth = 20 - trail * 2;
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.moveTo(8, -8);
    ctx.lineTo(10, -228);
    ctx.stroke();
    ctx.restore();
  }

  // 4-pass Exponential Glow energy core
  drawExponentialGlowBolt(ctx, 9, -8, 9, -238, 10, 1.4, mark.id * 31 + Math.floor(elapsed * 24), 4.6, '#0369a1', '#22d3ee', '#cffafe', life);
  drawPhysicsSparks(ctx, 9, -18, elapsed, mark.id * 11, 14, '125,211,252', 0, -40);

  // Metallic hilt
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = life;
  ctx.shadowBlur = 12;
  ctx.shadowColor = '#22d3ee';
  ctx.fillStyle = '#d1d5db';
  ctx.fillRect(-10, -9, 38, 13);
  ctx.fillStyle = '#475569';
  ctx.fillRect(5, 4, 8, 58);
  ctx.fillStyle = '#94a3b8';
  for (let grip = 0; grip < 4; grip += 1) ctx.fillRect(4, 9 + grip * 12, 10, 3);
  ctx.restore();
}

function drawLightning(
  ctx: CanvasRenderingContext2D,
  mark: VfxMark,
  elapsed: number,
  width: number,
  height: number,
  velocity: { x: number; y: number } = { x: 0, y: 0 },
): void {
  const fade = Math.max(0, 1 - elapsed / 0.95);
  const flicker = 0.5 + 0.5 * Math.abs(Math.sin(elapsed * 83 + mark.id * 2.7));
  const seed = mark.id * 19 + Math.floor(elapsed * 28);
  const reach = Math.min(260, height * 0.34);
  const trailX = Math.max(-48, Math.min(48, -velocity.x * 0.08));
  ctx.save();

  // Interactive flickering skin lighting ('color-dodge') around the strike point
  drawFlickeringSkinLight(ctx, mark.x, mark.y, 240, '145,190,255', 0.65 * fade, elapsed, seed);

  const arms = [
    [mark.x - reach * 0.2 + trailX, Math.max(0, mark.y - reach), mark.x, mark.y + 24],
    [mark.x - reach * 0.42 + trailX * 0.6, mark.y - reach * 0.55, mark.x + reach * 0.22, mark.y + reach * 0.12],
    [mark.x + reach * 0.35 + trailX * 0.6, mark.y - reach * 0.72, mark.x - reach * 0.12, mark.y + reach * 0.2],
  ];
  for (let arm = 0; arm < arms.length; arm += 1) {
    const [x0, y0, x1, y1] = arms[arm];
    drawExponentialGlowBolt(
      ctx,
      x0,
      y0,
      x1,
      y1,
      12,
      20,
      seed + arm * 11,
      arm === 0 ? 2.6 : 1.9,
      '#4c1d95',
      '#8b5cf6',
      '#c4b5fd',
      fade * flicker,
    );
    for (let branch = 0; branch < 3; branch += 1) {
      const t = 0.26 + branch * 0.2;
      const bx = x0 + (x1 - x0) * t;
      const by = y0 + (y1 - y0) * t;
      const sign = branch % 2 ? -1 : 1;
      const ex = Math.max(0, Math.min(width, bx + sign * (34 + rnd(seed + branch) * 52)));
      const ey = Math.max(0, Math.min(height, by + 24 + rnd(seed + branch + 8) * 62));
      drawExponentialGlowBolt(
        ctx,
        bx,
        by,
        ex,
        ey,
        6,
        10,
        seed + arm * 30 + branch * 7,
        1.25,
        '#4c1d95',
        '#7dd3fc',
        '#e0f2fe',
        fade * flicker * 0.85,
      );
    }
  }

  // Impact corona with pure white core
  ctx.globalCompositeOperation = 'screen';
  const bloom = ctx.createRadialGradient(mark.x, mark.y, 2, mark.x, mark.y, 138);
  bloom.addColorStop(0, `rgba(255,255,255,${0.82 * fade * flicker})`);
  bloom.addColorStop(0.24, `rgba(196,181,253,${0.48 * fade * flicker})`);
  bloom.addColorStop(1, 'rgba(124,58,237,0)');
  ctx.fillStyle = bloom;
  ctx.beginPath();
  ctx.arc(mark.x, mark.y, 138, 0, Math.PI * 2);
  ctx.fill();

  drawPhysicsSparks(ctx, mark.x, mark.y, elapsed, seed + 503, 30, '196,181,253', velocity.x, velocity.y);
  ctx.restore();
}

function drawShockwave(ctx: CanvasRenderingContext2D, mark: VfxMark, elapsed: number, width: number, height: number): void {
  const progress = Math.max(0, Math.min(1, elapsed / 1.05));
  const maxRadius = Math.min(width, height) * 0.72;
  const radius = maxRadius * (1 - (1 - progress) ** 2.5);
  const left = Math.max(0, Math.floor(mark.x - maxRadius - 8));
  const top = Math.max(0, Math.floor(mark.y - maxRadius - 8));
  const right = Math.min(width, Math.ceil(mark.x + maxRadius + 8));
  const bottom = Math.min(height, Math.ceil(mark.y + maxRadius + 8));
  const regionWidth = right - left;
  const regionHeight = bottom - top;
  if (regionWidth > 0 && regionHeight > 0 && progress < 0.98) {
    try {
      const source = ctx.getImageData(left, top, regionWidth, regionHeight);
      const output = new Uint8ClampedArray(source.data);
      const bandWidth = Math.max(24, 48 * (1 - progress * 0.55));
      const outerRadius = radius + bandWidth;
      const innerRadius = Math.max(0, radius - bandWidth);
      const copyRingPixel = (px: number, py: number) => {
        const globalX = left + px;
        const globalY = top + py;
        const dx = globalX - mark.x;
        const dy = globalY - mark.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 1) return;
        const ringDistance = distance - radius;
        const displacement = 10 * (1 - progress) * Math.sin(ringDistance * 0.16) * Math.exp(-Math.abs(ringDistance) / 22);
        const sourceRadius = Math.max(0, distance + displacement);
        const sx = Math.max(0, Math.min(regionWidth - 1, Math.round(mark.x + (dx / distance) * sourceRadius - left)));
        const sy = Math.max(0, Math.min(regionHeight - 1, Math.round(mark.y + (dy / distance) * sourceRadius - top)));
        const destinationIndex = (py * regionWidth + px) * 4;
        const sourceIndex = (sy * regionWidth + sx) * 4;
        output[destinationIndex] = source.data[sourceIndex];
        output[destinationIndex + 1] = source.data[sourceIndex + 1];
        output[destinationIndex + 2] = source.data[sourceIndex + 2];
      };
      for (let py = 0; py < regionHeight; py += 1) {
        const globalY = top + py;
        const dy = globalY - mark.y;
        const outerSquared = outerRadius * outerRadius - dy * dy;
        if (outerSquared <= 0) continue;
        const outerReach = Math.sqrt(outerSquared);
        const minGlobalX = Math.max(left, Math.ceil(mark.x - outerReach));
        const maxGlobalX = Math.min(right - 1, Math.floor(mark.x + outerReach));
        const pxStart = Math.max(0, minGlobalX - left);
        const pxEnd = Math.min(regionWidth - 1, maxGlobalX - left);
        const innerSquared = innerRadius * innerRadius - dy * dy;
        if (innerSquared > 0) {
          const innerReach = Math.sqrt(innerSquared);
          const leftEnd = Math.min(pxEnd, Math.floor(mark.x - innerReach - left));
          const rightStart = Math.max(pxStart, Math.ceil(mark.x + innerReach - left));
          for (let px = pxStart; px <= leftEnd; px += 1) copyRingPixel(px, py);
          for (let px = rightStart; px <= pxEnd; px += 1) copyRingPixel(px, py);
        } else {
          for (let px = pxStart; px <= pxEnd; px += 1) copyRingPixel(px, py);
        }
      }
      ctx.putImageData(new ImageData(output, regionWidth, regionHeight), left, top);
    } catch {
      // If the canvas is not readable, the animated optical ring below still renders.
    }
  }
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = Math.max(0, 0.75 * (1 - progress));
  ctx.strokeStyle = '#bae6fd';
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 28;
  ctx.lineWidth = Math.max(2, 12 * (1 - progress));
  ctx.beginPath();
  ctx.arc(mark.x, mark.y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(mark.x, mark.y, Math.max(0, radius - 11), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawLensFlare(ctx: CanvasRenderingContext2D, mark: VfxMark, elapsed: number, width: number, height: number): void {
  const fade = Math.max(0, 1 - elapsed / 0.82);
  const pulse = 0.82 + 0.18 * Math.sin(elapsed * 35 + mark.id);
  const streakLength = Math.max(220, width * 0.9);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = fade * pulse;
  const streak = ctx.createLinearGradient(Math.max(0, mark.x - streakLength / 2), mark.y, Math.min(width, mark.x + streakLength / 2), mark.y);
  streak.addColorStop(0, 'rgba(34,211,238,0)');
  streak.addColorStop(0.3, 'rgba(125,211,252,0.12)');
  streak.addColorStop(0.48, 'rgba(255,255,255,0.88)');
  streak.addColorStop(0.52, 'rgba(253,230,138,0.75)');
  streak.addColorStop(0.72, 'rgba(196,181,253,0.18)');
  streak.addColorStop(1, 'rgba(34,211,238,0)');
  ctx.fillStyle = streak;
  ctx.shadowColor = '#bae6fd';
  ctx.shadowBlur = 22;
  ctx.fillRect(Math.max(0, mark.x - streakLength / 2), mark.y - 3, Math.min(width, mark.x + streakLength / 2) - Math.max(0, mark.x - streakLength / 2), 6);
  const flare = ctx.createRadialGradient(mark.x, mark.y, 1, mark.x, mark.y, 92);
  flare.addColorStop(0, 'rgba(255,255,255,0.95)');
  flare.addColorStop(0.12, 'rgba(254,240,180,0.7)');
  flare.addColorStop(1, 'rgba(125,211,252,0)');
  ctx.fillStyle = flare;
  ctx.beginPath();
  ctx.arc(mark.x, mark.y, 92, 0, Math.PI * 2);
  ctx.fill();
  for (const [offset, size, color] of [[-0.28, 26, '#67e8f9'], [0.42, 36, '#c4b5fd'], [0.68, 18, '#fde68a']] as const) {
    const ghostX = Math.max(0, Math.min(width, mark.x + (mark.x - width / 2) * offset));
    const ghostY = Math.max(0, Math.min(height, mark.y + (mark.y - height / 2) * offset));
    ctx.globalAlpha = fade * 0.22;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ghostX, ghostY, size, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function wrapTitleWords(ctx: CanvasRenderingContext2D, words: Array<{ text: string; index: number }>, maxWidth: number): Array<Array<{ text: string; index: number }>> {
  const lines: Array<Array<{ text: string; index: number }>> = [];
  let line: Array<{ text: string; index: number }> = [];
  let lineWidth = 0;
  for (const word of words) {
    const wordWidth = ctx.measureText(word.text).width;
    const nextWidth = lineWidth + (line.length > 0 ? ctx.measureText(' ').width : 0) + wordWidth;
    if (line.length > 0 && nextWidth > maxWidth) {
      lines.push(line);
      line = [];
      lineWidth = 0;
    }
    lineWidth += (line.length > 0 ? ctx.measureText(' ').width : 0) + wordWidth;
    line.push(word);
  }
  if (line.length > 0) lines.push(line);
  return lines;
}

function drawTitleMark(ctx: CanvasRenderingContext2D, mark: VfxMark, elapsed: number, width: number, height: number): void {
  const title = mark.title;
  if (!title) return;
  const duration = Math.max(0.2, title.duration);
  const progress = Math.max(0, Math.min(1, elapsed / duration));
  const entrance = Math.min(1, elapsed / 0.32);
  const exit = Math.min(1, (duration - elapsed) / 0.3);
  const alpha = title.animation === 'fade' ? entrance * exit : Math.min(entrance, exit);
  const popScale = title.animation === 'pop' ? 0.72 + 0.28 * (1 - (1 - entrance) ** 3) : 1;
  const slideY = title.animation === 'slide' ? (1 - entrance) * 34 : 0;
  const fontSize = Math.max(12, title.fontSize);
  const fontFamily = title.preset === 'cinematic' || title.preset === 'credits' ? 'Georgia, serif' : 'Arial, sans-serif';
  const weight = title.preset === 'cinematic' ? '600' : '700';
  const font = `${weight} ${fontSize}px ${fontFamily}`;
  const maxChars = Math.max(1, ...title.text.split('\n').map((line) => line.length));
  const maxWidth = title.preset === 'viralSubtitle'
    ? Math.min(width * 0.86, Math.max(320, maxChars * fontSize * 0.65))
    : Math.min(width * 0.8, Math.max(360, maxChars * fontSize * 0.68));

  ctx.save();
  ctx.globalAlpha *= Math.max(0, Math.min(1, alpha));
  ctx.translate(mark.x, mark.y + slideY);
  ctx.scale(popScale, popScale);
  ctx.translate(-mark.x, -mark.y);
  ctx.textBaseline = 'middle';
  ctx.font = font;
  ctx.lineJoin = 'round';
  ctx.shadowColor = title.shadow ? (title.fontStyle === 'neon' ? title.accentColor : 'rgba(0,0,0,0.85)') : 'transparent';
  ctx.shadowBlur = title.shadow ? (title.fontStyle === 'neon' ? 22 : 10) : 0;
  ctx.shadowOffsetY = title.shadow && title.fontStyle !== 'neon' ? 4 : 0;

  const drawStyled = (text: string, x: number, y: number, color = title.color) => {
    if (title.fontStyle === 'outline') {
      ctx.lineWidth = Math.max(2, fontSize * 0.07);
      ctx.strokeStyle = title.accentColor;
      ctx.strokeText(text, x, y);
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
    } else if (title.fontStyle === 'threeD') {
      ctx.fillStyle = 'rgba(5,8,18,0.95)';
      ctx.fillText(text, x + Math.max(3, fontSize * 0.07), y + Math.max(4, fontSize * 0.1));
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
    } else {
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
    }
  };

  if (title.preset === 'lowerThird') {
    const boxWidth = Math.min(width * 0.86, Math.max(260, maxChars * fontSize * 0.68 + 92));
    const boxHeight = Math.max(88, fontSize * 2.05 + (title.subtitle ? 26 : 0));
    const left = mark.x - boxWidth / 2;
    const top = mark.y - boxHeight / 2;
    ctx.shadowColor = title.shadow ? 'rgba(0,0,0,0.7)' : 'transparent';
    ctx.shadowBlur = title.shadow ? 12 : 0;
    ctx.fillStyle = 'rgba(8,12,24,0.82)';
    ctx.fillRect(left, top, boxWidth, boxHeight);
    ctx.shadowBlur = 0;
    ctx.fillStyle = title.accentColor;
    ctx.fillRect(left, top, 7, boxHeight);
    ctx.textAlign = 'left';
    ctx.font = font;
    const titleY = top + (title.subtitle ? boxHeight * 0.43 : boxHeight * 0.52);
    const visibleText = title.animation === 'typewriter'
      ? title.text.slice(0, Math.ceil(title.text.length * Math.min(1, elapsed / Math.min(1.8, duration * 0.55))))
      : title.text;
    drawStyled(visibleText, left + 24, titleY);
    if (title.subtitle) {
      ctx.font = `500 ${Math.max(12, fontSize * 0.42)}px Arial, sans-serif`;
      ctx.fillStyle = title.accentColor;
      ctx.fillText(title.subtitle, left + 24, top + boxHeight * 0.78);
    }
  } else if (title.preset === 'viralSubtitle') {
    const visibleText = title.animation === 'typewriter'
      ? title.text.slice(0, Math.ceil(title.text.length * Math.min(1, elapsed / Math.min(1.8, duration * 0.55))))
      : title.text;
    const words = visibleText.trim().split(/\s+/).filter(Boolean).map((text, index) => ({ text, index }));
    const wrapped = wrapTitleWords(ctx, words, maxWidth);
    const lineHeight = fontSize * 1.22;
    const firstY = mark.y - ((wrapped.length - 1) * lineHeight) / 2;
    const activeWord = Math.min(words.length - 1, Math.floor(progress * Math.max(1, words.length)));
    ctx.textAlign = 'left';
    wrapped.forEach((line, lineIndex) => {
      const lineWidth = line.reduce((sum, word, index) => sum + ctx.measureText(word.text).width + (index ? ctx.measureText(' ').width : 0), 0);
      let x = mark.x - lineWidth / 2;
      const y = firstY + lineIndex * lineHeight;
      for (const word of line) {
        const wordWidth = ctx.measureText(word.text).width;
        if (word.index === activeWord) {
          ctx.save();
          ctx.shadowBlur = 0;
          ctx.fillStyle = 'rgba(4,8,18,0.76)';
          ctx.fillRect(x - 6, y - fontSize * 0.56, wordWidth + 12, fontSize * 1.12);
          ctx.restore();
          drawStyled(word.text, x, y, title.accentColor);
        } else drawStyled(word.text, x, y);
        x += wordWidth + ctx.measureText(' ').width;
      }
    });
    if (title.subtitle) {
      ctx.textAlign = 'center';
      ctx.font = `600 ${Math.max(12, fontSize * 0.36)}px Arial, sans-serif`;
      ctx.fillStyle = title.accentColor;
      ctx.fillText(title.subtitle, mark.x, firstY + wrapped.length * lineHeight);
    }
  } else if (title.preset === 'credits') {
    const creditLines = title.text.split('\n');
    const lineHeight = fontSize * 1.65;
    const viewportHeight = Math.min(height * 0.68, Math.max(220, creditLines.length * lineHeight));
    const top = mark.y - viewportHeight / 2;
    ctx.save();
    ctx.beginPath();
    ctx.rect(mark.x - maxWidth / 2, top, maxWidth, viewportHeight);
    ctx.clip();
    ctx.textAlign = 'center';
    const travel = viewportHeight + creditLines.length * lineHeight;
    const firstY = top + viewportHeight + 10 - progress * travel;
    creditLines.forEach((line, index) => {
      ctx.font = `${index === 0 ? '700' : '500'} ${index === 0 ? fontSize * 1.2 : fontSize}px ${fontFamily}`;
      drawStyled(line, mark.x, firstY + index * lineHeight, index === 0 ? title.accentColor : title.color);
    });
    ctx.restore();
  } else {
    ctx.textAlign = 'center';
    const reveal = title.animation === 'typewriter'
      ? title.text.slice(0, Math.ceil(title.text.length * Math.min(1, elapsed / Math.min(2.2, duration * 0.5))))
      : title.text;
    ctx.font = font;
    const titleLines = reveal.split('\n');
    const lineHeight = fontSize * 1.28;
    titleLines.forEach((line, index) => drawStyled(line, mark.x, mark.y - ((titleLines.length - 1) * lineHeight) / 2 + index * lineHeight));
    if (title.subtitle) {
      ctx.font = `500 ${Math.max(14, fontSize * 0.4)}px Arial, sans-serif`;
      ctx.fillStyle = title.accentColor;
      ctx.fillText(title.subtitle, mark.x, mark.y + titleLines.length * lineHeight * 0.65);
    }
  }
  ctx.restore();
}

/* ---------- API del motor ---------- */

export interface VfxFrame {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  marks: VfxMark[];
  faceTargets?: ReadonlyMap<number, FaceVfxTarget>;
  bodyTargets?: ReadonlyMap<number, BodyVfxTarget>;
  surfaceTargets?: ReadonlyMap<number, VfxSurfaceTarget>;
  velocities?: ReadonlyMap<number, { x: number; y: number }>;
  videoTime: number;
  pendingTelekinesis?: VfxTelekinesisSource | null;
  selectedMarkId?: number | null;
  showSelection?: boolean;
  selectionTransform?: DOMMatrix;
  automaticEffectIntegration?: boolean;
  subjectMask?: HTMLCanvasElement | null;
  motionEchoBuffer?: MotionEchoBuffer | null;
  faceLandmarks?: FaceLandmarkPoint[][];
  poseLandmarks?: ArmPosePoint[][];
  sourceFrameCanvas?: HTMLCanvasElement | null;
  muzzleRelightingEnabled?: boolean;
  /** IDs rendered via OpenCV.js Mocha warpPerspective overlay so they are not double-drawn flat. */
  skipMochaIds?: ReadonlySet<number>;
  invalidate?: () => void;
}

interface PngOverlayTexture {
  image: HTMLImageElement;
  canvas: HTMLCanvasElement | null;
  ready: boolean;
  promise: Promise<void>;
  resolve: () => void;
  reject: (reason: Error) => void;
  invalidators: Set<() => void>;
}

const pngOverlayTextures = new Map<string, PngOverlayTexture>();
const PNG_OVERLAY_TEXTURE_LIMIT = 24;

function buildPngOverlayTexture(texture: PngOverlayTexture, dataUrl: string): void {
  if (texture.ready || texture.image.naturalWidth <= 0 || texture.image.naturalHeight <= 0) return;
  const downsample = Math.min(1, 2048 / Math.max(texture.image.naturalWidth, texture.image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(texture.image.naturalWidth * downsample));
  canvas.height = Math.max(1, Math.round(texture.image.naturalHeight * downsample));
  const context = canvas.getContext('2d');
  if (!context) {
    texture.reject(new Error('Could not prepare the transparent PNG overlay.'));
    return;
  }
  context.drawImage(texture.image, 0, 0, canvas.width, canvas.height);
  context.save();
  context.globalCompositeOperation = 'source-atop';
  const seed = dataUrl.length + (dataUrl.charCodeAt(32) || 0);
  for (let index = 0; index < 900; index += 1) {
    const x = rnd(seed + index * 17) * canvas.width;
    const y = rnd(seed + index * 31 + 1) * canvas.height;
    const size = 0.45 + rnd(seed + index * 43 + 2) * 1.4;
    context.fillStyle = index % 2 === 0 ? 'rgba(255,255,255,0.11)' : 'rgba(8,8,10,0.13)';
    context.fillRect(x, y, size, size);
  }
  context.restore();
  texture.canvas = canvas;
  texture.ready = true;
  texture.resolve();
  for (const invalidate of texture.invalidators) invalidate();
  texture.invalidators.clear();
}

function getPngOverlayTexture(dataUrl: string): PngOverlayTexture {
  const cached = pngOverlayTextures.get(dataUrl);
  if (cached) {
    pngOverlayTextures.delete(dataUrl);
    pngOverlayTextures.set(dataUrl, cached);
    return cached;
  }
  let resolveReady!: () => void;
  let rejectReady!: (reason: Error) => void;
  const promise = new Promise<void>((resolve, reject) => {
    resolveReady = resolve;
    rejectReady = reject;
  });
  void promise.catch(() => {});
  const image = new Image();
  image.decoding = 'async';
  const texture: PngOverlayTexture = {
    image,
    canvas: null,
    ready: false,
    promise,
    resolve: resolveReady,
    reject: rejectReady,
    invalidators: new Set(),
  };
  image.onload = () => buildPngOverlayTexture(texture, dataUrl);
  image.onerror = () => {
    const error = new Error('The selected file could not be decoded as a transparent PNG.');
    texture.reject(error);
    pngOverlayTextures.delete(dataUrl);
  };
  image.src = dataUrl;
  pngOverlayTextures.set(dataUrl, texture);
  while (pngOverlayTextures.size > PNG_OVERLAY_TEXTURE_LIMIT) {
    const oldest = pngOverlayTextures.keys().next().value;
    if (oldest === undefined || oldest === dataUrl) break;
    pngOverlayTextures.delete(oldest);
  }
  return texture;
}

/** Decodes and caches an imported image before arming its canvas placement. */
export async function preparePngOverlay(dataUrl: string): Promise<{ width: number; height: number }> {
  const texture = getPngOverlayTexture(dataUrl);
  await texture.promise;
  return { width: texture.image.naturalWidth, height: texture.image.naturalHeight };
}

function drawPngOverlay(
  ctx: CanvasRenderingContext2D,
  mark: VfxMark,
  velocity: { x: number; y: number },
  realisticBlend: boolean,
  invalidate?: () => void,
): void {
  const overlay = mark.pngOverlay;
  if (!overlay?.dataUrl) return;
  const texture = getPngOverlayTexture(overlay.dataUrl);
  if (!texture.ready || !texture.canvas) {
    if (invalidate) texture.invalidators.add(invalidate);
    return;
  }
  const width = Math.max(1, overlay.width || texture.image.naturalWidth);
  const height = Math.max(1, overlay.height || texture.image.naturalHeight);
  const left = mark.x - width * 0.5;
  const top = mark.y - height * 0.5;
  const speed = Math.hypot(velocity.x, velocity.y);
  ctx.save();
  if (speed > 130) {
    const blurDistance = Math.min(24, speed * 0.018);
    ctx.globalCompositeOperation = 'source-over';
    for (let trail = 4; trail >= 1; trail -= 1) {
      const amount = trail / 4;
      ctx.globalAlpha = 0.075 * (1 - amount * 0.35);
      ctx.drawImage(
        texture.canvas,
        left - velocity.x / speed * blurDistance * amount,
        top - velocity.y / speed * blurDistance * amount,
        width,
        height,
      );
    }
  }
  if (realisticBlend) {
    ctx.globalAlpha = 0.28;
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(texture.canvas, left, top, width, height);
    ctx.globalAlpha = 0.2;
    ctx.globalCompositeOperation = 'overlay';
    ctx.drawImage(texture.canvas, left, top, width, height);
  }
  ctx.globalAlpha = 0.92;
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(texture.canvas, left, top, width, height);
  ctx.restore();
}

const staticDecalCache = new Map<string, HTMLCanvasElement>();
const STATIC_DECAL_CACHE_LIMIT = 160;
interface StaticSurfaceWoundBitmap {
  signature: string;
  canvas: OffscreenCanvas | HTMLCanvasElement;
  extent: number;
}
const staticSurfaceWoundBitmaps = new Map<number, StaticSurfaceWoundBitmap>();

interface PooledParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  rotation: number;
  alpha: number;
}

// Fixed-capacity scratch objects are reused by the particle passes each frame.
const particlePool: PooledParticle[] = Array.from({ length: 192 }, () => ({ x: 0, y: 0, vx: 0, vy: 0, radius: 0, rotation: 0, alpha: 0 }));

export interface MotionEchoBuffer {
  frames: HTMLCanvasElement[];
  nextIndex: number;
  count: number;
  lastCaptureTime: number;
  lastVideoTime: number;
}

export function createMotionEchoBuffer(): MotionEchoBuffer | null {
  if (typeof document === 'undefined') return null;
  const frames = Array.from({ length: 5 }, () => {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 360;
    return canvas;
  });
  return { frames, nextIndex: 0, count: 0, lastCaptureTime: -Infinity, lastVideoTime: -Infinity };
}

export function captureMotionEchoFrame(buffer: MotionEchoBuffer | null, source: HTMLCanvasElement, videoTime: number): void {
  if (!buffer) return;
  if (videoTime < buffer.lastVideoTime - 0.04) {
    buffer.nextIndex = 0;
    buffer.count = 0;
    buffer.lastCaptureTime = -Infinity;
  }
  buffer.lastVideoTime = videoTime;
  if (videoTime - buffer.lastCaptureTime < 0.065) return;
  const frame = buffer.frames[buffer.nextIndex];
  const context = frame.getContext('2d');
  if (!context) return;
  context.clearRect(0, 0, frame.width, frame.height);
  context.drawImage(source, 0, 0, frame.width, frame.height);
  buffer.nextIndex = (buffer.nextIndex + 1) % buffer.frames.length;
  buffer.count = Math.min(buffer.frames.length, buffer.count + 1);
  buffer.lastCaptureTime = videoTime;
}

function drawStaticDecal(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  mark: VfxMark,
  draw: (target: CanvasRenderingContext2D) => void,
  lighting?: SurfaceLightingSample,
): void {
  const transformedCenter = new DOMPoint(mark.x, mark.y).matrixTransform(ctx.getTransform());
  const extent = mark.vfx === 'bulletHole' ? 56 : 216;
  const key = `${mark.id}:${mark.vfx}:${width}x${height}:${Math.round(mark.x)}:${Math.round(mark.y)}:${mark.presetId ?? ''}`;
  let decal = staticDecalCache.get(key);
  if (!decal) {
    decal = document.createElement('canvas');
    decal.width = extent * 2;
    decal.height = extent * 2;
    const decalCtx = decal.getContext('2d');
    if (!decalCtx) return;
    decalCtx.translate(extent - mark.x, extent - mark.y);
    decalCtx.save();
    decalCtx.globalAlpha = 0.18;
    decalCtx.fillStyle = 'rgba(10, 5, 7, 0.8)';
    decalCtx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    decalCtx.shadowBlur = mark.vfx === 'bulletHole' ? 9 : 7;
    decalCtx.beginPath();
    decalCtx.ellipse(mark.x, mark.y + 2, mark.vfx === 'bulletHole' ? 10 : 15, mark.vfx === 'bulletHole' ? 6 : 9, 0, 0, Math.PI * 2);
    decalCtx.fill();
    decalCtx.restore();
    draw(decalCtx);
    decalCtx.save();
    decalCtx.globalCompositeOperation = 'source-atop';
    for (let grain = 0; grain < 28; grain += 1) {
      const seed = mark.id * 37 + grain * 19 + 711;
      const angle = rnd(seed) * Math.PI * 2;
      const distance = 3 + rnd(seed + 2) * (mark.vfx === 'bulletHole' ? 12 : 22);
      decalCtx.fillStyle = grain % 2 === 0 ? 'rgba(255, 224, 218, 0.12)' : 'rgba(14, 5, 7, 0.14)';
      decalCtx.beginPath();
      decalCtx.arc(mark.x + Math.cos(angle) * distance, mark.y + Math.sin(angle) * distance, 0.25 + rnd(seed + 4) * 0.7, 0, Math.PI * 2);
      decalCtx.fill();
    }
    decalCtx.restore();
    staticDecalCache.set(key, decal);
    if (staticDecalCache.size > STATIC_DECAL_CACHE_LIMIT) {
      const oldestKey = staticDecalCache.keys().next().value;
      if (oldestKey !== undefined) staticDecalCache.delete(oldestKey);
    }
  } else {
    staticDecalCache.delete(key);
    staticDecalCache.set(key, decal);
  }
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = lighting ? 0.64 + (1 - lighting.luminance) * 0.2 : 0.78;
  ctx.drawImage(decal, mark.x - extent, mark.y - extent);
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = lighting ? 0.1 + lighting.highlight * 0.34 : 0.16;
  ctx.drawImage(decal, mark.x - extent, mark.y - extent);
  if (lighting && lighting.highlight > 0.08) {
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = Math.min(0.16, lighting.highlight * 0.2);
    ctx.drawImage(decal, mark.x - extent, mark.y - extent);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = Math.min(0.11, 0.025 + lighting.highlight * 0.14);
    ctx.fillStyle = `rgb(${Math.round(lighting.red)}, ${Math.round(lighting.green)}, ${Math.round(lighting.blue)})`;
    ctx.beginPath();
    const sheenRadius = mark.vfx === 'bulletHole' ? 4 : 11;
    ctx.ellipse(transformedCenter.x + lighting.highlightX, transformedCenter.y + lighting.highlightY, sheenRadius, Math.max(1.2, sheenRadius * 0.23), -0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

interface SurfaceLightingSample {
  red: number;
  green: number;
  blue: number;
  luminance: number;
  highlight: number;
  highlightX: number;
  highlightY: number;
}

function sampleSurfaceLighting(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  sourceFrameCanvas?: HTMLCanvasElement | null,
): SurfaceLightingSample | undefined {
  // Transform local mark point into TRUE screen coordinates (getImageData ignores canvas transform!)
  const screenPoint = new DOMPoint(x, y).matrixTransform(ctx.getTransform());
  const sampleCanvas = sourceFrameCanvas ?? ctx.canvas;
  const sampleCtx = sourceFrameCanvas ? sourceFrameCanvas.getContext('2d') : ctx;
  if (!sampleCtx) return undefined;
  const centerX = Math.round(screenPoint.x);
  const centerY = Math.round(screenPoint.y);
  const left = Math.max(0, Math.min(sampleCanvas.width - 1, centerX - 6));
  const top = Math.max(0, Math.min(sampleCanvas.height - 1, centerY - 6));
  const sampleWidth = Math.max(1, Math.min(13, sampleCanvas.width - left));
  const sampleHeight = Math.max(1, Math.min(13, sampleCanvas.height - top));
  try {
    const pixels = sampleCtx.getImageData(left, top, sampleWidth, sampleHeight).data;
    let red = 0;
    let green = 0;
    let blue = 0;
    let luminance = 0;
    let brightest = 0;
    let brightestX = 0;
    let brightestY = 0;
    let count = 0;
    for (let index = 0; index < pixels.length; index += 4) {
      if (pixels[index + 3] < 32) continue;
      red += pixels[index];
      green += pixels[index + 1];
      blue += pixels[index + 2];
      const value = (pixels[index] * 0.299 + pixels[index + 1] * 0.587 + pixels[index + 2] * 0.114) / 255;
      luminance += value;
      if (value > brightest) {
        brightest = value;
        const pixel = index / 4;
        brightestX = pixel % sampleWidth;
        brightestY = Math.floor(pixel / sampleWidth);
      }
      count += 1;
    }
    if (count === 0) return undefined;
    const averageLuminance = luminance / count;
    return {
      red: red / count,
      green: green / count,
      blue: blue / count,
      luminance: averageLuminance,
      highlight: Math.max(0, brightest - averageLuminance),
      highlightX: brightestX - sampleWidth * 0.5,
      highlightY: brightestY - sampleHeight * 0.5,
    };
  } catch {
    return undefined;
  }
}

function isCachedSurfaceWound(mark: VfxMark): boolean {
  return mark.vfx === 'bulletHole'
    || mark.vfx === 'squibHit'
    || mark.vfx === 'arterialPump'
    || mark.vfx === 'faceWound'
    || mark.vfx === 'greenVeins'
    || mark.vfx === 'blood';
}

function getStaticSurfaceWoundExtent(mark: VfxMark): number {
  if (mark.vfx === 'bulletHole') return 44;
  if (mark.vfx === 'faceWound') return 56;
  if (mark.vfx === 'greenVeins') return 132;
  if (mark.vfx === 'blood') return 96;
  return 72;
}

function createSurfaceWoundCanvas(size: number): OffscreenCanvas | HTMLCanvasElement | null {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(size, size);
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

/** Pre-renders a wound's deterministic geometry once; playback only transforms and blends this bitmap. */
export function prepareStaticSurfaceWound(mark: VfxMark, width: number, height: number): void {
  if (!isCachedSurfaceWound(mark)) return;
  const resolution = Math.max(2, Math.min(3, Math.ceil(Math.max(width, height) / 1440)));
  const extent = getStaticSurfaceWoundExtent(mark);
  const signature = `${mark.vfx}:${mark.presetId ?? ''}:${width}x${height}:${resolution}:rv${getRealVfxAssetsVersion()}`;
  const cached = staticSurfaceWoundBitmaps.get(mark.id);
  if (cached?.signature === signature) return;

  const canvas = createSurfaceWoundCanvas(extent * 2 * resolution);
  const context = canvas?.getContext('2d') as unknown as CanvasRenderingContext2D | null;
  if (!canvas || !context) return;
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.setTransform(resolution, 0, 0, resolution, canvas.width / 2, canvas.height / 2);
  const localMark: VfxMark = {
    ...mark,
    x: 0,
    y: 0,
    scale: 1,
    rotation: 0,
    flipX: false,
    flipY: false,
  };

  switch (mark.vfx) {
    case 'bulletHole':
      drawBulletHole(context, localMark);
      break;
    case 'blood':
      drawWeldedBodyBlood(context, localMark, 0.15, 0);
      break;
    case 'squibHit':
      drawSquibHit(context, localMark, 0.15, 0);
      break;
    case 'arterialPump':
      if (getVfxPresetForMark(mark)?.family === 'double-chest') {
        drawSquibHit(context, { ...localMark, id: mark.id * 2 + 1, x: -14 }, 0.15, 0);
        drawSquibHit(context, { ...localMark, id: mark.id * 2 + 2, x: 14 }, 0.15, 0);
      } else {
        drawSquibHit(context, localMark, 0.15, 0);
      }
      break;
    case 'faceWound': {
      const faceWidth = Math.max(42, Math.min(width * 0.11, height * 0.22));
      drawFaceWound(context, { x: 0, y: 0 }, faceWidth, mark.id);
      break;
    }
    case 'greenVeins': {
      const target: FaceVfxTarget = {
        landmarks: createApproximateFaceLandmarks(localMark, width, height),
        landmarkIndex: -1,
      };
      drawFaceVfx(context, localMark, 0, width, height, target);
      break;
    }
  }
  // Only add synthetic procedural grain specks when real photographic VFX plates are not yet loaded
  const usedRealPlate = (mark.vfx === 'bulletHole' && !!getRealVfxPlate('bulletHole'))
    || (mark.vfx === 'blood' && !!getRealVfxPlate('bloodSplatter'))
    || ((mark.vfx === 'squibHit' || mark.vfx === 'arterialPump' || mark.vfx === 'faceWound') && !!getRealVfxPlate('gunshotWound'));
  if (!usedRealPlate) {
    context.save();
    context.globalCompositeOperation = 'source-atop';
    for (let index = 0; index < 120; index += 1) {
      const seed = getMarkSeed(mark, 11003 + index * 13);
      const x = (rnd(seed + 1) - 0.5) * extent * 1.82;
      const y = (rnd(seed + 2) - 0.5) * extent * 1.82;
      context.fillStyle = index % 2 === 0 ? 'rgba(255, 230, 224, 0.12)' : 'rgba(15, 4, 8, 0.15)';
      context.beginPath();
      context.arc(x, y, 0.22 + rnd(seed + 3) * 0.72, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }
  staticSurfaceWoundBitmaps.set(mark.id, { signature, canvas, extent });
}

/** Keeps cached wound bitmaps scoped to the marks in the current project. */
export function retainStaticSurfaceWounds(marks: readonly VfxMark[]): void {
  const activeIds = new Set(marks.filter(isCachedSurfaceWound).map((mark) => mark.id));
  for (const id of staticSurfaceWoundBitmaps.keys()) {
    if (!activeIds.has(id)) staticSurfaceWoundBitmaps.delete(id);
  }
}

function drawCachedSurfaceWound(
  ctx: CanvasRenderingContext2D,
  mark: VfxMark,
  elapsed: number,
  width: number,
  height: number,
  realisticBlend: boolean,
  particleBudget = 30,
  velocity: { x: number; y: number } = { x: 0, y: 0 },
  sourceFrameCanvas?: HTMLCanvasElement | null,
): number {
  const hasInitialBurst = mark.vfx === 'blood' || mark.vfx === 'squibHit';
  if (hasInitialBurst && elapsed < 0.15) {
    return drawWeldedBodyBurst(ctx, mark, elapsed, particleBudget);
  }

  prepareStaticSurfaceWound(mark, width, height);
  const wound = staticSurfaceWoundBitmaps.get(mark.id);
  if (!wound) return 0;
  const lighting = realisticBlend ? sampleSurfaceLighting(ctx, mark.x, mark.y, sourceFrameCanvas) : undefined;
  const speed = Math.hypot(velocity.x, velocity.y);
  const blurStep = speed > 28 ? Math.min(wound.extent * 0.14, speed / 34) : 0;
  const isDarkSurface = (lighting?.luminance ?? 0.45) < 0.28;
  ctx.save();
  if (blurStep > 0) {
    ctx.filter = `blur(${Math.min(2.0, blurStep * 0.16)}px)`;
    ctx.globalCompositeOperation = realisticBlend && !isDarkSurface ? 'multiply' : 'source-over';
    for (let index = 2; index >= 1; index -= 1) {
      ctx.globalAlpha = 0.08 / index;
      ctx.drawImage(
        wound.canvas,
        mark.x - wound.extent - velocity.x / 36 * index,
        mark.y - wound.extent - velocity.y / 36 * index,
        wound.extent * 2,
        wound.extent * 2,
      );
    }
    ctx.filter = 'none';
  }
  // Crisp, single-piece surface-integrated composite (no wobbly jelly strips or pink sticker glow!)
  if (realisticBlend) {
    if (isDarkSurface) {
      // On dark clothes/shadows: subtle dark crimson absorption so wound reads naturally without vanishing
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.78;
      ctx.drawImage(wound.canvas, mark.x - wound.extent, mark.y - wound.extent, wound.extent * 2, wound.extent * 2);
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.35;
      ctx.drawImage(wound.canvas, mark.x - wound.extent, mark.y - wound.extent, wound.extent * 2, wound.extent * 2);
    } else {
      // On skin/light fabric: true multiply soak lets underlying cloth folds & skin pores show right through!
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.88;
      ctx.drawImage(wound.canvas, mark.x - wound.extent, mark.y - wound.extent, wound.extent * 2, wound.extent * 2);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.34;
      ctx.drawImage(wound.canvas, mark.x - wound.extent, mark.y - wound.extent, wound.extent * 2, wound.extent * 2);
    }
    // Tiny scene-matched wet catchlight along real light direction (never a static pink oval)
    if (lighting && lighting.highlight > 0.06 && (mark.vfx === 'blood' || mark.vfx === 'squibHit' || mark.vfx === 'arterialPump' || mark.vfx === 'faceWound')) {
      const lx = mark.x + Math.max(-6, Math.min(6, lighting.highlightX));
      const ly = mark.y + Math.max(-5, Math.min(5, lighting.highlightY));
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = Math.min(0.16, lighting.highlight * 0.24);
      ctx.fillStyle = `rgb(${Math.min(255, Math.round(lighting.red * 0.9 + 30))}, ${Math.min(255, Math.round(lighting.green * 0.65 + 14))}, ${Math.min(255, Math.round(lighting.blue * 0.6 + 14))})`;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 4.2, 1.4, -0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.drawImage(wound.canvas, mark.x - wound.extent, mark.y - wound.extent, wound.extent * 2, wound.extent * 2);
  }
  ctx.restore();
  return 0;
}

let heatHazeCanvas: HTMLCanvasElement | null = null;
let heatHazeCtx: CanvasRenderingContext2D | null = null;

/**
 * Turbulent Displace / Heat Haze distortion over background canvas pixels
 * right behind active Fire, Lightning, Aura, and Energy powers.
 */
export function drawHeatHazeDisplacement(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  elapsed: number,
  seed: number,
  strength = 4.2,
  canvasWidth = ctx.canvas.width,
  canvasHeight = ctx.canvas.height,
): void {
  if (typeof document === 'undefined' || strength <= 0.1 || radius < 16) return;
  const r = Math.min(180, Math.round(radius));
  const left = Math.max(0, Math.floor(x - r));
  const top = Math.max(0, Math.floor(y - r));
  const right = Math.min(canvasWidth, Math.ceil(x + r));
  const bottom = Math.min(canvasHeight, Math.ceil(y + r));
  const roiW = right - left;
  const roiH = bottom - top;
  if (roiW < 12 || roiH < 12) return;

  if (!heatHazeCanvas) {
    heatHazeCanvas = document.createElement('canvas');
    heatHazeCtx = heatHazeCanvas.getContext('2d');
  }
  if (!heatHazeCtx) return;
  if (heatHazeCanvas.width !== roiW || heatHazeCanvas.height !== roiH) {
    heatHazeCanvas.width = roiW;
    heatHazeCanvas.height = roiH;
  }

  heatHazeCtx.setTransform(1, 0, 0, 1, 0, 0);
  heatHazeCtx.clearRect(0, 0, roiW, roiH);
  heatHazeCtx.drawImage(ctx.canvas, left, top, roiW, roiH, 0, 0, roiW, roiH);

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.92, 0, Math.PI * 2);
  ctx.clip();

  const bandHeight = 4;
  for (let sy = 0; sy < roiH; sy += bandHeight) {
    const ny = (top + sy - y) / Math.max(1, r);
    const falloff = Math.max(0, 1 - ny * ny);
    if (falloff <= 0.02) continue;
    const wave = Math.sin(ny * 7.5 - elapsed * 18 + seed * 0.17) * 0.65
      + Math.sin(ny * 15.3 - elapsed * 29 + seed * 0.43) * 0.35;
    const offsetX = wave * strength * falloff;
    ctx.drawImage(
      heatHazeCanvas,
      0,
      sy,
      roiW,
      bandHeight,
      left + offsetX,
      top + sy,
      roiW,
      bandHeight,
    );
  }
  ctx.restore();
}

let cinemaSourceCanvas: HTMLCanvasElement | null = null;
let cinemaBlurCanvas: HTMLCanvasElement | null = null;
let cinemaSubjectCanvas: HTMLCanvasElement | null = null;

function resizeCanvas(canvas: HTMLCanvasElement | null, width: number, height: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  canvas ??= document.createElement('canvas');
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  return canvas;
}

function copySourceFrame(ctx: CanvasRenderingContext2D, width: number, height: number): HTMLCanvasElement | null {
  cinemaSourceCanvas = resizeCanvas(cinemaSourceCanvas, width, height);
  const sourceContext = cinemaSourceCanvas?.getContext('2d');
  if (!cinemaSourceCanvas || !sourceContext) return null;
  sourceContext.setTransform(1, 0, 0, 1, 0, 0);
  sourceContext.clearRect(0, 0, width, height);
  sourceContext.drawImage(ctx.canvas, 0, 0);
  return cinemaSourceCanvas;
}

function makeSubjectCutout(source: HTMLCanvasElement, subjectMask: HTMLCanvasElement, width: number, height: number, edgeBlur = 1.2): HTMLCanvasElement | null {
  cinemaSubjectCanvas = resizeCanvas(cinemaSubjectCanvas, width, height);
  const subjectContext = cinemaSubjectCanvas?.getContext('2d');
  if (!cinemaSubjectCanvas || !subjectContext) return null;
  subjectContext.setTransform(1, 0, 0, 1, 0, 0);
  subjectContext.clearRect(0, 0, width, height);
  subjectContext.drawImage(source, 0, 0, width, height);
  subjectContext.globalCompositeOperation = 'destination-in';
  subjectContext.filter = `blur(${Math.max(0, edgeBlur)}px)`;
  subjectContext.drawImage(subjectMask, 0, 0, width, height);
  subjectContext.filter = 'none';
  subjectContext.globalCompositeOperation = 'source-over';
  return cinemaSubjectCanvas;
}

function drawCinemaBokeh(ctx: CanvasRenderingContext2D, width: number, height: number, subjectMask?: HTMLCanvasElement | null): void {
  if (!subjectMask) return;
  const source = copySourceFrame(ctx, width, height);
  cinemaBlurCanvas = resizeCanvas(cinemaBlurCanvas, width, height);
  const blurContext = cinemaBlurCanvas?.getContext('2d');
  const subject = source ? makeSubjectCutout(source, subjectMask, width, height) : null;
  if (!source || !blurContext || !cinemaBlurCanvas || !subject) return;
  blurContext.setTransform(1, 0, 0, 1, 0, 0);
  blurContext.clearRect(0, 0, width, height);
  blurContext.filter = `blur(${Math.max(10, Math.min(26, width * 0.018))}px) saturate(1.12)`;
  blurContext.drawImage(source, 0, 0);
  blurContext.filter = 'none';
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.drawImage(cinemaBlurCanvas, 0, 0);
  ctx.drawImage(subject, 0, 0);
  // A gentle lens vignette keeps the segmented subject grounded in the softened scene.
  const focus = ctx.createRadialGradient(width * 0.5, height * 0.52, Math.min(width, height) * 0.18, width * 0.5, height * 0.52, Math.max(width, height) * 0.72);
  focus.addColorStop(0, 'rgba(10,18,30,0)');
  focus.addColorStop(1, 'rgba(7,12,24,0.18)');
  ctx.fillStyle = focus;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

function drawClonedSubject(ctx: CanvasRenderingContext2D, mark: VfxMark, width: number, height: number, subjectMask?: HTMLCanvasElement | null): void {
  if (!subjectMask) return;
  const source = copySourceFrame(ctx, width, height);
  if (!source) return;
  const subject = makeSubjectCutout(source, subjectMask, width, height, mark.rotoMode === 'refineEdge' ? 2.4 : 0.8);
  if (!subject) return;
  if (mark.rotoMode) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.drawImage(subject, mark.x - (mark.rotoAnchorX ?? mark.x), mark.y - (mark.rotoAnchorY ?? mark.y));
    ctx.restore();
    return;
  }
  const offsetX = (mark.x < width * 0.5 ? 1 : -1) * width * 0.27;
  const splitX = Math.max(0, Math.min(width, mark.x));
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 0.94;
  ctx.drawImage(subject, offsetX, 0);
  ctx.globalAlpha = 0.6;
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = '#c4b5fd';
  ctx.shadowColor = '#a78bfa';
  ctx.shadowBlur = 20;
  ctx.fillRect(splitX - 1, 0, 2, height);
  ctx.restore();
}

function drawSpeedEcho(ctx: CanvasRenderingContext2D, mark: VfxMark, elapsed: number, buffer: MotionEchoBuffer | null | undefined, width: number, height: number): void {
  if (buffer?.count) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'screen';
    ctx.filter = 'blur(1.2px)';
    for (let age = Math.min(4, buffer.count) - 1; age >= 0; age -= 1) {
      const index = (buffer.nextIndex - 1 - age + buffer.frames.length) % buffer.frames.length;
      ctx.globalAlpha = 0.075 + (1 - age / 5) * 0.09;
      ctx.drawImage(buffer.frames[index], 0, 0, width, height);
    }
    ctx.filter = 'none';
    ctx.restore();
  }
  const fade = Math.max(0, 1 - elapsed / 2.4);
  if (fade <= 0) return;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = fade * 0.8;
  ctx.strokeStyle = '#67e8f9';
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur = 16;
  ctx.lineWidth = 2.4;
  const seed = getMarkSeed(mark, 9203);
  for (let arc = 0; arc < 3; arc += 1) {
    const endX = Math.max(0, Math.min(width, mark.x - 32 - arc * 24));
    const endY = mark.y + (arc - 1) * 42 + Math.sin(elapsed * 20 + arc) * 8;
    ctx.beginPath();
    ctx.moveTo(mark.x, mark.y + (arc - 1) * 15);
    for (let step = 1; step <= 7; step += 1) {
      const t = step / 7;
      const x = mark.x + (endX - mark.x) * t;
      const y = mark.y + (endY - mark.y) * t + (rnd(seed + arc * 31 + step * 7) - 0.5) * 32;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawMuzzleRelighting(ctx: CanvasRenderingContext2D, mark: VfxMark, elapsed: number, width: number, height: number, faces: FaceLandmarkPoint[][]): void {
  const shotCount = getBurstShotCount(mark.burstMode);
  const interval = getBurstShotInterval(mark.weapon ?? 'pistol9mm');
  const shotIndex = Math.max(0, Math.min(shotCount - 1, Math.round(elapsed / interval)));
  const shotAge = Math.abs(elapsed - shotIndex * interval);
  const strength = Math.max(0, 1 - shotAge / 0.22);
  if (strength <= 0 || (elapsed > (shotCount - 1) * interval + 0.22)) return;
  const weapon = mark.weapon ?? 'pistol9mm';
  const silenced = weapon === 'silenced';
  const plasmaVent = weapon === 'sciFiLaser' || weapon === 'sciFiPlasma';
  const instantFlash = shotAge < 0.068 ? Math.max(0, 1 - shotAge / 0.068) : 0;
  const firingAngle = mark.firingAngle ?? 'right';
  const isFront = firingAngle === 'front';
  const angleByDirection: Record<FiringAngle, number> = { front: 0, side: 0, left: Math.PI, right: 0, back: Math.PI, topDown: Math.PI / 2 };
  const angle = angleByDirection[firingAngle];
  const offsetDist = isFront ? 0 : firingAngle === 'back' ? 40 : 110;
  const lightX = mark.x + Math.cos(angle) * offsetDist;
  const lightY = mark.y + Math.sin(angle) * offsetDist;
  const relightMul = silenced ? 0.28 : 1;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = 0.56 * strength * relightMul;
  const glow = ctx.createRadialGradient(mark.x, mark.y, 2, lightX, lightY, isFront ? 290 : 275);
  glow.addColorStop(0, plasmaVent ? 'rgba(207,250,254,0.9)' : 'rgba(255,245,198,0.9)');
  glow.addColorStop(0.32, plasmaVent ? 'rgba(56,189,248,0.44)' : 'rgba(255,166,74,0.44)');
  glow.addColorStop(1, plasmaVent ? 'rgba(14,165,233,0)' : 'rgba(255,104,34,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(lightX, lightY, isFront ? 245 : 275, isFront ? 245 : 165, angle, 0, Math.PI * 2);
  ctx.fill();

  // Instant 1-2 frame illumination flash (color-dodge + overlay) over clothes & nearby environment
  if (instantFlash > 0 && !silenced) {
    const envRadius = Math.max(240, Math.min(width, height) * 0.62);
    const envGlow = ctx.createRadialGradient(mark.x, mark.y, 4, mark.x, mark.y, envRadius);
    envGlow.addColorStop(0, plasmaVent ? `rgba(186,230,253,${0.48 * instantFlash})` : `rgba(255,228,175,${0.5 * instantFlash})`);
    envGlow.addColorStop(0.42, plasmaVent ? `rgba(34,211,238,${0.22 * instantFlash})` : `rgba(255,152,66,${0.24 * instantFlash})`);
    envGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'color-dodge';
    ctx.fillStyle = envGlow;
    ctx.beginPath();
    ctx.arc(mark.x, mark.y, envRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = plasmaVent ? `rgba(125,211,252,${0.22 * instantFlash})` : `rgba(255,190,110,${0.24 * instantFlash})`;
    ctx.fillRect(0, 0, width, height);
  }

  for (const face of faces) {
    if (!face.length) continue;
    let left = width; let right = 0; let top = height; let bottom = 0;
    for (const point of face) {
      left = Math.min(left, point.x); right = Math.max(right, point.x);
      top = Math.min(top, point.y); bottom = Math.max(bottom, point.y);
    }
    const centerX = (left + right) * 0.5;
    const centerY = (top + bottom) * 0.5;
    if (Math.hypot(centerX - mark.x, centerY - mark.y) > 340) continue;
    const faceRadius = Math.max(42, (right - left) * 0.78);
    const faceGlow = ctx.createRadialGradient(centerX, centerY, 1, centerX, centerY, faceRadius);
    faceGlow.addColorStop(0, plasmaVent ? 'rgba(207,250,254,0.62)' : 'rgba(255,224,162,0.62)');
    faceGlow.addColorStop(0.58, plasmaVent ? 'rgba(34,211,238,0.24)' : 'rgba(255,134,52,0.24)');
    faceGlow.addColorStop(1, 'rgba(255,90,30,0)');
    ctx.globalCompositeOperation = instantFlash > 0 ? 'color-dodge' : 'screen';
    ctx.globalAlpha = 0.65 * strength;
    ctx.fillStyle = faceGlow;
    ctx.beginPath();
    ctx.ellipse(centerX, centerY, Math.max(32, (right - left) * 0.74), Math.max(38, (bottom - top) * 0.68), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

const vfxCompositeLayers = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
const vfxOcclusionMattes = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();

function getVfxCompositeLayer(canvas: HTMLCanvasElement, width: number, height: number): HTMLCanvasElement {
  let layer = vfxCompositeLayers.get(canvas);
  if (!layer) {
    layer = canvas.ownerDocument.createElement('canvas');
    vfxCompositeLayers.set(canvas, layer);
  }
  if (layer.width !== width || layer.height !== height) {
    layer.width = width;
    layer.height = height;
  }
  return layer;
}

function applyBakedOcclusionMask(
  layerContext: CanvasRenderingContext2D,
  outputCanvas: HTMLCanvasElement,
  mask: VfxOcclusionMask,
  mesh: VfxPlanarMesh,
  centerX: number,
  centerY: number,
): void {
  if (!mask.data.some((value) => value > 0)) return;
  let matte = vfxOcclusionMattes.get(outputCanvas);
  if (!matte) {
    matte = outputCanvas.ownerDocument.createElement('canvas');
    vfxOcclusionMattes.set(outputCanvas, matte);
  }
  if (matte.width !== mask.width || matte.height !== mask.height) {
    matte.width = mask.width;
    matte.height = mask.height;
  }
  const matteContext = matte.getContext('2d');
  if (!matteContext) return;
  const pixels = matteContext.createImageData(mask.width, mask.height);
  for (let index = 0; index < mask.width * mask.height; index += 1) {
    const pixel = index * 4;
    pixels.data[pixel] = 255;
    pixels.data[pixel + 1] = 255;
    pixels.data[pixel + 2] = 255;
    pixels.data[pixel + 3] = Math.max(0, Math.min(255, mask.data[index] ?? 0));
  }
  matteContext.putImageData(pixels, 0, 0);
  layerContext.save();
  layerContext.globalCompositeOperation = 'destination-in';
  layerContext.drawImage(
    matte,
    centerX - mesh.spanX * 0.5,
    centerY - mesh.spanY * 0.5,
    mesh.spanX,
    mesh.spanY,
  );
  layerContext.restore();
}

function drawWarpedTriangle(
  ctx: CanvasRenderingContext2D,
  source: HTMLCanvasElement,
  sourcePoints: Array<{ x: number; y: number }>,
  targetPoints: Array<{ x: number; y: number }>,
): void {
  const [sourceA, sourceB, sourceC] = sourcePoints;
  const [targetA, targetB, targetC] = targetPoints;
  if (!sourceA || !sourceB || !sourceC || !targetA || !targetB || !targetC) return;
  const determinant = (sourceB.x - sourceA.x) * (sourceC.y - sourceA.y)
    - (sourceC.x - sourceA.x) * (sourceB.y - sourceA.y);
  if (Math.abs(determinant) < 0.0001) return;
  const a = ((targetB.x - targetA.x) * (sourceC.y - sourceA.y)
    - (targetC.x - targetA.x) * (sourceB.y - sourceA.y)) / determinant;
  const c = ((targetC.x - targetA.x) * (sourceB.x - sourceA.x)
    - (targetB.x - targetA.x) * (sourceC.x - sourceA.x)) / determinant;
  const b = ((targetB.y - targetA.y) * (sourceC.y - sourceA.y)
    - (targetC.y - targetA.y) * (sourceB.y - sourceA.y)) / determinant;
  const d = ((targetC.y - targetA.y) * (sourceB.x - sourceA.x)
    - (targetB.y - targetA.y) * (sourceC.x - sourceA.x)) / determinant;
  const e = targetA.x - a * sourceA.x - c * sourceA.y;
  const f = targetA.y - b * sourceA.x - d * sourceA.y;
  const sourceLeft = Math.max(0, Math.floor(Math.min(sourceA.x, sourceB.x, sourceC.x)) - 1);
  const sourceTop = Math.max(0, Math.floor(Math.min(sourceA.y, sourceB.y, sourceC.y)) - 1);
  const sourceRight = Math.min(source.width, Math.ceil(Math.max(sourceA.x, sourceB.x, sourceC.x)) + 1);
  const sourceBottom = Math.min(source.height, Math.ceil(Math.max(sourceA.y, sourceB.y, sourceC.y)) + 1);
  const sourceWidth = sourceRight - sourceLeft;
  const sourceHeight = sourceBottom - sourceTop;
  if (sourceWidth <= 0 || sourceHeight <= 0) return;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(targetA.x, targetA.y);
  ctx.lineTo(targetB.x, targetB.y);
  ctx.lineTo(targetC.x, targetC.y);
  ctx.closePath();
  ctx.clip();
  ctx.setTransform(a, b, c, d, e, f);
  ctx.drawImage(source, sourceLeft, sourceTop, sourceWidth, sourceHeight, sourceLeft, sourceTop, sourceWidth, sourceHeight);
  ctx.restore();
}

const puppetWarpLayers = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
const paintStrokeLayers = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();

function getCanvasLayer(
  cache: WeakMap<HTMLCanvasElement, HTMLCanvasElement>,
  output: HTMLCanvasElement,
  width: number,
  height: number,
): HTMLCanvasElement {
  let layer = cache.get(output);
  if (!layer) {
    layer = document.createElement('canvas');
    cache.set(output, layer);
  }
  if (layer.width !== width || layer.height !== height) {
    layer.width = width;
    layer.height = height;
  }
  return layer;
}

function applyPuppetPinDeformation(
  outputContext: CanvasRenderingContext2D,
  marks: VfxMark[],
  videoTime: number,
  width: number,
  height: number,
): void {
  const activePins = marks.filter((mark) => mark.vfx === 'puppetPin' && mark.puppetPin
    && videoTime >= mark.time && videoTime <= mark.time + getVfxMarkDuration(mark))
    .map((mark) => ({ mark, pin: mark.puppetPin!, transform: getVfxMarkTransformAtTime(mark, videoTime) }));
  if (activePins.length === 0 || !activePins.some(({ pin, transform }) => Math.hypot(transform.x - pin.restX, transform.y - pin.restY) > 0.5)) return;

  const layer = getCanvasLayer(puppetWarpLayers, outputContext.canvas, width, height);
  const layerContext = layer.getContext('2d');
  if (!layerContext) return;
  layerContext.setTransform(1, 0, 0, 1, 0, 0);
  layerContext.clearRect(0, 0, width, height);
  layerContext.drawImage(outputContext.canvas, 0, 0);

  const influenceRadius = Math.max(48, Math.min(width, height) * 0.42);
  const points: VfxPlanarMesh['points'] = [];
  for (let row = 0; row < 4; row += 1) {
    for (let column = 0; column < 4; column += 1) {
      const sourceX = column / 3 * width;
      const sourceY = row / 3 * height;
      let weightedX = 0;
      let weightedY = 0;
      let totalWeight = 0;
      let rigidity = 0;
      for (const { pin, transform } of activePins) {
        const dx = sourceX - pin.restX;
        const dy = sourceY - pin.restY;
        const weight = Math.exp(-(dx * dx + dy * dy) / (2 * influenceRadius * influenceRadius));
        if (pin.kind === 'position' || pin.kind === 'bend' || pin.kind === 'overlap') {
          const strength = pin.kind === 'bend' ? 0.68 : pin.kind === 'overlap' ? 0.82 : 1;
          weightedX += (transform.x - pin.restX) * weight * strength;
          weightedY += (transform.y - pin.restY) * weight * strength;
          totalWeight += weight;
        } else if (pin.kind === 'starch') {
          rigidity = Math.max(rigidity, weight);
        }
      }
      const rigidityFactor = 1 - Math.min(0.92, rigidity * 0.92);
      const limit = Math.max(width, height) * 0.18;
      const displacementX = Math.max(-limit, Math.min(limit, weightedX / Math.max(1, totalWeight) * rigidityFactor));
      const displacementY = Math.max(-limit, Math.min(limit, weightedY / Math.max(1, totalWeight) * rigidityFactor));
      points.push([sourceX + displacementX, sourceY + displacementY]);
    }
  }

  outputContext.save();
  outputContext.setTransform(1, 0, 0, 1, 0, 0);
  outputContext.clearRect(0, 0, width, height);
  compositeVfxMesh(outputContext, layer, { columns: 4, rows: 4, spanX: width, spanY: height, points }, width / 2, height / 2);
  outputContext.restore();
}

function drawPuppetPin(ctx: CanvasRenderingContext2D, mark: VfxMark): void {
  const kind = mark.puppetPin?.kind ?? 'position';
  const color = kind === 'starch' ? '#fbbf24' : kind === 'overlap' ? '#60a5fa' : kind === 'bend' ? '#c084fc' : '#f0abfc';
  const glyph = kind === 'starch' ? 'S' : kind === 'overlap' ? 'O' : kind === 'bend' ? 'B' : 'P';
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = '#111827';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(mark.x, mark.y + 4);
  ctx.lineTo(mark.x, mark.y + 17);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(mark.x, mark.y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 10px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(glyph, mark.x, mark.y + 0.5);
  ctx.restore();
}

function drawPaintStrokes(
  outputContext: CanvasRenderingContext2D,
  source: HTMLCanvasElement,
  marks: VfxMark[],
  videoTime: number,
  width: number,
  height: number,
): void {
  const strokes = marks.filter((mark) => mark.vfx === 'paintStroke' && mark.paintStroke
    && videoTime >= mark.time && videoTime <= mark.time + getVfxMarkDuration(mark));
  if (strokes.length === 0) return;
  const layer = getCanvasLayer(paintStrokeLayers, outputContext.canvas, width, height);
  const context = layer.getContext('2d');
  if (!context) return;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, width, height);

  for (const sourceMark of strokes) {
    const stroke = sourceMark.paintStroke;
    if (!stroke?.points.length) continue;
    const transform = getVfxMarkTransformAtTime(sourceMark, videoTime);
    const mark = { ...sourceMark, ...transform };
    context.save();
    applyVfxTransform(context, mark);
    context.globalCompositeOperation = stroke.mode === 'eraser' ? 'destination-out' : 'source-over';
    context.strokeStyle = stroke.color;
    context.fillStyle = stroke.color;
    context.lineWidth = Math.max(1, stroke.radius * 2);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.beginPath();
    context.moveTo(stroke.points[0].x, stroke.points[0].y);
    if (stroke.points.length === 1) {
      context.arc(stroke.points[0].x, stroke.points[0].y, Math.max(1, stroke.radius), 0, Math.PI * 2);
    } else {
      for (let index = 1; index < stroke.points.length; index += 1) context.lineTo(stroke.points[index].x, stroke.points[index].y);
    }
    if (stroke.mode === 'cloneStamp') {
      context.clip();
      context.drawImage(source, stroke.sourceOffsetX ?? 0, stroke.sourceOffsetY ?? 0);
    } else if (stroke.points.length === 1) context.fill();
    else context.stroke();
    context.restore();
  }

  outputContext.save();
  outputContext.setTransform(1, 0, 0, 1, 0, 0);
  outputContext.globalAlpha = 1;
  outputContext.globalCompositeOperation = 'source-over';
  outputContext.drawImage(layer, 0, 0);
  outputContext.restore();
}

function compositeVfxMesh(
  outputContext: CanvasRenderingContext2D,
  layer: HTMLCanvasElement,
  mesh: VfxPlanarMesh,
  sourceCenterX: number,
  sourceCenterY: number,
): void {
  const sourcePoint = (column: number, row: number) => ({
    x: sourceCenterX - mesh.spanX * 0.5 + column / 3 * mesh.spanX,
    y: sourceCenterY - mesh.spanY * 0.5 + row / 3 * mesh.spanY,
  });
  const targetPoint = (column: number, row: number) => {
    const point = mesh.points[row * 4 + column];
    return point ? { x: point[0], y: point[1] } : { x: sourceCenterX, y: sourceCenterY };
  };
  outputContext.save();
  outputContext.setTransform(1, 0, 0, 1, 0, 0);
  outputContext.globalAlpha = 1;
  outputContext.globalCompositeOperation = 'source-over';
  for (let row = 0; row < 3; row += 1) {
    for (let column = 0; column < 3; column += 1) {
      const sourceTopLeft = sourcePoint(column, row);
      const sourceTopRight = sourcePoint(column + 1, row);
      const sourceBottomRight = sourcePoint(column + 1, row + 1);
      const sourceBottomLeft = sourcePoint(column, row + 1);
      const targetTopLeft = targetPoint(column, row);
      const targetTopRight = targetPoint(column + 1, row);
      const targetBottomRight = targetPoint(column + 1, row + 1);
      const targetBottomLeft = targetPoint(column, row + 1);
      drawWarpedTriangle(outputContext, layer, [sourceTopLeft, sourceTopRight, sourceBottomRight], [targetTopLeft, targetTopRight, targetBottomRight]);
      drawWarpedTriangle(outputContext, layer, [sourceTopLeft, sourceBottomRight, sourceBottomLeft], [targetTopLeft, targetBottomRight, targetBottomLeft]);
    }
  }
  outputContext.restore();
}

/** Dibuja todas las marcas VFX activas para el segundo actual del video. */
export function drawVfxMarks(frame: VfxFrame): void {
  const { ctx: outputContext, width, height, marks, videoTime, pendingTelekinesis, selectedMarkId, showSelection, faceTargets, bodyTargets, surfaceTargets, velocities, selectionTransform, subjectMask, motionEchoBuffer, faceLandmarks = [], poseLandmarks = [], sourceFrameCanvas, skipMochaIds } = frame;
  applyPuppetPinDeformation(outputContext, marks, videoTime, width, height);
  let ctx = outputContext;
  // The trajectories are derived from the playhead time and allocate no particle objects.
  // These per-frame budgets bound work while settled pools remain rendered at their fixed marks.
  let bloodParticleBudget = 120;
  let squibParticleBudget = 72;
  for (const sourceMark of marks) {
    if (skipMochaIds?.has(sourceMark.id)) continue;
    const transform = getVfxMarkTransformAtTime(sourceMark, videoTime);
    const m = { ...sourceMark, ...transform };
    const canUseBodyTarget = isBodyAnchorLive(sourceMark);
    const canUseTrackTargets = canUseBodyTarget || (!sourceMark.mochaTrack && !hasVfxMotionKeyframes(sourceMark) && !isStaticLockedWoundVfx(sourceMark.vfx));
    // AI Body Skeleton lock takes priority over flat optical patches so effects stay glued to moving people!
    const bodyTarget = canUseBodyTarget ? bodyTargets?.get(sourceMark.id) : undefined;
    const surfaceTarget = bodyTarget || !canUseTrackTargets ? undefined : surfaceTargets?.get(sourceMark.id);
    const activeTarget = bodyTarget ?? surfaceTarget;
    const keyframeVelocity = getVfxMarkVelocityAtTime(sourceMark, videoTime);
    const velocity = velocities?.get(sourceMark.id) ?? keyframeVelocity;
    const rawElapsed = videoTime - m.time;
    if (rawElapsed < 0) continue;
    if (m.vfx === 'title') {
      if (!m.title || rawElapsed > m.title.duration) continue;
      ctx.save();
      if (selectionTransform) ctx.transform(selectionTransform.a, selectionTransform.b, selectionTransform.c, selectionTransform.d, selectionTransform.e, selectionTransform.f);
      applyVfxTransform(ctx, m);
      drawTitleMark(ctx, m, rawElapsed, width, height);
      ctx.restore();
      continue;
    }
    const nominalDuration = getVfxNominalDuration(m.vfx);
    const duration = getVfxMarkDuration(m);
    if (rawElapsed > duration) continue;
    const e = Number.isFinite(nominalDuration) && Number.isFinite(duration)
      ? Math.min(nominalDuration * 0.999, rawElapsed / Math.max(0.2, duration) * nominalDuration)
      : rawElapsed;
    const mesh = transform.mesh;
    let meshLayer: HTMLCanvasElement | null = null;
    if (mesh && mesh.points.length === 16) {
      meshLayer = getVfxCompositeLayer(outputContext.canvas, width, height);
      const meshContext = meshLayer.getContext('2d');
      if (meshContext) {
        meshContext.setTransform(1, 0, 0, 1, 0, 0);
        meshContext.clearRect(0, 0, width, height);
        ctx = meshContext;
        m.x = sourceMark.x;
        m.y = sourceMark.y;
        m.scale = sourceMark.scale ?? 1;
        m.rotation = sourceMark.rotation ?? 0;
        m.affine = undefined;
      } else {
        meshLayer = null;
        ctx = outputContext;
      }
    } else {
      ctx = outputContext;
    }
    const heatHazeTarget = activeTarget ?? { x: m.x, y: m.y };
    const heatHazeScale = Math.max(0.4, Math.min(2.5, m.scale ?? 1));
    if (!meshLayer) {
      let hazeRadius = 0;
      let hazeStrength = 0;
      if (m.vfx === 'explosion' && e <= 1.2) {
        hazeRadius = 155 * heatHazeScale;
        hazeStrength = Math.max(0, (1 - e / 1.2) * 5.8);
      } else if (m.vfx === 'fireSparks') {
        hazeRadius = 115 * heatHazeScale;
        hazeStrength = 3.8;
      } else if (m.vfx === 'aura') {
        hazeRadius = 140 * heatHazeScale;
        hazeStrength = 3.2;
      } else if (m.vfx === 'lightning' && e <= 0.95) {
        hazeRadius = 135 * heatHazeScale;
        hazeStrength = Math.max(0, (1 - e / 0.95) * 4.5);
      } else if (m.vfx === 'bodyElectricity') {
        hazeRadius = 110 * heatHazeScale;
        hazeStrength = 2.6;
      } else if (m.vfx === 'energyBlade' && e <= 2.8) {
        hazeRadius = 105 * heatHazeScale;
        hazeStrength = 3.0;
      } else if (m.vfx === 'laserBeam' && e <= 0.8) {
        hazeRadius = 120 * heatHazeScale;
        hazeStrength = Math.max(0, (1 - e / 0.8) * 4.2);
      }
      if (hazeRadius > 0 && hazeStrength > 0.2) {
        drawHeatHazeDisplacement(outputContext, heatHazeTarget.x, heatHazeTarget.y, hazeRadius, e, m.id * 17, hazeStrength, width, height);
      }
    }
    ctx.save();
    if (m.opacity !== undefined && m.opacity < 0.999) {
      ctx.globalAlpha = Math.max(0.05, Math.min(1, m.opacity));
    }
    if (m.blendMode && m.blendMode !== 'normal') {
      ctx.globalCompositeOperation = m.blendMode;
    }
    applyVfxTransform(ctx, m, activeTarget);
    const realisticBlend = m.realisticBlend ?? frame.automaticEffectIntegration ?? true;
    switch (m.vfx) {
      case 'muzzle':
        if (e <= 2.4) {
          drawMuzzle(ctx, m, e, width, height, velocity);
          if (frame.muzzleRelightingEnabled) drawMuzzleRelighting(ctx, m, e, width, height, faceLandmarks);
          const heavyWeapon = m.weapon === 'assaultRifle' || m.weapon === 'shotgun' || m.weapon === 'sniper';
          const pairedFlare = marks.some((candidate) => candidate.vfx === 'lensFlare' && Math.abs(candidate.time - m.time) < 0.12 && Math.hypot(candidate.x - m.x, candidate.y - m.y) < 80);
          if (heavyWeapon && !pairedFlare && e <= 0.82) drawLensFlare(ctx, { ...m, vfx: 'lensFlare' }, e, width, height);
        }
        break;
      case 'bulletHole':
        drawCachedSurfaceWound(ctx, m, rawElapsed, width, height, realisticBlend, 0, velocity, sourceFrameCanvas);
        break;
      case 'teleport':
        if (e <= 1) drawTeleport(ctx, m.x, m.y, e, width, height);
        break;
      case 'impact':
        if (e <= 0.6) drawImpact(ctx, m.x, m.y, e, width, height);
        break;
      case 'explosion':
        if (e <= 1.2) {
          drawExplosion(ctx, m, e, width, height);
          const pairedFlare = marks.some((candidate) => candidate.vfx === 'lensFlare' && Math.abs(candidate.time - m.time) < 0.12 && Math.hypot(candidate.x - m.x, candidate.y - m.y) < 80);
          if (!pairedFlare && e <= 0.82) drawLensFlare(ctx, { ...m, vfx: 'lensFlare' }, e, width, height);
        }
        break;
      case 'aura':
        drawAura(ctx, m.x, m.y, e, velocity);
        break;
      case 'telekinesis':
        drawTelekinesis(ctx, m, e);
        break;
      case 'blood': {
        bloodParticleBudget -= drawCachedSurfaceWound(ctx, m, rawElapsed, width, height, realisticBlend, bloodParticleBudget, velocity, sourceFrameCanvas);
        break;
      }
      case 'arterialPump': {
        squibParticleBudget -= drawCachedSurfaceWound(ctx, m, rawElapsed, width, height, realisticBlend, Math.min(24, squibParticleBudget), velocity, sourceFrameCanvas);
        const screenOrigin = new DOMPoint(m.x, m.y).matrixTransform(ctx.getTransform());
        const screenFloor = new DOMPoint(m.floorX ?? m.x, m.floorY ?? height * 0.84).matrixTransform(ctx.getTransform());
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        drawArterialPumpJets(ctx, { ...m, x: screenOrigin.x, y: screenOrigin.y, floorY: screenFloor.y }, rawElapsed, duration);
        ctx.restore();
        break;
      }
      case 'cinemaBokeh':
        drawCinemaBokeh(ctx, width, height, subjectMask);
        break;
      case 'speedEcho':
        if (e <= 2.4) drawSpeedEcho(ctx, m, e, motionEchoBuffer, width, height);
        break;
      case 'cloneScene':
        drawClonedSubject(ctx, m, width, height, subjectMask);
        break;
      case 'paintStroke':
      case 'puppetPin':
        break;
      case 'objectRemoval':
        break;
      case 'pngOverlay':
        drawPngOverlay(ctx, m, velocity, realisticBlend, frame.invalidate);
        break;
      case 'squibHit':
        squibParticleBudget -= drawCachedSurfaceWound(ctx, m, rawElapsed, width, height, realisticBlend, Math.min(24, squibParticleBudget), velocity, sourceFrameCanvas);
        break;
      case 'zombieEyes':
      {
        const target = (!surfaceTarget && !hasVfxMotionKeyframes(m) ? faceTargets?.get(m.id) : undefined) ?? {
          landmarks: createApproximateFaceLandmarks(m, width, height),
          landmarkIndex: m.faceAnchor?.landmarkIndex ?? 205,
        };
        ctx.translate(m.faceOffsetX ?? 0, m.faceOffsetY ?? 0);
        drawFaceVfx(ctx, m, e, width, height, target);
        break;
      }
      case 'greenVeins':
      case 'faceWound':
        ctx.translate(m.faceOffsetX ?? 0, m.faceOffsetY ?? 0);
        drawCachedSurfaceWound(ctx, m, rawElapsed, width, height, realisticBlend, 0, velocity, sourceFrameCanvas);
        break;
      case 'energyBlade':
        if (e <= 2.8) drawEnergyBlade(ctx, m, e);
        break;
      case 'lightning':
        if (e <= 0.95) drawLightning(ctx, m, e, width, height, velocity);
        break;
      case 'shockwave':
        if (e <= 1.05) drawShockwave(ctx, m, e, width, height);
        break;
      case 'lensFlare':
        if (e <= 0.82) drawLensFlare(ctx, m, e, width, height);
        break;
      case 'cameraShake':
        break;
      case 'shatteredGlass':
        if (e <= 1.8) drawAtmosphereAction(ctx, m, e, width, height, velocity);
        break;
      case 'flyingDebris':
      case 'forcePush':
        if (e <= (m.vfx === 'forcePush' ? 1.2 : 1.6)) drawAtmosphereAction(ctx, m, e, width, height, velocity);
        break;
      case 'dustPlume':
      case 'muzzleSmoke':
        if (e <= (m.vfx === 'dustPlume' ? 2.8 : 2.2)) drawAtmosphereAction(ctx, m, e, width, height, velocity);
        break;
      case 'fireSparks':
      case 'volumetricSmoke':
      case 'wallCracks':
      case 'bodyElectricity':
      case 'ashDisintegration':
        drawAtmosphereAction(ctx, m, e, width, height, velocity);
        break;
      case 'cinematicRain':
        if (e <= 2.6) drawAtmosphereAction(ctx, m, e, width, height, velocity);
        break;
      case 'embers':
        if (e <= 2.4) drawAtmosphereAction(ctx, m, e, width, height, velocity);
        break;
      case 'laserBeam':
        if (e <= 0.8) drawAtmosphereAction(ctx, m, e, width, height, velocity);
        break;
      case 'pumpedBlood':
        drawPumpedBloodEffect(ctx, m, rawElapsed, height);
        break;
      case 'impactDust':
        if (e <= 2.1) drawImpactDustEffect(ctx, m, e);
        break;
      case 'sparkBurst':
        if (e <= 1.1) drawSparkBurstEffect(ctx, m, e);
        break;
      case 'opticalInvisibility':
        drawOpticalInvisibilityEffect(ctx, m, rawElapsed, width, height, subjectMask, sourceFrameCanvas, velocity);
        break;
      case 'armFireWrap':
        drawArmFireWrapEffect(ctx, m, rawElapsed, width, height, poseLandmarks);
        break;
      case 'eyeVfx': {
        const target = (!surfaceTarget && !hasVfxMotionKeyframes(m) ? faceTargets?.get(m.id) : undefined) ?? {
          landmarks: createApproximateFaceLandmarks(m, width, height),
          landmarkIndex: m.faceAnchor?.landmarkIndex ?? 205,
        };
        ctx.translate(m.faceOffsetX ?? 0, m.faceOffsetY ?? 0);
        drawEyeVfxEffect(ctx, m, rawElapsed, width, height, target.landmarks, velocity);
        break;
      }
    }
    ctx.restore();
    if (meshLayer && mesh) {
      if (transform.occlusionMask) {
        const meshContext = meshLayer.getContext('2d');
        if (meshContext) applyBakedOcclusionMask(meshContext, outputContext.canvas, transform.occlusionMask, mesh, sourceMark.x, sourceMark.y);
      }
      compositeVfxMesh(outputContext, meshLayer, mesh, sourceMark.x, sourceMark.y);
      ctx = outputContext;
    }
    if (m.vfx === 'arterialPump') {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      drawArterialFloorPool(ctx, sourceMark, rawElapsed);
      ctx.restore();
    }
    if (m.vfx === 'pumpedBlood') {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      drawPumpedFloorPool(ctx, sourceMark, rawElapsed, height);
      ctx.restore();
    }
  }

  drawPaintStrokes(outputContext, sourceFrameCanvas ?? outputContext.canvas, marks, videoTime, width, height);

  if (pendingTelekinesis && videoTime >= pendingTelekinesis.time) {
    fillTelekinesisHole(ctx, pendingTelekinesis.x, pendingTelekinesis.y, pendingTelekinesis.radius);
  }

  if (showSelection && selectedMarkId !== null && selectedMarkId !== undefined) {
    const selected = marks.find((mark) => mark.id === selectedMarkId);
    if (selected) {
      if (selected.vfx === 'objectRemoval' && selected.objectRemoval) {
        drawObjectRemovalOutline(ctx, selected, selectionTransform);
      }
      if (selected.vfx === 'puppetPin') {
        const pinTransform = getVfxMarkTransformAtTime(selected, videoTime);
        drawPuppetPin(ctx, { ...selected, ...pinTransform });
      }
      ctx.save();
      if (selected.vfx === 'title' && selectionTransform) {
        ctx.transform(selectionTransform.a, selectionTransform.b, selectionTransform.c, selectionTransform.d, selectionTransform.e, selectionTransform.f);
      }
      const selectedTransform = getVfxMarkTransformAtTime(selected, videoTime);
      const selectedMark = { ...selected, ...selectedTransform };
      const canUseBodyTarget = isBodyAnchorLive(selected);
      const canUseTrackTargets = canUseBodyTarget || (!selected.mochaTrack && !hasVfxMotionKeyframes(selected) && !isStaticLockedWoundVfx(selected.vfx));
      const selectedBodyTarget = canUseBodyTarget ? bodyTargets?.get(selected.id) : undefined;
      const selectedSurfaceTarget = selectedBodyTarget || !canUseTrackTargets ? undefined : surfaceTargets?.get(selected.id);
      const selectedTarget = selectedBodyTarget ?? selectedSurfaceTarget;
      const selectionMark = selectedTarget
        ? {
            ...selectedMark,
            x: selectedTarget.x,
            y: selectedTarget.y,
          }
        : selectedMark;
      const selectedFaceTarget = hasVfxMotionKeyframes(selected) ? undefined : faceTargets?.get(selected.id);
      const geometry = getVfxSelectionGeometry(selectionMark, width, height, selectedFaceTarget, selectedTarget);
      const handleSize = Math.max(12, Math.min(width, height) * 0.025);
      ctx.strokeStyle = '#67e8f9';
      ctx.fillStyle = '#ecfeff';
      ctx.lineWidth = Math.max(1, Math.min(width, height) * 0.0025);
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.moveTo(geometry.corners[0].x, geometry.corners[0].y);
      for (let index = 1; index < geometry.corners.length; index += 1) {
        ctx.lineTo(geometry.corners[index].x, geometry.corners[index].y);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);
      for (const corner of geometry.corners) {
        ctx.fillRect(corner.x - handleSize / 2, corner.y - handleSize / 2, handleSize, handleSize);
        ctx.strokeRect(corner.x - handleSize / 2, corner.y - handleSize / 2, handleSize, handleSize);
      }
      const topMidpoint = {
        x: (geometry.corners[0].x + geometry.corners[1].x) / 2,
        y: (geometry.corners[0].y + geometry.corners[1].y) / 2,
      };
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = Math.max(2, handleSize * 0.16);
      ctx.beginPath();
      ctx.moveTo(topMidpoint.x, topMidpoint.y);
      ctx.lineTo(geometry.rotationHandle.x, geometry.rotationHandle.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(geometry.rotationHandle.x, geometry.rotationHandle.y, handleSize * 0.54, 0, Math.PI * 2);
      ctx.fillStyle = '#082f49';
      ctx.fill();
      ctx.strokeStyle = '#a5f3fc';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(geometry.rotationHandle.x, geometry.rotationHandle.y, handleSize * 0.25, -Math.PI * 0.8, Math.PI * 0.8);
      ctx.stroke();

      // Preview-only lock status badge (AI 33-pt body skeleton, planar LK, or baked 4x4 After Effects mesh).
      const hasBakedMesh = !!selectedTransform.mesh && selectedTransform.mesh.points.length === 16;
      const lockLabel = hasBakedMesh
        ? 'AE MESH 4x4'
        : selectedBodyTarget
          ? 'IA CUERPO 33pts'
          : selectedSurfaceTarget
            ? `LOCK ${Math.round(Math.max(0, Math.min(1, selectedSurfaceTarget.confidence)) * 100)}%`
            : '';
      if (lockLabel) {
        const badgeColor = hasBakedMesh
          ? '#22d3ee'
          : selectedBodyTarget || (selectedSurfaceTarget?.confidence ?? 0) >= 0.45
            ? '#34d399'
            : '#fbbf24';
        const anchorX = selectionMark.x;
        const anchorY = selectionMark.y;
        const crossSize = Math.max(5, handleSize * 0.42);
        ctx.strokeStyle = badgeColor;
        ctx.lineWidth = Math.max(1.2, handleSize * 0.1);
        ctx.beginPath();
        ctx.moveTo(anchorX - crossSize, anchorY);
        ctx.lineTo(anchorX + crossSize, anchorY);
        ctx.moveTo(anchorX, anchorY - crossSize);
        ctx.lineTo(anchorX, anchorY + crossSize);
        ctx.stroke();

        const fontSize = Math.max(9, Math.min(13, Math.round(Math.min(width, height) * 0.016)));
        ctx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        const textWidth = ctx.measureText(lockLabel).width;
        const bx = geometry.corners[0].x;
        const by = geometry.corners[0].y - fontSize - 10;
        ctx.fillStyle = 'rgba(7, 7, 12, 0.82)';
        ctx.fillRect(bx - 4, by - 2, textWidth + 12, fontSize + 6);
        ctx.strokeStyle = badgeColor;
        ctx.lineWidth = 1;
        ctx.strokeRect(bx - 4, by - 2, textWidth + 12, fontSize + 6);
        ctx.fillStyle = badgeColor;
        ctx.fillText(lockLabel, bx + 2, by + fontSize - 1);
      }
      ctx.restore();
    }
  }
}

export interface VfxCamera {
  shakeX: number;
  shakeY: number;
  zoom: number;
}

/** Micro-temblor y golpe de zoom que aportan las marcas activas. */
export function getVfxCamera(marks: VfxMark[], videoTime: number): VfxCamera {
  let shakeX = 0;
  let shakeY = 0;
  let zoom = 1;
  for (const m of marks) {
    const rawElapsed = videoTime - m.time;
    const nominalDuration = getVfxNominalDuration(m.vfx);
    const duration = getVfxMarkDuration(m);
    if (rawElapsed < 0 || rawElapsed > duration) continue;
    const e = Number.isFinite(nominalDuration) && Number.isFinite(duration)
      ? rawElapsed / Math.max(0.2, duration) * nominalDuration
      : rawElapsed;
    const pairedCameraShake = marks.some((candidate) => candidate.vfx === 'cameraShake' && Math.abs(candidate.time - m.time) < 0.12 && Math.hypot(candidate.x - m.x, candidate.y - m.y) < 80);
    if (m.vfx === 'muzzle' && e < 0.15) {
      const amp = pairedCameraShake ? 0 : (m.weapon === 'shotgun' || m.weapon === 'sniper' || m.weapon === 'assaultRifle' ? 12 : 6) * (1 - e / 0.15);
      shakeX += Math.sin(e * 220) * amp;
      shakeY += Math.cos(e * 190) * amp;
    } else if (m.vfx === 'explosion' && e < 0.55) {
      const amp = pairedCameraShake ? 0 : 12 * (1 - e / 0.55);
      shakeX += Math.sin(e * 160) * amp;
      shakeY += Math.cos(e * 140) * amp;
    } else if (m.vfx === 'impact' && e < 0.15) {
      zoom *= 1 + 0.09 * (1 - e / 0.15);
    } else if (m.vfx === 'cameraShake' && e < 0.72) {
      const decay = 1 - e / 0.72;
      const amp = 18 * decay * decay;
      shakeX += (Math.sin(e * 210 + m.id) + Math.sin(e * 83 + m.id * 0.7) * 0.45) * amp;
      shakeY += (Math.cos(e * 183 + m.id * 0.5) + Math.sin(e * 117 + m.id) * 0.35) * amp;
      zoom *= 1 + 0.018 * decay;
    } else if (m.vfx === 'shockwave' && e < 0.22) {
      const decay = 1 - e / 0.22;
      shakeX += Math.sin(e * 180 + m.id) * 5 * decay;
      shakeY += Math.cos(e * 160 + m.id) * 5 * decay;
    }
  }
  return { shakeX, shakeY, zoom };
}
