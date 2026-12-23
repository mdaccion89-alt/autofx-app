import { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles, Film, Wand2, Pipette, ImagePlus, Loader2, CircleCheck, CircleAlert, Search, Type, Volume2, Flame, Eye, Sparkle, Droplets, Zap, Skull, Crosshair } from 'lucide-react';
import { FILTERS, OVERLAYS, type FilterId, type OverlayId } from '../fx/definitions';
import { ARTERIAL_BLOOD_WOUND_PRESETS, BODY_ZONE_OPTIONS, EYE_VFX_MODES, FIRING_ANGLES, HOLLYWOOD_VFX_PRESET_COUNTS, HOLLYWOOD_VFX_PRESETS, REALTIME_AFTER_EFFECT_PRESETS, isFaceVfx, isMotionTrackableVfx, VFX_EFFECTS, WEAPONS, type BodyZoneId, type EyeVfxMode, type FiringAngle, type HollywoodVfxPreset, type VfxBlendMode, type VfxId, type VfxLayerOrder, type VfxMark, type VfxPresetCategory, type VfxTitle, type VfxTitleAnimation, type VfxTitleFontStyle, type VfxTitlePreset, vfxColor } from '../fx/vfx';
import { MUZZLE_CATEGORIES, filterMuzzlePresets, type MuzzleCategory, type MuzzlePreset500 } from '../fx/muzzlePresets';
import { QUALITY_PRESETS, VIRTUAL_SCENES, type BackgroundChangerSettings, type QualityEnhancerSettings, type QualityPresetId, type VirtualSceneId } from '../fx/postProcessor';
import { CINEMA_PACK_CATALOG, type CinemaPackId, type CinemaPackMeta, type CinemaPackSettings, type CinemaPacksState } from '../fx/cinemaPacks';
import { getMasterAudioLevel, playActionPack50Sound, playMuzzleCategorySound, STUDIO_AUDIO_PACK_CATALOG, type StudioAudioEngineId, type StudioAudioPackMeta, type StudioAudioPresetId, type StudioAudioSettings, type WeaponBurstMode, type WeaponId } from '../fx/sound';
import { ACTION_PACK_50_CATEGORIES, ACTION_PACK_50_PRESETS, type ActionPack50Category, type ActionPack50Preset } from '../fx/actionPack50';
import { formatTime } from '../utils/media';
import { isTimedEffectActiveAtTime } from '../fx/effectTiming';
import HorrorEyePanel from './HorrorEyePanel';
import type { HorrorEyeColorSettings } from '../fx/horrorEyeColor';
import LevitationPanel from './LevitationPanel';
import type { LevitationSettings } from '../fx/levitation';
import FireHandsPanel from './FireHandsPanel';
import { isFireHandsActiveAtTime, type FireHandsSettings } from '../fx/fireHands';
import BulletBloodPanel, { type BulletBloodZone } from './BulletBloodPanel';
import { isBulletBloodActiveAtTime, type BulletBloodSettings } from '../fx/bulletBlood';
import TeleportPanel from './TeleportPanel';
import type { TeleportSettings } from '../fx/teleport';
import HorrorFxPanel from './HorrorFxPanel';
import type { HorrorFxSettings } from '../fx/horrorFx';
import AutoWeaponPanel from './AutoWeaponPanel';
import { isAutoWeaponActiveAtTime, type AutoWeaponSettings } from '../fx/autoWeaponTracker';
import AfterEffectsToolsToolbar, { type AfterEffectsToolId } from './AfterEffectsToolsToolbar';

interface EffectsPanelProps {
  language: 'es' | 'en';
  activeTab: EffectsPanelTab;
  activeEditorTool: AfterEffectsToolId;
  onEditorToolChange: (tool: AfterEffectsToolId) => void;
  autoEditStyle: 'action' | 'zombie' | 'scifi';
  onAutoEditStyleChange: (style: 'action' | 'zombie' | 'scifi') => void;
  objectRemovalMode: 'brush' | 'rectangle';
  objectRemovalBrushSize: number;
  onObjectRemovalModeChange: (mode: 'brush' | 'rectangle') => void;
  onObjectRemovalBrushSizeChange: (size: number) => void;
  hasVideo: boolean;
  playheadTime: number;
  clipDuration: number;
  autoEditBusy: boolean;
  autoEditMessage: string;
  autoEditProgress: number;
  faceTrackingStatus: 'idle' | 'loading' | 'ready' | 'error';
  faceTrackingError: string | null;
  activeFilter: FilterId;
  activeOverlay: OverlayId;
  activeVfx: VfxId | null;
  activeWeapon: WeaponId;
  activeBurstMode: WeaponBurstMode;
  activeFiringAngle: FiringAngle;
  selectedPresetId: string | null;
  motionTrackEnabled: boolean;
  automaticEffectIntegration: boolean;
  muzzleRelightingEnabled: boolean;
  chromaEnabled: boolean;
  chromaKeyColor: string;
  chromaPreset: 'green' | 'blue' | 'custom';
  chromaSimilarity: number;
  chromaEdgeSmoothness: number;
  chromaEyedropperActive: boolean;
  chromaBackgroundName: string;
  studioAudioSettings: StudioAudioSettings;
  onFilterChange: (id: FilterId) => void;
  onOverlayChange: (id: OverlayId) => void;
  onVfxChange: (id: VfxId | null) => void;
  onPresetSelect: (preset: HollywoodVfxPreset | null) => void;
  onFaceTrackingRetry: () => void;
  onWeaponChange: (id: WeaponId) => void;
  onBurstModeChange: (mode: WeaponBurstMode) => void;
  onFiringAngleChange: (angle: FiringAngle) => void;
  onMotionTrackChange: (enabled: boolean) => void;
  onMuzzleRelightingChange: (enabled: boolean) => void;
  onChromaEnabledChange: (enabled: boolean) => void;
  onChromaPresetChange: (preset: 'green' | 'blue' | 'custom') => void;
  onChromaSimilarityChange: (value: number) => void;
  onChromaEdgeSmoothnessChange: (value: number) => void;
  onChromaEyedropperClick: () => void;
  onChromaBackgroundSelect: (file: File) => void;
  onChromaBackgroundClear: () => void;
  onStudioAudioEngineChange: (engine: StudioAudioEngineId, enabled: boolean) => void;
  onStudioAudioStrengthChange: (engine: StudioAudioEngineId, strength: number) => void;
  onEnableAllStudioAudioPacks: () => void;
  onStudioAudioPresetChange: (preset: StudioAudioPresetId) => void;
  onStudioAudioSettingsChange?: (patch: Partial<StudioAudioSettings>) => void;
  onAutoEdit: () => void;
  titlePlacementArmed: boolean;
  selectedTitleId: number | null;
  selectedTitle: VfxTitle | null;
  selectedMarkDuration: number | null;
  selectedMarkMaxDuration: number;
  selectedMarkKeyframeCount: number;
  selectedMarkTransform: { rotation: number; flipX: boolean; flipY: boolean; scale?: number } | null;
  selectedMarkLockStatus?: { mode: 'mesh' | 'planar' | 'none'; confidence: number } | null;
  canAutoTrackSelectedMark: boolean;
  autoTrackBusy: boolean;
  autoTrackProgress: number;
  autoVfxStage: 'idle' | 'models' | 'tracking' | 'occlusion' | 'baking' | 'complete' | 'error';
  autoVfxMessage: string;
  autoVfxError: { message: string; range: string; suggestion: string } | null;
  onAutoVfxManualCorrection: () => void;
  pngOverlayPlacementArmed: boolean;
  keyframePathPending: boolean;
  onAnimateSelectedMark: () => void;
  onAutoTrackSelectedMark: () => void;
  onCancelAutoTrack: () => void;
  onImportPngOverlay: (file: File) => void;
  onSelectedMarkDurationChange: (duration: number) => void;
  onRotateSelectedMark: (degrees: number) => void;
  onFlipSelectedMark: (axis: 'x' | 'y') => void;
  onScaleSelectedMark?: (scale: number) => void;
  onPlaceTitle: (title: VfxTitle) => void;
  onUpdateSelectedTitle: (patch: Partial<VfxTitle>) => void;
  selectedMuzzlePresetId: string | null;
  onMuzzlePresetSelect: (preset: MuzzlePreset500 | null) => void;
  activeEyeVfxMode: EyeVfxMode;
  onEyeVfxModeChange: (mode: EyeVfxMode) => void;
  horrorEyeColor: HorrorEyeColorSettings;
  onHorrorEyeColorChange: (patch: Partial<HorrorEyeColorSettings>) => void;
  onFocusEyes: () => void;
  levitation: LevitationSettings;
  subjectAiStatus: 'idle' | 'loading' | 'ready' | 'error';
  onLevitationChange: (patch: Partial<LevitationSettings>) => void;
  fireHands: FireHandsSettings;
  poseAiStatus: 'idle' | 'loading' | 'ready' | 'error';
  firePinArmed: boolean;
  onFireHandsChange: (patch: Partial<FireHandsSettings>) => void;
  onToggleFirePinArmed: () => void;
  onClearFirePins: () => void;
  bulletBlood: BulletBloodSettings;
  bulletBloodArmed: boolean;
  onBulletBloodChange: (patch: Partial<BulletBloodSettings>) => void;
  onToggleBulletBloodArmed: () => void;
  onAddBulletBloodZone: (zone: BulletBloodZone) => void;
  onClearBulletBlood: () => void;
  teleport: TeleportSettings;
  onTeleportChange: (patch: Partial<TeleportSettings>) => void;
  onTeleportTriggerNow: () => void;
  horrorFx: HorrorFxSettings;
  onHorrorFxChange: (patch: Partial<HorrorFxSettings>) => void;
  autoWeapon: AutoWeaponSettings;
  onAutoWeaponChange: (patch: Partial<AutoWeaponSettings>) => void;
  onAutoWeaponFireNow: () => void;
  onAutoWeaponEjectCasingsNow?: () => void;
  onSelectAutoWeaponOnCanvas?: () => void;
  isAutoWeaponSelectedOnCanvas?: boolean;
  backgroundChanger: BackgroundChangerSettings;
  onBackgroundChangerChange: (patch: Partial<BackgroundChangerSettings>) => void;
  qualityEnhancer: QualityEnhancerSettings;
  onQualityEnhancerChange: (patch: Partial<QualityEnhancerSettings>) => void;
  cinemaPacks: CinemaPacksState;
  onCinemaPackChange: (id: CinemaPackId, patch: Partial<CinemaPackSettings>) => void;
  onEnableAllCinemaPacks: () => void;
  selectedAction50Id: string | null;
  onAction50Select: (preset: ActionPack50Preset | null) => void;
  mochaOpenCvStatus: 'idle' | 'loading' | 'ready' | 'error';
  mochaDrawMode: boolean;
  mochaDraftCornerCount: number;
  mochaIsTracking: boolean;
  mochaIsLost: boolean;
  mochaHasQuad: boolean;
  mochaTrackedPoints: number;
  mochaKeyframeCount: number;
  mochaStatusMessage: string;
  mochaHasSelectedMark: boolean;
  mochaHasAnyMark: boolean;
  onMochaAutoTrack: () => void;
  onMochaStartDraw: () => void;
  onMochaCancelDraw: () => void;
  onMochaTrack: () => void;
  onMochaStop: () => void;
  onMochaClearTrack: () => void;
  onMochaImportTrackingData: (contents: string) => void;
  onMochaExportJson: () => void;
  onMochaExportAfterEffects: () => void;
  bodyLockZoneLabel: string | null;
  bodyLockStatus: string;
  bodyLockBusy: boolean;
  showBodySkeletonOverlay: boolean;
  onToggleBodySkeletonOverlay: () => void;
  onLockSelectedMarkToBody: () => void;
  onUnlockSelectedMarkFromBody: () => void;
  selectedMarkBodySettings: {
    hasBodyAnchor: boolean;
    layerOrder: VfxLayerOrder;
    bodyOffsetX: number;
    bodyOffsetY: number;
    bodySmoothing: number;
    followRotation: boolean;
    followScale: boolean;
    hybridPixelLock: boolean;
    opacity: number;
    blendMode: VfxBlendMode;
  } | null;
  bodyBakeBusy: boolean;
  onSnapSelectedMarkToBodyZone: (zone: BodyZoneId) => void;
  onUpdateSelectedMarkProps: (patch: Partial<VfxMark>) => void;
  onMirrorSelectedMark: () => void;
  onSnapSelectedMarkTiming: (edge: 'start' | 'end') => void;
  onBakeBodyTrack: () => void;
  onCancelBodyBake: () => void;
}

export type EffectsPanelTab = 'auto' | 'vfx' | 'titles' | 'chroma' | 'audio' | 'tools';
const INITIAL_TITLE: VfxTitle = {
  preset: 'lowerThird',
  text: 'TU NOMBRE',
  subtitle: '@creador',
  fontStyle: 'clean',
  color: '#ffffff',
  accentColor: '#e879f9',
  animation: 'slide',
  fontSize: 42,
  shadow: true,
  duration: 4.5,
};
const HOLLYWOOD_LUT_IDS: FilterId[] = [
  'tealOrange', 'matrixGreen', 'neonNoir', 'madMaxDesert', 'horrorCold', 'vintage35',
  'cyberpunk', 'noir', 'kodak2383', 'bleachBypass', 'goldenHour', 'arcticThriller',
];

export default function EffectsPanel({
  language,
  activeTab,
  activeEditorTool,
  onEditorToolChange,
  autoEditStyle,
  onAutoEditStyleChange,
  objectRemovalMode,
  objectRemovalBrushSize,
  onObjectRemovalModeChange,
  onObjectRemovalBrushSizeChange,
  hasVideo,
  playheadTime,
  clipDuration,
  autoEditBusy,
  autoEditMessage,
  autoEditProgress,
  faceTrackingStatus,
  faceTrackingError,
  activeFilter,
  activeOverlay,
  activeVfx,
  activeWeapon,
  activeBurstMode,
  activeFiringAngle,
  selectedPresetId,
  motionTrackEnabled,
  automaticEffectIntegration,
  muzzleRelightingEnabled,
  chromaEnabled,
  chromaKeyColor,
  chromaPreset,
  chromaSimilarity,
  chromaEdgeSmoothness,
  chromaEyedropperActive,
  chromaBackgroundName,
  studioAudioSettings,
  onFilterChange,
  onOverlayChange,
  onVfxChange,
  onPresetSelect,
  onFaceTrackingRetry,
  onWeaponChange,
  onBurstModeChange,
  onFiringAngleChange,
  onMotionTrackChange,
  onMuzzleRelightingChange,
  onChromaEnabledChange,
  onChromaPresetChange,
  onChromaSimilarityChange,
  onChromaEdgeSmoothnessChange,
  onChromaEyedropperClick,
  onChromaBackgroundSelect,
  onChromaBackgroundClear,
  onStudioAudioEngineChange,
  onStudioAudioStrengthChange,
  onEnableAllStudioAudioPacks,
  onStudioAudioPresetChange,
  onStudioAudioSettingsChange,
  onAutoEdit,
  titlePlacementArmed,
  selectedTitleId,
  selectedTitle,
  selectedMarkDuration,
  selectedMarkMaxDuration,
  selectedMarkKeyframeCount,
  selectedMarkTransform,
  selectedMarkLockStatus,
  canAutoTrackSelectedMark,
  autoTrackBusy,
  autoTrackProgress,
  autoVfxStage,
  autoVfxMessage,
  autoVfxError,
  onAutoVfxManualCorrection,
  pngOverlayPlacementArmed,
  keyframePathPending,
  onAnimateSelectedMark,
  onAutoTrackSelectedMark,
  onCancelAutoTrack,
  onImportPngOverlay,
  onSelectedMarkDurationChange,
  onRotateSelectedMark,
  onFlipSelectedMark,
  onScaleSelectedMark,
  onPlaceTitle,
  onUpdateSelectedTitle,
  selectedMuzzlePresetId,
  onMuzzlePresetSelect,
  activeEyeVfxMode,
  onEyeVfxModeChange,
  horrorEyeColor,
  onHorrorEyeColorChange,
  onFocusEyes,
  levitation,
  subjectAiStatus,
  onLevitationChange,
  fireHands,
  poseAiStatus,
  firePinArmed,
  onFireHandsChange,
  onToggleFirePinArmed,
  onClearFirePins,
  bulletBlood,
  bulletBloodArmed,
  onBulletBloodChange,
  onToggleBulletBloodArmed,
  onAddBulletBloodZone,
  onClearBulletBlood,
  teleport,
  onTeleportChange,
  onTeleportTriggerNow,
  horrorFx,
  onHorrorFxChange,
  autoWeapon,
  onAutoWeaponChange,
  onAutoWeaponFireNow,
  onAutoWeaponEjectCasingsNow,
  onSelectAutoWeaponOnCanvas,
  isAutoWeaponSelectedOnCanvas,
  backgroundChanger,
  onBackgroundChangerChange,
  qualityEnhancer,
  onQualityEnhancerChange,
  cinemaPacks,
  onCinemaPackChange,
  onEnableAllCinemaPacks,
  selectedAction50Id,
  onAction50Select,
  mochaOpenCvStatus,
  mochaDrawMode,
  mochaDraftCornerCount,
  mochaIsTracking,
  mochaIsLost,
  mochaHasQuad,
  mochaTrackedPoints,
  mochaKeyframeCount,
  mochaStatusMessage,
  mochaHasSelectedMark,
  mochaHasAnyMark,
  onMochaAutoTrack,
  onMochaStartDraw,
  onMochaCancelDraw,
  onMochaTrack,
  onMochaStop,
  onMochaClearTrack,
  onMochaImportTrackingData,
  onMochaExportJson,
  onMochaExportAfterEffects,
  bodyLockZoneLabel,
  bodyLockStatus,
  bodyLockBusy,
  showBodySkeletonOverlay,
  onToggleBodySkeletonOverlay,
  onLockSelectedMarkToBody,
  onUnlockSelectedMarkFromBody,
  selectedMarkBodySettings,
  bodyBakeBusy,
  onSnapSelectedMarkToBodyZone,
  onUpdateSelectedMarkProps,
  onMirrorSelectedMark,
  onSnapSelectedMarkTiming,
  onBakeBodyTrack,
  onCancelBodyBake,
}: EffectsPanelProps) {
  const tab = activeTab;
  const pngOverlayInputRef = useRef<HTMLInputElement | null>(null);
  const mochaImportInputRef = useRef<HTMLInputElement | null>(null);
  const [mochaImportText, setMochaImportText] = useState('');
  const [mochaImportError, setMochaImportError] = useState<string | null>(null);
  const [activeStudioTool, setActiveStudioTool] = useState<'weapon' | 'fire' | 'blood' | 'eyes' | 'float' | 'teleport' | 'horror' | null>('weapon');
  const [presetQuery, setPresetQuery] = useState('');
  const [presetCategory, setPresetCategory] = useState<'all' | VfxPresetCategory>('all');
  const [presetLimit, setPresetLimit] = useState(36);
  const [muzzleCategory, setMuzzleCategory] = useState<'all' | MuzzleCategory>('all');
  const [muzzleQuery, setMuzzleQuery] = useState('');
  const [muzzleLimit, setMuzzleLimit] = useState(24);
  const [action50Category, setAction50Category] = useState<'all' | ActionPack50Category>('all');
  const filteredAction50 = useMemo(
    () => (action50Category === 'all' ? ACTION_PACK_50_PRESETS : ACTION_PACK_50_PRESETS.filter((item) => item.category === action50Category)),
    [action50Category],
  );
  const filteredMuzzles = useMemo(
    () => filterMuzzlePresets(muzzleCategory, muzzleQuery),
    [muzzleCategory, muzzleQuery],
  );
  const [titleDraft, setTitleDraft] = useState<VfxTitle>(INITIAL_TITLE);
  useEffect(() => {
    if (selectedTitleId !== null && selectedTitle) setTitleDraft({ ...selectedTitle });
  }, [selectedTitleId]);
  const patchTitleDraft = (patch: Partial<VfxTitle>) => {
    setTitleDraft((previous) => ({ ...previous, ...patch }));
    if (selectedTitleId !== null) onUpdateSelectedTitle(patch);
  };
  const chooseTitlePreset = (preset: VfxTitlePreset) => {
    const presets: Record<VfxTitlePreset, Partial<VfxTitle>> = {
      lowerThird: { text: 'TU NOMBRE', subtitle: '@creador', fontStyle: 'clean', animation: 'slide', fontSize: 42, duration: 4.5 },
      viralSubtitle: { text: 'ESTE ES TU TEXTO VIRAL', subtitle: '', fontStyle: 'threeD', animation: 'pop', fontSize: 54, duration: 3.5 },
      cinematic: { text: 'EL ÚLTIMO VIAJE', subtitle: 'UNA HISTORIA ORIGINAL', fontStyle: 'outline', animation: 'fade', fontSize: 64, duration: 5.5 },
      credits: { text: 'CRÉDITOS FINALES\n\nDirección\nTu nombre\n\nMúsica\nArtista', subtitle: '', fontStyle: 'clean', animation: 'slide', fontSize: 30, duration: 12 },
    };
    const next = { ...titleDraft, ...presets[preset], preset };
    setTitleDraft(next);
    if (selectedTitleId !== null) onUpdateSelectedTitle(next);
  };
  const filteredPresets = useMemo(() => {
    const query = presetQuery.trim().toLowerCase();
    return HOLLYWOOD_VFX_PRESETS.filter((preset) => {
      if (presetCategory !== 'all' && preset.category !== presetCategory) return false;
      if (!query) return true;
      return `${preset.name} ${preset.family} ${preset.tags.join(' ')} ${preset.weapon ?? ''}`.toLowerCase().includes(query);
    });
  }, [presetCategory, presetQuery]);

  const lastFirePinIndex = fireHands.pins.length - 1;
  const lastFirePin = lastFirePinIndex >= 0 ? fireHands.pins[lastFirePinIndex] : null;
  const lastBloodWoundIndex = bulletBlood.wounds.length - 1;
  const lastBloodWound = lastBloodWoundIndex >= 0 ? bulletBlood.wounds[lastBloodWoundIndex] : null;
  const studioRange = (() => {
    if (!activeStudioTool) return null;
    if (activeStudioTool === 'fire') {
      if (fireHands.placementMode === 'pins' && lastFirePin) {
        return {
          startTime: lastFirePin.triggerTime ?? 0,
          duration: lastFirePin.duration ?? fireHands.duration,
          hasPlacedEffect: true,
          label: 'último punto de fuego',
        };
      }
      if (fireHands.placementMode === 'pins') {
        return { startTime: playheadTime, duration: fireHands.duration, hasPlacedEffect: false, label: 'próximo punto de fuego' };
      }
      return { startTime: fireHands.startTime, duration: fireHands.duration, hasPlacedEffect: true, label: 'fuego corporal' };
    }
    if (activeStudioTool === 'blood') {
      if (lastBloodWound) {
        return {
          startTime: lastBloodWound.triggerTime,
          duration: lastBloodWound.duration ?? bulletBlood.duration,
          hasPlacedEffect: true,
          label: 'última herida',
        };
      }
      return { startTime: playheadTime, duration: bulletBlood.duration, hasPlacedEffect: false, label: 'próxima herida' };
    }
    if (activeStudioTool === 'weapon') return { startTime: autoWeapon.startTime, duration: autoWeapon.duration, hasPlacedEffect: true, label: 'auto-arma' };
    if (activeStudioTool === 'eyes') return { startTime: horrorEyeColor.startTime, duration: horrorEyeColor.duration, hasPlacedEffect: true, label: 'ojos' };
    if (activeStudioTool === 'float') return { startTime: levitation.startTime, duration: levitation.duration, hasPlacedEffect: true, label: 'flotar' };
    if (activeStudioTool === 'teleport') return { startTime: teleport.startTime, duration: teleport.duration, hasPlacedEffect: true, label: 'teletransporte' };
    return { startTime: horrorFx.startTime, duration: horrorFx.duration, hasPlacedEffect: true, label: 'terror' };
  })();

  const updateStudioRange = (patch: { startTime?: number; duration?: number }) => {
    if (!activeStudioTool) return;
    if (activeStudioTool === 'fire') {
      if (fireHands.placementMode === 'pins' && lastFirePin) {
        onFireHandsChange({
          pins: fireHands.pins.map((pin, index) => index === lastFirePinIndex
            ? { ...pin, ...(patch.startTime === undefined ? {} : { triggerTime: patch.startTime }), ...(patch.duration === undefined ? {} : { duration: patch.duration }) }
            : pin),
        });
      } else {
        onFireHandsChange(patch);
      }
      return;
    }
    if (activeStudioTool === 'blood') {
      if (lastBloodWound) {
        onBulletBloodChange({
          wounds: bulletBlood.wounds.map((wound, index) => index === lastBloodWoundIndex
            ? { ...wound, ...(patch.startTime === undefined ? {} : { triggerTime: patch.startTime }), ...(patch.duration === undefined ? {} : { duration: patch.duration }) }
            : wound),
        });
      } else if (patch.duration !== undefined) {
        onBulletBloodChange({ duration: patch.duration });
      }
      return;
    }
    if (activeStudioTool === 'eyes') onHorrorEyeColorChange(patch);
    else if (activeStudioTool === 'float') onLevitationChange(patch);
    else if (activeStudioTool === 'teleport') onTeleportChange({
      ...patch,
      ...(patch.startTime === undefined ? {} : { triggerAt: patch.startTime }),
    });
    else if (activeStudioTool === 'weapon') onAutoWeaponChange(patch);
    else if (activeStudioTool === 'horror') onHorrorFxChange(patch);
  };

  const setStudioRangeStartHere = () => {
    if (!studioRange) return;
    const startTime = Math.max(0, Math.min(playheadTime, Math.max(0, clipDuration - 0.2)));
    const remaining = Math.max(0.2, clipDuration - startTime);
    updateStudioRange({ startTime, duration: Math.max(0.2, Math.min(studioRange.duration, remaining)) });
  };

  const setStudioRangeEndHere = () => {
    if (!studioRange) return;
    const endTime = Math.min(playheadTime, clipDuration);
    if (endTime < studioRange.startTime + 0.2) return;
    updateStudioRange({ duration: endTime - studioRange.startTime });
  };

  const updateStudioRangeDuration = (duration: number) => updateStudioRange({ duration });
  const studioRangeEnd = studioRange ? Math.min(clipDuration || Number.POSITIVE_INFINITY, studioRange.startTime + studioRange.duration) : 0;
  const studioRangeDisplayedDuration = studioRange
    ? Math.max(0.2, Math.min(studioRange.duration, clipDuration > studioRange.startTime ? clipDuration - studioRange.startTime : studioRange.duration))
    : 0;
  const studioRangeMaxDuration = studioRange
    ? Math.max(0.2, Math.min(36000, clipDuration > studioRange.startTime ? clipDuration - studioRange.startTime : 36000))
    : 20;
  const canSetStudioRangeAtPlayhead = Boolean(hasVideo && studioRange?.hasPlacedEffect);
  const activeStudioEffectCount = [
    isAutoWeaponActiveAtTime(autoWeapon, playheadTime),
    isFireHandsActiveAtTime(fireHands, playheadTime),
    isBulletBloodActiveAtTime(bulletBlood, playheadTime),
    isTimedEffectActiveAtTime(horrorEyeColor, playheadTime),
    isTimedEffectActiveAtTime(levitation, playheadTime),
    isTimedEffectActiveAtTime(teleport, playheadTime),
    isTimedEffectActiveAtTime(horrorFx, playheadTime),
  ].filter(Boolean).length;

  if (activeTab === 'tools') {
    return (
      <div className="flex h-full min-h-0 w-full flex-col bg-night-900/70">
        <div role="status" aria-live="polite" className="mx-3 mt-3 flex items-center gap-2 rounded-md border border-green-500/40 bg-green-500/10 px-3 py-2 text-[11px] text-green-200">
          <CircleCheck className="h-3.5 w-3.5 flex-shrink-0" />
          <span className="min-w-0 flex-1 truncate">LEO AUTO VFX ENGINE v1.9.0 • Offline GPU/CPU</span>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-1">
          <AfterEffectsToolsToolbar activeTool={activeEditorTool} onToolSelect={onEditorToolChange} />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-col bg-night-900/70">
      <div
        role="status"
        aria-live="polite"
        className="mx-3 mt-3 flex items-center gap-2 rounded-md border border-green-500/40 bg-green-500/10 px-3 py-2 text-[11px] text-green-200"
      >
        <CircleCheck className="h-3.5 w-3.5 flex-shrink-0" />
        <span className="min-w-0 flex-1 truncate">
          LEO AUTO VFX ENGINE v1.9.0 • Offline GPU/CPU
        </span>
      </div>
      {faceTrackingStatus !== 'idle' && (
        <div
          role="status"
          aria-live="polite"
          title={faceTrackingError ?? undefined}
          className={`mx-3 mt-3 flex items-center gap-2 rounded-md border px-3 py-2 text-[11px] ${
            faceTrackingStatus === 'loading'
              ? 'border-neon-cyan/30 bg-neon-cyan/10 text-cyan-100'
              : faceTrackingStatus === 'ready'
                ? 'border-green-500/30 bg-green-500/10 text-green-200'
                : 'border-red-500/30 bg-red-950/50 text-red-200'
          }`}
        >
          {faceTrackingStatus === 'loading' ? (
            <Loader2 className="h-3.5 w-3.5 flex-shrink-0 animate-spin" />
          ) : faceTrackingStatus === 'ready' ? (
            <CircleCheck className="h-3.5 w-3.5 flex-shrink-0" />
          ) : (
            <CircleAlert className="h-3.5 w-3.5 flex-shrink-0" />
          )}
          <span className="min-w-0 flex-1 truncate">
            {faceTrackingStatus === 'loading'
              ? 'Inicializando FaceLandmarker…'
              : faceTrackingStatus === 'ready'
                ? 'Seguimiento facial listo'
                : faceTrackingError || 'No se pudo cargar el modelo facial local'}
          </span>
          {faceTrackingStatus === 'error' && (
            <button type="button" onClick={onFaceTrackingRetry} className="flex-shrink-0 font-semibold underline underline-offset-2 hover:text-white">
              Reintentar
            </button>
          )}
        </div>
      )}

      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4">
        {selectedMarkTransform && (
          <section className="rounded-lg border border-neon-cyan/30 bg-neon-cyan/5 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-100">Tamaño, Girar y Voltear</h3>
              <span className="rounded bg-night-950 px-2 py-1 text-[10px] tabular-nums text-cyan-200">{Math.round(selectedMarkTransform.rotation)}°</span>
            </div>
            {onScaleSelectedMark && (
              <div className="mb-2.5 space-y-1.5 rounded-md border border-amber-400/35 bg-amber-950/20 p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-200">Tamaño / Agrandar Efecto</span>
                  <span className="rounded bg-night-950 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-amber-200">
                    {Math.round((selectedMarkTransform.scale ?? 1) * 100)}%
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onScaleSelectedMark(Math.max(0.2, Number(((selectedMarkTransform.scale ?? 1) - 0.15).toFixed(2))))}
                    aria-label="Reducir tamaño del efecto"
                    className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded border border-night-600 bg-night-850 text-sm font-bold text-white hover:border-amber-400"
                  >
                    −
                  </button>
                  <input
                    type="range"
                    min="0.25"
                    max="5"
                    step="0.05"
                    value={Math.max(0.25, Math.min(5, selectedMarkTransform.scale ?? 1))}
                    onChange={(e) => onScaleSelectedMark(Number(e.target.value))}
                    aria-label="Escala del efecto seleccionado"
                    className="min-w-0 flex-1 accent-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => onScaleSelectedMark(Math.min(5, Number(((selectedMarkTransform.scale ?? 1) + 0.25).toFixed(2))))}
                    aria-label="Agrandar efecto"
                    className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded border border-amber-400/60 bg-amber-500/20 text-sm font-bold text-amber-100 hover:bg-amber-500/35"
                  >
                    +
                  </button>
                </div>
                <div className="grid grid-cols-6 gap-1">
                  {[0.5, 1, 1.5, 2, 3, 4].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onScaleSelectedMark(preset)}
                      className={`rounded border py-1 text-[9px] font-semibold transition ${
                        Math.abs((selectedMarkTransform.scale ?? 1) - preset) < 0.05
                          ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                          : 'border-night-700 bg-night-900 text-gray-300 hover:border-amber-400/50 hover:text-white'
                      }`}
                    >
                      {Math.round(preset * 100)}%
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="grid grid-cols-1 gap-2">
              <button type="button" onClick={() => onRotateSelectedMark(45)} className="rounded-md border border-neon-cyan/30 bg-night-850 px-3 py-2 text-left text-xs font-semibold text-white transition hover:border-neon-cyan/70 hover:bg-neon-cyan/10">↻ Girar 45°</button>
              <button type="button" onClick={() => onFlipSelectedMark('x')} aria-pressed={selectedMarkTransform.flipX} className={`rounded-md border px-3 py-2 text-left text-xs font-semibold transition ${selectedMarkTransform.flipX ? 'border-neon-cyan bg-neon-cyan/15 text-cyan-100' : 'border-night-600 bg-night-850 text-gray-200 hover:border-neon-cyan/50'}`}>⇄ Voltear Horizontal (Flip X)</button>
              <button type="button" onClick={() => onFlipSelectedMark('y')} aria-pressed={selectedMarkTransform.flipY} className={`rounded-md border px-3 py-2 text-left text-xs font-semibold transition ${selectedMarkTransform.flipY ? 'border-neon-cyan bg-neon-cyan/15 text-cyan-100' : 'border-night-600 bg-night-850 text-gray-200 hover:border-neon-cyan/50'}`}>⇅ Voltear Vertical (Flip Y)</button>
              <button type="button" onClick={onAnimateSelectedMark} aria-pressed={keyframePathPending} className={`rounded-md border px-3 py-2 text-left text-xs font-semibold transition ${keyframePathPending ? 'border-amber-300/70 bg-amber-300/15 text-amber-100' : 'border-amber-300/30 bg-night-850 text-amber-100 hover:border-amber-300/70 hover:bg-amber-300/10'}`}>
                {keyframePathPending ? '📍 Haz clic en destino (Punto B) · Cancelar' : '📍 Animar Movimiento (Punto A -> Punto B)'}
              </button>
              {keyframePathPending && <p className="text-[10px] leading-relaxed text-amber-100/70">El efecto comienza en su posición actual y termina en el punto que selecciones.</p>}
              {selectedMarkLockStatus && selectedMarkLockStatus.mode !== 'none' && (
                <div className={`flex items-center justify-between rounded-md border px-2.5 py-1.5 text-[10px] font-medium ${
                  selectedMarkLockStatus.mode === 'mesh'
                    ? 'border-cyan-400/40 bg-cyan-500/10 text-cyan-100'
                    : selectedMarkLockStatus.confidence >= 45
                      ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-100'
                      : 'border-amber-400/40 bg-amber-500/10 text-amber-100'
                }`}>
                  <span>
                    {selectedMarkLockStatus.mode === 'mesh'
                      ? 'Malla 4×4 horneada (After Effects)'
                      : 'Anclado planar (LK + Homografía)'}
                  </span>
                  <span className="font-mono tabular-nums">{selectedMarkLockStatus.confidence}%</span>
                </div>
              )}
              <div className="rounded-md border border-emerald-400/45 bg-gradient-to-br from-emerald-950/40 to-cyan-950/25 p-2.5">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-200">Seguir Cuerpo · IA 33 pts</span>
                  <span className={`rounded px-1.5 py-0.5 text-[9px] font-semibold ${bodyLockZoneLabel ? 'bg-emerald-500/25 text-emerald-100' : 'bg-night-800 text-gray-400'}`}>
                    {bodyLockZoneLabel ? 'FIJADO' : 'AUTO'}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  <button
                    type="button"
                    disabled={!hasVideo || bodyLockBusy}
                    onClick={onLockSelectedMarkToBody}
                    className={`rounded-md border px-2.5 py-2 text-left text-[11px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-45 ${
                      bodyLockZoneLabel
                        ? 'border-emerald-300 bg-emerald-500/25 text-white hover:bg-emerald-500/35'
                        : 'border-emerald-400/60 bg-emerald-500/15 text-emerald-100 hover:bg-emerald-500/25'
                    }`}
                  >
                    {bodyLockBusy
                      ? 'Detectando cuerpo con IA…'
                      : bodyLockZoneLabel
                        ? `✓ Siguiendo: ${bodyLockZoneLabel} (Re-fijar)`
                        : '🧍 Pegar al Cuerpo (Sigue al personaje)'}
                  </button>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={onToggleBodySkeletonOverlay}
                      aria-pressed={showBodySkeletonOverlay}
                      className={`rounded border px-2 py-1 text-[10px] font-semibold transition ${showBodySkeletonOverlay ? 'border-cyan-300 bg-cyan-500/20 text-cyan-100' : 'border-night-600 bg-night-900/70 text-gray-300 hover:border-cyan-400/50'}`}
                    >
                      {showBodySkeletonOverlay ? '◉ Ocultar huesos' : '◎ Ver huesos IA'}
                    </button>
                    {bodyLockZoneLabel && (
                      <button
                        type="button"
                        onClick={onUnlockSelectedMarkFromBody}
                        className="rounded border border-night-600 bg-night-900/70 px-2 py-1 text-[10px] text-gray-300 transition hover:border-rose-400/50 hover:text-rose-200"
                      >
                        Soltar cuerpo
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-1.5 text-[10px] leading-snug text-emerald-100/80">
                  {bodyLockStatus || (bodyLockZoneLabel
                    ? `Anclado al esqueleto real (${bodyLockZoneLabel}). Sigue posición, giro y escala aunque el personaje camine o gire.`
                    : 'Usa PoseLandmarker local (offline) para pegar el efecto al pecho, torso, brazos o piernas en vista previa y exportación.')}
                </p>

                {selectedMarkBodySettings && (
                  <div className="mt-2.5 space-y-2.5 border-t border-emerald-400/25 pt-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-cyan-200">10 Herramientas de Edición Corporal</span>
                      <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 text-[8px] font-semibold text-cyan-200">REAL</span>
                    </div>

                    {/* 1. Anclaje Anatómico por Zona (12 zonas) */}
                    <div>
                      <div className="mb-1 text-[9px] font-semibold uppercase tracking-wide text-gray-300">1. Zona del cuerpo (IA 33 pts)</div>
                      <div className="grid grid-cols-3 gap-1">
                        {BODY_ZONE_OPTIONS.map((zone) => (
                          <button
                            key={zone.id}
                            type="button"
                            disabled={!hasVideo || bodyLockBusy || bodyBakeBusy}
                            onClick={() => onSnapSelectedMarkToBodyZone(zone.id)}
                            className="rounded border border-night-600 bg-night-900/80 px-1.5 py-1 text-[9px] font-medium text-gray-200 transition hover:border-emerald-400/60 hover:bg-emerald-500/15 hover:text-white disabled:opacity-40"
                          >
                            {zone.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 2. Capa Forzada (Siempre encima / Auto / Detrás) */}
                    <div>
                      <div className="mb-1 text-[9px] font-semibold uppercase tracking-wide text-gray-300">2. Capa sobre el personaje</div>
                      <div className="grid grid-cols-3 gap-1">
                        {([
                          { id: 'front' as const, label: 'Encima' },
                          { id: 'auto' as const, label: 'Auto' },
                          { id: 'back' as const, label: 'Detrás' },
                        ]).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={selectedMarkBodySettings.layerOrder === opt.id}
                            onClick={() => onUpdateSelectedMarkProps({ layerOrder: opt.id })}
                            className={`rounded border px-1.5 py-1 text-[9px] font-semibold transition ${
                              selectedMarkBodySettings.layerOrder === opt.id
                                ? 'border-emerald-300 bg-emerald-500/25 text-white'
                                : 'border-night-600 bg-night-900/80 text-gray-300 hover:border-emerald-400/40'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 3. Ajuste fino anclado (Offset X/Y + D-pad) */}
                    <div>
                      <div className="mb-1 flex items-center justify-between text-[9px] font-semibold uppercase tracking-wide text-gray-300">
                        <span>3. Ajuste fino sin soltar</span>
                        <span className="font-mono tabular-nums text-cyan-200">
                          {selectedMarkBodySettings.bodyOffsetX}px, {selectedMarkBodySettings.bodyOffsetY}px
                        </span>
                      </div>
                      <div className="grid grid-cols-5 gap-1">
                        <button type="button" onClick={() => onUpdateSelectedMarkProps({ bodyOffsetX: selectedMarkBodySettings.bodyOffsetX - 6 })} className="rounded border border-night-600 bg-night-900/80 py-1 text-[10px] text-gray-200 hover:border-cyan-400/60" title="Mover izquierda">←</button>
                        <button type="button" onClick={() => onUpdateSelectedMarkProps({ bodyOffsetY: selectedMarkBodySettings.bodyOffsetY - 6 })} className="rounded border border-night-600 bg-night-900/80 py-1 text-[10px] text-gray-200 hover:border-cyan-400/60" title="Mover arriba">↑</button>
                        <button type="button" onClick={() => onUpdateSelectedMarkProps({ bodyOffsetY: selectedMarkBodySettings.bodyOffsetY + 6 })} className="rounded border border-night-600 bg-night-900/80 py-1 text-[10px] text-gray-200 hover:border-cyan-400/60" title="Mover abajo">↓</button>
                        <button type="button" onClick={() => onUpdateSelectedMarkProps({ bodyOffsetX: selectedMarkBodySettings.bodyOffsetX + 6 })} className="rounded border border-night-600 bg-night-900/80 py-1 text-[10px] text-gray-200 hover:border-cyan-400/60" title="Mover derecha">→</button>
                        <button type="button" onClick={() => onUpdateSelectedMarkProps({ bodyOffsetX: 0, bodyOffsetY: 0 })} className="rounded border border-night-600 bg-night-900/80 py-1 text-[9px] text-amber-200 hover:border-amber-400/60" title="Re-centrar en hueso">⟲</button>
                      </div>
                    </div>

                    {/* 4. Estabilizador anti-temblor */}
                    <label className="block">
                      <span className="mb-0.5 flex items-center justify-between text-[9px] font-semibold uppercase tracking-wide text-gray-300">
                        <span>4. Estabilizador (anti-temblor)</span>
                        <span className="font-mono tabular-nums text-emerald-200">{Math.round(selectedMarkBodySettings.bodySmoothing * 100)}%</span>
                      </span>
                      <input
                        type="range"
                        min="0"
                        max="0.92"
                        step="0.04"
                        value={selectedMarkBodySettings.bodySmoothing}
                        onChange={(e) => onUpdateSelectedMarkProps({ bodySmoothing: Number(e.target.value) })}
                        className="w-full accent-emerald-400"
                      />
                    </label>

                    {/* 5 & 6. Bloquear giro/escala + Refuerzo híbrido píxel */}
                    <div>
                      <div className="mb-1 text-[9px] font-semibold uppercase tracking-wide text-gray-300">5–6. Seguimiento de giro, escala y píxel</div>
                      <div className="grid grid-cols-3 gap-1">
                        <button
                          type="button"
                          aria-pressed={selectedMarkBodySettings.followRotation}
                          onClick={() => onUpdateSelectedMarkProps({ followRotation: !selectedMarkBodySettings.followRotation })}
                          className={`rounded border px-1 py-1 text-[9px] font-semibold transition ${selectedMarkBodySettings.followRotation ? 'border-cyan-300 bg-cyan-500/20 text-cyan-100' : 'border-night-600 bg-night-900/80 text-gray-400'}`}
                        >
                          Giro {selectedMarkBodySettings.followRotation ? 'ON' : 'OFF'}
                        </button>
                        <button
                          type="button"
                          aria-pressed={selectedMarkBodySettings.followScale}
                          onClick={() => onUpdateSelectedMarkProps({ followScale: !selectedMarkBodySettings.followScale })}
                          className={`rounded border px-1 py-1 text-[9px] font-semibold transition ${selectedMarkBodySettings.followScale ? 'border-cyan-300 bg-cyan-500/20 text-cyan-100' : 'border-night-600 bg-night-900/80 text-gray-400'}`}
                        >
                          Escala {selectedMarkBodySettings.followScale ? 'ON' : 'OFF'}
                        </button>
                        <button
                          type="button"
                          aria-pressed={selectedMarkBodySettings.hybridPixelLock}
                          onClick={() => onUpdateSelectedMarkProps({ hybridPixelLock: !selectedMarkBodySettings.hybridPixelLock })}
                          className={`rounded border px-1 py-1 text-[9px] font-semibold transition ${selectedMarkBodySettings.hybridPixelLock ? 'border-emerald-300 bg-emerald-500/20 text-emerald-100' : 'border-night-600 bg-night-900/80 text-gray-400'}`}
                        >
                          Híbrido {selectedMarkBodySettings.hybridPixelLock ? 'ON' : 'OFF'}
                        </button>
                      </div>
                    </div>

                    {/* 7. Opacidad y Modo de mezcla real */}
                    <div className="space-y-1.5">
                      <label className="block">
                        <span className="mb-0.5 flex items-center justify-between text-[9px] font-semibold uppercase tracking-wide text-gray-300">
                          <span>7. Opacidad y mezcla realista</span>
                          <span className="font-mono tabular-nums text-cyan-200">{Math.round(selectedMarkBodySettings.opacity * 100)}%</span>
                        </span>
                        <input
                          type="range"
                          min="0.05"
                          max="1"
                          step="0.05"
                          value={selectedMarkBodySettings.opacity}
                          onChange={(e) => onUpdateSelectedMarkProps({ opacity: Number(e.target.value) })}
                          className="w-full accent-cyan-400"
                        />
                      </label>
                      <select
                        value={selectedMarkBodySettings.blendMode}
                        onChange={(e) => onUpdateSelectedMarkProps({ blendMode: e.target.value as VfxBlendMode })}
                        aria-label="Modo de mezcla del efecto"
                        className="w-full rounded border border-night-600 bg-night-950 px-2 py-1 text-[10px] text-gray-100 focus:border-cyan-400 focus:outline-none"
                      >
                        <option value="normal">Normal (Directo)</option>
                        <option value="multiply">Multiplicar (Sangre/Sombra en tela)</option>
                        <option value="screen">Trama (Fuego/Brillo limpio)</option>
                        <option value="lighter">Sumar (Energía/Destello intenso)</option>
                        <option value="overlay">Superponer (Integración contraste)</option>
                        <option value="soft-light">Luz suave (Piel/Textura natural)</option>
                      </select>
                    </div>

                    {/* 8. Espejar / Duplicar al lado opuesto */}
                    <div className="grid grid-cols-1 gap-1">
                      <div className="text-[9px] font-semibold uppercase tracking-wide text-gray-300">8. Simetría corporal</div>
                      <button
                        type="button"
                        disabled={!selectedMarkBodySettings.hasBodyAnchor || bodyBakeBusy}
                        onClick={onMirrorSelectedMark}
                        className="rounded border border-violet-400/45 bg-violet-500/15 px-2 py-1.5 text-[10px] font-semibold text-violet-100 transition hover:bg-violet-500/25 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        ⇄ Espejar y duplicar al lado opuesto
                      </button>
                    </div>

                    {/* 9. Ajuste exacto al cabezal */}
                    <div>
                      <div className="mb-1 text-[9px] font-semibold uppercase tracking-wide text-gray-300">9. Recorte al cabezal actual</div>
                      <div className="grid grid-cols-2 gap-1">
                        <button type="button" onClick={() => onSnapSelectedMarkTiming('start')} className="rounded border border-night-600 bg-night-900/80 px-2 py-1 text-[9px] font-semibold text-gray-200 hover:border-cyan-400/50">
                          ⇥ Iniciar aquí
                        </button>
                        <button type="button" onClick={() => onSnapSelectedMarkTiming('end')} className="rounded border border-night-600 bg-night-900/80 px-2 py-1 text-[9px] font-semibold text-gray-200 hover:border-cyan-400/50">
                          ⇤ Terminar aquí
                        </button>
                      </div>
                    </div>

                    {/* 10. Hornear rastreo a keyframes editables */}
                    <div>
                      <div className="mb-1 text-[9px] font-semibold uppercase tracking-wide text-gray-300">10. Congelar rastreo (Anti-fallo)</div>
                      <button
                        type="button"
                        disabled={!hasVideo || (!selectedMarkBodySettings.hasBodyAnchor && !bodyBakeBusy)}
                        onClick={bodyBakeBusy ? onCancelBodyBake : onBakeBodyTrack}
                        className={`w-full rounded border px-2 py-1.5 text-[10px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                          bodyBakeBusy
                            ? 'border-rose-400/60 bg-rose-500/20 text-rose-100'
                            : 'border-amber-300/50 bg-amber-400/15 text-amber-100 hover:bg-amber-400/25'
                        }`}
                      >
                        {bodyBakeBusy ? '✕ Cancelar horneado' : '🔒 Hornear cuerpo a Keyframes'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
              <button type="button" onClick={autoTrackBusy ? onCancelAutoTrack : onAutoTrackSelectedMark} disabled={!autoTrackBusy && !canAutoTrackSelectedMark} className="rounded-md border border-emerald-300/40 bg-emerald-500/10 px-3 py-2 text-left text-xs font-semibold text-emerald-100 transition enabled:hover:border-emerald-200 enabled:hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-45">
                {autoTrackBusy ? '✕ Cancelar AUTO VFX' : '⚡ Fijar al objetivo (AUTO VFX 4×4)'}
              </button>
              <div className="rounded-md border border-violet-400/35 bg-violet-950/25 p-2.5">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-violet-200">Planar Track Mocha (OpenCV)</span>
                  <span className={`rounded px-1.5 py-0.5 text-[9px] font-semibold ${
                    mochaOpenCvStatus === 'ready'
                      ? 'bg-emerald-500/20 text-emerald-200'
                      : mochaOpenCvStatus === 'loading'
                        ? 'bg-cyan-500/20 text-cyan-200'
                        : mochaOpenCvStatus === 'error'
                          ? 'bg-amber-500/20 text-amber-200'
                          : 'bg-emerald-500/15 text-emerald-200'
                  }`}>
                    {mochaOpenCvStatus === 'ready' ? 'CV LISTO' : mochaOpenCvStatus === 'loading' ? 'CARGANDO CV…' : mochaOpenCvStatus === 'error' ? 'PLANAR JS' : 'PLANAR LISTO'}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  <button
                    type="button"
                    onClick={onMochaAutoTrack}
                    disabled={!hasVideo || !mochaHasAnyMark || mochaIsTracking}
                    className="rounded-md border border-cyan-300/60 bg-gradient-to-r from-cyan-500/25 via-violet-500/25 to-emerald-500/20 px-2.5 py-2 text-left text-[11px] font-bold text-white shadow-sm transition enabled:hover:border-cyan-200 enabled:hover:from-cyan-500/35 enabled:hover:to-emerald-500/30 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {mochaIsTracking ? '● Siguiendo automáticamente…' : '⚡ Seguir automático (1 clic)'}
                  </button>
                  <p className="px-0.5 text-[10px] leading-snug text-cyan-100/80">
                    Un solo clic crea el cuadro sobre el efecto y sigue el movimiento solo.
                  </p>
                  <button
                    type="button"
                    onClick={mochaDrawMode ? onMochaCancelDraw : onMochaStartDraw}
                    disabled={!hasVideo || mochaIsTracking}
                    className={`rounded-md border px-2.5 py-1.5 text-left text-[11px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-45 ${
                      mochaIsLost
                        ? 'border-amber-400/70 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30'
                        : mochaDrawMode
                          ? 'border-cyan-300 bg-cyan-500/20 text-cyan-100'
                          : 'border-violet-300/40 bg-night-900/80 text-violet-100 hover:border-violet-200'
                    }`}
                  >
                    {mochaDrawMode
                      ? `✕ Cancelar cuadro (${mochaDraftCornerCount}/4 esquinas)`
                      : mochaIsLost
                        ? '↺ Volver a dibujar cuadro'
                        : mochaHasQuad
                          ? '✎ Ajustar cuadro manual (4 esquinas)'
                          : '⬚ Dibujar cuadro manual (4 esquinas)'}
                  </button>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={onMochaTrack}
                      disabled={!hasVideo || !mochaHasQuad || mochaIsTracking || mochaDrawMode}
                      className="rounded-md border border-emerald-400/45 bg-emerald-500/15 px-2.5 py-1.5 text-center text-[11px] font-semibold text-emerald-100 transition enabled:hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {mochaIsTracking ? '● Tracking…' : '▶ Track'}
                    </button>
                    <button
                      type="button"
                      onClick={onMochaStop}
                      disabled={!mochaIsTracking}
                      className="rounded-md border border-rose-400/45 bg-rose-500/15 px-2.5 py-1.5 text-center text-[11px] font-semibold text-rose-100 transition enabled:hover:bg-rose-500/25 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      ■ Stop
                    </button>
                  </div>
                  {mochaHasQuad && !mochaIsTracking && (
                    <button
                      type="button"
                      onClick={onMochaClearTrack}
                      className="rounded border border-night-600 bg-night-900/60 px-2 py-1 text-[10px] text-gray-300 transition hover:border-rose-400/40 hover:text-rose-200"
                    >
                      Quitar tracking planar ({mochaKeyframeCount} frames)
                    </button>
                  )}
                </div>
                <p
                  role={mochaStatusMessage.startsWith('Importación fallida:') ? 'alert' : 'status'}
                  className={`mt-1.5 text-[10px] leading-snug ${
                    mochaStatusMessage.startsWith('Importación fallida:')
                      ? 'font-medium text-rose-200'
                      : mochaIsLost
                        ? 'font-medium text-amber-200'
                        : 'text-gray-400'
                  }`}
                >
                  {mochaStatusMessage || (mochaHasQuad
                    ? `Superficie fijada (${mochaTrackedPoints} puntos LK · ${mochaKeyframeCount} frames con warpPerspective).`
                    : 'Dibuja 4 esquinas sobre la superficie (ej. pecho) y pulsa Track para deformar con homografía RANSAC.')}
                </p>
                <div className="mt-3 space-y-2 border-t border-violet-400/20 pt-3">
                  <input
                    ref={mochaImportInputRef}
                    type="file"
                    accept=".json,.txt,.tsv,.csv,.jsx,application/json,text/plain,text/javascript"
                    className="hidden"
                    onChange={async (event) => {
                      const file = event.currentTarget.files?.[0];
                      event.currentTarget.value = '';
                      if (!file) return;
                      try {
                        const contents = await file.text();
                        setMochaImportText(contents);
                        setMochaImportError(null);
                        onMochaImportTrackingData(contents);
                      } catch (error) {
                        setMochaImportError(error instanceof Error ? error.message : 'No se pudo leer el archivo.');
                      }
                    }}
                  />
                  <div>
                    <h4 className="text-[10px] font-semibold uppercase tracking-wider text-violet-100">Intercambio Mocha Pro · After Effects</h4>
                    <p className="mt-1 text-[10px] leading-relaxed text-gray-400">En Mocha Pro, exporta “After Effects Corner Pin” y pega el keyframe data aquí. También admite texto Position/Scale/Rotation de After Effects y JSON de AutoFX.</p>
                  </div>
                  <textarea
                    rows={4}
                    value={mochaImportText}
                    onChange={(event) => {
                      setMochaImportText(event.target.value);
                      setMochaImportError(null);
                    }}
                    placeholder={'Pega aquí “Adobe After Effects Keyframe Data”…'}
                    aria-label="Datos de tracking Mocha Pro o After Effects"
                    className="w-full resize-y rounded-md border border-night-600 bg-night-950/80 px-2.5 py-2 font-mono text-[10px] leading-relaxed text-gray-200 outline-none placeholder:text-gray-600 focus:border-violet-300/60"
                  />
                  {mochaImportError && <p className="text-[10px] text-rose-200" role="alert">{mochaImportError}</p>}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onMochaImportTrackingData(mochaImportText)}
                      disabled={!hasVideo || !mochaHasSelectedMark || !mochaImportText.trim() || mochaIsTracking}
                      className="rounded-md border border-violet-300/45 bg-violet-500/15 px-2 py-1.5 text-[10px] font-semibold text-violet-100 transition enabled:hover:bg-violet-500/25 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Importar datos
                    </button>
                    <button
                      type="button"
                      onClick={() => mochaImportInputRef.current?.click()}
                      disabled={!hasVideo || !mochaHasSelectedMark || mochaIsTracking}
                      className="rounded-md border border-night-600 bg-night-900/80 px-2 py-1.5 text-[10px] font-semibold text-gray-200 transition enabled:hover:border-violet-300/45 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Abrir archivo
                    </button>
                    <button
                      type="button"
                      onClick={onMochaExportJson}
                      disabled={!mochaHasSelectedMark || mochaIsTracking}
                      className="rounded-md border border-cyan-300/35 bg-cyan-500/10 px-2 py-1.5 text-[10px] font-semibold text-cyan-100 transition enabled:hover:bg-cyan-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Exportar JSON AutoFX
                    </button>
                    <button
                      type="button"
                      onClick={onMochaExportAfterEffects}
                      disabled={!mochaHasSelectedMark || mochaIsTracking}
                      className="rounded-md border border-amber-300/35 bg-amber-500/10 px-2 py-1.5 text-[10px] font-semibold text-amber-100 transition enabled:hover:bg-amber-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Exportar JSX para AE
                    </button>
                  </div>
                  <p className="text-[10px] leading-relaxed text-gray-500">El JSX se ejecuta en After Effects con File → Scripts → Run Script File y aplica Corner Pin al layer seleccionado (o crea uno). Los proyectos nativos .mocha no se modifican.</p>
                </div>
              </div>
              <p className="text-[10px] leading-relaxed text-gray-400">Al colocar un efecto se ancla automáticamente a los píxeles del objetivo. Pulsa “Fijar al objetivo” para hornear malla 4×4 y oclusión en todo el clip ({selectedMarkKeyframeCount} keyframe{selectedMarkKeyframeCount === 1 ? '' : 's'}).</p>
              {autoVfxStage !== 'idle' && (
                <p className="text-[10px] font-medium text-cyan-100" role="status" aria-live="polite">
                  {autoVfxStage === 'models' ? 'Inicializando modelos IA offline…' : autoVfxStage === 'tracking' ? 'Analizando movimiento, homografía y malla 4x4…' : autoVfxStage === 'occlusion' ? 'Generando máscara de oclusión IA…' : autoVfxStage === 'baking' ? 'Estabilizando con Kalman y horneando keyframes…' : autoVfxStage === 'complete' ? autoVfxMessage : 'AUTO VFX detenido por un error'}
                </p>
              )}
              {autoTrackBusy && (
                <div role="status" aria-live="polite" aria-label="Progreso de AUTO VFX">
                  <div className="mb-1 flex justify-between text-[10px] text-emerald-100/80"><span>Analizando movimiento: {Math.round(autoTrackProgress)}%</span><span className="font-mono tabular-nums">{Math.round(autoTrackProgress)}%</span></div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-night-950" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(autoTrackProgress)}><div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-300 transition-[width] duration-150" style={{ width: `${Math.max(0, Math.min(100, autoTrackProgress))}%` }} /></div>
                </div>
              )}
              {autoVfxError && (
                <div className="rounded-md border border-red-300/40 bg-red-950/50 p-2.5 text-[10px] text-red-100" role="alert" aria-live="assertive">
                  <div className="mb-1 flex items-center gap-1.5 font-semibold"><CircleAlert className="h-3.5 w-3.5 flex-shrink-0" />Error {autoVfxError.range}</div>
                  <p className="leading-relaxed">{autoVfxError.message}</p>
                  <p className="mt-1 leading-relaxed text-red-100/75">{autoVfxError.suggestion}</p>
                  <button type="button" onClick={onAutoVfxManualCorrection} className="mt-2 rounded border border-red-200/40 px-2 py-1 font-semibold text-white hover:bg-red-300/10">
                    Ir al intervalo y corregir keyframes
                  </button>
                </div>
              )}
            </div>
            {selectedMarkDuration !== null && (
              <label className="mt-3 block rounded-md border border-night-600 bg-night-900/80 px-2.5 py-2">
                <span className="mb-1.5 flex items-center justify-between gap-2 text-[10px] text-gray-300">
                  <span>Duración / Estirar efecto</span>
                  <span className="font-mono tabular-nums text-cyan-200">{selectedMarkDuration.toFixed(1)} s</span>
                </span>
                <input type="range" min="0.2" max={Math.max(0.2, selectedMarkMaxDuration)} step="0.1" value={Math.min(selectedMarkDuration, Math.max(0.2, selectedMarkMaxDuration))} onChange={(event) => onSelectedMarkDurationChange(Number(event.target.value))} aria-label="Duración del efecto seleccionado" className="w-full accent-cyan-400" />
              </label>
            )}
          </section>
        )}
        {tab === 'auto' && (
          <>
            <section className="space-y-2.5 rounded-lg border border-cyan-400/35 bg-gradient-to-br from-cyan-950/35 via-night-900 to-night-950 p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-cyan-200">
                    <Sparkles className="h-3.5 w-3.5 flex-shrink-0" /> Packs de Cine Offline · 6
                  </h3>
                  <p className="mt-0.5 text-[10px] text-cyan-100/70">
                    Incluidos y activos por defecto sin internet ({CINEMA_PACK_CATALOG.filter((p) => cinemaPacks[p.id].enabled).length}/6 activos)
                  </p>
                </div>
                {CINEMA_PACK_CATALOG.some((p) => !cinemaPacks[p.id].enabled) && (
                  <button
                    type="button"
                    onClick={onEnableAllCinemaPacks}
                    className="flex-shrink-0 rounded-md border border-emerald-400/40 bg-emerald-500/15 px-2 py-1 text-[10px] font-semibold text-emerald-100 transition hover:bg-emerald-500/25"
                  >
                    Activar 6
                  </button>
                )}
              </div>
              <div className="space-y-2">
                {CINEMA_PACK_CATALOG.map((pack) => {
                  const cfg = cinemaPacks[pack.id];
                  const accentStyles: Record<CinemaPackMeta['accent'], { border: string; badge: string; switchOn: string; slider: string; title: string }> = {
                    cyan: { border: 'border-cyan-400/45 bg-cyan-500/10', badge: 'bg-cyan-500/20 text-cyan-100', switchOn: 'bg-cyan-400/90', slider: 'accent-cyan-400', title: 'text-cyan-100' },
                    amber: { border: 'border-amber-400/45 bg-amber-500/10', badge: 'bg-amber-500/20 text-amber-100', switchOn: 'bg-amber-400/90', slider: 'accent-amber-400', title: 'text-amber-100' },
                    emerald: { border: 'border-emerald-400/45 bg-emerald-500/10', badge: 'bg-emerald-500/20 text-emerald-100', switchOn: 'bg-emerald-400/90', slider: 'accent-emerald-400', title: 'text-emerald-100' },
                    orange: { border: 'border-orange-400/45 bg-orange-500/10', badge: 'bg-orange-500/20 text-orange-100', switchOn: 'bg-orange-400/90', slider: 'accent-orange-400', title: 'text-orange-100' },
                    violet: { border: 'border-violet-400/45 bg-violet-500/10', badge: 'bg-violet-500/20 text-violet-100', switchOn: 'bg-violet-400/90', slider: 'accent-violet-400', title: 'text-violet-100' },
                    pink: { border: 'border-pink-400/45 bg-pink-500/10', badge: 'bg-pink-500/20 text-pink-100', switchOn: 'bg-pink-400/90', slider: 'accent-pink-400', title: 'text-pink-100' },
                  };
                  const style = accentStyles[pack.accent];
                  return (
                    <div
                      key={pack.id}
                      className={`rounded-md border p-2.5 transition ${
                        cfg.enabled ? style.border : 'border-night-700 bg-night-900/60 opacity-75'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`text-xs font-semibold ${cfg.enabled ? style.title : 'text-gray-300'}`}>
                              {pack.name}
                            </span>
                            <span className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide ${cfg.enabled ? style.badge : 'bg-night-800 text-gray-400'}`}>
                              {cfg.enabled ? 'Activo · Offline' : 'Pausado'}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[10px] font-medium text-gray-400">{pack.inspiredBy}</p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={cfg.enabled}
                          aria-label={`${cfg.enabled ? 'Desactivar' : 'Activar'} ${pack.name}`}
                          onClick={() => onCinemaPackChange(pack.id, { enabled: !cfg.enabled })}
                          className={`relative mt-0.5 h-5 w-9 flex-shrink-0 rounded-full transition ${cfg.enabled ? style.switchOn : 'bg-night-600'}`}
                        >
                          <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${cfg.enabled ? 'translate-x-4' : 'translate-x-0.5'}`} />
                        </button>
                      </div>
                      <p className="mt-1.5 text-[10px] leading-relaxed text-gray-300/90">{pack.description}</p>
                      <label className="mt-2 block">
                        <span className="mb-1 flex items-center justify-between text-[9px] text-gray-400">
                          <span>{pack.category}</span>
                          <span className="font-mono tabular-nums text-gray-200">{Math.round(cfg.strength * 100)}%</span>
                        </span>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.02"
                          value={cfg.strength}
                          onChange={(e) => onCinemaPackChange(pack.id, { enabled: true, strength: Number(e.target.value) })}
                          aria-label={`Intensidad de ${pack.name}`}
                          className={`w-full ${style.slider}`}
                        />
                      </label>
                    </div>
                  );
                })}
              </div>
            </section>
            <section className="rounded-lg border border-neon-violet/40 bg-gradient-to-br from-neon-purple/15 to-neon-blue/10 p-3">
              <div className="flex min-w-0 gap-2">
                <button
                  type="button"
                  onClick={onAutoEdit}
                  disabled={!hasVideo || autoEditBusy}
                  className="flex min-w-0 flex-1 items-center justify-center gap-2 rounded-md bg-gradient-to-r from-neon-purple to-neon-blue px-2 py-2.5 text-sm font-semibold text-white shadow-neon-sm transition enabled:hover:shadow-neon disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Wand2 className={`h-4 w-4 flex-shrink-0 ${autoEditBusy ? 'animate-pulse' : ''}`} />
                  <span className="truncate">{autoEditBusy ? 'Analizando video…' : 'Editor Automático'}</span>
                </button>
                <select
                  value={autoEditStyle}
                  onChange={(event) => onAutoEditStyleChange(event.target.value as 'action' | 'zombie' | 'scifi')}
                  aria-label={language === 'es' ? 'Estilo del Editor Automático' : 'Auto Editor style'}
                  className="w-32 flex-shrink-0 rounded-md border border-night-600 bg-night-900 px-2 text-[10px] text-gray-200 outline-none focus:border-neon-violet"
                >
                  <option value="action">Tiroteo Acción</option>
                  <option value="zombie">Ataque Zombie</option>
                  <option value="scifi">Sci-Fi / Energía</option>
                </select>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-gray-400">
                Detecta picos de acción, disparos y rostros para sincronizar efectos automáticamente.
              </p>
              {autoEditBusy && (
                <div className="mt-3" role="status" aria-live="polite" aria-label={language === 'es' ? 'Progreso del Editor Automático' : 'Auto Editor progress'}>
                  <div className="mb-1 flex items-center justify-between text-[10px] text-cyan-100/80">
                    <span>{autoEditMessage || (language === 'es' ? 'Analizando video…' : 'Analyzing video…')}</span>
                    <span className="font-mono tabular-nums">{Math.round(autoEditProgress)}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-night-950" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(autoEditProgress)}>
                    <div className="h-full rounded-full bg-gradient-to-r from-neon-purple to-neon-cyan transition-[width] duration-200" style={{ width: `${Math.max(0, Math.min(100, autoEditProgress))}%` }} />
                  </div>
                </div>
              )}
              {!autoEditBusy && autoEditMessage && <p role="status" className="mt-2 text-[11px] text-cyan-200">{autoEditMessage}</p>}
            </section>
            <section>
              <h3 className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-neon-cyan">
                <Film className="h-3.5 w-3.5" /> Filtros rápidos
              </h3>
              <div className="space-y-1.5">
                {FILTERS.filter((filter) => !HOLLYWOOD_LUT_IDS.includes(filter.id)).map((f) => {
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
              <h3 className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-neon-violet">
                <Film className="h-3.5 w-3.5" /> Hollywood Cinema LUTs · 12
              </h3>
              <div className="space-y-1.5">
                {FILTERS.filter((filter) => HOLLYWOOD_LUT_IDS.includes(filter.id)).map((filter) => {
                  const active = filter.id === activeFilter;
                  return (
                    <button
                      key={filter.id}
                      type="button"
                      onClick={() => onFilterChange(filter.id)}
                      className={`w-full rounded-lg border px-3 py-2.5 text-left transition ${active ? 'border-neon-violet bg-neon-violet/15 text-white shadow-neon-sm' : 'border-night-600 bg-night-800/60 text-gray-300 hover:border-neon-violet/50 hover:text-white'}`}
                    >
                      <span className="block text-sm font-medium">{filter.label}</span>
                      <span className="block text-[11px] text-gray-500">{filter.hint}</span>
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
            <section className="rounded-lg border border-amber-400/30 bg-gradient-to-br from-amber-500/10 to-night-900 p-3 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-amber-200">
                  <Sparkle className="h-3.5 w-3.5" /> Mejorador de Calidad
                </h3>
                <button
                  type="button"
                  role="switch"
                  aria-checked={qualityEnhancer.enabled}
                  onClick={() => onQualityEnhancerChange({ enabled: !qualityEnhancer.enabled })}
                  className={`relative h-5 w-9 flex-shrink-0 rounded-full transition ${qualityEnhancer.enabled ? 'bg-amber-400/80' : 'bg-night-600'}`}
                >
                  <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${qualityEnhancer.enabled ? 'translate-x-4' : 'translate-x-0.5'}`} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(Object.keys(QUALITY_PRESETS) as QualityPresetId[]).map((presetId) => {
                  const p = QUALITY_PRESETS[presetId];
                  const active = qualityEnhancer.preset === presetId;
                  return (
                    <button
                      key={presetId}
                      type="button"
                      onClick={() => onQualityEnhancerChange({ enabled: true, preset: presetId, ...p.settings })}
                      className={`rounded-md border px-2 py-1.5 text-[10px] font-semibold transition ${active && qualityEnhancer.enabled ? 'border-amber-300 bg-amber-400/20 text-white' : 'border-night-600 bg-night-900/70 text-gray-300 hover:border-amber-300/50'}`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
              <div className="space-y-2 text-[10px] text-gray-300">
                <label className="block">
                  <span className="mb-1 flex justify-between"><span>Nitidez adaptativa</span><span className="font-mono text-amber-200">{Math.round(qualityEnhancer.sharpen * 100)}%</span></span>
                  <input type="range" min="0" max="1" step="0.02" value={qualityEnhancer.sharpen} onChange={(e) => onQualityEnhancerChange({ enabled: true, sharpen: Number(e.target.value) })} className="w-full accent-amber-400" />
                </label>
                <label className="block">
                  <span className="mb-1 flex justify-between"><span>Limpieza de ruido</span><span className="font-mono text-amber-200">{Math.round(qualityEnhancer.denoise * 100)}%</span></span>
                  <input type="range" min="0" max="1" step="0.02" value={qualityEnhancer.denoise} onChange={(e) => onQualityEnhancerChange({ enabled: true, denoise: Number(e.target.value) })} className="w-full accent-amber-400" />
                </label>
                <label className="block">
                  <span className="mb-1 flex justify-between"><span>Contraste cinematográfico</span><span className="font-mono text-amber-200">{Math.round(qualityEnhancer.contrast * 100)}%</span></span>
                  <input type="range" min="0" max="1" step="0.02" value={qualityEnhancer.contrast} onChange={(e) => onQualityEnhancerChange({ enabled: true, contrast: Number(e.target.value) })} className="w-full accent-amber-400" />
                </label>
                <label className="block">
                  <span className="mb-1 flex justify-between"><span>Grano fílmico</span><span className="font-mono text-amber-200">{Math.round(qualityEnhancer.filmGrain * 100)}%</span></span>
                  <input type="range" min="0" max="1" step="0.02" value={qualityEnhancer.filmGrain} onChange={(e) => onQualityEnhancerChange({ enabled: true, filmGrain: Number(e.target.value) })} className="w-full accent-amber-400" />
                </label>
                <label className="flex items-center justify-between pt-1">
                  <span>Color grading automático</span>
                  <input type="checkbox" checked={qualityEnhancer.autoGrade} onChange={(e) => onQualityEnhancerChange({ enabled: true, autoGrade: e.target.checked })} className="accent-amber-400" />
                </label>
              </div>
            </section>
          </>
        )}

        {tab === 'chroma' && (
          <section className="space-y-4">
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-night-600 bg-night-800/70 px-3 py-3">
              <span>
                <span className="block text-sm font-medium text-white">{language === 'es' ? 'Activar Chroma Key' : 'Enable Chroma Key'}</span>
                <span className="block text-[11px] text-gray-500">{language === 'es' ? 'Elimina el color seleccionado en tiempo real' : 'Removes the selected color in real time'}</span>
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
                {language === 'es' ? 'Color clave' : 'Key color'}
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
                  <option value="custom">{language === 'es' ? 'Personalizado' : 'Custom'}</option>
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
                <span>{language === 'es' ? 'Similitud / Tolerancia' : 'Similarity / Tolerance'}</span>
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
                <span>{language === 'es' ? 'Suavidad del borde' : 'Edge smoothness'}</span>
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
                  {language === 'es' ? 'Quitar fondo' : 'Remove background'}
                </button>
              )}
            </div>
            <div className="mt-4 space-y-3 rounded-lg border border-cyan-400/30 bg-gradient-to-br from-cyan-950/35 to-night-900 p-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-widest text-cyan-200">Cambiador de Fondo AI</h3>
                  <p className="mt-0.5 text-[10px] text-gray-400">Reemplaza el fondo sin tela verde + Light Wrap automático</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={backgroundChanger.enabled}
                  onClick={() => onBackgroundChangerChange({ enabled: !backgroundChanger.enabled })}
                  className={`relative h-5 w-9 flex-shrink-0 rounded-full transition ${backgroundChanger.enabled ? 'bg-cyan-400/80' : 'bg-night-600'}`}
                >
                  <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${backgroundChanger.enabled ? 'translate-x-4' : 'translate-x-0.5'}`} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button type="button" onClick={() => onBackgroundChangerChange({ enabled: true, mode: 'virtual' })} className={`rounded-md border px-2 py-1.5 text-[10px] font-semibold ${backgroundChanger.mode === 'virtual' ? 'border-cyan-300 bg-cyan-400/20 text-white' : 'border-night-600 bg-night-900 text-gray-300'}`}>
                  Escena Virtual
                </button>
                <button type="button" onClick={() => onBackgroundChangerChange({ enabled: true, mode: 'media' })} className={`rounded-md border px-2 py-1.5 text-[10px] font-semibold ${backgroundChanger.mode === 'media' ? 'border-cyan-300 bg-cyan-400/20 text-white' : 'border-night-600 bg-night-900 text-gray-300'}`}>
                  Imagen / Video
                </button>
              </div>
              {backgroundChanger.mode === 'virtual' && (
                <div className="grid grid-cols-1 gap-1.5">
                  {VIRTUAL_SCENES.map((scene) => (
                    <button
                      key={scene.id}
                      type="button"
                      onClick={() => onBackgroundChangerChange({ enabled: true, mode: 'virtual', virtualScene: scene.id as VirtualSceneId })}
                      className={`rounded-md border px-2.5 py-2 text-left transition ${backgroundChanger.virtualScene === scene.id && backgroundChanger.enabled ? 'border-cyan-300 bg-cyan-400/15 text-white' : 'border-night-700 bg-night-900/70 text-gray-300 hover:border-cyan-300/40'}`}
                    >
                      <span className="block text-[11px] font-semibold">{scene.label}</span>
                      <span className="block text-[9px] text-gray-500">{scene.hint}</span>
                    </button>
                  ))}
                </div>
              )}
              <div className="space-y-2 text-[10px] text-gray-300">
                <label className="block">
                  <span className="mb-1 flex justify-between"><span>Light Wrap de bordes</span><span className="font-mono text-cyan-200">{Math.round(backgroundChanger.lightWrapStrength * 100)}%</span></span>
                  <input type="range" min="0" max="1" step="0.02" value={backgroundChanger.lightWrapStrength} onChange={(e) => onBackgroundChangerChange({ lightWrapStrength: Number(e.target.value) })} className="w-full accent-cyan-400" />
                </label>
                <label className="block">
                  <span className="mb-1 flex justify-between"><span>Suavizado rotoscopia</span><span className="font-mono text-cyan-200">{backgroundChanger.edgeFeather}px</span></span>
                  <input type="range" min="0" max="12" step="1" value={backgroundChanger.edgeFeather} onChange={(e) => onBackgroundChangerChange({ edgeFeather: Number(e.target.value) })} className="w-full accent-cyan-400" />
                </label>
                <label className="block">
                  <span className="mb-1 flex justify-between"><span>Desenfoque del fondo</span><span className="font-mono text-cyan-200">{backgroundChanger.backgroundBlur}px</span></span>
                  <input type="range" min="0" max="24" step="1" value={backgroundChanger.backgroundBlur} onChange={(e) => onBackgroundChangerChange({ backgroundBlur: Number(e.target.value) })} className="w-full accent-cyan-400" />
                </label>
              </div>
            </div>
          </section>
        )}

        {tab === 'audio' && (
          <section className="space-y-3">
            <div className="rounded-lg border border-emerald-400/35 bg-gradient-to-br from-emerald-500/15 via-night-900 to-cyan-950/35 p-3 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-widest text-emerald-200">Limpieza Real de Voz y Audio</h3>
                  <p className="mt-0.5 text-[10px] text-emerald-100/75">
                    Procesamiento DSP en vivo para el audio del video y la exportación final.
                  </p>
                </div>
                {onStudioAudioSettingsChange && (
                  <button
                    type="button"
                    aria-pressed={Boolean(studioAudioSettings.bypass)}
                    onClick={() => onStudioAudioSettingsChange({ bypass: !studioAudioSettings.bypass })}
                    className={`flex-shrink-0 rounded-md border px-2 py-1 text-[10px] font-bold transition ${
                      studioAudioSettings.bypass
                        ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                        : 'border-emerald-400/60 bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/30'
                    }`}
                  >
                    {studioAudioSettings.bypass ? 'A/B: ORIGINAL' : 'A/B: LIMPIO'}
                  </button>
                )}
              </div>

              <AudioLiveLevelMeter />

              {onStudioAudioSettingsChange && (
                <>
                  <div className="grid grid-cols-3 gap-1">
                    {([
                      ['podcast', 'Voz Podcast'],
                      ['streetClean', 'Ruido Calle'],
                      ['windCut', 'Quitar Viento'],
                      ['dialogue', 'Diálogo'],
                      ['cinema', 'Cinema'],
                      ['clean', 'Natural'],
                    ] as Array<[Exclude<StudioAudioPresetId, 'custom'>, string]>).map(([presetId, label]) => (
                      <button
                        key={presetId}
                        type="button"
                        onClick={() => onStudioAudioPresetChange(presetId)}
                        className={`rounded border px-1.5 py-1.5 text-[9px] font-semibold transition ${
                          studioAudioSettings.preset === presetId && !studioAudioSettings.bypass
                            ? 'border-emerald-400 bg-emerald-500/25 text-white'
                            : 'border-night-700 bg-night-900 text-gray-300 hover:border-emerald-400/50 hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2 rounded-md border border-night-700/80 bg-night-950/60 p-2.5">
                    <label className="block space-y-0.5">
                      <span className="flex justify-between text-[10px] text-gray-300">
                        <span>Corte Graves / Viento / Tráfico</span>
                        <span className="font-mono text-emerald-200">{Math.round(studioAudioSettings.rumbleCutHz ?? 85)} Hz</span>
                      </span>
                      <input
                        type="range"
                        min={20}
                        max={240}
                        step={5}
                        value={studioAudioSettings.rumbleCutHz ?? 85}
                        onChange={(e) => onStudioAudioSettingsChange({ rumbleCutHz: Number(e.target.value), bypass: false, preset: 'custom' })}
                        className="w-full accent-emerald-400"
                      />
                    </label>
                    <label className="block space-y-0.5">
                      <span className="flex justify-between text-[10px] text-gray-300">
                        <span>Corte Siseo / Ruido Agudo</span>
                        <span className="font-mono text-cyan-200">{((studioAudioSettings.hissCutHz ?? 17000) / 1000).toFixed(1)} kHz</span>
                      </span>
                      <input
                        type="range"
                        min={4000}
                        max={20000}
                        step={250}
                        value={studioAudioSettings.hissCutHz ?? 17000}
                        onChange={(e) => onStudioAudioSettingsChange({ hissCutHz: Number(e.target.value), bypass: false, preset: 'custom' })}
                        className="w-full accent-cyan-400"
                      />
                    </label>
                    <div className="space-y-1">
                      <span className="text-[10px] text-gray-300">Eliminar Zumbido Eléctrico (Hum)</span>
                      <div className="grid grid-cols-3 gap-1">
                        {([
                          [0, 'Apagado'],
                          [50, '50 Hz (EU)'],
                          [60, '60 Hz (US)'],
                        ] as Array<[0 | 50 | 60, string]>).map(([hz, label]) => (
                          <button
                            key={hz}
                            type="button"
                            onClick={() => onStudioAudioSettingsChange({ humNotchHz: hz, bypass: false, preset: 'custom' })}
                            className={`rounded border py-1 text-[9px] font-semibold transition ${
                              (studioAudioSettings.humNotchHz ?? 0) === hz
                                ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                                : 'border-night-700 bg-night-900 text-gray-400 hover:text-white'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <label className="block space-y-0.5">
                      <span className="flex justify-between text-[10px] text-gray-300">
                        <span>Volumen / Presencia de Salida</span>
                        <span className="font-mono text-amber-200">{Math.round((studioAudioSettings.outputGain ?? 1) * 100)}%</span>
                      </span>
                      <input
                        type="range"
                        min={0.5}
                        max={2.2}
                        step={0.05}
                        value={studioAudioSettings.outputGain ?? 1}
                        onChange={(e) => onStudioAudioSettingsChange({ outputGain: Number(e.target.value), bypass: false, preset: 'custom' })}
                        className="w-full accent-amber-400"
                      />
                    </label>
                  </div>
                </>
              )}
            </div>

            <div className="rounded-lg border border-emerald-400/25 bg-night-900/70 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-[10px] font-semibold uppercase tracking-widest text-emerald-200">
                  Módulos de Estudio ({STUDIO_AUDIO_PACK_CATALOG.filter((p) => studioAudioSettings[p.id]).length}/6)
                </h4>
                {STUDIO_AUDIO_PACK_CATALOG.some((p) => !studioAudioSettings[p.id]) ? (
                  <button
                    type="button"
                    onClick={onEnableAllStudioAudioPacks}
                    className="flex-shrink-0 rounded-md border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-100 transition hover:bg-emerald-500/25"
                  >
                    Activar 6
                  </button>
                ) : (
                  <span className="rounded-full border border-emerald-300/25 bg-emerald-300/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-emerald-200">Live · Offline</span>
                )}
              </div>
            </div>

            <div className="space-y-2">
              {STUDIO_AUDIO_PACK_CATALOG.map((pack) => {
                const enabled = studioAudioSettings[pack.id];
                const strength = studioAudioSettings.strengths?.[pack.id] ?? pack.defaultStrength;
                const accentStyles: Record<StudioAudioPackMeta['accent'], { border: string; badge: string; switchOn: string; slider: string; title: string }> = {
                  emerald: { border: 'border-emerald-400/45 bg-emerald-500/10', badge: 'bg-emerald-500/20 text-emerald-100', switchOn: 'bg-emerald-400/90', slider: 'accent-emerald-400', title: 'text-emerald-100' },
                  cyan: { border: 'border-cyan-400/45 bg-cyan-500/10', badge: 'bg-cyan-500/20 text-cyan-100', switchOn: 'bg-cyan-400/90', slider: 'accent-cyan-400', title: 'text-cyan-100' },
                  amber: { border: 'border-amber-400/45 bg-amber-500/10', badge: 'bg-amber-500/20 text-amber-100', switchOn: 'bg-amber-400/90', slider: 'accent-amber-400', title: 'text-amber-100' },
                  violet: { border: 'border-violet-400/45 bg-violet-500/10', badge: 'bg-violet-500/20 text-violet-100', switchOn: 'bg-violet-400/90', slider: 'accent-violet-400', title: 'text-violet-100' },
                  pink: { border: 'border-pink-400/45 bg-pink-500/10', badge: 'bg-pink-500/20 text-pink-100', switchOn: 'bg-pink-400/90', slider: 'accent-pink-400', title: 'text-pink-100' },
                  orange: { border: 'border-orange-400/45 bg-orange-500/10', badge: 'bg-orange-500/20 text-orange-100', switchOn: 'bg-orange-400/90', slider: 'accent-orange-400', title: 'text-orange-100' },
                };
                const style = accentStyles[pack.accent];
                return (
                  <div
                    key={pack.id}
                    className={`rounded-md border p-2.5 transition ${
                      enabled ? style.border : 'border-night-700 bg-night-900/60 opacity-75'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`text-xs font-semibold ${enabled ? style.title : 'text-gray-300'}`}>
                            {pack.name}
                          </span>
                          <span className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide ${enabled ? style.badge : 'bg-night-800 text-gray-400'}`}>
                            {enabled ? 'Activo · Offline' : 'Pausado'}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[10px] font-medium text-gray-400">{pack.inspiredBy}</p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        aria-label={`${enabled ? 'Desactivar' : 'Activar'} ${pack.name}`}
                        onClick={() => onStudioAudioEngineChange(pack.id, !enabled)}
                        className={`relative mt-0.5 h-5 w-9 flex-shrink-0 rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${enabled ? style.switchOn : 'bg-night-600'}`}
                      >
                        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${enabled ? 'translate-x-4' : 'translate-x-0.5'}`} />
                      </button>
                    </div>
                    <p className="mt-1.5 text-[10px] leading-relaxed text-gray-300/90">{pack.description}</p>
                    <label className="mt-2 block">
                      <span className="mb-1 flex items-center justify-between text-[9px] text-gray-400">
                        <span>{pack.category}</span>
                        <span className="font-mono tabular-nums text-gray-200">{Math.round(strength * 100)}%</span>
                      </span>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.02"
                        value={strength}
                        onChange={(e) => onStudioAudioStrengthChange(pack.id, Number(e.target.value))}
                        aria-label={`Intensidad de ${pack.name}`}
                        className={`w-full ${style.slider}`}
                      />
                    </label>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {tab === 'titles' && (
          <section className="space-y-4">
            <div className="rounded-lg border border-fuchsia-400/30 bg-gradient-to-br from-fuchsia-500/10 to-violet-500/5 p-3">
              <div className="flex items-start gap-2">
                <Type className="mt-0.5 h-4 w-4 flex-shrink-0 text-fuchsia-300" />
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-widest text-fuchsia-200">Títulos y Texto</h3>
                  <p className="mt-1 text-[10px] leading-relaxed text-gray-400">{selectedTitleId !== null ? 'Edita el título seleccionado o coloca otra versión.' : 'Elige un estilo, personaliza el texto y colócalo directamente en la vista previa.'}</p>
                </div>
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-gray-500">Presets para creadores</h4>
              <div className="grid grid-cols-2 gap-1.5">
                {([
                  ['lowerThird', 'Lower Third', 'Nombre y tag social'],
                  ['viralSubtitle', 'Subtítulos Dinámicos', 'Resaltado palabra por palabra'],
                  ['cinematic', 'Título Cinemático', 'Apertura de película'],
                  ['credits', 'Créditos Finales', 'Rolling credits'],
                ] as Array<[VfxTitlePreset, string, string]>).map(([preset, label, hint]) => (
                  <button key={preset} type="button" onClick={() => chooseTitlePreset(preset)} aria-pressed={titleDraft.preset === preset} className={`min-h-14 rounded-lg border px-2 py-2 text-left transition ${titleDraft.preset === preset ? 'border-fuchsia-300/60 bg-fuchsia-400/15 text-white' : 'border-night-600 bg-night-800/60 text-gray-300 hover:border-fuchsia-300/40'}`}>
                    <span className="block text-[11px] font-semibold leading-tight">{label}</span>
                    <span className="mt-1 block text-[9px] leading-tight text-gray-500">{hint}</span>
                  </button>
                ))}
              </div>
            </div>

            <label className="block text-[10px] text-gray-400">
              <span className="mb-1 block font-medium">{titleDraft.preset === 'credits' ? 'Texto de créditos · una línea por nombre' : 'Texto'}</span>
              <textarea rows={titleDraft.preset === 'credits' ? 6 : 3} value={titleDraft.text} onChange={(event) => patchTitleDraft({ text: event.target.value })} className="w-full resize-y rounded-md border border-night-600 bg-night-900 px-2.5 py-2 text-xs leading-relaxed text-white outline-none focus:border-fuchsia-300/60" />
            </label>
            {titleDraft.preset !== 'credits' && <label className="block text-[10px] text-gray-400"><span className="mb-1 block font-medium">Tag o segunda línea</span><input value={titleDraft.subtitle} onChange={(event) => patchTitleDraft({ subtitle: event.target.value })} className="w-full rounded-md border border-night-600 bg-night-900 px-2.5 py-2 text-xs text-white outline-none focus:border-fuchsia-300/60" placeholder="@creador · Una película de…" /></label>}

            <div className="grid grid-cols-2 gap-2">
              <label className="text-[10px] text-gray-400"><span className="mb-1 block font-medium">Fuente</span><select value={titleDraft.fontStyle} onChange={(event) => patchTitleDraft({ fontStyle: event.target.value as VfxTitleFontStyle })} className="w-full rounded-md border border-night-600 bg-night-900 px-2 py-2 text-xs text-white outline-none focus:border-fuchsia-300/60"><option value="clean">Limpia</option><option value="neon">Neón</option><option value="threeD">3D / Extrusión</option><option value="outline">Contorno</option></select></label>
              <label className="text-[10px] text-gray-400"><span className="mb-1 block font-medium">Animación</span><select value={titleDraft.animation} onChange={(event) => patchTitleDraft({ animation: event.target.value as VfxTitleAnimation })} className="w-full rounded-md border border-night-600 bg-night-900 px-2 py-2 text-xs text-white outline-none focus:border-fuchsia-300/60"><option value="typewriter">Typewriter</option><option value="fade">Fade</option><option value="pop">Pop</option><option value="slide">Slide</option></select></label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center justify-between rounded-md border border-night-600 bg-night-900 px-2.5 py-2 text-[10px] text-gray-400">Color del texto<input type="color" value={titleDraft.color} onChange={(event) => patchTitleDraft({ color: event.target.value })} aria-label="Color del texto" className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent p-0" /></label>
              <label className="flex items-center justify-between rounded-md border border-night-600 bg-night-900 px-2.5 py-2 text-[10px] text-gray-400">Color de acento<input type="color" value={titleDraft.accentColor} onChange={(event) => patchTitleDraft({ accentColor: event.target.value })} aria-label="Color de acento" className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent p-0" /></label>
            </div>

            <label className="block text-[10px] text-gray-400"><span className="mb-1 flex justify-between"><span>Tamaño de fuente</span><span className="font-mono text-fuchsia-200">{titleDraft.fontSize}px</span></span><input type="range" min="24" max="120" step="2" value={titleDraft.fontSize} onChange={(event) => patchTitleDraft({ fontSize: Number(event.target.value) })} className="w-full accent-fuchsia-300" /></label>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center justify-between rounded-md border border-night-600 bg-night-900 px-2.5 py-2 text-[10px] text-gray-400"><span>Sombra</span><input type="checkbox" checked={titleDraft.shadow} onChange={(event) => patchTitleDraft({ shadow: event.target.checked })} className="accent-fuchsia-300" /></label>
              <label className="flex items-center justify-between gap-2 rounded-md border border-night-600 bg-night-900 px-2.5 py-2 text-[10px] text-gray-400"><span>Duración</span><input type="number" min="0.2" max="120" step="0.5" value={titleDraft.duration} onChange={(event) => patchTitleDraft({ duration: Math.max(0.2, Number(event.target.value) || 0.2) })} className="w-16 rounded border border-night-700 bg-night-850 px-1.5 py-1 text-right font-mono text-xs text-white outline-none focus:border-fuchsia-300/60" /></label>
            </div>

            <button type="button" disabled={!hasVideo} onClick={() => onPlaceTitle(titleDraft)} className={`flex w-full items-center justify-center gap-2 rounded-md px-3 py-2.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${titlePlacementArmed ? 'border border-fuchsia-200 bg-fuchsia-300/20 text-fuchsia-100' : 'bg-gradient-to-r from-fuchsia-600 to-violet-600 text-white hover:from-fuchsia-500 hover:to-violet-500'}`}>
              <Type className="h-4 w-4" />{titlePlacementArmed ? 'Haz clic en la vista previa…' : selectedTitleId !== null ? 'Colocar otra copia' : 'Colocar en la vista previa'}
            </button>
            <p className="text-center text-[10px] leading-relaxed text-gray-500">Haz clic donde irá el título; arrástralo para moverlo y usa las esquinas para cambiar su tamaño. Recorta su duración en la pista Títulos.</p>
          </section>
        )}

        {tab === 'vfx' && (
          <section>
            <input
              ref={pngOverlayInputRef}
              type="file"
              accept="image/png,.png"
              className="hidden"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file) onImportPngOverlay(file);
                event.currentTarget.value = '';
              }}
            />
            <div className="mb-3 rounded-lg border border-night-600/80 bg-night-950/90 p-2">
              <div className="mb-1.5 flex items-center justify-between px-0.5">
                <span className="text-[9px] font-bold uppercase tracking-widest text-gray-400">
                  Herramientas de Estudio
                </span>
                <span className="text-[9px] text-gray-500">
                  {activeStudioEffectCount} activos en el cabezal
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {([
                  { id: 'weapon' as const, label: 'Armas IA', Icon: Crosshair, on: isAutoWeaponActiveAtTime(autoWeapon, playheadTime), dot: 'bg-amber-400', activeCls: 'border-amber-400/75 bg-amber-500/20 text-amber-100' },
                  { id: 'fire' as const, label: 'Fuego', Icon: Flame, on: isFireHandsActiveAtTime(fireHands, playheadTime), dot: 'bg-orange-400', activeCls: 'border-orange-400/70 bg-orange-500/20 text-orange-100' },
                  { id: 'blood' as const, label: 'Sangre', Icon: Droplets, on: isBulletBloodActiveAtTime(bulletBlood, playheadTime), dot: 'bg-rose-400', activeCls: 'border-rose-400/70 bg-rose-500/20 text-rose-100' },
                  { id: 'eyes' as const, label: 'Ojos', Icon: Eye, on: isTimedEffectActiveAtTime(horrorEyeColor, playheadTime), dot: 'bg-cyan-400', activeCls: 'border-cyan-400/70 bg-cyan-500/20 text-cyan-100' },
                  { id: 'float' as const, label: 'Flotar', Icon: Sparkle, on: isTimedEffectActiveAtTime(levitation, playheadTime), dot: 'bg-violet-400', activeCls: 'border-violet-400/70 bg-violet-500/20 text-violet-100' },
                  { id: 'teleport' as const, label: 'Teletrans.', Icon: Zap, on: isTimedEffectActiveAtTime(teleport, playheadTime), dot: 'bg-purple-400', activeCls: 'border-purple-400/70 bg-purple-500/25 text-purple-100' },
                  { id: 'horror' as const, label: 'Terror', Icon: Skull, on: isTimedEffectActiveAtTime(horrorFx, playheadTime), dot: 'bg-red-400', activeCls: 'border-red-400/70 bg-red-600/25 text-red-100' },
                ]).map((tool) => {
                  const selected = activeStudioTool === tool.id;
                  const ToolIcon = tool.Icon;
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => setActiveStudioTool((prev) => (prev === tool.id ? null : tool.id))}
                      aria-pressed={selected}
                      className={`relative flex items-center justify-center gap-1 rounded-md border px-1.5 py-1.5 text-[10px] font-semibold transition ${
                        selected
                          ? tool.activeCls
                          : 'border-night-700 bg-night-900/75 text-gray-300 hover:border-night-500 hover:text-white'
                      }`}
                    >
                      <span className={`absolute right-1 top-1 h-1.5 w-1.5 rounded-full ${tool.on ? `${tool.dot} shadow-sm` : 'bg-night-700'}`} />
                      <ToolIcon className="h-3.5 w-3.5 flex-shrink-0" />
                      <span className="truncate">{tool.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            {activeStudioTool === 'weapon' && (
              <AutoWeaponPanel
                settings={autoWeapon}
                hasVideo={hasVideo}
                poseAiStatus={poseAiStatus}
                onChange={onAutoWeaponChange}
                onFireNow={onAutoWeaponFireNow}
                onEjectCasingsNow={onAutoWeaponEjectCasingsNow}
                onSelectOnCanvas={onSelectAutoWeaponOnCanvas}
                isSelectedOnCanvas={isAutoWeaponSelectedOnCanvas}
              />
            )}
            {activeStudioTool === 'fire' && (
              <FireHandsPanel
                settings={fireHands}
                hasVideo={hasVideo}
                poseAiStatus={poseAiStatus}
                pinPlacementArmed={firePinArmed}
                onChange={onFireHandsChange}
                onTogglePinPlacement={onToggleFirePinArmed}
                onClearPins={onClearFirePins}
              />
            )}
            {activeStudioTool === 'blood' && (
              <BulletBloodPanel
                settings={bulletBlood}
                hasVideo={hasVideo}
                placementArmed={bulletBloodArmed}
                onChange={onBulletBloodChange}
                onTogglePlacement={onToggleBulletBloodArmed}
                onAddPresetZone={onAddBulletBloodZone}
                onClearWounds={onClearBulletBlood}
              />
            )}
            {activeStudioTool === 'eyes' && (
              <HorrorEyePanel
                settings={horrorEyeColor}
                hasVideo={hasVideo}
                faceTrackingStatus={faceTrackingStatus}
                onChange={onHorrorEyeColorChange}
                onFocusEyes={onFocusEyes}
              />
            )}
            {activeStudioTool === 'float' && (
              <LevitationPanel
                settings={levitation}
                hasVideo={hasVideo}
                subjectAiStatus={subjectAiStatus}
                onChange={onLevitationChange}
              />
            )}
            {activeStudioTool === 'teleport' && (
              <TeleportPanel
                settings={teleport}
                hasVideo={hasVideo}
                subjectAiStatus={subjectAiStatus}
                onChange={onTeleportChange}
                onTriggerNow={onTeleportTriggerNow}
              />
            )}
            {activeStudioTool === 'horror' && (
              <HorrorFxPanel
                settings={horrorFx}
                hasVideo={hasVideo}
                faceTrackingStatus={faceTrackingStatus}
                onChange={onHorrorFxChange}
              />
            )}
            {studioRange && (
              <section className="mb-4 rounded-lg border border-cyan-400/25 bg-cyan-950/15 p-3" aria-label="Duración y ubicación del efecto">
                <div className="mb-2 flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-[10px] font-semibold uppercase tracking-wider text-cyan-100">Ubicación y duración</h3>
                    <p className="mt-1 text-[10px] text-gray-400">
                      {studioRange.hasPlacedEffect
                        ? `${studioRange.label}: ${formatTime(studioRange.startTime)} – ${formatTime(studioRangeEnd)}`
                        : `Inicio al colocar · duración para ${studioRange.label}`}
                    </p>
                  </div>
                  <span className="flex-shrink-0 font-mono text-[10px] text-cyan-200">{studioRangeDisplayedDuration.toFixed(1)} s</span>
                </div>
                <div className="mb-2 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={setStudioRangeStartHere}
                    disabled={!canSetStudioRangeAtPlayhead}
                    className="rounded border border-cyan-400/30 bg-night-900/80 px-2 py-1.5 text-[10px] font-semibold text-cyan-100 transition hover:border-cyan-300/70 hover:bg-cyan-500/10 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Inicio aquí
                  </button>
                  <button
                    type="button"
                    onClick={setStudioRangeEndHere}
                    disabled={!canSetStudioRangeAtPlayhead || playheadTime < studioRange.startTime + 0.2}
                    className="rounded border border-cyan-400/30 bg-night-900/80 px-2 py-1.5 text-[10px] font-semibold text-cyan-100 transition hover:border-cyan-300/70 hover:bg-cyan-500/10 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Fin aquí
                  </button>
                </div>
                <label className="block text-[9px] text-gray-300">
                  <span className="mb-1 flex justify-between">
                    <span>{studioRange.hasPlacedEffect ? 'Ajustar duración' : 'Duración de la próxima marca'}</span>
                    <span className="font-mono text-cyan-100">{studioRangeDisplayedDuration.toFixed(1)} s</span>
                  </span>
                  <input
                    type="range"
                    min="0.2"
                    max={studioRangeMaxDuration}
                    step="0.1"
                    value={Math.min(studioRangeMaxDuration, Math.max(0.2, studioRangeDisplayedDuration))}
                    onChange={(event) => updateStudioRangeDuration(Number(event.target.value))}
                    disabled={!hasVideo}
                    aria-label="Duración del efecto en segundos"
                    className="w-full accent-cyan-400 disabled:opacity-40"
                  />
                </label>
                <p className="mt-1 text-[9px] leading-relaxed text-gray-500">El efecto solo se dibuja dentro de este rango del video.</p>
              </section>
            )}
            <div className="mb-4 rounded-lg border border-fuchsia-300/25 bg-fuchsia-950/20 p-3">
              <button
                type="button"
                disabled={!hasVideo}
                onClick={() => pngOverlayInputRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-fuchsia-300/40 bg-fuchsia-400/10 px-3 py-2.5 text-xs font-semibold text-fuchsia-100 transition hover:border-fuchsia-200 hover:bg-fuchsia-400/20 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <ImagePlus className="h-4 w-4" />
                + Imagen PNG / Tatuaje / Herida Real
              </button>
              <p className="mt-2 text-[10px] leading-relaxed text-gray-400">
                {pngOverlayPlacementArmed
                  ? 'PNG listo: haz clic en el cuerpo para colocarlo; luego ejecuta AUTO VFX.'
                  : 'Importa un PNG transparente; se incrusta en el proyecto para trabajar sin conexión.'}
              </p>
            </div>
            <div className="mb-4 rounded-lg border border-orange-400/35 bg-gradient-to-br from-orange-950/35 to-rose-950/25 p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-orange-200">
                  <Flame className="h-3.5 w-3.5" /> Poderes y Acción v1.8
                </h3>
                <span className="rounded bg-orange-400/20 px-1.5 py-0.5 text-[9px] font-semibold text-orange-100">LISTO</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {([
                  ['pumpedBlood', 'Sangre Bombeada', '#be123c'],
                  ['impactDust', 'Impacto Polvo', '#d6d3d1'],
                  ['sparkBurst', 'Chispas Impacto', '#fbbf24'],
                  ['bulletHole', 'Agujero de Bala', '#9ca3af'],
                  ['opticalInvisibility', 'Invisibilidad AI', '#67e8f9'],
                  ['armFireWrap', 'Candela Brazos', '#f97316'],
                  ['eyeVfx', 'Ojos VFX', '#f43f5e'],
                  ['fireSparks', 'Fuego + Chispas', '#fb923c'],
                ] as Array<[VfxId, string, string]>).map(([id, label, dot]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      onPresetSelect(null);
                      onVfxChange(activeVfx === id ? null : id);
                    }}
                    className={`rounded-md border px-2 py-2 text-left text-[10px] font-semibold transition ${activeVfx === id ? 'border-orange-300 bg-orange-400/20 text-white' : 'border-night-700 bg-night-900/75 text-gray-200 hover:border-orange-300/50'}`}
                  >
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 flex-shrink-0 rounded-full" style={{ backgroundColor: dot }} />
                      <span className="truncate">{label}</span>
                    </span>
                  </button>
                ))}
              </div>
              {activeVfx === 'eyeVfx' && (
                <div className="mt-2.5 rounded-md border border-rose-400/30 bg-night-950/70 p-2">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold text-rose-200">
                    <Eye className="h-3 w-3" /> Modo Ojos VFX
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {EYE_VFX_MODES.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onEyeVfxModeChange(m.id)}
                        className={`rounded border px-1.5 py-1 text-left text-[9px] font-semibold transition ${activeEyeVfxMode === m.id ? 'border-rose-300 bg-rose-400/20 text-white' : 'border-night-700 bg-night-900 text-gray-300'}`}
                      >
                        <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: m.color }} />{m.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="mb-4 rounded-lg border border-rose-400/35 bg-gradient-to-br from-rose-950/35 via-night-900 to-night-950 p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-widest text-rose-200">Pack 50 Acción Realista</h3>
                  <p className="mt-0.5 text-[10px] text-gray-400">Sangre, impactos, fogonazos y casquillos con sonido real</p>
                </div>
                <span className="rounded-full bg-rose-400/15 px-2 py-0.5 text-[10px] font-semibold text-rose-200">{filteredAction50.length}</span>
              </div>
              <div className="mb-2 flex flex-wrap gap-1">
                {ACTION_PACK_50_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setAction50Category(cat.id)}
                    className={`rounded border px-1.5 py-0.5 text-[9px] font-semibold transition ${
                      action50Category === cat.id
                        ? 'border-rose-300 bg-rose-400/20 text-white'
                        : 'border-night-700 bg-night-900 text-gray-400 hover:border-rose-300/40'
                    }`}
                  >
                    {cat.label} · {cat.count}
                  </button>
                ))}
              </div>
              <div className="max-h-56 space-y-1 overflow-y-auto pr-0.5">
                {filteredAction50.map((item) => {
                  const active = selectedAction50Id === item.id;
                  return (
                    <div key={item.id} className={`flex items-center gap-1.5 rounded-md border px-2 py-1.5 transition ${active ? 'border-rose-300 bg-rose-400/20 text-white' : 'border-night-700 bg-night-900/70 text-gray-300 hover:border-rose-300/40'}`}>
                      <button
                        type="button"
                        onClick={() => onAction50Select(active ? null : item)}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      >
                        <span className="h-2 w-2 flex-shrink-0 rounded-full" style={{ backgroundColor: item.accent }} />
                        <span className="min-w-0 flex-1 truncate text-[10px] font-semibold">
                          #{String(item.index).padStart(2, '0')} {item.name}
                        </span>
                        <span className="flex-shrink-0 rounded bg-night-950/80 px-1 py-0.5 text-[8px] font-semibold text-gray-400">
                          {item.tag}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => playActionPack50Sound({ soundType: item.soundType, weapon: item.weapon, burstMode: item.burstMode, seed: item.seed, tag: item.tag })}
                        title="Probar sonido"
                        aria-label={`Probar sonido de ${item.name}`}
                        className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded border border-night-600 bg-night-950/70 text-gray-300 transition hover:border-rose-300/50 hover:text-white"
                      >
                        <Volume2 className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="mb-4 rounded-lg border border-amber-400/35 bg-gradient-to-br from-amber-950/35 to-night-900 p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-widest text-amber-200">500 Fogonazos Reales</h3>
                  <p className="mt-0.5 text-[10px] text-gray-400">7 categorías con estrella anamórfica y sonido sincronizado</p>
                </div>
                <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-semibold text-amber-200">{filteredMuzzles.length}</span>
              </div>
              <label className="mb-2 flex items-center gap-2 rounded-md border border-night-600 bg-night-900 px-2.5 py-1.5">
                <Search className="h-3.5 w-3.5 flex-shrink-0 text-gray-500" />
                <input
                  type="search"
                  value={muzzleQuery}
                  onChange={(e) => { setMuzzleQuery(e.target.value); setMuzzleLimit(24); }}
                  placeholder="Buscar Glock, Barrett, Plasma, #042…"
                  className="min-w-0 flex-1 bg-transparent text-[11px] text-white outline-none placeholder:text-gray-600"
                />
              </label>
              <div className="mb-2 flex flex-wrap gap-1">
                <button type="button" onClick={() => { setMuzzleCategory('all'); setMuzzleLimit(24); }} className={`rounded border px-1.5 py-0.5 text-[9px] font-semibold ${muzzleCategory === 'all' ? 'border-amber-300 bg-amber-400/20 text-white' : 'border-night-700 bg-night-900 text-gray-400'}`}>Todas · 500</button>
                {MUZZLE_CATEGORIES.map((cat) => (
                  <button key={cat} type="button" onClick={() => { setMuzzleCategory(cat); setMuzzleLimit(24); }} className={`rounded border px-1.5 py-0.5 text-[9px] font-semibold ${muzzleCategory === cat ? 'border-amber-300 bg-amber-400/20 text-white' : 'border-night-700 bg-night-900 text-gray-400'}`}>{cat}</button>
                ))}
              </div>
              <div className="max-h-56 space-y-1 overflow-y-auto pr-0.5">
                {filteredMuzzles.slice(0, muzzleLimit).map((mp) => {
                  const active = selectedMuzzlePresetId === mp.id;
                  return (
                    <div key={mp.id} className={`flex items-center gap-1.5 rounded-md border px-2 py-1.5 transition ${active ? 'border-amber-300 bg-amber-400/20 text-white' : 'border-night-700 bg-night-900/70 text-gray-300 hover:border-amber-300/40'}`}>
                      <button
                        type="button"
                        onClick={() => onMuzzlePresetSelect(mp)}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      >
                        <span className="h-2 w-2 flex-shrink-0 rounded-full" style={{ backgroundColor: mp.outerColor }} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[10px] font-semibold">{mp.name}</span>
                          <span className="block truncate text-[9px] text-gray-500">{mp.category} · {mp.starPoints} puntas · shake {Math.round(mp.cameraShake * 100)}%</span>
                        </span>
                      </button>
                      <button
                        type="button"
                        title="Probar sonido"
                        onClick={() => playMuzzleCategorySound(mp.category, mp.weapon, mp.seed, activeBurstMode)}
                        className="rounded p-1 text-amber-200/80 hover:bg-amber-400/20 hover:text-white"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
              {filteredMuzzles.length > muzzleLimit && (
                <button type="button" onClick={() => setMuzzleLimit((n) => n + 36)} className="mt-2 w-full rounded-md border border-night-600 px-2 py-1 text-[10px] text-gray-300 hover:border-amber-300/50 hover:text-white">
                  Cargar 36 más ({filteredMuzzles.length - muzzleLimit} restantes)
                </button>
              )}
            </div>
            <div className="mb-4 rounded-lg border border-cyan-300/25 bg-gradient-to-br from-cyan-950/40 to-violet-950/30 p-3">
              <div className="mb-2">
                <h3 className="text-xs font-semibold uppercase tracking-widest text-cyan-100">After Effects · tiempo real</h3>
                <p className="mt-1 text-[10px] text-gray-400">Un clic para activar; después coloca el efecto en la vista previa.</p>
              </div>
              <div className="space-y-1.5">
                {REALTIME_AFTER_EFFECT_PRESETS.map((preset) => (
                  <button key={preset.id} type="button" onClick={() => onPresetSelect(preset)} aria-pressed={selectedPresetId === preset.id} className={`w-full rounded-md border px-2.5 py-2 text-left transition ${selectedPresetId === preset.id ? 'border-cyan-200/70 bg-cyan-300/15 text-white' : 'border-night-700 bg-night-900/70 text-gray-300 hover:border-cyan-300/50 hover:text-white'}`}>
                    <span className="flex items-center gap-2 text-[11px] font-medium"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: preset.color }} />{preset.name}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="mb-4 rounded-lg border border-red-500/30 bg-gradient-to-br from-red-950/45 to-night-900 p-3">
              <div className="mb-2">
                <h3 className="text-xs font-semibold uppercase tracking-widest text-red-200">Agujeros Bombeando Sangre</h3>
                <p className="mt-1 text-[10px] leading-relaxed text-gray-400">La herida queda fija; solo se animan los chorros, gotas y escurrimientos.</p>
              </div>
              <div className="space-y-1.5">
                {ARTERIAL_BLOOD_WOUND_PRESETS.map((preset) => (
                  <button key={preset.id} type="button" onClick={() => onPresetSelect(preset)} aria-pressed={selectedPresetId === preset.id} className={`w-full rounded-md border px-2.5 py-2 text-left transition ${selectedPresetId === preset.id ? 'border-red-300/70 bg-red-400/15 text-white' : 'border-night-700 bg-night-900/70 text-gray-300 hover:border-red-300/50 hover:text-white'}`}>
                    <span className="flex items-center gap-2 text-[11px] font-medium"><span className="h-2 w-2 flex-shrink-0 rounded-full" style={{ backgroundColor: preset.color }} />{preset.name}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="mb-4 rounded-lg border border-neon-violet/30 bg-night-800/70 p-3">
              <div className="mb-2 flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-widest text-neon-violet">Hollywood VFX Library</h3>
                  <p className="mt-1 text-[10px] leading-relaxed text-gray-500">{HOLLYWOOD_VFX_PRESET_COUNTS.total} procedural presets · seeded variations, no footage assets</p>
                </div>
                <span className="rounded-full bg-neon-violet/15 px-2 py-1 text-[10px] font-semibold text-violet-200">{filteredPresets.length}</span>
              </div>
              <label className="mb-2 flex items-center gap-2 rounded-md border border-night-600 bg-night-900 px-2.5 py-2">
                <Search className="h-3.5 w-3.5 flex-shrink-0 text-gray-500" />
                <input
                  type="search"
                  value={presetQuery}
                  onChange={(event) => { setPresetQuery(event.target.value); setPresetLimit(36); }}
                  placeholder={language === 'es' ? 'Buscar presets, armas, estilos…' : 'Search presets, weapons, styles…'}
                  className="min-w-0 flex-1 bg-transparent text-xs text-white outline-none placeholder:text-gray-600"
                  aria-label={language === 'es' ? 'Buscar presets VFX' : 'Search VFX presets'}
                />
              </label>
              <select
                value={presetCategory}
                onChange={(event) => { setPresetCategory(event.target.value as 'all' | VfxPresetCategory); setPresetLimit(36); }}
                className="mb-2 w-full rounded-md border border-night-600 bg-night-900 px-2.5 py-2 text-xs text-gray-200 outline-none focus:border-neon-violet"
                aria-label={language === 'es' ? 'Categoría de presets' : 'Preset category'}
              >
                <option value="all">{language === 'es' ? `Todas las categorías · ${HOLLYWOOD_VFX_PRESET_COUNTS.total}` : `All categories · ${HOLLYWOOD_VFX_PRESET_COUNTS.total}`}</option>
                <option value="muzzle-explosion">{language === 'es' ? `Armas y explosiones · ${HOLLYWOOD_VFX_PRESET_COUNTS.muzzle + HOLLYWOOD_VFX_PRESET_COUNTS.explosion}` : `Weapons & explosions · ${HOLLYWOOD_VFX_PRESET_COUNTS.muzzle + HOLLYWOOD_VFX_PRESET_COUNTS.explosion}`}</option>
                <option value="blood-gore">{language === 'es' ? `Sangre y heridas · ${HOLLYWOOD_VFX_PRESET_COUNTS.blood}` : `Blood & wounds · ${HOLLYWOOD_VFX_PRESET_COUNTS.blood}`}</option>
                <option value="atmosphere-action">{language === 'es' ? `Atmósfera y acción · ${HOLLYWOOD_VFX_PRESET_COUNTS.atmosphere}` : `Atmosphere & action · ${HOLLYWOOD_VFX_PRESET_COUNTS.atmosphere}`}</option>
              </select>
              <div className="mb-2 flex flex-wrap gap-1">
                {[['Muzzle', HOLLYWOOD_VFX_PRESET_COUNTS.muzzle], ['Explosions', HOLLYWOOD_VFX_PRESET_COUNTS.explosion], ['Blood', HOLLYWOOD_VFX_PRESET_COUNTS.blood], ['Action', HOLLYWOOD_VFX_PRESET_COUNTS.atmosphere]].map(([label, count]) => (
                  <span key={label} className="rounded bg-night-900 px-1.5 py-1 text-[9px] text-gray-500">{label} {count}</span>
                ))}
              </div>
              <div className="max-h-72 space-y-1 overflow-y-auto pr-0.5">
                {filteredPresets.slice(0, presetLimit).map((preset) => {
                  const active = selectedPresetId === preset.id;
                  return (
                    <button
                      type="button"
                      key={preset.id}
                      title={`${preset.name} · seed ${preset.seed}`}
                      onClick={() => onPresetSelect(preset)}
                      className={`w-full rounded-md border px-2.5 py-2 text-left transition ${active ? 'border-neon-violet bg-neon-violet/15 text-white' : 'border-night-700 bg-night-900/70 text-gray-300 hover:border-neon-violet/50 hover:text-white'}`}
                    >
                      <span className="flex items-center gap-2 text-[11px] font-medium">
                        <span className="h-2 w-2 flex-shrink-0 rounded-full" style={{ backgroundColor: preset.color }} />
                        <span className="min-w-0 flex-1 truncate">{preset.name}</span>
                        {preset.weapon && <span className="rounded bg-night-800 px-1 py-0.5 text-[9px] text-gray-500">{preset.firingAngle}</span>}
                      </span>
                      <span className="mt-1 block truncate text-[9px] text-gray-600">{preset.category === 'muzzle-explosion' ? 'Weapons & explosions' : preset.category === 'blood-gore' ? 'Blood & gore' : 'Atmosphere & action'} · seed {preset.seed}</span>
                    </button>
                  );
                })}
                {filteredPresets.length === 0 && <p className="px-2 py-5 text-center text-[11px] text-gray-500">{language === 'es' ? 'No se encontraron presets.' : 'No presets found.'}</p>}
              </div>
              {filteredPresets.length > presetLimit && (
                <button type="button" onClick={() => setPresetLimit((limit) => limit + 36)} className="mt-2 w-full rounded-md border border-night-600 px-2 py-1.5 text-[10px] font-medium text-gray-400 hover:border-neon-violet/50 hover:text-white">
                  {language === 'es' ? `Cargar 36 más (${filteredPresets.length - presetLimit} restantes)` : `Load 36 more (${filteredPresets.length - presetLimit} remaining)`}
                </button>
              )}
            </div>
            <p className="mb-3 rounded-md border border-neon-blue/30 bg-neon-blue/10 px-3 py-2 text-[11px] leading-relaxed text-blue-200">
              {activeVfx === 'telekinesis'
                ? 'Haz clic sobre el objeto y luego sobre su destino. La barra espaciadora usa el centro del video en cada paso.'
                : activeVfx === 'objectRemoval'
                  ? 'Pinta sobre el objeto o arrastra un rectángulo. El relleno se actualiza en cada fotograma.'
                : activeVfx === 'blood'
                  ? 'Haz clic sobre el video (o pulsa la barra espaciadora para el centro) donde quieres que aparezca la salpicadura.'
                  : activeVfx === 'bulletHole'
                    ? 'Haz clic en la pared o el fondo para dejar un agujero fijo con grietas durante el resto del video.'
                    : activeVfx === 'muzzle'
                      ? 'Elige un arma y haz clic en el punto exacto donde debe aparecer el fogonazo.'
                      : activeVfx === 'squibHit'
                        ? 'Haz clic en el torso para fijar un impacto con niebla de sangre y seguimiento de posición y escala durante la reproducción.'
                      : isFaceVfx(activeVfx)
                        ? 'Haz clic sobre una cara. El efecto seguirá los puntos faciales en cada fotograma y durante la exportación.'
                  : 'Elige un efecto y haz clic sobre el video (o pulsa la barra espaciadora para el centro) en el segundo exacto donde quieres que ocurra.'}
            </p>
            {activeVfx === 'objectRemoval' && (
              <div className="mb-3 space-y-3 rounded-lg border border-emerald-400/25 bg-emerald-400/5 p-3">
                <div>
                  <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-widest text-gray-400">
                    {language === 'es' ? 'Herramienta de selección' : 'Selection tool'}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button type="button" aria-pressed={objectRemovalMode === 'brush'} onClick={() => onObjectRemovalModeChange('brush')} className={`rounded-md border px-2 py-1.5 text-[11px] font-medium ${objectRemovalMode === 'brush' ? 'border-emerald-300/60 bg-emerald-300/15 text-emerald-100' : 'border-night-600 text-gray-400 hover:text-white'}`}>
                      {language === 'es' ? 'Pincel' : 'Brush'}
                    </button>
                    <button type="button" aria-pressed={objectRemovalMode === 'rectangle'} onClick={() => onObjectRemovalModeChange('rectangle')} className={`rounded-md border px-2 py-1.5 text-[11px] font-medium ${objectRemovalMode === 'rectangle' ? 'border-emerald-300/60 bg-emerald-300/15 text-emerald-100' : 'border-night-600 text-gray-400 hover:text-white'}`}>
                      {language === 'es' ? 'Rectángulo' : 'Rectangle'}
                    </button>
                  </div>
                </div>
                {objectRemovalMode === 'brush' && (
                  <label className="block text-[10px] text-gray-400">
                    <span className="mb-1 flex justify-between"><span>{language === 'es' ? 'Tamaño del pincel' : 'Brush size'}</span><span className="font-mono text-emerald-200">{objectRemovalBrushSize}px</span></span>
                    <input type="range" min="8" max="120" step="2" value={objectRemovalBrushSize} onChange={(event) => onObjectRemovalBrushSizeChange(Number(event.target.value))} aria-label={language === 'es' ? 'Tamaño del pincel de borrado' : 'Object removal brush size'} className="w-full accent-emerald-300" />
                  </label>
                )}
              </div>
            )}
            {activeVfx === 'muzzle' && (
              <div className="mb-3 space-y-3 rounded-lg border border-amber-400/30 bg-gradient-to-br from-amber-950/35 via-orange-950/20 to-night-950 p-3">
                <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-amber-300/25 bg-amber-300/5 px-3 py-2 text-xs text-amber-50">
                  <input type="checkbox" checked={muzzleRelightingEnabled} onChange={(event) => onMuzzleRelightingChange(event.target.checked)} className="mt-0.5 h-3.5 w-3.5 accent-amber-300" />
                  <span><span className="block font-medium">💡 Reflejo de Fogonazo en Cara y Ropa</span><span className="mt-0.5 block text-[10px] text-amber-100/60">Iluminación cálida direccional y casquillos 3D sincronizados.</span></span>
                </label>

                <div>
                  <span className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-widest text-amber-200">
                    <span>Posición del disparo (ambos lados)</span>
                    <span className="font-mono text-[9px] text-amber-100/75">{FIRING_ANGLES.find((a) => a.id === activeFiringAngle)?.label.split(' (')[0]}</span>
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {([
                      ['left', '← Izquierda'],
                      ['right', '→ Derecha'],
                    ] as Array<[FiringAngle, string]>).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={activeFiringAngle === id}
                        onClick={() => onFiringAngleChange(id)}
                        className={`rounded-md border px-2 py-1.5 text-[11px] font-bold transition ${activeFiringAngle === id ? 'border-amber-300 bg-amber-400/30 text-white ring-1 ring-amber-300/50' : 'border-night-600 bg-night-900/80 text-gray-300 hover:border-amber-300/50 hover:text-white'}`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="mt-1.5 grid grid-cols-3 gap-1">
                    {([
                      ['front', '◎ Frente'],
                      ['back', '◐ Espalda'],
                      ['topDown', '↓ Arriba'],
                    ] as Array<[FiringAngle, string]>).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={activeFiringAngle === id}
                        onClick={() => onFiringAngleChange(id)}
                        className={`rounded border px-1.5 py-1 text-[9px] font-semibold transition ${activeFiringAngle === id ? 'border-amber-300 bg-amber-400/25 text-white' : 'border-night-700 bg-night-900/70 text-gray-400 hover:border-amber-300/40 hover:text-white'}`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-widest text-amber-200">
                    <span className="flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: WEAPONS.find((weapon) => weapon.id === activeWeapon)?.color }}
                      />
                      Tipo de fogonazo · {WEAPONS.length}
                    </span>
                  </span>
                  <div className="grid grid-cols-2 gap-1">
                    {WEAPONS.map((weapon) => {
                      const active = activeWeapon === weapon.id;
                      return (
                        <button
                          key={weapon.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onWeaponChange(weapon.id)}
                          className={`flex items-center gap-1.5 rounded border px-2 py-1.5 text-left text-[10px] font-semibold transition ${active ? 'border-amber-300 bg-amber-400/25 text-white' : 'border-night-700 bg-night-900/80 text-gray-300 hover:border-amber-300/45 hover:text-white'}`}
                        >
                          <span className="h-2 w-2 flex-shrink-0 rounded-full" style={{ backgroundColor: weapon.color }} />
                          <span className="truncate">{weapon.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="block text-[10px] font-semibold uppercase tracking-widest text-gray-400">
                  Ráfaga y casquillos
                  <select
                    value={activeBurstMode}
                    onChange={(event) => onBurstModeChange(event.target.value as WeaponBurstMode)}
                    className="mt-1 w-full rounded-md border border-night-600 bg-night-800 px-3 py-1.5 text-xs font-medium normal-case tracking-normal text-white outline-none focus:border-amber-300"
                  >
                    <option value="single">Disparo único (1 casquillo)</option>
                    <option value="medium">Ráfaga media · 3 disparos (3 casquillos)</option>
                    <option value="long">Ráfaga larga · 6 disparos (6 casquillos)</option>
                  </select>
                </label>
              </div>
            )}
            {!automaticEffectIntegration && activeVfx === 'objectRemoval' && isMotionTrackableVfx(activeVfx) && (
              <label className="mb-3 flex cursor-pointer items-start gap-2.5 rounded-md border border-night-600 bg-night-800/70 px-3 py-2.5 text-xs text-gray-200">
                <input
                  type="checkbox"
                  checked={motionTrackEnabled}
                  onChange={(event) => onMotionTrackChange(event.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 accent-cyan-400"
                />
                <span>
                  <span className="block font-medium">{language === 'es' ? 'Seguimiento de Movimiento (Motion Track)' : 'Motion Tracking'}</span>
                  <span className="mt-0.5 block text-[11px] text-gray-500">
                    {activeVfx === 'objectRemoval'
                      ? language === 'es' ? 'La máscara sigue el objeto durante reproducción y exportación.' : 'The mask follows the object during playback and export.'
                      : language === 'es' ? 'Bloquea el efecto al objeto durante reproducción y exportación. Arrastra el punto para ajustarlo.' : 'Lock the effect to the object during playback and export. Drag the anchor to adjust it.'}
                  </span>
                </span>
              </label>
            )}
            <div className="space-y-1.5">
              {VFX_EFFECTS.filter((v) => v.id !== 'title' && v.id !== 'pngOverlay').map((v) => {
                const active = v.id === activeVfx;
                return (
                  <button
                    key={v.id}
                    onClick={() => {
                      onPresetSelect(null);
                      onVfxChange(active ? null : v.id);
                    }}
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
    </div>
  );
}

function AudioLiveLevelMeter() {
  const [level, setLevel] = useState(0);

  useEffect(() => {
    let rafId = 0;
    let active = true;
    const tick = () => {
      if (!active) return;
      try {
        setLevel(getMasterAudioLevel());
      } catch {
        setLevel(0);
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => {
      active = false;
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  const pct = Math.max(0, Math.min(100, level));
  const barColor = pct > 88 ? 'from-emerald-400 via-amber-400 to-rose-500' : pct > 62 ? 'from-emerald-400 to-amber-300' : 'from-emerald-500 to-cyan-300';

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[9px] text-gray-300">
        <span className="uppercase tracking-wider">Nivel de voz / mezcla en vivo</span>
        <span className="font-mono tabular-nums text-emerald-200">{Math.round(pct)}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-night-950 ring-1 ring-night-700/80">
        <div
          className={`h-full rounded-full bg-gradient-to-r transition-[width] duration-75 ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
