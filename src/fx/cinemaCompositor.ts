import {
  classifyVfxDepthPlane,
  createDepthEstimatorState,
  estimateDepthMap,
  type DepthEstimatorState,
} from './depthEstimator';
import {
  applyRotoscopeForegroundWrap,
  buildFeatheredSubjectMatte,
  createRotoscopeOcclusionState,
  extractForegroundSubject,
  type RotoscopeOcclusionState,
} from './rotoscopeOcclusion';
import {
  drawVfxMarks,
  getVfxMarkTransformAtTime,
  getVfxMarkVelocityAtTime,
  getVfxNominalDuration,
  type ArmPosePoint,
  type BodyVfxTarget,
  type FaceLandmarkPoint,
  type FaceVfxTarget,
  type MotionEchoBuffer,
  type VfxMark,
  type VfxSurfaceTarget,
  type VfxTelekinesisSource,
} from './vfx';
import {
  applyQualityEnhancer,
  createPostProcessorState,
  renderBackgroundReplacement,
  type BackgroundChangerSettings,
  type PostProcessorState,
  type QualityEnhancerSettings,
} from './postProcessor';
import {
  applyBlenderZDepthPass,
  applyLocalAiStackPass,
  applyNukeCopyCatPass,
  applyResolveMagicDepthPass,
  createCinemaPackBuffers,
  DEFAULT_CINEMA_PACKS,
  type CinemaPackRuntimeBuffers,
  type CinemaPacksState,
} from './cinemaPacks';

export interface CinemaCompositorState {
  baseFrameCanvas: HTMLCanvasElement;
  baseFrameCtx: CanvasRenderingContext2D | null;
  emissiveGlowCanvas: HTMLCanvasElement;
  emissiveGlowCtx: CanvasRenderingContext2D | null;
  lightWrapCanvas: HTMLCanvasElement;
  lightWrapCtx: CanvasRenderingContext2D | null;
  depthEstimator: DepthEstimatorState;
  rotoscope: RotoscopeOcclusionState;
  postProcessor: PostProcessorState;
  packBuffers: CinemaPackRuntimeBuffers;
  width: number;
  height: number;
}

export interface CinemaCompositeFrameOptions {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  marks: VfxMark[];
  videoTime: number;
  faceTargets?: ReadonlyMap<number, FaceVfxTarget>;
  bodyTargets?: ReadonlyMap<number, BodyVfxTarget>;
  surfaceTargets?: ReadonlyMap<number, VfxSurfaceTarget>;
  velocities?: ReadonlyMap<number, { x: number; y: number }>;
  pendingTelekinesis?: VfxTelekinesisSource | null;
  selectedMarkId?: number | null;
  showSelection?: boolean;
  selectionTransform?: DOMMatrix;
  automaticEffectIntegration?: boolean;
  subjectMask?: HTMLCanvasElement | null;
  motionEchoBuffer?: MotionEchoBuffer | null;
  faceLandmarks?: FaceLandmarkPoint[][];
  poseLandmarks?: ArmPosePoint[][];
  muzzleRelightingEnabled?: boolean;
  backgroundChanger?: BackgroundChangerSettings;
  backgroundMedia?: HTMLImageElement | HTMLVideoElement | null;
  qualityEnhancer?: QualityEnhancerSettings;
  cinemaPacks?: CinemaPacksState;
  skipMochaIds?: ReadonlySet<number>;
  invalidate?: () => void;
}

const FIRE_GLOW_IDS = new Set(['fireSparks', 'explosion', 'embers', 'muzzle', 'armFireWrap', 'sparkBurst']);
const ENERGY_GLOW_IDS = new Set(['lightning', 'bodyElectricity', 'aura', 'energyBlade', 'laserBeam', 'speedEcho', 'teleport', 'forcePush', 'eyeVfx']);
const SMOKE_IDS = new Set(['volumetricSmoke', 'dustPlume', 'muzzleSmoke', 'impactDust']);
const BLOOD_IDS = new Set(['blood', 'squibHit', 'arterialPump', 'pumpedBlood', 'faceWound', 'greenVeins']);

function ensureCanvasSize(canvas: HTMLCanvasElement, width: number, height: number): void {
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
}

export function createCinemaCompositorState(width = 1280, height = 720): CinemaCompositorState {
  const baseFrameCanvas = document.createElement('canvas');
  baseFrameCanvas.width = width;
  baseFrameCanvas.height = height;
  const emissiveGlowCanvas = document.createElement('canvas');
  emissiveGlowCanvas.width = width;
  emissiveGlowCanvas.height = height;
  const lightWrapCanvas = document.createElement('canvas');
  lightWrapCanvas.width = width;
  lightWrapCanvas.height = height;
  return {
    baseFrameCanvas,
    baseFrameCtx: baseFrameCanvas.getContext('2d'),
    emissiveGlowCanvas,
    emissiveGlowCtx: emissiveGlowCanvas.getContext('2d'),
    lightWrapCanvas,
    lightWrapCtx: lightWrapCanvas.getContext('2d'),
    depthEstimator: createDepthEstimatorState(),
    rotoscope: createRotoscopeOcclusionState(width, height),
    postProcessor: createPostProcessorState(width, height),
    packBuffers: createCinemaPackBuffers(width, height),
    width,
    height,
  };
}

function getActiveMarks(marks: VfxMark[], videoTime: number): VfxMark[] {
  return marks.filter((mark) => {
    const rawElapsed = videoTime - mark.time;
    if (rawElapsed < 0) return false;
    if (mark.vfx === 'title') {
      return !!mark.title && rawElapsed <= mark.title.duration;
    }
    const duration = mark.duration ?? getVfxNominalDuration(mark.vfx);
    return rawElapsed <= duration;
  });
}

function getEmitterLightSpec(mark: VfxMark, videoTime: number): { color: string; radius: number; intensity: number; mode: 'fire' | 'energy' | 'blood'; instantFlash?: boolean } | null {
  const elapsed = Math.max(0, videoTime - mark.time);
  const seed = mark.id * 37.13;
  if (FIRE_GLOW_IDS.has(mark.vfx)) {
    const flicker = 0.72 + 0.18 * Math.sin(elapsed * 19 + seed) + 0.1 * Math.sin(elapsed * 41 + seed * 1.7);
    const isMuzzleInstantFlash = mark.vfx === 'muzzle' && elapsed < 0.068;
    const fade = mark.vfx === 'muzzle'
      ? Math.max(0, 1 - elapsed / 0.25)
      : mark.vfx === 'explosion'
        ? Math.max(0, 1 - elapsed / 1.1)
        : mark.vfx === 'embers'
          ? Math.max(0, 1 - elapsed / 2.4)
          : 1;
    if (fade <= 0.01) return null;
    return {
      color: isMuzzleInstantFlash ? '255, 224, 148' : '255, 138, 44',
      radius: (mark.vfx === 'explosion' ? 280 : mark.vfx === 'muzzle' ? (isMuzzleInstantFlash ? 340 : 210) : mark.vfx === 'fireSparks' ? 220 : 180) * (mark.scale ?? 1),
      intensity: (mark.vfx === 'muzzle' ? (isMuzzleInstantFlash ? 0.85 : 0.52) : mark.vfx === 'explosion' ? 0.62 : 0.34) * flicker * fade,
      mode: 'fire',
      instantFlash: isMuzzleInstantFlash,
    };
  }
  if (ENERGY_GLOW_IDS.has(mark.vfx)) {
    const strobe = 0.55 + 0.28 * Math.abs(Math.sin(elapsed * 43 + seed)) + 0.17 * Math.sin(elapsed * 97 + seed * 0.7);
    const nominal = getVfxNominalDuration(mark.vfx);
    const fade = Number.isFinite(nominal) ? Math.max(0, 1 - elapsed / Math.max(0.2, mark.duration ?? nominal)) : 1;
    if (fade <= 0.01) return null;
    const color = mark.vfx === 'lightning'
      ? '156, 178, 255'
      : mark.vfx === 'aura'
        ? '139, 92, 246'
        : '88, 224, 255';
    return {
      color,
      radius: (mark.vfx === 'lightning' ? 290 : mark.vfx === 'aura' ? 240 : 210) * (mark.scale ?? 1),
      intensity: (mark.vfx === 'lightning' ? 0.52 : mark.vfx === 'bodyElectricity' ? 0.38 : 0.3) * strobe * fade,
      mode: 'energy',
    };
  }
  if (BLOOD_IDS.has(mark.vfx) && elapsed < 0.85) {
    const fade = Math.max(0, 1 - elapsed / 0.85);
    return {
      color: '150, 18, 28',
      radius: 120 * (mark.scale ?? 1),
      intensity: 0.12 * fade,
      mode: 'blood',
    };
  }
  return null;
}

/**
 * Step 5 of the 7-step pipeline:
 * Casts interactive flickering light (color-dodge on skin/actor for energy & fire)
 * and soft colored rim bounce onto the segmented subject silhouette.
 */
function applyInteractiveRelightingAndLightWrap(
  state: CinemaCompositorState,
  targetCtx: CanvasRenderingContext2D,
  activeMarks: VfxMark[],
  featheredMatte: HTMLCanvasElement | null,
  videoTime: number,
  width: number,
  height: number,
  velocities?: ReadonlyMap<number, { x: number; y: number }>,
  surfaceTargets?: ReadonlyMap<number, VfxSurfaceTarget>,
  houdiniBoost = 1,
  bodyTargets?: ReadonlyMap<number, BodyVfxTarget>,
): void {
  const lightMarks: Array<{ x: number; y: number; color: string; radius: number; intensity: number; mode: 'fire' | 'energy' | 'blood'; instantFlash?: boolean }> = [];
  for (const mark of activeMarks) {
    const spec = getEmitterLightSpec(mark, videoTime);
    if (!spec) continue;
    const transform = getVfxMarkTransformAtTime(mark, videoTime);
    const body = bodyTargets?.get(mark.id);
    const surface = surfaceTargets?.get(mark.id);
    const lightX = body?.x ?? surface?.x ?? transform.x;
    const lightY = body?.y ?? surface?.y ?? transform.y;
    const vel = velocities?.get(mark.id) ?? getVfxMarkVelocityAtTime(mark, videoTime);
    const speedBoost = Math.min(0.28, Math.hypot(vel.x, vel.y) / 900);
    lightMarks.push({
      x: lightX,
      y: lightY,
      color: spec.color,
      radius: spec.radius * (1 + speedBoost * 0.35) * (0.85 + 0.15 * houdiniBoost),
      intensity: Math.min(0.95, spec.intensity * (1 + speedBoost) * houdiniBoost),
      mode: spec.mode,
      instantFlash: spec.instantFlash,
    });
  }
  if (lightMarks.length === 0) return;

  const hasInstantFlash = lightMarks.some((light) => light.instantFlash);

  if (featheredMatte && state.lightWrapCtx) {
    const lctx = state.lightWrapCtx;
    lctx.save();
    lctx.setTransform(1, 0, 0, 1, 0, 0);
    lctx.clearRect(0, 0, width, height);
    for (const light of lightMarks) {
      if (light.mode === 'blood') continue;
      const g = lctx.createRadialGradient(light.x, light.y, 4, light.x, light.y, light.radius);
      g.addColorStop(0, `rgba(${light.color}, ${light.intensity * 0.85})`);
      g.addColorStop(0.45, `rgba(${light.color}, ${light.intensity * 0.32})`);
      g.addColorStop(1, `rgba(${light.color}, 0)`);
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(light.x, light.y, light.radius, 0, Math.PI * 2);
      lctx.fill();
    }
    lctx.globalCompositeOperation = 'destination-in';
    lctx.drawImage(featheredMatte, 0, 0, width, height);
    lctx.restore();

    targetCtx.save();
    targetCtx.setTransform(1, 0, 0, 1, 0, 0);
    targetCtx.globalCompositeOperation = 'color-dodge';
    targetCtx.globalAlpha = hasInstantFlash ? 0.88 : 0.72;
    targetCtx.drawImage(state.lightWrapCanvas, 0, 0);
    if (hasInstantFlash) {
      targetCtx.globalCompositeOperation = 'overlay';
      targetCtx.globalAlpha = 0.48;
      targetCtx.drawImage(state.lightWrapCanvas, 0, 0);
    }
    targetCtx.globalCompositeOperation = 'screen';
    targetCtx.globalAlpha = 0.28;
    targetCtx.drawImage(state.lightWrapCanvas, 0, 0);
    targetCtx.restore();
  } else {
    targetCtx.save();
    targetCtx.setTransform(1, 0, 0, 1, 0, 0);
    for (const light of lightMarks) {
      const g = targetCtx.createRadialGradient(light.x, light.y, 4, light.x, light.y, light.radius);
      g.addColorStop(0, `rgba(${light.color}, ${light.intensity * 0.45})`);
      g.addColorStop(0.5, `rgba(${light.color}, ${light.intensity * 0.16})`);
      g.addColorStop(1, `rgba(${light.color}, 0)`);
      targetCtx.globalCompositeOperation = light.mode === 'energy' || light.instantFlash ? 'color-dodge' : 'screen';
      targetCtx.fillStyle = g;
      targetCtx.beginPath();
      targetCtx.arc(light.x, light.y, light.radius, 0, Math.PI * 2);
      targetCtx.fill();
      if (light.instantFlash) {
        targetCtx.globalCompositeOperation = 'overlay';
        targetCtx.globalAlpha = 0.42;
        targetCtx.fill();
        targetCtx.globalAlpha = 1;
      }
    }
    targetCtx.restore();
  }
}

/**
 * Step 6 of the 7-step pipeline:
 * Filmic atmospheric scatter & halation pass for active emissive emitters so
 * fire, smoke, energy arcs, and explosions sit inside the camera lens optics.
 */
function applyAtmosphericHalationPass(
  state: CinemaCompositorState,
  targetCtx: CanvasRenderingContext2D,
  activeMarks: VfxMark[],
  videoTime: number,
  width: number,
  height: number,
  surfaceTargets?: ReadonlyMap<number, VfxSurfaceTarget>,
  houdiniBoost = 1,
  bodyTargets?: ReadonlyMap<number, BodyVfxTarget>,
): void {
  const emissives = activeMarks.filter((m) => FIRE_GLOW_IDS.has(m.vfx) || ENERGY_GLOW_IDS.has(m.vfx) || SMOKE_IDS.has(m.vfx));
  if (emissives.length === 0 || !state.emissiveGlowCtx) return;

  const gctx = state.emissiveGlowCtx;
  gctx.save();
  gctx.setTransform(1, 0, 0, 1, 0, 0);
  gctx.clearRect(0, 0, width, height);
  let hasGlow = false;

  for (const mark of emissives) {
    const spec = getEmitterLightSpec(mark, videoTime);
    if (!spec) continue;
    hasGlow = true;
    const transform = getVfxMarkTransformAtTime(mark, videoTime);
    const body = bodyTargets?.get(mark.id);
    const surface = surfaceTargets?.get(mark.id);
    const gx = body?.x ?? surface?.x ?? transform.x;
    const gy = body?.y ?? surface?.y ?? transform.y;
    const radius = spec.radius * 0.85 * (0.88 + 0.12 * houdiniBoost);
    const grad = gctx.createRadialGradient(gx, gy, 0, gx, gy, radius);
    grad.addColorStop(0, `rgba(${spec.color}, ${Math.min(0.95, spec.intensity * 0.42 * houdiniBoost)})`);
    grad.addColorStop(0.5, `rgba(${spec.color}, ${Math.min(0.65, spec.intensity * 0.14 * houdiniBoost)})`);
    grad.addColorStop(1, `rgba(${spec.color}, 0)`);
    gctx.fillStyle = grad;
    gctx.beginPath();
    gctx.arc(gx, gy, radius, 0, Math.PI * 2);
    gctx.fill();
  }
  gctx.restore();
  if (!hasGlow) return;

  targetCtx.save();
  targetCtx.setTransform(1, 0, 0, 1, 0, 0);
  targetCtx.filter = 'blur(20px)';
  targetCtx.globalCompositeOperation = 'lighter';
  targetCtx.globalAlpha = Math.min(0.62, 0.36 * houdiniBoost);
  targetCtx.drawImage(state.emissiveGlowCanvas, 0, 0);
  targetCtx.filter = 'none';
  targetCtx.restore();
}

/**
 * Unified 7-step Cinema Compositing Pipeline used for BOTH live preview AND export:
 *   1. Tracking & Velocity Sync (passed via marks, surfaceTargets, faceTargets, velocities)
 *   2. Depth Estimation (depthEstimator.ts)
 *   3. Rotoscope Occlusion (rotoscopeOcclusion.ts)
 *   4. Hybrid Media + Procedural VFX Pass (Fire/Smoke screen+blur20 lighter, Energy 4-pass glow, Blood)
 *   5. Interactive Light Wrap & Flickering Skin Lighting (color-dodge + screen)
 *   6. Atmospheric Halation / Lens Scatter (blur 20px lighter)
 *   7. Final Composite & Preview-only Selection Handles
 */
export function renderCinemaCompositeFrame(
  state: CinemaCompositorState,
  options: CinemaCompositeFrameOptions,
): void {
  const {
    ctx,
    width,
    height,
    marks,
    videoTime,
    faceTargets,
    bodyTargets,
    surfaceTargets,
    velocities,
    pendingTelekinesis,
    selectedMarkId,
    showSelection,
    selectionTransform,
    automaticEffectIntegration,
    subjectMask,
    motionEchoBuffer,
    faceLandmarks,
    poseLandmarks,
    muzzleRelightingEnabled,
    backgroundChanger,
    backgroundMedia,
    qualityEnhancer,
    cinemaPacks = DEFAULT_CINEMA_PACKS,
    skipMochaIds,
    invalidate,
  } = options;

  const resolvePack = cinemaPacks.resolveMagicDepth;
  const nukePack = cinemaPacks.nukeCopyCat;
  const mochaPack = cinemaPacks.mochaPowerMesh;
  const houdiniPack = cinemaPacks.houdiniProcedural;
  const blenderPack = cinemaPacks.blenderZDepth;
  const localAiPack = cinemaPacks.localAiStack;
  const houdiniBoost = houdiniPack.enabled ? 1 + houdiniPack.strength * 0.52 : 1;
  const packSurfaceTargets = mochaPack.enabled ? surfaceTargets : undefined;

  ensureCanvasSize(state.baseFrameCanvas, width, height);
  ensureCanvasSize(state.emissiveGlowCanvas, width, height);
  ensureCanvasSize(state.lightWrapCanvas, width, height);

  // Step 3: Build feathered rotoscope matte (enhanced automatically by Resolve & SAM 2 packs)
  const baseFeather = backgroundChanger?.enabled ? Math.max(1, backgroundChanger.edgeFeather) : 3;
  const matteFeather = resolvePack.enabled || localAiPack.enabled
    ? Math.max(1.5, baseFeather * (localAiPack.enabled ? 1.12 : 1))
    : baseFeather;
  const featheredMatte = buildFeatheredSubjectMatte(state.rotoscope, subjectMask, width, height, matteFeather);

  // Step 3a: Optional Background Changer (virtual scene or custom image/video + automatic Light Wrap)
  if (backgroundChanger?.enabled && featheredMatte) {
    renderBackgroundReplacement(
      state.postProcessor,
      ctx,
      featheredMatte,
      backgroundChanger,
      backgroundMedia,
      width,
      height,
      videoTime,
    );
  }

  // Step 2: Estimate per-frame depth field whenever marks or depth-driven cinema packs are active
  const activeMarks = getActiveMarks(marks, videoTime).filter((m) => !skipMochaIds?.has(m.id));
  const needsDepth = activeMarks.length > 0 || resolvePack.enabled || blenderPack.enabled;
  const depthEstimate = needsDepth
    ? estimateDepthMap(
        state.depthEstimator,
        width,
        height,
        videoTime,
        subjectMask,
        faceLandmarks,
      )
    : null;

  if (activeMarks.length === 0 && !pendingTelekinesis) {
    if (resolvePack.enabled) {
      applyResolveMagicDepthPass(state.packBuffers, ctx, depthEstimate, featheredMatte, resolvePack.strength, width, height);
    }
    if (blenderPack.enabled) {
      applyBlenderZDepthPass(ctx, activeMarks, depthEstimate, packSurfaceTargets, videoTime, blenderPack.strength, width, height);
    }
    if (nukePack.enabled) {
      applyNukeCopyCatPass(state.packBuffers, ctx, nukePack.strength, width, height);
    }
    if (localAiPack.enabled) {
      applyLocalAiStackPass(state.packBuffers, ctx, localAiPack.strength, width, height);
    }
    if (qualityEnhancer?.enabled) {
      applyQualityEnhancer(state.postProcessor, ctx, qualityEnhancer, width, height, videoTime);
    }
    if (showSelection && selectedMarkId !== null && selectedMarkId !== undefined) {
      drawVfxMarks({
        ctx,
        width,
        height,
        marks,
        faceTargets,
        bodyTargets,
        surfaceTargets,
        velocities,
        videoTime,
        pendingTelekinesis,
        selectedMarkId,
        showSelection,
        selectionTransform,
        automaticEffectIntegration,
        subjectMask,
        motionEchoBuffer,
        faceLandmarks,
        poseLandmarks,
        muzzleRelightingEnabled,
        skipMochaIds,
        invalidate,
      });
    }
    return;
  }

  // Capture clean source frame for optical invisibility refraction & true surface lighting sampling
  const hasCloak = activeMarks.some((m) => m.vfx === 'opticalInvisibility');
  const needsCleanSource = hasCloak || activeMarks.some((m) => BLOOD_IDS.has(m.vfx) || m.vfx === 'bulletHole');
  if (needsCleanSource && state.baseFrameCtx) {
    state.baseFrameCtx.save();
    state.baseFrameCtx.setTransform(1, 0, 0, 1, 0, 0);
    state.baseFrameCtx.clearRect(0, 0, width, height);
    state.baseFrameCtx.drawImage(ctx.canvas, 0, 0, width, height);
    state.baseFrameCtx.restore();
  }

  // Depth field already computed above for unified pack + occlusion passes

  // Partition marks into background-plane (behind actor) and midground/foreground-plane
  const backgroundMarks: VfxMark[] = [];
  const frontMarks: VfxMark[] = [];
  for (const mark of marks) {
    const livePos = bodyTargets?.get(mark.id) ?? surfaceTargets?.get(mark.id) ?? null;
    const plane = classifyVfxDepthPlane(mark.vfx, mark, depthEstimate, width, height, livePos);
    if (plane === 'background' && featheredMatte && mark.vfx !== 'cinemaBokeh' && mark.vfx !== 'cloneScene') {
      backgroundMarks.push(mark);
    } else {
      frontMarks.push(mark);
    }
  }

  let foregroundCutout: HTMLCanvasElement | null = null;
  if (backgroundMarks.length > 0 && featheredMatte && state.baseFrameCtx) {
    // Capture clean video frame before compositing background VFX
    state.baseFrameCtx.save();
    state.baseFrameCtx.setTransform(1, 0, 0, 1, 0, 0);
    state.baseFrameCtx.clearRect(0, 0, width, height);
    state.baseFrameCtx.drawImage(ctx.canvas, 0, 0, width, height);
    state.baseFrameCtx.restore();

    // Step 4a: Render background-plane VFX behind actor
    drawVfxMarks({
      ctx,
      width,
      height,
      marks: backgroundMarks,
      faceTargets,
      bodyTargets,
      surfaceTargets,
      velocities,
      videoTime,
      pendingTelekinesis: null,
      selectedMarkId: null,
      showSelection: false,
      selectionTransform,
      automaticEffectIntegration,
      subjectMask,
      motionEchoBuffer,
      faceLandmarks,
      poseLandmarks,
      sourceFrameCanvas: needsCleanSource ? state.baseFrameCanvas : null,
      muzzleRelightingEnabled,
      skipMochaIds,
      invalidate,
    });

    // Restore segmented actor foreground cleanly over background VFX
    foregroundCutout = extractForegroundSubject(state.rotoscope, state.baseFrameCanvas, featheredMatte, width, height);
    if (foregroundCutout) {
      applyRotoscopeForegroundWrap(ctx, foregroundCutout, 0.94);
    }
  }

  // Step 4b: Render midground/foreground VFX
  drawVfxMarks({
    ctx,
    width,
    height,
    marks: backgroundMarks.length > 0 && foregroundCutout ? frontMarks : marks,
    faceTargets,
    bodyTargets,
    surfaceTargets,
    velocities,
    videoTime,
    pendingTelekinesis,
    selectedMarkId: backgroundMarks.length > 0 ? null : selectedMarkId,
    showSelection: backgroundMarks.length > 0 ? false : showSelection,
    selectionTransform,
    automaticEffectIntegration,
    subjectMask,
    motionEchoBuffer,
    faceLandmarks,
    poseLandmarks,
    sourceFrameCanvas: needsCleanSource ? state.baseFrameCanvas : null,
    muzzleRelightingEnabled,
    skipMochaIds,
    invalidate,
  });

  // Step 5: Interactive flickering skin lighting (color-dodge) & edge light wrap locked to tracked targets
  if (automaticEffectIntegration !== false) {
    applyInteractiveRelightingAndLightWrap(state, ctx, activeMarks, featheredMatte, videoTime, width, height, velocities, packSurfaceTargets, houdiniBoost, bodyTargets);
  }

  // Step 6: Atmospheric halation / soft lens scatter locked to tracked targets
  applyAtmosphericHalationPass(state, ctx, activeMarks, videoTime, width, height, packSurfaceTargets, houdiniBoost, bodyTargets);

  // Step 6a: 6 Independent Offline Cinema Engine Packs (active by default)
  if (blenderPack.enabled) {
    applyBlenderZDepthPass(ctx, activeMarks, depthEstimate, packSurfaceTargets, videoTime, blenderPack.strength, width, height);
  }
  if (resolvePack.enabled) {
    applyResolveMagicDepthPass(state.packBuffers, ctx, depthEstimate, featheredMatte, resolvePack.strength, width, height);
  }
  if (nukePack.enabled) {
    applyNukeCopyCatPass(state.packBuffers, ctx, nukePack.strength, width, height);
  }
  if (localAiPack.enabled) {
    applyLocalAiStackPass(state.packBuffers, ctx, localAiPack.strength, width, height);
  }

  // Step 6b: Post-processing Quality Enhancer (sharpen, denoise, contrast, auto-grade, film grain)
  if (qualityEnhancer?.enabled) {
    applyQualityEnhancer(state.postProcessor, ctx, qualityEnhancer, width, height, videoTime);
  }

  // Step 7: Preview-only selection chrome on top of the final composite (suppressed during export)
  if (backgroundMarks.length > 0 && showSelection && selectedMarkId !== null && selectedMarkId !== undefined) {
    const selectedOnly = marks.filter((m) => m.id === selectedMarkId);
    if (selectedOnly.length > 0) {
      drawVfxMarks({
        ctx,
        width,
        height,
        marks: selectedOnly,
        faceTargets,
        bodyTargets,
        surfaceTargets,
        velocities,
        videoTime,
        pendingTelekinesis: null,
        selectedMarkId,
        showSelection: true,
        selectionTransform,
        automaticEffectIntegration,
        subjectMask,
        motionEchoBuffer,
        faceLandmarks,
        poseLandmarks,
        muzzleRelightingEnabled,
        skipMochaIds,
        invalidate,
      });
    }
  }
}
