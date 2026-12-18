type FilterKind = BiquadFilterType;

export type WeaponId = 'pistol9mm' | 'assaultRifle' | 'shotgun' | 'sniper' | 'sciFiLaser';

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
  const analyser = getMasterAnalyser(context);
  node.connect(analyser);
  if (recordingDestination?.context === context) {
    node.connect(recordingDestination);
  }
}

function getMasterAnalyser(context: AudioContext): AnalyserNode {
  if (!masterAnalyser || masterAnalyser.context !== context) {
    masterAnalyser = context.createAnalyser();
    masterAnalyser.fftSize = 256;
    masterAnalyser.smoothingTimeConstant = 0.72;
    masterAnalyser.connect(context.destination);
  }
  return masterAnalyser;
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
    for (const route of mediaElementAudioRoutes.values()) {
      if (route.active && route.context === context) route.gain.connect(recordingDestination);
    }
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
  for (const route of mediaElementAudioRoutes.values()) {
    if (!route.active || route.context !== destination.context) continue;
    try {
      route.gain.disconnect(destination);
    } catch {
      // The destination may already have been disconnected.
    }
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
      route.gain.connect(getMasterAnalyser(context));
      if (recordingDestination?.context === context) route.gain.connect(recordingDestination);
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
  const start = context.currentTime + (options.delay ?? 0);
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
  const start = context.currentTime + (options.delay ?? 0);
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

/** Builds each weapon shot from a broadband crack, supersonic snap, body, mechanism, and outdoor reflections. */
export function playGunshot(weapon: WeaponId = 'pistol9mm'): void {
  void withAudioContext((context) => {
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
export function playExplosion(): void {
  void withAudioContext((context) => {
    playNoise(context, {
      duration: 1.05,
      peak: 0.3,
      filter: 'lowpass',
      startFrequency: 1800,
      endFrequency: 130,
      q: 0.9,
      attack: 0.018,
    });
    playTone(context, {
      duration: 0.72,
      peak: 0.4,
      type: 'sine',
      startFrequency: 78,
      endFrequency: 27,
    });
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
