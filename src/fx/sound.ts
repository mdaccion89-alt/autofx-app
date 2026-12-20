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

export type StudioAudioPresetId = 'cinema' | 'dialogue' | 'clean' | 'custom';
export type StudioAudioEngineId = 'denoise' | 'voiceEq' | 'deEsserCompressor' | 'masteringLimiter';

export interface StudioAudioSettings {
  preset: StudioAudioPresetId;
  denoise: boolean;
  voiceEq: boolean;
  deEsserCompressor: boolean;
  masteringLimiter: boolean;
}

export const DEFAULT_STUDIO_AUDIO_SETTINGS: StudioAudioSettings = {
  preset: 'cinema',
  denoise: true,
  voiceEq: true,
  deEsserCompressor: true,
  masteringLimiter: true,
};

export const STUDIO_AUDIO_PRESETS: Record<Exclude<StudioAudioPresetId, 'custom'>, Omit<StudioAudioSettings, 'preset'>> = {
  cinema: { denoise: true, voiceEq: true, deEsserCompressor: true, masteringLimiter: true },
  dialogue: { denoise: true, voiceEq: true, deEsserCompressor: true, masteringLimiter: true },
  clean: { denoise: true, voiceEq: false, deEsserCompressor: true, masteringLimiter: true },
};

interface StudioAudioGraph {
  context: AudioContext;
  input: GainNode;
  rumble: BiquadFilterNode;
  gateFallback: DynamicsCompressorNode;
  gateFallbackGain: GainNode;
  gateWorkletGain: GainNode;
  gatePost: GainNode;
  chest: BiquadFilterNode;
  mud: BiquadFilterNode;
  presence: BiquadFilterNode;
  sheen: BiquadFilterNode;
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
  analyser: AnalyserNode;
  noiseGateWorklet: AudioWorkletNode | null;
}

let studioAudioGraph: StudioAudioGraph | null = null;
let studioAudioSettings: StudioAudioSettings = { ...DEFAULT_STUDIO_AUDIO_SETTINGS };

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

function createWarmthCurve(enabled: boolean): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(4096);
  const drive = enabled ? 1.45 : 1;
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
  const denoise = studioAudioSettings.denoise;
  const voiceEq = studioAudioSettings.voiceEq;
  const voiceProcessing = studioAudioSettings.deEsserCompressor;
  const mastering = studioAudioSettings.masteringLimiter;
  const preset = studioAudioSettings.preset;
  const dialogue = preset === 'dialogue';
  const clean = preset === 'clean';

  setAudioParam(graph.rumble.frequency, denoise ? 85 : 20, context);
  setAudioParam(graph.gateFallback.threshold, denoise ? (clean ? -58 : -52) : 0, context);
  setAudioParam(graph.gateFallback.ratio, denoise ? 3 : 1, context);
  setAudioParam(graph.gateFallback.knee, 0, context);
  setAudioParam(graph.gateFallback.attack, 0.006, context);
  setAudioParam(graph.gateFallback.release, 0.12, context);
  if (graph.noiseGateWorklet) {
    const threshold = graph.noiseGateWorklet.parameters.get('thresholdDb');
    const enabled = graph.noiseGateWorklet.parameters.get('enabled');
    if (threshold) setAudioParam(threshold, clean ? -58 : dialogue ? -50 : -54, context);
    if (enabled) setAudioParam(enabled, denoise ? 1 : 0, context);
    setAudioParam(graph.gateFallbackGain.gain, 0, context);
    setAudioParam(graph.gateWorkletGain.gain, 1, context);
  } else {
    setAudioParam(graph.gateFallbackGain.gain, 1, context);
    setAudioParam(graph.gateWorkletGain.gain, 0, context);
  }

  setAudioParam(graph.chest.frequency, 140, context);
  setAudioParam(graph.chest.gain, voiceEq ? (dialogue ? 2.5 : clean ? 0 : 2) : 0, context);
  setAudioParam(graph.mud.frequency, 320, context);
  setAudioParam(graph.mud.gain, voiceEq ? (dialogue ? -3.5 : clean ? 0 : -3) : 0, context);
  setAudioParam(graph.presence.frequency, 4000, context);
  setAudioParam(graph.presence.gain, voiceEq ? (dialogue ? 5.2 : clean ? 0 : 4) : 0, context);
  setAudioParam(graph.sheen.frequency, 10000, context);
  setAudioParam(graph.sheen.gain, voiceEq ? (dialogue ? 3 : clean ? 0 : 2.5) : 0, context);

  setAudioParam(graph.deEssBypass.gain, voiceProcessing ? 0 : 1, context);
  setAudioParam(graph.deEssLowGain.gain, voiceProcessing ? 1 : 0, context);
  setAudioParam(graph.deEssHighGain.gain, voiceProcessing ? 1 : 0, context);
  setAudioParam(graph.deEssLowpass.frequency, 6500, context);
  setAudioParam(graph.deEssHighpass.frequency, 6500, context);
  setAudioParam(graph.deEssCompressor.threshold, voiceProcessing ? (dialogue ? -31 : -29) : 0, context);
  setAudioParam(graph.deEssCompressor.ratio, voiceProcessing ? 5.5 : 1, context);
  setAudioParam(graph.deEssCompressor.knee, voiceProcessing ? 3 : 0, context);
  setAudioParam(graph.deEssCompressor.attack, 0.002, context);
  setAudioParam(graph.deEssCompressor.release, 0.085, context);
  setAudioParam(graph.vocalCompressor.threshold, voiceProcessing ? (dialogue ? -25 : -23) : 0, context);
  setAudioParam(graph.vocalCompressor.ratio, voiceProcessing ? 4 : 1, context);
  setAudioParam(graph.vocalCompressor.knee, voiceProcessing ? 8 : 0, context);
  setAudioParam(graph.vocalCompressor.attack, 0.005, context);
  setAudioParam(graph.vocalCompressor.release, 0.15, context);
  setAudioParam(graph.vocalMakeup.gain, voiceProcessing ? (dialogue ? 1.38 : clean ? 1.12 : 1.3) : 1, context);

  setAudioParam(graph.limiter.threshold, mastering ? -1 : 0, context);
  setAudioParam(graph.limiter.ratio, mastering ? 20 : 1, context);
  setAudioParam(graph.limiter.knee, 0, context);
  setAudioParam(graph.limiter.attack, 0.001, context);
  setAudioParam(graph.limiter.release, 0.07, context);
  graph.warmth.curve = createWarmthCurve(mastering);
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
  const gateFallback = context.createDynamicsCompressor();
  const gateFallbackGain = context.createGain();
  const gateWorkletGain = context.createGain();
  const gatePost = context.createGain();
  const chest = context.createBiquadFilter();
  const mud = context.createBiquadFilter();
  const presence = context.createBiquadFilter();
  const sheen = context.createBiquadFilter();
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
  const analyser = context.createAnalyser();

  rumble.type = 'highpass';
  rumble.Q.value = 0.707;
  chest.type = 'peaking';
  chest.Q.value = 0.85;
  mud.type = 'peaking';
  mud.Q.value = 1.1;
  presence.type = 'peaking';
  presence.Q.value = 0.9;
  sheen.type = 'highshelf';
  deEssLowpass.type = 'lowpass';
  deEssLowpass.Q.value = 0.707;
  deEssHighpass.type = 'highpass';
  deEssHighpass.Q.value = 0.707;
  warmth.oversample = '4x';
  analyser.fftSize = 256;
  analyser.smoothingTimeConstant = 0.72;

  input.connect(rumble);
  rumble.connect(gateFallback);
  gateFallback.connect(gateFallbackGain);
  gateFallbackGain.connect(gatePost);
  gateWorkletGain.connect(gatePost);
  gatePost.connect(chest);
  chest.connect(mud);
  mud.connect(presence);
  presence.connect(sheen);
  sheen.connect(deEssBypass);
  deEssBypass.connect(deEssMix);
  sheen.connect(deEssLowpass);
  deEssLowpass.connect(deEssLowGain);
  deEssLowGain.connect(deEssMix);
  sheen.connect(deEssHighpass);
  deEssHighpass.connect(deEssCompressor);
  deEssCompressor.connect(deEssHighGain);
  deEssHighGain.connect(deEssMix);
  deEssMix.connect(vocalCompressor);
  vocalCompressor.connect(vocalMakeup);
  vocalMakeup.connect(warmth);
  warmth.connect(limiter);
  limiter.connect(analyser);
  analyser.connect(context.destination);

  const graph: StudioAudioGraph = {
    context,
    input,
    rumble,
    gateFallback,
    gateFallbackGain,
    gateWorkletGain,
    gatePost,
    chest,
    mud,
    presence,
    sheen,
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

