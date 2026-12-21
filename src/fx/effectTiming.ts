export const DEFAULT_TIMED_EFFECT_DURATION = 4.5;

export interface TimedEffectSettings {
  enabled: boolean;
  startTime: number;
  duration: number;
}

/** Returns whether a timeline-scoped effect should render at the given video time. */
export function isTimedEffectActiveAtTime(
  settings: Pick<TimedEffectSettings, 'enabled' | 'startTime' | 'duration'>,
  time: number,
): boolean {
  return settings.enabled
    && Number.isFinite(time)
    && Number.isFinite(settings.startTime)
    && Number.isFinite(settings.duration)
    && settings.duration > 0
    && time >= settings.startTime
    && time <= settings.startTime + settings.duration;
}
