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

let audioContext: AudioContext | null = null;
let recordingDestination: MediaStreamAudioDestinationNode | null = null;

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
  node.connect(context.destination);
  if (recordingDestination?.context === context) {
    node.connect(recordingDestination);
  }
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
      route.gain.connect(context.destination);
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
  const value = Math.max(0, Math.min(1, volume));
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

/** Plays a synthesized shot with a distinct transient and body for each weapon. */
export function playGunshot(weapon: WeaponId = 'pistol9mm'): void {
  void withAudioContext((context) => {
    switch (weapon) {
      case 'pistol9mm':
        playNoise(context, {
          duration: 0.16,
          peak: 0.34,
          filter: 'lowpass',
          startFrequency: 5600,
          endFrequency: 620,
          q: 0.85,
          attack: 0.0015,
        });
        playNoise(context, {
          duration: 0.055,
          peak: 0.13,
          filter: 'highpass',
          startFrequency: 1800,
          endFrequency: 750,
          delay: 0.012,
        });
        playTone(context, {
          duration: 0.14,
          peak: 0.25,
          type: 'triangle',
          startFrequency: 126,
          endFrequency: 48,
        });
        break;
      case 'assaultRifle':
        playNoise(context, {
          duration: 0.23,
          peak: 0.4,
          filter: 'lowpass',
          startFrequency: 7200,
          endFrequency: 380,
          q: 0.65,
          attack: 0.001,
        });
        playNoise(context, {
          duration: 0.11,
          peak: 0.2,
          filter: 'bandpass',
          startFrequency: 850,
          endFrequency: 220,
          q: 0.9,
          delay: 0.025,
        });
        playTone(context, {
          duration: 0.2,
          peak: 0.34,
          type: 'sawtooth',
          startFrequency: 92,
          endFrequency: 34,
          filter: 'lowpass',
          filterFrequency: 520,
        });
        break;
      case 'shotgun':
        playNoise(context, {
          duration: 0.32,
          peak: 0.52,
          filter: 'lowpass',
          startFrequency: 3900,
          endFrequency: 95,
          q: 0.75,
          attack: 0.001,
        });
        playNoise(context, {
          duration: 0.16,
          peak: 0.25,
          filter: 'highpass',
          startFrequency: 2200,
          endFrequency: 420,
          delay: 0.008,
        });
        playTone(context, {
          duration: 0.28,
          peak: 0.38,
          type: 'sine',
          startFrequency: 68,
          endFrequency: 25,
        });
        break;
      case 'sniper':
        playNoise(context, {
          duration: 0.34,
          peak: 0.48,
          filter: 'highpass',
          startFrequency: 9800,
          endFrequency: 680,
          q: 0.55,
          attack: 0.0008,
        });
        playNoise(context, {
          duration: 0.3,
          peak: 0.22,
          filter: 'lowpass',
          startFrequency: 1200,
          endFrequency: 120,
          q: 0.7,
          delay: 0.025,
        });
        playTone(context, {
          duration: 0.24,
          peak: 0.3,
          type: 'triangle',
          startFrequency: 58,
          endFrequency: 22,
          delay: 0.012,
        });
        break;
      case 'sciFiLaser':
        playNoise(context, {
          duration: 0.2,
          peak: 0.16,
          filter: 'bandpass',
          startFrequency: 2600,
          endFrequency: 350,
          q: 1.8,
          attack: 0.004,
        });
        playTone(context, {
          duration: 0.27,
          peak: 0.2,
          type: 'sawtooth',
          startFrequency: 1480,
          endFrequency: 145,
          filter: 'lowpass',
          filterFrequency: 2800,
        });
        playTone(context, {
          duration: 0.16,
          peak: 0.12,
          type: 'sine',
          startFrequency: 520,
          endFrequency: 92,
          delay: 0.025,
        });
        break;
    }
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
