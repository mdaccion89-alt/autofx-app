type FilterKind = BiquadFilterType;

export type WeaponId =
  | 'pistol9mm' | 'acp45' | 'revolver' | 'smg' | 'ar15' | 'ak47' | 'shotgun' | 'sniper50' | 'minigun' | 'sciFiPlasma' | 'flintlock' | 'silenced'
  | 'assaultRifle' | 'sniper' | 'sciFiLaser';

export type WeaponBurstMode = 'single' | 'medium' | 'long';

export function getBurstShotCount(mode: WeaponBurstMode = 'single'): number {
  return mode === 'long' ? 6 : mode === 'medium' ? 3 : 1;
}

export function getBurstShotInterval(weapon: WeaponId): number {
  if (weapon === 'minigun') return 0.075;
  if (weapon === 'shotgun' || weapon === 'flintlock' || weapon === 'revolver' || weapon === 'sniper' || weapon === 'sniper50') return 0.22;
  return 0.14;
}

interface NoiseOptions {
  duration: number;
  peak: number;
  filter: FilterKind;
  startFrequency: number;
  endFrequency: number;
  q?: number;
  attack?: number;
  delay?: number;
}

interface ToneOptions {
  duration: number;
  peak: number;
  type: OscillatorType;
  startFrequency: number;
  endFrequency: number;
  filter?: FilterKind;
  filterFrequency?: number;
  delay?: number;
}

interface GunshotLayers {
  cracks: NoiseOptions[];
  snap: NoiseOptions;
  body: ToneOptions;
  mechanism: NoiseOptions;
  mechanismTone: ToneOptions;
  echoes: NoiseOptions[];
}

let audioContext: AudioContext | null = null;
let recordingDestination: MediaStreamAudioDestinationNode | null = null;
let masterAnalyser: AnalyserNode | null = null;
let audioScheduleOffset = 0;

export type StudioAudioPresetId = 'cinema' | 'dialogue' | 'clean' | 'podcast' | 'streetClean' | 'windCut' | 'custom';
export type StudioAudioEngineId =
  | 'denoise'
  | 'spectralRepair'
  | 'voiceEq'
  | 'clarityFocus'
  | 'deEsserCompressor'
  | 'masteringLimiter';

export interface StudioAudioSettings {
  preset: StudioAudioPresetId;
  denoise: boolean;
  spectralRepair: boolean;
  voiceEq: boolean;
  clarityFocus: boolean;
  deEsserCompressor: boolean;
  masteringLimiter: boolean;
  strengths: Record<StudioAudioEngineId, number>;
  /** True bypasses all DSP so the user can A/B compare Original vs Limpio live. */
  bypass?: boolean;
  /** Manual high-pass rumble/wind cut frequency in Hz (20..240). */
  rumbleCutHz?: number;
  /** Manual low-pass background hiss cut frequency in Hz (4000..20000). */
  hissCutHz?: number;
  /** Powerline hum notch filter frequency (0 = off, 50 or 60 Hz). */
  humNotchHz?: 0 | 50 | 60;
  /** Clean makeup output gain multiplier (0.5..2.2). */
  outputGain?: number;
}

export interface StudioAudioPackMeta {
  id: StudioAudioEngineId;
  name: string;
  inspiredBy: string;
  category: string;
  description: string;
  accent: 'emerald' | 'cyan' | 'amber' | 'violet' | 'pink' | 'orange';
  defaultStrength: number;
}

export const STUDIO_AUDIO_PACK_CATALOG: readonly StudioAudioPackMeta[] = [
  {
    id: 'denoise',
    name: 'Voice Isolation & Leveler',
    inspiredBy: 'Estilo DaVinci Resolve Fairlight',
    category: 'Aislamiento y Puerta Dinámica',
    description: 'Corta graves de viento/tráfico (85 Hz) y aplica puerta dinámica adaptativa para dejar la voz limpia.',
    accent: 'emerald',
    defaultStrength: 0.78,
  },
  {
    id: 'spectralRepair',
    name: 'Spectral Repair & De-Noise',
    inspiredBy: 'Estilo iZotope RX 12',
    category: 'Limpieza Espectral de Diálogo',
    description: 'Atenúa resonancias opacas (320 Hz) y siseo agudo de fondo manteniendo naturalidad en escenas de cine.',
    accent: 'cyan',
    defaultStrength: 0.68,
  },
  {
    id: 'voiceEq',
    name: 'Resíntesis y Cuerpo de Voz',
    inspiredBy: 'Estilo Accentize dxRevive',
    category: 'Cuerpo, Presencia y Aire',
    description: 'Devuelve calidez de pecho (140 Hz), definición (4 kHz) y brillo de estudio (10 kHz) a voces apagadas.',
    accent: 'amber',
    defaultStrength: 0.76,
  },
  {
    id: 'clarityFocus',
    name: 'Enfoque Inteligente de Diálogo',
    inspiredBy: 'Estilo Waves Clarity Vx Pro',
    category: 'Claridad sobre Música y VFX',
    description: 'Realza el núcleo de la voz humana (2.4 kHz) y despeja medios-bajos para entender cada palabra.',
    accent: 'violet',
    defaultStrength: 0.72,
  },
  {
    id: 'deEsserCompressor',
    name: 'Enhance Speech + De-Esser',
    inspiredBy: 'Estilo Adobe Premiere Pro',
    category: 'De-Esser y Compresor Óptico',
    description: 'Suaviza sibilancias (6.5 kHz) y nivela el volumen de la voz con compresión óptica profesional 4:1.',
    accent: 'pink',
    defaultStrength: 0.74,
  },
  {
    id: 'masteringLimiter',
    name: 'Mastering y Calidez de Cine',
    inspiredBy: 'Estilo Yaps + Cine −1 dBFS',
    category: 'Calidez Armónica y Limitador',
    description: 'Añade saturación armónica suave y limitador final −1 dBFS para que todo suene potente sin distorsión.',
    accent: 'orange',
    defaultStrength: 0.82,
  },
] as const;

export const DEFAULT_STUDIO_AUDIO_STRENGTHS: Record<StudioAudioEngineId, number> = {
  denoise: 0.78,
  spectralRepair: 0.68,
  voiceEq: 0.76,
  clarityFocus: 0.72,
  deEsserCompressor: 0.74,
  masteringLimiter: 0.82,
};

export const DEFAULT_STUDIO_AUDIO_SETTINGS: StudioAudioSettings = {
  preset: 'cinema',
  denoise: true,
  spectralRepair: true,
  voiceEq: true,
  clarityFocus: true,
  deEsserCompressor: true,
  masteringLimiter: true,
  strengths: { ...DEFAULT_STUDIO_AUDIO_STRENGTHS },
  bypass: false,
  rumbleCutHz: 85,
  hissCutHz: 17000,
  humNotchHz: 0,
  outputGain: 1.0,
};

export const STUDIO_AUDIO_PRESETS: Record<Exclude<StudioAudioPresetId, 'custom'>, Omit<StudioAudioSettings, 'preset'>> = {
  cinema: {
    denoise: true,
    spectralRepair: true,
    voiceEq: true,
    clarityFocus: true,
    deEsserCompressor: true,
    masteringLimiter: true,
    strengths: { denoise: 0.78, spectralRepair: 0.68, voiceEq: 0.76, clarityFocus: 0.72, deEsserCompressor: 0.74, masteringLimiter: 0.82 },
    bypass: false,
    rumbleCutHz: 85,
    hissCutHz: 17500,
    humNotchHz: 0,
    outputGain: 1.0,
  },
  dialogue: {
    denoise: true,
    spectralRepair: true,
    voiceEq: true,
    clarityFocus: true,
    deEsserCompressor: true,
    masteringLimiter: true,
    strengths: { denoise: 0.86, spectralRepair: 0.78, voiceEq: 0.88, clarityFocus: 0.9, deEsserCompressor: 0.85, masteringLimiter: 0.76 },
    bypass: false,
    rumbleCutHz: 105,
    hissCutHz: 14500,
    humNotchHz: 0,
    outputGain: 1.15,
  },
  clean: {
    denoise: true,
    spectralRepair: true,
    voiceEq: false,
    clarityFocus: true,
    deEsserCompressor: true,
    masteringLimiter: true,
    strengths: { denoise: 0.68, spectralRepair: 0.72, voiceEq: 0.5, clarityFocus: 0.55, deEsserCompressor: 0.6, masteringLimiter: 0.7 },
    bypass: false,
    rumbleCutHz: 80,
    hissCutHz: 16000,
    humNotchHz: 0,
    outputGain: 1.0,
  },
  podcast: {
    denoise: true,
    spectralRepair: true,
    voiceEq: true,
    clarityFocus: true,
    deEsserCompressor: true,
    masteringLimiter: true,
    strengths: { denoise: 0.92, spectralRepair: 0.86, voiceEq: 0.92, clarityFocus: 0.94, deEsserCompressor: 0.9, masteringLimiter: 0.88 },
    bypass: false,
    rumbleCutHz: 110,
    hissCutHz: 13500,
    humNotchHz: 60,
    outputGain: 1.25,
  },
  streetClean: {
    denoise: true,
    spectralRepair: true,
    voiceEq: true,
    clarityFocus: true,
    deEsserCompressor: true,
    masteringLimiter: true,
    strengths: { denoise: 0.98, spectralRepair: 0.96, voiceEq: 0.82, clarityFocus: 0.96, deEsserCompressor: 0.88, masteringLimiter: 0.82 },
    bypass: false,
    rumbleCutHz: 145,
    hissCutHz: 9500,
    humNotchHz: 60,
    outputGain: 1.18,
  },
  windCut: {
    denoise: true,
    spectralRepair: true,
    voiceEq: true,
    clarityFocus: true,
    deEsserCompressor: true,
    masteringLimiter: true,
    strengths: { denoise: 1.0, spectralRepair: 0.9, voiceEq: 0.75, clarityFocus: 0.88, deEsserCompressor: 0.8, masteringLimiter: 0.78 },
    bypass: false,
    rumbleCutHz: 190,
    hissCutHz: 12000,
    humNotchHz: 0,
    outputGain: 1.15,
  },
};

export function normalizeStudioAudioSettings(raw?: Partial<StudioAudioSettings> | null): StudioAudioSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_STUDIO_AUDIO_SETTINGS, strengths: { ...DEFAULT_STUDIO_AUDIO_STRENGTHS } };
  }
  const preset: StudioAudioPresetId =
    raw.preset === 'cinema' ||
    raw.preset === 'dialogue' ||
    raw.preset === 'clean' ||
    raw.preset === 'podcast' ||
    raw.preset === 'streetClean' ||
    raw.preset === 'windCut' ||
    raw.preset === 'custom'
      ? raw.preset
      : 'cinema';
  const strengths: Record<StudioAudioEngineId, number> = { ...DEFAULT_STUDIO_AUDIO_STRENGTHS };
  if (raw.strengths && typeof raw.strengths === 'object') {
    for (const meta of STUDIO_AUDIO_PACK_CATALOG) {
      const val = raw.strengths[meta.id];
      if (typeof val === 'number' && Number.isFinite(val)) {
        strengths[meta.id] = Math.max(0, Math.min(1, val));
      }
    }
  }
  const humNotchHz: 0 | 50 | 60 = raw.humNotchHz === 50 || raw.humNotchHz === 60 ? raw.humNotchHz : 0;
  return {
    preset,
    denoise: typeof raw.denoise === 'boolean' ? raw.denoise : DEFAULT_STUDIO_AUDIO_SETTINGS.denoise,
    spectralRepair: typeof raw.spectralRepair === 'boolean' ? raw.spectralRepair : DEFAULT_STUDIO_AUDIO_SETTINGS.spectralRepair,
    voiceEq: typeof raw.voiceEq === 'boolean' ? raw.voiceEq : DEFAULT_STUDIO_AUDIO_SETTINGS.voiceEq,
    clarityFocus: typeof raw.clarityFocus === 'boolean' ? raw.clarityFocus : DEFAULT_STUDIO_AUDIO_SETTINGS.clarityFocus,
    deEsserCompressor: typeof raw.deEsserCompressor === 'boolean' ? raw.deEsserCompressor : DEFAULT_STUDIO_AUDIO_SETTINGS.deEsserCompressor,
    masteringLimiter: typeof raw.masteringLimiter === 'boolean' ? raw.masteringLimiter : DEFAULT_STUDIO_AUDIO_SETTINGS.masteringLimiter,
    strengths,
    bypass: Boolean(raw.bypass),
    rumbleCutHz: Math.max(20, Math.min(240, Number(raw.rumbleCutHz ?? DEFAULT_STUDIO_AUDIO_SETTINGS.rumbleCutHz ?? 85) || 85)),
    hissCutHz: Math.max(4000, Math.min(20000, Number(raw.hissCutHz ?? DEFAULT_STUDIO_AUDIO_SETTINGS.hissCutHz ?? 17000) || 17000)),
    humNotchHz,
    outputGain: Math.max(0.5, Math.min(2.2, Number(raw.outputGain ?? DEFAULT_STUDIO_AUDIO_SETTINGS.outputGain ?? 1.0) || 1.0)),
  };
}

interface StudioAudioGraph {
  context: AudioContext;
  input: GainNode;
  rumble: BiquadFilterNode;
  humNotch: BiquadFilterNode;
  gateFallback: DynamicsCompressorNode;
  gateFallbackGain: GainNode;
  gateWorkletGain: GainNode;
  gatePost: GainNode;
  spectralNotch: BiquadFilterNode;
  spectralHiss: BiquadFilterNode;
  chest: BiquadFilterNode;
  mud: BiquadFilterNode;
  clarityDip: BiquadFilterNode;
  clarityFocusBand: BiquadFilterNode;
  presence: BiquadFilterNode;
  sheen: BiquadFilterNode;
  hissLowpass: BiquadFilterNode;
  deEssBypass: GainNode;
  deEssLowpass: BiquadFilterNode;
  deEssHighpass: BiquadFilterNode;
  deEssLowGain: GainNode;
  deEssHighGain: GainNode;
  deEssCompressor: DynamicsCompressorNode;
  deEssMix: GainNode;
  vocalCompressor: DynamicsCompressorNode;
  vocalMakeup: GainNode;
  warmth: WaveShaperNode;
  limiter: DynamicsCompressorNode;
  outputGainNode: GainNode;
  analyser: AnalyserNode;
  noiseGateWorklet: AudioWorkletNode | null;
}

let studioAudioGraph: StudioAudioGraph | null = null;
let studioAudioSettings: StudioAudioSettings = normalizeStudioAudioSettings(DEFAULT_STUDIO_AUDIO_SETTINGS);

const NOISE_GATE_WORKLET_SOURCE = `
class AutoFxNoiseGate extends AudioWorkletProcessor {
  constructor() {
    super();
    this.gain = 0;
    this.open = false;
  }
  static get parameterDescriptors() {
    return [
      { name: 'thresholdDb', defaultValue: -54, minValue: -90, maxValue: -12, automationRate: 'k-rate' },
      { name: 'enabled', defaultValue: 1, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
    ];
  }
  process(inputs, outputs, parameters) {
    const input = inputs[0];
    const output = outputs[0];
    if (!input || input.length === 0 || !output) return true;
    let sum = 0;
    let count = 0;
    for (const channel of input) {
      for (let i = 0; i < channel.length; i += 1) {
        sum += channel[i] * channel[i];
        count += 1;
      }
    }
    const rms = Math.sqrt(sum / Math.max(1, count));
    const thresholdDb = parameters.thresholdDb.length === 1 ? parameters.thresholdDb[0] : parameters.thresholdDb[0];
    const enabled = parameters.enabled.length === 1 ? parameters.enabled[0] : parameters.enabled[0];
    const threshold = Math.pow(10, thresholdDb / 20);
    if (enabled < 0.5 || rms > threshold * 1.55) this.open = true;
    else if (rms < threshold * 0.72) this.open = false;
    const target = enabled < 0.5 || this.open ? 1 : 0.0015;
    const timeConstant = target > this.gain ? 0.004 : 0.095;
    const coefficient = Math.exp(-1 / (sampleRate * timeConstant));
    for (let channelIndex = 0; channelIndex < output.length; channelIndex += 1) {
      const source = input[Math.min(channelIndex, input.length - 1)];
      const destination = output[channelIndex];
      for (let i = 0; i < destination.length; i += 1) {
        this.gain = target + coefficient * (this.gain - target);
        destination[i] = (source?.[i] ?? 0) * this.gain;
      }
    }
    return true;
  }
}
registerProcessor('autofx-noise-gate', AutoFxNoiseGate);
`;

function setAudioParam(param: AudioParam, value: number, context: AudioContext, timeConstant = 0.025): void {
  param.setTargetAtTime(value, context.currentTime, timeConstant);
}

function createWarmthCurve(enabled: boolean, strength = 0.82): Float32Array {
  const curve = new Float32Array(4096);
  const s = Math.max(0, Math.min(1, strength));
  const drive = enabled ? 1 + 0.55 * s : 1;
  const ceiling = enabled ? Math.pow(10, -1 / 20) : 1;
  const normalization = enabled ? Math.tanh(drive) : 1;
  for (let i = 0; i < curve.length; i += 1) {
    const x = (i * 2) / (curve.length - 1) - 1;
    curve[i] = enabled ? ceiling * Math.tanh(drive * x) / normalization : x;
  }
  return curve;
}

function applyStudioAudioSettingsToGraph(graph: StudioAudioGraph): void {
  const { context } = graph;
  const bypass = Boolean(studioAudioSettings.bypass);
  const s = studioAudioSettings.strengths ?? DEFAULT_STUDIO_AUDIO_STRENGTHS;
  const denoise = !bypass && studioAudioSettings.denoise;
  const spectral = !bypass && studioAudioSettings.spectralRepair;
  const voiceEq = !bypass && studioAudioSettings.voiceEq;
  const clarity = !bypass && studioAudioSettings.clarityFocus;
  const voiceProcessing = !bypass && studioAudioSettings.deEsserCompressor;
  const mastering = !bypass && studioAudioSettings.masteringLimiter;
  const preset = studioAudioSettings.preset;
  const dialogue = preset === 'dialogue' || preset === 'podcast' || preset === 'streetClean';
  const clean = preset === 'clean';
  const humNotchHz = bypass ? 0 : (studioAudioSettings.humNotchHz ?? 0);
  const manualRumble = Math.max(20, Math.min(240, studioAudioSettings.rumbleCutHz ?? 85));
  const manualHiss = Math.max(4000, Math.min(20000, studioAudioSettings.hissCutHz ?? 17000));
  const outputGain = bypass ? 1.0 : Math.max(0.5, Math.min(2.2, studioAudioSettings.outputGain ?? 1.0));

  const denoiseAmount = Math.max(0, Math.min(1, s.denoise));
  const spectralAmount = Math.max(0, Math.min(1, s.spectralRepair));
  const voiceEqAmount = Math.max(0, Math.min(1, s.voiceEq));
  const clarityAmount = Math.max(0, Math.min(1, s.clarityFocus));
  const speechAmount = Math.max(0, Math.min(1, s.deEsserCompressor));
  const masterAmount = Math.max(0, Math.min(1, s.masteringLimiter));

  // Pack 1 — Voice Isolation & Leveler (Fairlight style) + adjustable wind/rumble cut
  setAudioParam(graph.rumble.frequency, bypass ? 20 : denoise ? Math.max(manualRumble, 50 + denoiseAmount * 40) : manualRumble, context);
  setAudioParam(graph.humNotch.frequency, humNotchHz === 50 ? 50 : humNotchHz === 60 ? 60 : 60, context);
  setAudioParam(graph.humNotch.Q, humNotchHz > 0 ? 12 : 0.001, context);
  setAudioParam(graph.humNotch.gain, humNotchHz > 0 ? -24 : 0, context);
  setAudioParam(graph.gateFallback.threshold, denoise ? -62 + denoiseAmount * 14 : 0, context);
  setAudioParam(graph.gateFallback.ratio, denoise ? 1.5 + denoiseAmount * 2.2 : 1, context);
  setAudioParam(graph.gateFallback.knee, 0, context);
  setAudioParam(graph.gateFallback.attack, 0.006, context);
  setAudioParam(graph.gateFallback.release, 0.12, context);
  if (graph.noiseGateWorklet) {
    const threshold = graph.noiseGateWorklet.parameters.get('thresholdDb');
    const enabled = graph.noiseGateWorklet.parameters.get('enabled');
    if (threshold) {
      const base = clean ? -60 : dialogue ? -52 : -56;
      setAudioParam(threshold, base + denoiseAmount * 8, context);
    }
    if (enabled) setAudioParam(enabled, denoise ? 1 : 0, context);
    setAudioParam(graph.gateFallbackGain.gain, 0, context);
    setAudioParam(graph.gateWorkletGain.gain, 1, context);
  } else {
    setAudioParam(graph.gateFallbackGain.gain, 1, context);
    setAudioParam(graph.gateWorkletGain.gain, 0, context);
  }

  // Pack 2 — Spectral Repair & De-Noise (iZotope RX style)
  setAudioParam(graph.spectralNotch.frequency, 320, context);
  setAudioParam(graph.spectralNotch.gain, spectral ? -4.8 * spectralAmount : 0, context);
  setAudioParam(graph.spectralHiss.frequency, 11800, context);
  setAudioParam(graph.spectralHiss.gain, spectral ? -4.2 * spectralAmount : 0, context);

  // Pack 3 — Voice Resynthesis & Body (dxRevive style)
  setAudioParam(graph.chest.frequency, 140, context);
  setAudioParam(graph.chest.gain, voiceEq ? (dialogue ? 3.0 : clean ? 1.2 : 2.3) * voiceEqAmount : 0, context);
  setAudioParam(graph.mud.frequency, 320, context);
  setAudioParam(graph.mud.gain, voiceEq ? (dialogue ? -4.2 : clean ? -1.4 : -3.2) * voiceEqAmount : 0, context);
  setAudioParam(graph.presence.frequency, 3800, context);
  setAudioParam(graph.presence.gain, voiceEq ? (dialogue ? 5.6 : clean ? 2.0 : 4.2) * voiceEqAmount : 0, context);
  setAudioParam(graph.sheen.frequency, 9600, context);
  setAudioParam(graph.sheen.gain, voiceEq ? (dialogue ? 3.0 : clean ? 1.2 : 2.4) * voiceEqAmount : 0, context);

  // Pack 4 — Dialogue Clarity Focus (Waves Clarity Vx style)
  setAudioParam(graph.clarityDip.frequency, 480, context);
  setAudioParam(graph.clarityDip.gain, clarity ? -3.0 * clarityAmount : 0, context);
  setAudioParam(graph.clarityFocusBand.frequency, 2400, context);
  setAudioParam(graph.clarityFocusBand.gain, clarity ? (dialogue ? 4.5 : 3.2) * clarityAmount : 0, context);

  // Manual high-frequency hiss low-pass cut (4..20 kHz)
  setAudioParam(graph.hissLowpass.frequency, bypass ? 20000 : manualHiss, context);

  // Pack 5 — Enhance Speech + De-Esser & Optical Compressor (Premiere style)
  setAudioParam(graph.deEssBypass.gain, voiceProcessing ? 0 : 1, context);
  setAudioParam(graph.deEssLowGain.gain, voiceProcessing ? 1 : 0, context);
  setAudioParam(graph.deEssHighGain.gain, voiceProcessing ? 1 : 0, context);
  setAudioParam(graph.deEssLowpass.frequency, 6500, context);
  setAudioParam(graph.deEssHighpass.frequency, 6500, context);
  setAudioParam(graph.deEssCompressor.threshold, voiceProcessing ? -18 - speechAmount * 15 : 0, context);
  setAudioParam(graph.deEssCompressor.ratio, voiceProcessing ? 2 + speechAmount * 4.5 : 1, context);
  setAudioParam(graph.deEssCompressor.knee, voiceProcessing ? 3 : 0, context);
  setAudioParam(graph.deEssCompressor.attack, 0.002, context);
  setAudioParam(graph.deEssCompressor.release, 0.085, context);
  setAudioParam(graph.vocalCompressor.threshold, voiceProcessing ? -16 - speechAmount * 11 : 0, context);
  setAudioParam(graph.vocalCompressor.ratio, voiceProcessing ? 2 + speechAmount * 2.5 : 1, context);
  setAudioParam(graph.vocalCompressor.knee, voiceProcessing ? 8 : 0, context);
  setAudioParam(graph.vocalCompressor.attack, 0.005, context);
  setAudioParam(graph.vocalCompressor.release, 0.15, context);
  setAudioParam(graph.vocalMakeup.gain, voiceProcessing ? 1 + (dialogue ? 0.45 : clean ? 0.18 : 0.34) * speechAmount : 1, context);

  // Pack 6 — Cinema Mastering Limiter & Warmth (Yaps + −1 dBFS style)
  setAudioParam(graph.limiter.threshold, mastering ? -0.4 - masterAmount * 0.9 : 0, context);
  setAudioParam(graph.limiter.ratio, mastering ? 10 + masterAmount * 10 : 1, context);
  setAudioParam(graph.limiter.knee, 0, context);
  setAudioParam(graph.limiter.attack, 0.001, context);
  setAudioParam(graph.limiter.release, 0.07, context);
  setAudioParam(graph.outputGainNode.gain, outputGain, context);
  graph.warmth.curve = createWarmthCurve(mastering, masterAmount);
}

function installNoiseGateWorklet(graph: StudioAudioGraph): void {
  const { context } = graph;
  if (!context.audioWorklet || typeof AudioWorkletNode === 'undefined') return;
  const source = new Blob([NOISE_GATE_WORKLET_SOURCE], { type: 'text/javascript' });
  const moduleUrl = URL.createObjectURL(source);
  void context.audioWorklet.addModule(moduleUrl).then(() => {
    if (studioAudioGraph !== graph || context.state === 'closed') return;
    const worklet = new AudioWorkletNode(context, 'autofx-noise-gate', {
      numberOfInputs: 1,
      numberOfOutputs: 1,
      outputChannelCount: [2],
      parameterData: {
        thresholdDb: -54,
        enabled: studioAudioSettings.denoise ? 1 : 0,
      },
    });
    graph.rumble.disconnect(graph.gateFallback);
    graph.rumble.connect(worklet);
    worklet.connect(graph.gateWorkletGain);
    graph.noiseGateWorklet = worklet;
    applyStudioAudioSettingsToGraph(graph);
  }).catch(() => {
    // Keep the built-in compressor gate as a compatible fallback if AudioWorklet is unavailable.
  }).finally(() => URL.revokeObjectURL(moduleUrl));
}

function createStudioAudioGraph(context: AudioContext): StudioAudioGraph {
  const input = context.createGain();
  const rumble = context.createBiquadFilter();
  const humNotch = context.createBiquadFilter();
  const gateFallback = context.createDynamicsCompressor();
  const gateFallbackGain = context.createGain();
  const gateWorkletGain = context.createGain();
  const gatePost = context.createGain();
  const spectralNotch = context.createBiquadFilter();
  const spectralHiss = context.createBiquadFilter();
  const chest = context.createBiquadFilter();
  const mud = context.createBiquadFilter();
  const clarityDip = context.createBiquadFilter();
  const clarityFocusBand = context.createBiquadFilter();
  const presence = context.createBiquadFilter();
  const sheen = context.createBiquadFilter();
  const hissLowpass = context.createBiquadFilter();
  const deEssBypass = context.createGain();
  const deEssLowpass = context.createBiquadFilter();
  const deEssHighpass = context.createBiquadFilter();
  const deEssLowGain = context.createGain();
  const deEssHighGain = context.createGain();
  const deEssCompressor = context.createDynamicsCompressor();
  const deEssMix = context.createGain();
  const vocalCompressor = context.createDynamicsCompressor();
  const vocalMakeup = context.createGain();
  const warmth = context.createWaveShaper();
  const limiter = context.createDynamicsCompressor();
  const outputGainNode = context.createGain();
  const analyser = context.createAnalyser();

  rumble.type = 'highpass';
  rumble.Q.value = 0.707;
  humNotch.type = 'peaking';
  humNotch.frequency.value = 60;
  humNotch.Q.value = 0.001;
  humNotch.gain.value = 0;
  spectralNotch.type = 'peaking';
  spectralNotch.Q.value = 1.6;
  spectralHiss.type = 'highshelf';
  chest.type = 'peaking';
  chest.Q.value = 0.85;
  mud.type = 'peaking';
  mud.Q.value = 1.1;
  clarityDip.type = 'peaking';
  clarityDip.Q.value = 1.25;
  clarityFocusBand.type = 'peaking';
  clarityFocusBand.Q.value = 1.05;
  presence.type = 'peaking';
  presence.Q.value = 0.9;
  sheen.type = 'highshelf';
  hissLowpass.type = 'lowpass';
  hissLowpass.Q.value = 0.707;
  hissLowpass.frequency.value = 17000;
  deEssLowpass.type = 'lowpass';
  deEssLowpass.Q.value = 0.707;
  deEssHighpass.type = 'highpass';
  deEssHighpass.Q.value = 0.707;
  warmth.oversample = '4x';
  analyser.fftSize = 256;
  analyser.smoothingTimeConstant = 0.72;

  input.connect(humNotch);
  humNotch.connect(rumble);
  rumble.connect(gateFallback);
  gateFallback.connect(gateFallbackGain);
  gateFallbackGain.connect(gatePost);
  gateWorkletGain.connect(gatePost);
  gatePost.connect(spectralNotch);
  spectralNotch.connect(spectralHiss);
  spectralHiss.connect(chest);
  chest.connect(mud);
  mud.connect(clarityDip);
  clarityDip.connect(clarityFocusBand);
  clarityFocusBand.connect(presence);
  presence.connect(sheen);
  sheen.connect(hissLowpass);
  hissLowpass.connect(deEssBypass);
  deEssBypass.connect(deEssMix);
  hissLowpass.connect(deEssLowpass);
  deEssLowpass.connect(deEssLowGain);
  deEssLowGain.connect(deEssMix);
  hissLowpass.connect(deEssHighpass);
  deEssHighpass.connect(deEssCompressor);
  deEssCompressor.connect(deEssHighGain);
  deEssHighGain.connect(deEssMix);
  deEssMix.connect(vocalCompressor);
  vocalCompressor.connect(vocalMakeup);
  vocalMakeup.connect(warmth);
  warmth.connect(limiter);
  limiter.connect(outputGainNode);
  outputGainNode.connect(analyser);
  analyser.connect(context.destination);

  const graph: StudioAudioGraph = {
    context,
    input,
    rumble,
    humNotch,
    gateFallback,
    gateFallbackGain,
    gateWorkletGain,
    gatePost,
    spectralNotch,
    spectralHiss,
    chest,
    mud,
    clarityDip,
    clarityFocusBand,
    presence,
    sheen,
    hissLowpass,
    deEssBypass,
    deEssLowpass,
    deEssHighpass,
    deEssLowGain,
    deEssHighGain,
    deEssCompressor,
    deEssMix,
    vocalCompressor,
    vocalMakeup,
    warmth,
    limiter,
    outputGainNode,
    analyser,
    noiseGateWorklet: null,
  };
  studioAudioGraph = graph;
  masterAnalyser = analyser;
  applyStudioAudioSettingsToGraph(graph);
  installNoiseGateWorklet(graph);
  return graph;
}

function getStudioAudioGraph(context: AudioContext): StudioAudioGraph {
  if (!studioAudioGraph || studioAudioGraph.context !== context) return createStudioAudioGraph(context);
  return studioAudioGraph;
}

export function applyStudioAudioSettings(settings: StudioAudioSettings): void {
  studioAudioSettings = { ...settings };
  if (audioContext && audioContext.state !== 'closed') {
    applyStudioAudioSettingsToGraph(getStudioAudioGraph(audioContext));
  }
}

interface MediaElementAudioRoute {
  source: MediaElementAudioSourceNode;
  gain: GainNode;
  context: AudioContext;
  active: boolean;
}

const mediaElementAudioRoutes = new Map<HTMLMediaElement, MediaElementAudioRoute>();

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined' || typeof window.AudioContext === 'undefined') {
    return null;
  }

  if (!audioContext || audioContext.state === 'closed') {
    try {
      audioContext = new window.AudioContext();
    } catch {
      return null;
    }
  }

  return audioContext;
}

async function withAudioContext(play: (context: AudioContext) => void): Promise<void> {
  const context = getAudioContext();
  if (!context) return;

  try {
    if (context.state === 'suspended') await context.resume();
    if (context.state === 'running') play(context);
  } catch {
    // Audio may be unavailable until the browser receives a user gesture.
  }
}

function makeNoiseBuffer(context: AudioContext, duration: number): AudioBuffer {
  const length = Math.max(1, Math.ceil(context.sampleRate * duration));
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const samples = buffer.getChannelData(0);

  for (let i = 0; i < samples.length; i += 1) {
    samples[i] = Math.random() * 2 - 1;
  }

  return buffer;
}

function connectOutput(context: AudioContext, node: AudioNode): void {
  node.connect(getStudioAudioGraph(context).input);
}

/** Returns a smoothed 0–100 RMS level for the live shared audio mix. */
export function getMasterAudioLevel(): number {
  const context = audioContext;
  if (!context || context.state !== 'running' || !masterAnalyser) return 0;
  const samples = new Uint8Array(masterAnalyser.fftSize);
  masterAnalyser.getByteTimeDomainData(samples);
  let sum = 0;
  for (const sample of samples) {
    const normalized = (sample - 128) / 128;
    sum += normalized * normalized;
  }
  const rms = Math.sqrt(sum / samples.length);
  return Math.max(0, Math.min(100, rms * 280));
}

/** Creates a Web Audio destination whose track can be added to a MediaRecorder stream. */
export function createSoundRecordingDestination(): MediaStreamAudioDestinationNode | null {
  const context = getAudioContext();
  if (!context) return null;

  if (recordingDestination) releaseSoundRecordingDestination(recordingDestination);

  try {
    recordingDestination = context.createMediaStreamDestination();
    getStudioAudioGraph(context).analyser.connect(recordingDestination);
    if (context.state === 'suspended') {
      void context.resume().catch(() => {});
    }
    return recordingDestination;
  } catch {
    recordingDestination = null;
    return null;
  }
}

/** Stops a recording destination and routes future effects back to speakers only. */
export function releaseSoundRecordingDestination(
  destination: MediaStreamAudioDestinationNode | null,
): void {
  if (!destination) return;
  if (recordingDestination === destination) recordingDestination = null;
  try {
    if (studioAudioGraph?.context === destination.context) studioAudioGraph.analyser.disconnect(destination);
  } catch {
    // The destination may already have been disconnected.
  }
  destination.stream.getTracks().forEach((track) => track.stop());
}

/** Routes an uploaded audio element through the shared Web Audio mix and recorder. */
export function connectMediaElementAudio(element: HTMLMediaElement, volume: number): boolean {
  const context = getAudioContext();
  if (!context) return false;

  try {
    let route = mediaElementAudioRoutes.get(element);
    if (!route) {
      route = {
        source: context.createMediaElementSource(element),
        gain: context.createGain(),
        context,
        active: false,
      };
      mediaElementAudioRoutes.set(element, route);
    }
    if (!route.active) {
      route.source.connect(route.gain);
      route.gain.connect(getStudioAudioGraph(context).input);
      route.active = true;
    }
    setMediaElementAudioVolume(element, volume);
    return true;
  } catch {
    return false;
  }
}

export function setMediaElementAudioVolume(element: HTMLMediaElement, volume: number): void {
  const route = mediaElementAudioRoutes.get(element);
  if (!route) return;
  const value = Math.max(0, Math.min(2, volume));
  route.gain.gain.setTargetAtTime(value, route.context.currentTime, 0.015);
}

export function disconnectMediaElementAudio(element: HTMLMediaElement): void {
  const route = mediaElementAudioRoutes.get(element);
  if (!route) return;
  if (route.active) {
    route.source.disconnect();
    route.gain.disconnect();
    route.active = false;
  }
  mediaElementAudioRoutes.delete(element);
}

export async function resumeSoundAudioContext(): Promise<void> {
  const context = getAudioContext();
  if (context?.state === 'suspended') {
    try {
      await context.resume();
    } catch {
      // Browser audio can remain suspended until a user gesture.
    }
  }
}

function addEnvelope(
  context: AudioContext,
  gain: GainNode,
  start: number,
  duration: number,
  peak: number,
  attack: number,
): void {
  const envelope = gain.gain;
  const end = start + duration;
  const attackEnd = Math.min(start + attack, end - 0.005);
  envelope.setValueAtTime(0.0001, start);
  envelope.exponentialRampToValueAtTime(Math.max(0.0001, peak), attackEnd);
  envelope.exponentialRampToValueAtTime(0.0001, end);
}

function playNoise(context: AudioContext, options: NoiseOptions): void {
  const start = context.currentTime + audioScheduleOffset + (options.delay ?? 0);
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();

  source.buffer = makeNoiseBuffer(context, options.duration);
  filter.type = options.filter;
  filter.Q.setValueAtTime(options.q ?? 0.7, start);
  filter.frequency.setValueAtTime(options.startFrequency, start);
  filter.frequency.exponentialRampToValueAtTime(options.endFrequency, start + options.duration);
  addEnvelope(context, gain, start, options.duration, options.peak, options.attack ?? 0.005);

  source.connect(filter);
  filter.connect(gain);
  connectOutput(context, gain);
  source.start(start);
  source.stop(start + options.duration + 0.01);
}

function playTone(context: AudioContext, options: ToneOptions): void {
  const start = context.currentTime + audioScheduleOffset + (options.delay ?? 0);
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const filter = options.filter ? context.createBiquadFilter() : null;

  oscillator.type = options.type;
  oscillator.frequency.setValueAtTime(options.startFrequency, start);
  oscillator.frequency.exponentialRampToValueAtTime(options.endFrequency, start + options.duration);
  addEnvelope(context, gain, start, options.duration, options.peak, 0.008);

  if (filter) {
    filter.type = options.filter ?? 'lowpass';
    filter.frequency.setValueAtTime(options.filterFrequency ?? 1400, start);
    oscillator.connect(filter);
    filter.connect(gain);
  } else {
    oscillator.connect(gain);
  }

  connectOutput(context, gain);
  oscillator.start(start);
  oscillator.stop(start + options.duration + 0.01);
}

function playLayeredGunshot(context: AudioContext, layers: GunshotLayers): void {
  layers.cracks.forEach((layer) => playNoise(context, layer));
  playNoise(context, layers.snap);
  playTone(context, layers.body);
  playNoise(context, layers.mechanism);
  playTone(context, layers.mechanismTone);
  layers.echoes.forEach((layer) => playNoise(context, layer));
}

const METAL_CASING_CLINKS: Partial<Record<WeaponId, { delay: number; pitch: number }>> = {
  pistol9mm: { delay: 1.02, pitch: 1.2 },
  acp45: { delay: 1.04, pitch: 0.92 },
  revolver: { delay: 1.08, pitch: 0.9 },
  smg: { delay: 1.02, pitch: 1.12 },
  silenced: { delay: 1.02, pitch: 1.08 },
  ar15: { delay: 1.08, pitch: 0.94 },
  assaultRifle: { delay: 1.08, pitch: 0.94 },
  ak47: { delay: 1.09, pitch: 0.82 },
  sniper: { delay: 1.15, pitch: 0.72 },
  sniper50: { delay: 1.17, pitch: 0.62 },
  shotgun: { delay: 1.05, pitch: 0.78 },
  minigun: { delay: 1.18, pitch: 0.56 },
};

function playCasingClink(context: AudioContext, weapon: WeaponId): void {
  const profile = METAL_CASING_CLINKS[weapon];
  if (!profile) return;
  playNoise(context, {
    duration: 0.075,
    peak: 0.055,
    filter: 'bandpass',
    startFrequency: 6800 * profile.pitch,
    endFrequency: 1900 * profile.pitch,
    q: 2.4,
    attack: 0.001,
    delay: profile.delay,
  });
  playTone(context, {
    duration: 0.19,
    peak: 0.06,
    type: 'sine',
    startFrequency: 3900 * profile.pitch,
    endFrequency: 1150 * profile.pitch,
    filter: 'bandpass',
    filterFrequency: 5200,
    delay: profile.delay + 0.002,
  });
  playTone(context, {
    duration: 0.12,
    peak: 0.035,
    type: 'triangle',
    startFrequency: 2350 * profile.pitch,
    endFrequency: 740 * profile.pitch,
    filter: 'lowpass',
    filterFrequency: 3400,
    delay: profile.delay + 0.01,
  });
}

const PROCEDURAL_WEAPON_PROFILES: Record<string, { crack: number; body: number; tail: number; pitch: number; silenced?: boolean; plasma?: boolean; burst?: number }> = {
  pistol9mm: { crack: 6200, body: 132, tail: 0.2, pitch: 1 },
  acp45: { crack: 5100, body: 84, tail: 0.28, pitch: 0.82 },
  revolver: { crack: 7900, body: 74, tail: 0.5, pitch: 0.91 },
  smg: { crack: 6600, body: 118, tail: 0.22, pitch: 1.08 },
  ar15: { crack: 9400, body: 102, tail: 0.36, pitch: 1.12 },
  ak47: { crack: 5900, body: 68, tail: 0.47, pitch: 0.86 },
  minigun: { crack: 7200, body: 94, tail: 0.3, pitch: 0.98 },
  sciFiPlasma: { crack: 3400, body: 620, tail: 0.32, pitch: 1.23, plasma: true },
  flintlock: { crack: 4200, body: 55, tail: 0.58, pitch: 0.72 },
  silenced: { crack: 1900, body: 116, tail: 0.13, pitch: 0.94, silenced: true },
};

function playProceduralWeaponShot(context: AudioContext, weapon: WeaponId, seed: number): void {
  const profile = PROCEDURAL_WEAPON_PROFILES[weapon] ?? PROCEDURAL_WEAPON_PROFILES.pistol9mm;
  const pitch = profile.pitch * (0.96 + ((Math.abs(seed) % 9) / 100));
  const crackPeak = profile.silenced ? 0.13 : profile.plasma ? 0.22 : 0.32;
  const bodyPeak = profile.silenced ? 0.19 : profile.plasma ? 0.2 : 0.29;
  const bursts = profile.burst ?? 1;
  for (let i = 0; i < bursts; i += 1) {
    const delay = i * (weapon === 'minigun' ? 0.055 : 0.034);
    playNoise(context, {
      duration: profile.silenced ? 0.045 : 0.12,
      peak: crackPeak / Math.sqrt(bursts),
      filter: profile.plasma ? 'bandpass' : 'lowpass',
      startFrequency: profile.crack * pitch,
      endFrequency: (profile.silenced ? 300 : 420) * pitch,
      q: profile.plasma ? 1.5 : 0.78,
      attack: 0.0008,
      delay,
    });
    playNoise(context, {
      duration: profile.silenced ? 0.008 : 0.016,
      peak: (profile.silenced ? 0.045 : 0.2) / Math.sqrt(bursts),
      filter: 'highpass',
      startFrequency: (profile.silenced ? 5800 : 15800) * pitch,
      endFrequency: 3600 * pitch,
      q: 0.6,
      attack: 0.0004,
      delay: delay + 0.001,
    });
  }
  playTone(context, {
    duration: profile.plasma ? 0.28 : profile.silenced ? 0.12 : 0.24,
    peak: bodyPeak,
    type: profile.plasma ? 'sawtooth' : weapon === 'ak47' || weapon === 'acp45' ? 'sine' : 'triangle',
    startFrequency: profile.body * pitch,
    endFrequency: profile.body * pitch * 0.3,
    filter: profile.plasma ? 'lowpass' : 'lowpass',
    filterFrequency: profile.plasma ? 2800 : 700,
  });
  playNoise(context, {
    duration: profile.silenced ? 0.018 : 0.032,
    peak: profile.silenced ? 0.035 : weapon === 'flintlock' ? 0.11 : 0.075,
    filter: weapon === 'flintlock' ? 'lowpass' : 'bandpass',
    startFrequency: weapon === 'flintlock' ? 1600 : 4300,
    endFrequency: weapon === 'flintlock' ? 220 : 1400,
    q: 2.2,
    attack: 0.001,
    delay: profile.tail * 0.28,
  });
  playTone(context, {
    duration: 0.045,
    peak: weapon === 'flintlock' ? 0.065 : 0.04,
    type: 'square',
    startFrequency: (weapon === 'revolver' ? 980 : weapon === 'flintlock' ? 370 : 660) * pitch,
    endFrequency: 210 * pitch,
    filter: 'highpass',
    filterFrequency: 520,
    delay: profile.tail * 0.3,
  });
  playNoise(context, {
    duration: profile.tail,
    peak: profile.plasma ? 0.06 : 0.09,
    filter: profile.plasma ? 'bandpass' : 'lowpass',
    startFrequency: (profile.plasma ? 1850 : 980) * pitch,
    endFrequency: (profile.plasma ? 170 : 90) * pitch,
    q: 0.66,
    attack: 0.012,
    delay: profile.tail * 0.42,
  });
}

/** Builds each weapon shot from a broadband crack, supersonic snap, body, mechanism, and outdoor reflections. */
export function playGunshot(weapon: WeaponId = 'pistol9mm', seed = 0, burstMode: WeaponBurstMode = 'single'): void {
  void withAudioContext((context) => {
    const shotCount = getBurstShotCount(burstMode);
    const interval = getBurstShotInterval(weapon);
    try {
      for (let shotIndex = 0; shotIndex < shotCount; shotIndex += 1) {
        audioScheduleOffset = shotIndex * interval;
        switch (weapon) {
      case 'pistol9mm':
        playLayeredGunshot(context, {
          cracks: [
            { duration: 0.105, peak: 0.31, filter: 'lowpass', startFrequency: 6200, endFrequency: 480, q: 0.82, attack: 0.001 },
            { duration: 0.038, peak: 0.16, filter: 'bandpass', startFrequency: 1850, endFrequency: 760, q: 1.1, delay: 0.006 },
          ],
          snap: { duration: 0.014, peak: 0.2, filter: 'highpass', startFrequency: 15000, endFrequency: 4200, q: 0.65, attack: 0.0005, delay: 0.001 },
          body: { duration: 0.15, peak: 0.24, type: 'triangle', startFrequency: 132, endFrequency: 42, delay: 0.004 },
          mechanism: { duration: 0.022, peak: 0.075, filter: 'bandpass', startFrequency: 3600, endFrequency: 1750, q: 2.6, attack: 0.001, delay: 0.092 },
          mechanismTone: { duration: 0.045, peak: 0.045, type: 'triangle', startFrequency: 720, endFrequency: 260, filter: 'highpass', filterFrequency: 420, delay: 0.098 },
          echoes: [
            { duration: 0.14, peak: 0.095, filter: 'bandpass', startFrequency: 930, endFrequency: 360, q: 0.7, delay: 0.12 },
            { duration: 0.2, peak: 0.047, filter: 'lowpass', startFrequency: 480, endFrequency: 170, q: 0.6, delay: 0.27 },
          ],
        });
        break;
      case 'assaultRifle':
        playLayeredGunshot(context, {
          cracks: [
            { duration: 0.14, peak: 0.34, filter: 'lowpass', startFrequency: 7800, endFrequency: 320, q: 0.62, attack: 0.0008 },
            { duration: 0.055, peak: 0.19, filter: 'bandpass', startFrequency: 2750, endFrequency: 680, q: 0.95, delay: 0.005 },
            { duration: 0.12, peak: 0.15, filter: 'lowpass', startFrequency: 880, endFrequency: 180, q: 0.72, delay: 0.018 },
          ],
          snap: { duration: 0.016, peak: 0.23, filter: 'highpass', startFrequency: 16500, endFrequency: 3900, q: 0.55, attack: 0.0004 },
          body: { duration: 0.22, peak: 0.29, type: 'sawtooth', startFrequency: 98, endFrequency: 31, filter: 'lowpass', filterFrequency: 540, delay: 0.003 },
          mechanism: { duration: 0.028, peak: 0.08, filter: 'bandpass', startFrequency: 4700, endFrequency: 2100, q: 2.2, attack: 0.001, delay: 0.058 },
          mechanismTone: { duration: 0.052, peak: 0.052, type: 'square', startFrequency: 890, endFrequency: 310, filter: 'lowpass', filterFrequency: 1500, delay: 0.064 },
          echoes: [
            { duration: 0.17, peak: 0.11, filter: 'bandpass', startFrequency: 1250, endFrequency: 360, q: 0.72, delay: 0.105 },
            { duration: 0.25, peak: 0.067, filter: 'lowpass', startFrequency: 660, endFrequency: 150, q: 0.58, delay: 0.24 },
            { duration: 0.34, peak: 0.032, filter: 'lowpass', startFrequency: 350, endFrequency: 95, q: 0.55, delay: 0.43 },
          ],
        });
        break;
      case 'shotgun':
        playLayeredGunshot(context, {
          cracks: [
            { duration: 0.25, peak: 0.39, filter: 'lowpass', startFrequency: 4600, endFrequency: 90, q: 0.7, attack: 0.001 },
            { duration: 0.12, peak: 0.22, filter: 'bandpass', startFrequency: 1950, endFrequency: 360, q: 0.78, delay: 0.004 },
            { duration: 0.075, peak: 0.13, filter: 'highpass', startFrequency: 5400, endFrequency: 1250, q: 0.7, delay: 0.008 },
          ],
          snap: { duration: 0.012, peak: 0.15, filter: 'highpass', startFrequency: 12800, endFrequency: 3100, q: 0.6, attack: 0.0005, delay: 0.001 },
          body: { duration: 0.31, peak: 0.36, type: 'sine', startFrequency: 72, endFrequency: 23, delay: 0.004 },
          mechanism: { duration: 0.04, peak: 0.09, filter: 'bandpass', startFrequency: 2400, endFrequency: 780, q: 2.4, attack: 0.001, delay: 0.22 },
          mechanismTone: { duration: 0.07, peak: 0.055, type: 'triangle', startFrequency: 460, endFrequency: 155, filter: 'lowpass', filterFrequency: 1100, delay: 0.235 },
          echoes: [
            { duration: 0.23, peak: 0.13, filter: 'lowpass', startFrequency: 1000, endFrequency: 170, q: 0.72, delay: 0.15 },
            { duration: 0.34, peak: 0.078, filter: 'lowpass', startFrequency: 680, endFrequency: 100, q: 0.62, delay: 0.36 },
            { duration: 0.48, peak: 0.038, filter: 'lowpass', startFrequency: 390, endFrequency: 70, q: 0.58, delay: 0.61 },
          ],
        });
        break;
      case 'sniper':
        playLayeredGunshot(context, {
          cracks: [
            { duration: 0.17, peak: 0.38, filter: 'highpass', startFrequency: 10500, endFrequency: 540, q: 0.58, attack: 0.0005 },
            { duration: 0.1, peak: 0.22, filter: 'bandpass', startFrequency: 3200, endFrequency: 480, q: 0.66, delay: 0.006 },
            { duration: 0.24, peak: 0.16, filter: 'lowpass', startFrequency: 1450, endFrequency: 90, q: 0.62, delay: 0.014 },
          ],
          snap: { duration: 0.021, peak: 0.27, filter: 'highpass', startFrequency: 18000, endFrequency: 4700, q: 0.5, attack: 0.0003 },
          body: { duration: 0.26, peak: 0.28, type: 'triangle', startFrequency: 61, endFrequency: 19, delay: 0.002 },
          mechanism: { duration: 0.052, peak: 0.073, filter: 'bandpass', startFrequency: 3300, endFrequency: 1120, q: 2.1, attack: 0.001, delay: 0.31 },
          mechanismTone: { duration: 0.08, peak: 0.046, type: 'triangle', startFrequency: 540, endFrequency: 180, filter: 'lowpass', filterFrequency: 1250, delay: 0.322 },
          echoes: [
            { duration: 0.2, peak: 0.12, filter: 'bandpass', startFrequency: 1500, endFrequency: 340, q: 0.62, delay: 0.16 },
            { duration: 0.31, peak: 0.082, filter: 'lowpass', startFrequency: 820, endFrequency: 130, q: 0.58, delay: 0.39 },
            { duration: 0.42, peak: 0.052, filter: 'lowpass', startFrequency: 520, endFrequency: 70, q: 0.54, delay: 0.66 },
          ],
        });
        break;
      case 'sciFiLaser':
        playLayeredGunshot(context, {
          cracks: [
            { duration: 0.085, peak: 0.19, filter: 'bandpass', startFrequency: 3600, endFrequency: 340, q: 1.6, attack: 0.002 },
            { duration: 0.04, peak: 0.11, filter: 'highpass', startFrequency: 6900, endFrequency: 1900, q: 1.1, delay: 0.008 },
          ],
          snap: { duration: 0.01, peak: 0.13, filter: 'highpass', startFrequency: 14200, endFrequency: 5200, q: 0.9, attack: 0.0006 },
          body: { duration: 0.25, peak: 0.22, type: 'sawtooth', startFrequency: 1680, endFrequency: 126, filter: 'lowpass', filterFrequency: 3100, delay: 0.002 },
          mechanism: { duration: 0.032, peak: 0.065, filter: 'bandpass', startFrequency: 5150, endFrequency: 2400, q: 3, attack: 0.001, delay: 0.16 },
          mechanismTone: { duration: 0.12, peak: 0.055, type: 'sine', startFrequency: 1040, endFrequency: 380, filter: 'lowpass', filterFrequency: 2100, delay: 0.17 },
          echoes: [
            { duration: 0.21, peak: 0.08, filter: 'bandpass', startFrequency: 1850, endFrequency: 380, q: 1.25, delay: 0.13 },
            { duration: 0.31, peak: 0.046, filter: 'lowpass', startFrequency: 920, endFrequency: 150, q: 0.7, delay: 0.32 },
          ],
        });
        break;
      case 'acp45':
      case 'revolver':
      case 'smg':
      case 'ar15':
      case 'ak47':
      case 'sniper50':
      case 'minigun':
      case 'sciFiPlasma':
      case 'flintlock':
          case 'silenced':
            playProceduralWeaponShot(context, weapon, seed + shotIndex * 17);
            break;
        }
        playCasingClink(context, weapon);
      }
    } finally {
      audioScheduleOffset = 0;
    }
  });
}

/** Short layered wet impact: low body thump, compressed splat, and a tearing fabric transient. */
export function playSquibImpact(): void {
  void withAudioContext((context) => {
    playNoise(context, {
      duration: 0.11,
      peak: 0.3,
      filter: 'lowpass',
      startFrequency: 820,
      endFrequency: 76,
      q: 0.82,
      attack: 0.001,
    });
    playNoise(context, {
      duration: 0.075,
      peak: 0.21,
      filter: 'bandpass',
      startFrequency: 1950,
      endFrequency: 270,
      q: 1.15,
      attack: 0.0015,
      delay: 0.003,
    });
    playNoise(context, {
      duration: 0.045,
      peak: 0.12,
      filter: 'highpass',
      startFrequency: 6800,
      endFrequency: 1250,
      q: 0.75,
      attack: 0.001,
      delay: 0.005,
    });
    playTone(context, {
      duration: 0.17,
      peak: 0.32,
      type: 'sine',
      startFrequency: 86,
      endFrequency: 31,
      delay: 0.002,
    });
    playNoise(context, {
      duration: 0.13,
      peak: 0.075,
      filter: 'bandpass',
      startFrequency: 1250,
      endFrequency: 310,
      q: 0.95,
      delay: 0.018,
    });
  });
}

/** Plays a layered explosion with a deep boom and a rumbling noise tail. */
export function playExplosion(seed = 0, family = 'fireball'): void {
  void withAudioContext((context) => {
    const plasma = family === 'plasmaBurst';
    const smoke = family === 'smokeBloom';
    const pitch = 0.9 + (Math.abs(seed) % 13) * 0.018;
    playNoise(context, {
      duration: smoke ? 1.35 : 1.05,
      peak: family === 'concussive' ? 0.38 : 0.3,
      filter: plasma ? 'bandpass' : 'lowpass',
      startFrequency: (plasma ? 3600 : 1800) * pitch,
      endFrequency: (plasma ? 160 : 130) * pitch,
      q: 0.9,
      attack: 0.018,
    });
    playTone(context, {
      duration: smoke ? 0.94 : 0.72,
      peak: family === 'concussive' ? 0.46 : 0.4,
      type: plasma ? 'sawtooth' : 'sine',
      startFrequency: (plasma ? 310 : 78) * pitch,
      endFrequency: (plasma ? 72 : 27) * pitch,
    });
    playNoise(context, {
      duration: family === 'sparkShower' ? 0.42 : 0.22,
      peak: family === 'sparkShower' ? 0.15 : 0.08,
      filter: plasma ? 'highpass' : 'bandpass',
      startFrequency: family === 'sparkShower' ? 9800 : 2800,
      endFrequency: 420,
      q: 0.72,
      attack: 0.001,
      delay: 0.025,
    });
  });
}

/** Seeded synthetic Foley accents for generated blood and atmosphere presets. */
export function playPresetAccent(kind: string, seed = 0, family = ''): void {
  void withAudioContext((context) => {
    const variation = Math.abs(seed) % 17;
    if (kind === 'blood') {
      const dripping = family === 'drippingBlood' || family === 'nosebleed';
      playNoise(context, {
        duration: dripping ? 0.055 : 0.12,
        peak: dripping ? 0.11 : 0.22,
        filter: dripping ? 'lowpass' : 'bandpass',
        startFrequency: dripping ? 1100 + variation * 22 : 2500 + variation * 80,
        endFrequency: dripping ? 170 : 260,
        q: 1.2,
        attack: 0.001,
      });
      playTone(context, {
        duration: dripping ? 0.08 : 0.15,
        peak: 0.09,
        type: 'sine',
        startFrequency: dripping ? 340 + variation * 3 : 92 + variation,
        endFrequency: 34,
        delay: 0.002,
      });
      return;
    }

    if (kind === 'shatteredGlass') {
      playNoise(context, { duration: 0.24, peak: 0.23, filter: 'highpass', startFrequency: 11800 - variation * 180, endFrequency: 1350, q: 0.7, attack: 0.0005 });
      playNoise(context, { duration: 0.72, peak: 0.1, filter: 'bandpass', startFrequency: 5800, endFrequency: 520, q: 1.2, delay: 0.025 });
      return;
    }
    if (kind === 'laserBeam' || kind === 'muzzleSmoke') {
      playTone(context, { duration: kind === 'laserBeam' ? 0.42 : 0.3, peak: 0.12, type: kind === 'laserBeam' ? 'sawtooth' : 'sine', startFrequency: kind === 'laserBeam' ? 1900 + variation * 60 : 520, endFrequency: 110, filter: 'lowpass', filterFrequency: kind === 'laserBeam' ? 2800 : 1100 });
      playNoise(context, { duration: 0.36, peak: 0.05, filter: 'bandpass', startFrequency: 2200, endFrequency: 430, q: 1.4, delay: 0.03 });
      return;
    }
    if (kind === 'cinematicRain') {
      playNoise(context, { duration: 0.75, peak: 0.045, filter: 'lowpass', startFrequency: 1600 + variation * 40, endFrequency: 180, q: 0.6, attack: 0.12 });
      return;
    }
    const force = kind === 'forcePush';
    const ember = kind === 'embers';
    const duration = force ? 0.72 : ember ? 0.24 : 0.48;
    playNoise(context, { duration, peak: force ? 0.19 : ember ? 0.075 : 0.13, filter: force ? 'lowpass' : 'bandpass', startFrequency: force ? 460 : ember ? 6400 : 4200, endFrequency: force ? 45 : 320, q: 0.72, attack: 0.005 });
    playTone(context, { duration: force ? 0.55 : 0.24, peak: force ? 0.22 : 0.08, type: force ? 'sine' : 'triangle', startFrequency: force ? 102 + variation * 2 : ember ? 520 : 210, endFrequency: force ? 28 : 74, delay: 0.008 });
  });
}

/** A short sustained, layered electrical hum for the glowing blade preset. */
export function playEnergyBladeHum(): void {
  void withAudioContext((context) => {
    playTone(context, {
      duration: 2.55,
      peak: 0.12,
      type: 'sawtooth',
      startFrequency: 92,
      endFrequency: 98,
      filter: 'lowpass',
      filterFrequency: 520,
    });
    playTone(context, {
      duration: 2.38,
      peak: 0.065,
      type: 'sine',
      startFrequency: 184,
      endFrequency: 196,
      filter: 'bandpass',
      filterFrequency: 780,
      delay: 0.035,
    });
    playNoise(context, {
      duration: 2.2,
      peak: 0.025,
      filter: 'bandpass',
      startFrequency: 1250,
      endFrequency: 2100,
      q: 2.8,
      attack: 0.08,
      delay: 0.06,
    });
  });
}

/** Bright electrical snap followed by a low, spacious thunder tail. */
export function playLightningCrack(): void {
  void withAudioContext((context) => {
    playNoise(context, {
      duration: 0.075,
      peak: 0.32,
      filter: 'highpass',
      startFrequency: 12500,
      endFrequency: 2200,
      q: 0.65,
      attack: 0.0004,
    });
    playNoise(context, {
      duration: 0.16,
      peak: 0.24,
      filter: 'bandpass',
      startFrequency: 4200,
      endFrequency: 420,
      q: 0.9,
      attack: 0.001,
      delay: 0.006,
    });
    playTone(context, {
      duration: 0.55,
      peak: 0.2,
      type: 'sine',
      startFrequency: 68,
      endFrequency: 29,
      delay: 0.018,
    });
    playNoise(context, {
      duration: 0.72,
      peak: 0.12,
      filter: 'lowpass',
      startFrequency: 980,
      endFrequency: 85,
      q: 0.7,
      attack: 0.025,
      delay: 0.08,
    });
    playNoise(context, {
      duration: 0.95,
      peak: 0.055,
      filter: 'lowpass',
      startFrequency: 520,
      endFrequency: 65,
      q: 0.6,
      attack: 0.04,
      delay: 0.52,
    });
  });
}

/** Cinematic pressure-wave transient with a deep descending bass drop. */
export function playShockwave(): void {
  void withAudioContext((context) => {
    playNoise(context, {
      duration: 0.28,
      peak: 0.19,
      filter: 'lowpass',
      startFrequency: 2400,
      endFrequency: 170,
      q: 0.75,
      attack: 0.002,
    });
    playTone(context, {
      duration: 0.88,
      peak: 0.37,
      type: 'sine',
      startFrequency: 74,
      endFrequency: 23,
      delay: 0.012,
    });
    playTone(context, {
      duration: 0.46,
      peak: 0.12,
      type: 'triangle',
      startFrequency: 148,
      endFrequency: 36,
      filter: 'lowpass',
      filterFrequency: 340,
      delay: 0.028,
    });
    playNoise(context, {
      duration: 0.52,
      peak: 0.07,
      filter: 'bandpass',
      startFrequency: 720,
      endFrequency: 95,
      q: 0.62,
      attack: 0.008,
      delay: 0.045,
    });
  });
}

/** Plays a rising, airy sci-fi sweep that resolves into a bright ping. */
export function playTeleport(): void {
  void withAudioContext((context) => {
    playNoise(context, {
      duration: 0.72,
      peak: 0.14,
      filter: 'bandpass',
      startFrequency: 320,
      endFrequency: 2800,
      q: 1.3,
      attack: 0.04,
    });
    playTone(context, {
      duration: 0.62,
      peak: 0.13,
      type: 'sine',
      startFrequency: 240,
      endFrequency: 980,
      filter: 'lowpass',
      filterFrequency: 3400,
    });
    playTone(context, {
      duration: 0.32,
      peak: 0.1,
      type: 'sine',
      startFrequency: 880,
      endFrequency: 1320,
      delay: 0.48,
    });
  });
}

/** Plays a soft, shimmering psychic energy pulse. */
export function playTelekinesis(): void {
  void withAudioContext((context) => {
    playNoise(context, {
      duration: 0.68,
      peak: 0.055,
      filter: 'bandpass',
      startFrequency: 900,
      endFrequency: 2200,
      q: 2.2,
      attack: 0.08,
    });
    playTone(context, {
      duration: 0.72,
      peak: 0.075,
      type: 'sine',
      startFrequency: 430,
      endFrequency: 610,
      filter: 'lowpass',
      filterFrequency: 1800,
    });
    playTone(context, {
      duration: 0.58,
      peak: 0.035,
      type: 'sine',
      startFrequency: 645,
      endFrequency: 915,
      delay: 0.04,
    });
  });
}

/** Category-aware realistic layered gunshot: sub-bass punch, dry crack, reverb tail, and metallic casing bounce. */
export function playMuzzleCategorySound(
  category: string,
  weapon: WeaponId = 'pistol9mm',
  seed = 0,
  burstMode: WeaponBurstMode = 'single',
): void {
  playGunshot(weapon, seed, burstMode);
  void withAudioContext((context) => {
    const shotCount = getBurstShotCount(burstMode);
    const interval = getBurstShotInterval(weapon);
    const cat = category.toLowerCase();
    const isHeavy = cat.includes('pesada') || cat.includes('francotirador') || cat.includes('escopeta');
    const isPlasma = cat.includes('plasma');
    const isPistol = cat.includes('pistola') || cat.includes('subfusil');
    try {
      for (let i = 0; i < shotCount; i += 1) {
        audioScheduleOffset = i * interval;
        const detune = 0.92 + ((Math.abs(seed + i * 29) % 17) / 100);
        // Sub-bass chest punch
        playTone(context, {
          duration: isHeavy ? 0.34 : isPlasma ? 0.28 : 0.19,
          peak: isHeavy ? 0.34 : isPlasma ? 0.24 : 0.22,
          type: isPlasma ? 'sawtooth' : 'sine',
          startFrequency: (isHeavy ? 62 : isPlasma ? 240 : 88) * detune,
          endFrequency: isPlasma ? 48 : 22,
          filter: 'lowpass',
          filterFrequency: isPlasma ? 980 : 210,
        });
        // Outdoor reverb tail
        playNoise(context, {
          duration: isHeavy ? 0.72 : isPistol ? 0.38 : 0.54,
          peak: isHeavy ? 0.11 : 0.065,
          filter: 'lowpass',
          startFrequency: (isPlasma ? 1400 : 760) * detune,
          endFrequency: 95,
          q: 0.65,
          attack: 0.02,
          delay: 0.08,
        });
        // Double metallic casing bounce for conventional firearms
        if (!isPlasma && weapon !== 'flintlock') {
          const baseDelay = isHeavy ? 0.44 : 0.36;
          playTone(context, {
            duration: 0.06,
            peak: 0.042,
            type: 'triangle',
            startFrequency: (isHeavy ? 2800 : 4100) * detune,
            endFrequency: (isHeavy ? 1400 : 2100) * detune,
            filter: 'bandpass',
            filterFrequency: 3600,
            delay: baseDelay + (Math.abs(seed + i * 7) % 5) * 0.014,
          });
          playTone(context, {
            duration: 0.04,
            peak: 0.025,
            type: 'sine',
            startFrequency: (isHeavy ? 3100 : 4450) * detune,
            endFrequency: 1850,
            filter: 'highpass',
            filterFrequency: 2400,
            delay: baseDelay + 0.095,
          });
        }
      }
    } finally {
      audioScheduleOffset = 0;
    }
  });
}

/** Realistic cardiac lub-dub pulse paired with pressurized wet arterial spray. */
export function playHeartbeatPump(): void {
  void withAudioContext((context) => {
    // Systolic lub
    playTone(context, { duration: 0.16, peak: 0.28, type: 'sine', startFrequency: 68, endFrequency: 34 });
    // Wet arterial spray
    playNoise(context, { duration: 0.22, peak: 0.19, filter: 'bandpass', startFrequency: 2400, endFrequency: 380, q: 1.2, attack: 0.004, delay: 0.015 });
    // Diastolic dub
    playTone(context, { duration: 0.13, peak: 0.2, type: 'sine', startFrequency: 56, endFrequency: 30, delay: 0.22 });
    playNoise(context, { duration: 0.16, peak: 0.11, filter: 'bandpass', startFrequency: 1800, endFrequency: 260, q: 1.4, attack: 0.005, delay: 0.23 });
  });
}

/** Sci-fi refractive shimmer for optical invisibility cloak activation. */
export function playCloakShimmer(): void {
  void withAudioContext((context) => {
    playNoise(context, { duration: 0.65, peak: 0.09, filter: 'bandpass', startFrequency: 600, endFrequency: 4200, q: 2.6, attack: 0.06 });
    playTone(context, { duration: 0.55, peak: 0.08, type: 'sine', startFrequency: 310, endFrequency: 890, filter: 'lowpass', filterFrequency: 2200 });
    playTone(context, { duration: 0.42, peak: 0.05, type: 'triangle', startFrequency: 620, endFrequency: 1780, delay: 0.06 });
  });
}

/** Warm turbulent whoosh for arm fire wrap ignition. */
export function playFireWrapWhoosh(): void {
  void withAudioContext((context) => {
    playNoise(context, { duration: 0.58, peak: 0.24, filter: 'lowpass', startFrequency: 1400, endFrequency: 190, q: 0.8, attack: 0.04 });
    playNoise(context, { duration: 0.72, peak: 0.1, filter: 'bandpass', startFrequency: 3200, endFrequency: 640, q: 1.4, attack: 0.05, delay: 0.04 });
    playTone(context, { duration: 0.45, peak: 0.12, type: 'sine', startFrequency: 96, endFrequency: 42 });
  });
}

/** Mode-specific hum/crackle for face-tracked eye VFX. */
export function playEyeVfxHum(mode = 'glowTrail'): void {
  void withAudioContext((context) => {
    if (mode === 'laser') {
      playTone(context, { duration: 0.48, peak: 0.16, type: 'sawtooth', startFrequency: 1420, endFrequency: 420, filter: 'lowpass', filterFrequency: 2800 });
      playNoise(context, { duration: 0.24, peak: 0.08, filter: 'highpass', startFrequency: 4200, endFrequency: 1200 });
      return;
    }
    if (mode === 'fire') {
      playNoise(context, { duration: 0.44, peak: 0.16, filter: 'bandpass', startFrequency: 1800, endFrequency: 380, q: 1.0, attack: 0.03 });
      return;
    }
    if (mode === 'zombieVeins') {
      playTone(context, { duration: 0.52, peak: 0.12, type: 'triangle', startFrequency: 112, endFrequency: 52, filter: 'lowpass', filterFrequency: 360 });
      return;
    }
    playTone(context, { duration: 0.42, peak: 0.11, type: 'sine', startFrequency: 480, endFrequency: 920, filter: 'bandpass', filterFrequency: 1200 });
  });
}

export type ActionPack50SoundType =
  | 'bloodSplash'
  | 'arterialJet'
  | 'impactConcrete'
  | 'impactMetal'
  | 'impactGlass'
  | 'impactWood'
  | 'gunshot'
  | 'shellCasing';

/** Realistic layered sound playback for the 50 Action Pack presets (blood, impacts, muzzle flashes, shell casings). */
export function playActionPack50Sound(params: {
  soundType: ActionPack50SoundType;
  weapon?: WeaponId;
  burstMode?: WeaponBurstMode;
  seed?: number;
  tag?: string;
}): void {
  const { soundType, weapon = 'pistol9mm', burstMode = 'single', seed = 0, tag = '' } = params;
  if (soundType === 'gunshot') {
    playMuzzleCategorySound(tag, weapon, seed, burstMode);
    return;
  }
  if (soundType === 'arterialJet') {
    playHeartbeatPump();
    return;
  }
  if (soundType === 'bloodSplash') {
    void withAudioContext((context) => {
      const detune = 0.9 + ((Math.abs(seed) % 21) / 100);
      playTone(context, { duration: 0.14, peak: 0.24, type: 'sine', startFrequency: 98 * detune, endFrequency: 32 });
      playNoise(context, { duration: 0.22, peak: 0.24, filter: 'bandpass', startFrequency: 2100 * detune, endFrequency: 320, q: 1.1, attack: 0.004 });
      playNoise(context, { duration: 0.18, peak: 0.14, filter: 'lowpass', startFrequency: 900 * detune, endFrequency: 180, delay: 0.04 });
    });
    return;
  }
  if (soundType === 'impactConcrete') {
    void withAudioContext((context) => {
      const detune = 0.9 + ((Math.abs(seed) % 19) / 100);
      playTone(context, { duration: 0.12, peak: 0.24, type: 'triangle', startFrequency: 130 * detune, endFrequency: 38 });
      playNoise(context, { duration: 0.19, peak: 0.28, filter: 'bandpass', startFrequency: 1450 * detune, endFrequency: 260, q: 0.85, attack: 0.002 });
      playNoise(context, { duration: 0.34, peak: 0.1, filter: 'highpass', startFrequency: 2600, endFrequency: 950, delay: 0.05 });
    });
    return;
  }
  if (soundType === 'impactMetal') {
    void withAudioContext((context) => {
      const detune = 0.92 + ((Math.abs(seed) % 17) / 100);
      playNoise(context, { duration: 0.11, peak: 0.24, filter: 'highpass', startFrequency: 3400 * detune, endFrequency: 1400, attack: 0.001 });
      playTone(context, { duration: 0.42, peak: 0.13, type: 'sine', startFrequency: 2950 * detune, endFrequency: 1850 * detune });
      playTone(context, { duration: 0.26, peak: 0.09, type: 'triangle', startFrequency: 4680 * detune, endFrequency: 3920 * detune, delay: 0.008 });
      playTone(context, { duration: 0.12, peak: 0.18, type: 'sine', startFrequency: 165, endFrequency: 48 });
    });
    return;
  }
  if (soundType === 'impactGlass') {
    void withAudioContext((context) => {
      const detune = 0.9 + ((Math.abs(seed) % 23) / 100);
      playNoise(context, { duration: 0.24, peak: 0.26, filter: 'highpass', startFrequency: 4200 * detune, endFrequency: 2100, attack: 0.001 });
      for (let i = 0; i < 6; i += 1) {
        const delay = 0.03 + i * 0.048 + ((Math.abs(seed + i * 13) % 7) * 0.006);
        const freq = (2600 + ((Math.abs(seed + i * 41) % 3400))) * detune;
        playTone(context, { duration: 0.065, peak: 0.045, type: 'sine', startFrequency: freq, endFrequency: freq * 0.72, delay });
      }
    });
    return;
  }
  if (soundType === 'impactWood') {
    void withAudioContext((context) => {
      const detune = 0.9 + ((Math.abs(seed) % 19) / 100);
      playTone(context, { duration: 0.13, peak: 0.25, type: 'triangle', startFrequency: 220 * detune, endFrequency: 64 });
      playNoise(context, { duration: 0.16, peak: 0.22, filter: 'bandpass', startFrequency: 1200 * detune, endFrequency: 340, q: 1.4, attack: 0.002 });
      playNoise(context, { duration: 0.12, peak: 0.09, filter: 'highpass', startFrequency: 2200, endFrequency: 1100, delay: 0.04 });
    });
    return;
  }
  // shellCasing: crisp metallic bolt snap + realistic bouncing brass clinks on hard ground
  void withAudioContext((context) => {
    const count = getBurstShotCount(burstMode);
    const interval = getBurstShotInterval(weapon);
    const isHeavy = weapon === 'sniper50' || weapon === 'shotgun' || weapon === 'ak47';
    const baseFreq = isHeavy ? 2750 : 4150;
    try {
      for (let s = 0; s < count; s += 1) {
        audioScheduleOffset = s * interval;
        const detune = 0.91 + ((Math.abs(seed + s * 31) % 19) / 100);
        // Quick ejector snap
        playNoise(context, { duration: 0.04, peak: 0.12, filter: 'highpass', startFrequency: 3200, endFrequency: 1800, attack: 0.001 });
        // 3 decaying metallic brass bounces
        const bounces = [
          { delay: 0.22, peak: 0.11, dur: 0.085, mult: 1.0 },
          { delay: 0.34, peak: 0.075, dur: 0.06, mult: 1.08 },
          { delay: 0.43, peak: 0.042, dur: 0.045, mult: 1.15 },
        ];
        for (const bounce of bounces) {
          const d = bounce.delay + ((Math.abs(seed + s * 11) % 5) * 0.012);
          playTone(context, {
            duration: bounce.dur,
            peak: bounce.peak,
            type: 'triangle',
            startFrequency: baseFreq * bounce.mult * detune,
            endFrequency: baseFreq * 0.78 * detune,
            filter: 'bandpass',
            filterFrequency: baseFreq * detune,
            delay: d,
          });
          playTone(context, {
            duration: bounce.dur * 0.7,
            peak: bounce.peak * 0.55,
            type: 'sine',
            startFrequency: baseFreq * 1.48 * detune,
            endFrequency: baseFreq * 1.28 * detune,
            delay: d,
          });
        }
      }
    } finally {
      audioScheduleOffset = 0;
    }
  });
}
