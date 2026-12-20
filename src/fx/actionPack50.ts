import type { FiringAngle, VfxId } from './vfx';
import type { WeaponBurstMode, WeaponId } from './sound';

export type ActionPack50Category = 'sangre' | 'impactos' | 'fogonazos' | 'casquillos';

export interface ActionPack50Preset {
  id: string;
  index: number;
  name: string;
  category: ActionPack50Category;
  vfx: VfxId;
  weapon?: WeaponId;
  burstMode?: WeaponBurstMode;
  firingAngle?: FiringAngle;
  scale: number;
  duration: number;
  soundType: 'bloodSplash' | 'arterialJet' | 'impactConcrete' | 'impactMetal' | 'impactGlass' | 'impactWood' | 'gunshot' | 'shellCasing';
  seed: number;
  tag: string;
  accent: string;
}

export const ACTION_PACK_50_CATEGORIES: Array<{ id: 'all' | ActionPack50Category; label: string; count: number }> = [
  { id: 'all', label: 'Todos', count: 50 },
  { id: 'sangre', label: 'Sangre', count: 14 },
  { id: 'impactos', label: 'Impactos', count: 12 },
  { id: 'fogonazos', label: 'Fogonazos', count: 14 },
  { id: 'casquillos', label: 'Casquillos', count: 10 },
];

const BLOOD_SPECS: Array<{ name: string; vfx: VfxId; scale: number; duration: number; soundType: ActionPack50Preset['soundType']; tag: string }> = [
  { name: 'Disparo en Pecho (Squib)', vfx: 'squibHit', scale: 1.05, duration: 2.8, soundType: 'bloodSplash', tag: 'Pecho' },
  { name: 'Salpicadura Frontal Densa', vfx: 'blood', scale: 1.15, duration: 4.5, soundType: 'bloodSplash', tag: 'Frontal' },
  { name: 'Chorro Arterial Alto', vfx: 'arterialPump', scale: 1.0, duration: 5.5, soundType: 'arterialJet', tag: 'Arterial' },
  { name: 'Sangre Bombeada Cuello', vfx: 'pumpedBlood', scale: 0.92, duration: 5.0, soundType: 'arterialJet', tag: 'Bombeo' },
  { name: 'Impacto Salida Espalda', vfx: 'squibHit', scale: 1.32, duration: 3.2, soundType: 'bloodSplash', tag: 'Salida' },
  { name: 'Herida Hombro Oscura', vfx: 'blood', scale: 0.85, duration: 4.8, soundType: 'bloodSplash', tag: 'Hombro' },
  { name: 'Neblina Roja Escopeta', vfx: 'squibHit', scale: 1.48, duration: 2.6, soundType: 'bloodSplash', tag: 'Escopeta' },
  { name: 'Goteo Pared Profundo', vfx: 'blood', scale: 1.08, duration: 6.0, soundType: 'bloodSplash', tag: 'Pared' },
  { name: 'Ráfaga Doble Torso', vfx: 'arterialPump', scale: 1.18, duration: 4.5, soundType: 'arterialJet', tag: 'Torso' },
  { name: 'Corte Facial Realista', vfx: 'faceWound', scale: 0.82, duration: 5.5, soundType: 'bloodSplash', tag: 'Rostro' },
  { name: 'Estallido Sangre Cine', vfx: 'squibHit', scale: 1.24, duration: 2.9, soundType: 'bloodSplash', tag: 'Cine' },
  { name: 'Pulso Arterial Brazo', vfx: 'pumpedBlood', scale: 0.84, duration: 4.8, soundType: 'arterialJet', tag: 'Brazo' },
  { name: 'Salpicadura Francotirador', vfx: 'squibHit', scale: 1.6, duration: 3.0, soundType: 'bloodSplash', tag: '.50 BMG' },
  { name: 'Herida Abdomen Húmeda', vfx: 'blood', scale: 1.02, duration: 5.2, soundType: 'bloodSplash', tag: 'Abdomen' },
];

const IMPACT_SPECS: Array<{ name: string; vfx: VfxId; scale: number; duration: number; soundType: ActionPack50Preset['soundType']; tag: string }> = [
  { name: 'Agujero Bala 9mm Concreto', vfx: 'bulletHole', scale: 0.9, duration: 6.0, soundType: 'impactConcrete', tag: '9mm' },
  { name: 'Impacto Metal + Chispas', vfx: 'sparkBurst', scale: 1.1, duration: 1.6, soundType: 'impactMetal', tag: 'Metal' },
  { name: 'Polvo Pared Yeso', vfx: 'impactDust', scale: 1.15, duration: 2.4, soundType: 'impactConcrete', tag: 'Yeso' },
  { name: 'Grietas Impacto Pesado', vfx: 'wallCracks', scale: 1.25, duration: 6.0, soundType: 'impactConcrete', tag: 'Concreto' },
  { name: 'Vidrio Templado Estallado', vfx: 'shatteredGlass', scale: 1.3, duration: 2.8, soundType: 'impactGlass', tag: 'Vidrio' },
  { name: 'Escombros Volando Roca', vfx: 'flyingDebris', scale: 1.2, duration: 2.2, soundType: 'impactConcrete', tag: 'Escombros' },
  { name: 'Impacto Chaleco Kevlar', vfx: 'impact', scale: 0.95, duration: 1.2, soundType: 'impactWood', tag: 'Kevlar' },
  { name: 'Chispazo Ricochet Acero', vfx: 'sparkBurst', scale: 1.35, duration: 1.4, soundType: 'impactMetal', tag: 'Acero' },
  { name: 'Agujero Escopeta Perdigón', vfx: 'bulletHole', scale: 1.45, duration: 6.5, soundType: 'impactWood', tag: '12G' },
  { name: 'Impacto Madera Astillada', vfx: 'flyingDebris', scale: 0.96, duration: 1.9, soundType: 'impactWood', tag: 'Madera' },
  { name: 'Nube Polvo Bala .50', vfx: 'impactDust', scale: 1.5, duration: 2.9, soundType: 'impactConcrete', tag: '.50' },
  { name: 'Cráter Impacto Directo', vfx: 'impact', scale: 1.32, duration: 1.4, soundType: 'impactMetal', tag: 'Cráter' },
];

const MUZZLE_SPECS: Array<{ name: string; weapon: WeaponId; burstMode: WeaponBurstMode; firingAngle: FiringAngle; scale: number; tag: string }> = [
  { name: 'Fogonazo Glock 9mm', weapon: 'pistol9mm', burstMode: 'single', firingAngle: 'right', scale: 0.92, tag: '9mm' },
  { name: 'Fogonazo Colt .45 ACP', weapon: 'acp45', burstMode: 'single', firingAngle: 'right', scale: 1.05, tag: '.45 ACP' },
  { name: 'Revólver .357 Magnum', weapon: 'revolver', burstMode: 'single', firingAngle: 'right', scale: 1.22, tag: '.357' },
  { name: 'MP5 Ráfaga Corta', weapon: 'smg', burstMode: 'medium', firingAngle: 'right', scale: 0.96, tag: 'SMG' },
  { name: 'AK-47 Destello Cruz', weapon: 'ak47', burstMode: 'medium', firingAngle: 'right', scale: 1.28, tag: '7.62' },
  { name: 'M4A1 Táctico Rápido', weapon: 'ar15', burstMode: 'medium', firingAngle: 'front', scale: 1.15, tag: '5.56' },
  { name: 'Escopeta 12G Llamarada', weapon: 'shotgun', burstMode: 'single', firingAngle: 'right', scale: 1.5, tag: '12G' },
  { name: 'Francotirador .50 BMG', weapon: 'sniper50', burstMode: 'single', firingAngle: 'right', scale: 1.62, tag: '.50 BMG' },
  { name: 'Minigun Lluvia de Fuego', weapon: 'minigun', burstMode: 'long', firingAngle: 'right', scale: 1.38, tag: 'Minigun' },
  { name: 'Silenciador Chispa Baja', weapon: 'silenced', burstMode: 'single', firingAngle: 'right', scale: 0.72, tag: 'Supresor' },
  { name: 'Desert Eagle Anamórfico', weapon: 'acp45', burstMode: 'single', firingAngle: 'front', scale: 1.34, tag: 'DEagle' },
  { name: 'AK-47 Ráfaga Larga', weapon: 'ak47', burstMode: 'long', firingAngle: 'left', scale: 1.3, tag: 'Ráfaga' },
  { name: 'AR-15 Frontal Cine', weapon: 'ar15', burstMode: 'single', firingAngle: 'front', scale: 1.18, tag: 'Frontal' },
  { name: 'Rifle Plasma Táctico', weapon: 'sciFiPlasma', burstMode: 'single', firingAngle: 'right', scale: 1.24, tag: 'Plasma' },
];

const SHELL_SPECS: Array<{ name: string; weapon: WeaponId; burstMode: WeaponBurstMode; firingAngle: FiringAngle; scale: number; tag: string }> = [
  { name: 'Casquillo 9mm Girando', weapon: 'pistol9mm', burstMode: 'single', firingAngle: 'right', scale: 0.9, tag: '9mm' },
  { name: 'Casquillo .45 ACP Lento', weapon: 'acp45', burstMode: 'single', firingAngle: 'left', scale: 0.95, tag: '.45 ACP' },
  { name: 'Casquillos Ráfaga MP5', weapon: 'smg', burstMode: 'long', firingAngle: 'right', scale: 0.92, tag: 'MP5' },
  { name: 'Casquillos 5.56mm Arco', weapon: 'ar15', burstMode: 'medium', firingAngle: 'right', scale: 1.0, tag: '5.56' },
  { name: 'Casquillos 7.62mm Caliente', weapon: 'ak47', burstMode: 'medium', firingAngle: 'left', scale: 1.08, tag: '7.62' },
  { name: 'Cartucho Escopeta Rojo', weapon: 'shotgun', burstMode: 'single', firingAngle: 'right', scale: 1.18, tag: '12G' },
  { name: 'Casquillo .50 BMG Pesado', weapon: 'sniper50', burstMode: 'single', firingAngle: 'right', scale: 1.3, tag: '.50 BMG' },
  { name: 'Lluvia Casquillos Minigun', weapon: 'minigun', burstMode: 'long', firingAngle: 'right', scale: 1.22, tag: 'Lluvia' },
  { name: 'Casquillo Silenciado Sutil', weapon: 'silenced', burstMode: 'single', firingAngle: 'right', scale: 0.78, tag: 'Latón' },
  { name: 'Doble Expulsión Táctica', weapon: 'pistol9mm', burstMode: 'medium', firingAngle: 'front', scale: 0.96, tag: 'Doble' },
];

export const ACTION_PACK_50_PRESETS: readonly ActionPack50Preset[] = [
  ...BLOOD_SPECS.map((spec, idx) => ({
    id: `act50-blood-${String(idx + 1).padStart(2, '0')}`,
    index: idx + 1,
    name: spec.name,
    category: 'sangre' as const,
    vfx: spec.vfx,
    scale: spec.scale,
    duration: spec.duration,
    soundType: spec.soundType,
    seed: 1001 + idx * 37,
    tag: spec.tag,
    accent: '#f43f5e',
  })),
  ...IMPACT_SPECS.map((spec, idx) => ({
    id: `act50-impact-${String(idx + 1).padStart(2, '0')}`,
    index: 15 + idx,
    name: spec.name,
    category: 'impactos' as const,
    vfx: spec.vfx,
    scale: spec.scale,
    duration: spec.duration,
    soundType: spec.soundType,
    seed: 2001 + idx * 43,
    tag: spec.tag,
    accent: '#94a3b8',
  })),
  ...MUZZLE_SPECS.map((spec, idx) => ({
    id: `act50-muzzle-${String(idx + 1).padStart(2, '0')}`,
    index: 27 + idx,
    name: spec.name,
    category: 'fogonazos' as const,
    vfx: 'muzzle' as const,
    weapon: spec.weapon,
    burstMode: spec.burstMode,
    firingAngle: spec.firingAngle,
    scale: spec.scale,
    duration: spec.burstMode === 'long' ? 1.4 : spec.burstMode === 'medium' ? 0.95 : 0.75,
    soundType: 'gunshot' as const,
    seed: 3001 + idx * 59,
    tag: spec.tag,
    accent: '#f59e0b',
  })),
  ...SHELL_SPECS.map((spec, idx) => ({
    id: `act50-shell-${String(idx + 1).padStart(2, '0')}`,
    index: 41 + idx,
    name: spec.name,
    category: 'casquillos' as const,
    vfx: 'muzzle' as const,
    weapon: spec.weapon,
    burstMode: spec.burstMode,
    firingAngle: spec.firingAngle,
    scale: spec.scale,
    duration: spec.burstMode === 'long' ? 1.8 : 1.2,
    soundType: 'shellCasing' as const,
    seed: 4001 + idx * 71,
    tag: spec.tag,
    accent: '#eab308',
  })),
];
