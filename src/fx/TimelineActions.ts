/**
 * TimelineActions
 * ---------------
 * Isolated, crash-safe clipboard & editing action module for the autofx-app multitrack timeline.
 *
 * Supports uniform Split (Dividir / Ctrl+B), Cut (Cortar / Ctrl+X), Copy (Copiar / Ctrl+C),
 * Paste (Pegar / Ctrl+V), and Duplicate (Duplicar / Ctrl+D) across:
 *   - Video segments
 *   - VFX marks
 *   - Titles / Text marks
 *   - Studio / AI effects (fire-body, fire-pin, blood-wound, auto-weapon, body-track)
 *   - Audio / Music clips
 *
 * All operations deep-clone data with `structuredClone` (with JSON fallback) and wrap
 * execution in `try/catch` so unexpected errors never freeze or crash the app.
 */

import type { TimelineAudioClip, VideoSegment } from '../components/Timeline';
import type { VfxMark } from './vfx';

export type TimelineItemKind = 'video' | 'vfx' | 'title' | 'audio' | 'studio';

export type TimelineActionId = 'split' | 'cut' | 'copy' | 'paste' | 'duplicate' | 'delete';

export type TimelineClipboardEntry =
  | { kind: 'video'; data: VideoSegment; duration: number }
  | { kind: 'audio'; data: TimelineAudioClip; duration: number }
  | { kind: 'vfx' | 'title'; data: VfxMark; duration: number }
  | {
      kind: 'studio';
      studioKind: 'fire-body' | 'fire-pin' | 'blood-wound' | 'auto-weapon' | 'body-track';
      sourceId: string;
      data: Record<string, unknown>;
      duration: number;
    };

export function safeDeepClone<T>(value: T): T {
  try {
    if (typeof structuredClone === 'function') {
      return structuredClone(value);
    }
  } catch {
    // Fall through to JSON clone for non-cloneable fields
  }
  try {
    return JSON.parse(JSON.stringify(value)) as T;
  } catch {
    return value;
  }
}

export class TimelineClipboard {
  private entry: TimelineClipboardEntry | null = null;

  public set(entry: TimelineClipboardEntry | null): void {
    try {
      this.entry = entry ? safeDeepClone(entry) : null;
    } catch {
      this.entry = null;
    }
  }

  public get(): TimelineClipboardEntry | null {
    try {
      return this.entry ? safeDeepClone(this.entry) : null;
    } catch {
      return null;
    }
  }

  public hasContent(): boolean {
    return this.entry !== null;
  }

  public getKind(): TimelineItemKind | null {
    return this.entry?.kind ?? null;
  }

  public clear(): void {
    this.entry = null;
  }
}

export interface TimelineActionHandlers {
  onSplit: () => void;
  onCut: () => void;
  onCopy: () => void;
  onPaste: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export interface SplitSegmentResult {
  segments: VideoSegment[];
  newSelectedId: number | null;
  changed: boolean;
}

export function splitVideoSegmentAtTime(
  segments: VideoSegment[],
  targetId: number | null,
  time: number,
  nextId: number,
  minLength = 0.04,
): SplitSegmentResult {
  try {
    const idx = targetId !== null
      ? segments.findIndex((seg) => seg.id === targetId && time > seg.start + minLength && time < seg.end - minLength)
      : segments.findIndex((seg) => time > seg.start + minLength && time < seg.end - minLength);
    if (idx < 0) return { segments, newSelectedId: targetId, changed: false };
    const seg = segments[idx]!;
    const left: VideoSegment = { ...seg, end: time };
    const right: VideoSegment = { ...seg, id: nextId, start: time };
    const nextSegments = [
      ...segments.slice(0, idx),
      left,
      right,
      ...segments.slice(idx + 1),
    ];
    return { segments: nextSegments, newSelectedId: right.id, changed: true };
  } catch {
    return { segments, newSelectedId: targetId, changed: false };
  }
}

/**
 * Finds the first non-overlapping start time >= `preferredStart` inside [0, maxDuration]
 * for placing a pasted or duplicated clip without overwriting existing clips on the lane.
 */
export function findNonOverlappingStart(
  existingRanges: Array<{ start: number; end: number }>,
  preferredStart: number,
  clipDuration: number,
  maxDuration: number,
): number {
  const safeDur = Math.max(0.2, clipDuration);
  const clampEnd = Math.max(safeDur, maxDuration || preferredStart + safeDur);
  const clampedStart = Math.max(0, Math.min(clampEnd - safeDur, preferredStart));
  const sorted = [...existingRanges].sort((a, b) => a.start - b.start);

  const overlaps = (start: number, end: number) =>
    sorted.some((r) => start < r.end - 0.001 && end > r.start + 0.001);

  if (!overlaps(clampedStart, clampedStart + safeDur)) return clampedStart;

  for (const r of sorted) {
    const candidate = Math.max(clampedStart, r.end);
    if (candidate + safeDur <= clampEnd + 0.01 && !overlaps(candidate, candidate + safeDur)) {
      return Math.min(clampEnd - safeDur, candidate);
    }
  }
  return clampedStart;
}

export function duplicateVfxMark(
  mark: VfxMark,
  newId: number,
  insertTime: number,
  duration: number,
  maxDuration: number,
): VfxMark {
  const cloned = safeDeepClone(mark);
  const safeDur = Math.max(0.2, duration);
  const start = Math.max(0, maxDuration > safeDur ? Math.min(maxDuration - safeDur, insertTime) : insertTime);
  const delta = start - cloned.time;
  return {
    ...cloned,
    id: newId,
    time: start,
    duration: safeDur,
    ...(cloned.title ? { title: { ...cloned.title, duration: safeDur } } : {}),
    ...(cloned.keyframes?.length
      ? {
          keyframes: cloned.keyframes.map((kf) => ({
            ...kf,
            time: Math.max(0, kf.time + delta),
          })),
        }
      : {}),
  };
}

export function runSafeTimelineAction(label: string, fn: () => void, onError?: (msg: string) => void): void {
  try {
    fn();
  } catch (err) {
    const message = err instanceof Error ? err.message : `Error al ejecutar ${label}`;
    onError?.(message);
  }
}

export function getTimelineActionShortcut(
  event: KeyboardEvent,
): TimelineActionId | null {
  const command = event.ctrlKey || event.metaKey;
  if (!command || event.altKey) return null;
  const key = event.key.toLowerCase();
  if (key === 'b') return 'split';
  if (key === 'x') return 'cut';
  if (key === 'c') return 'copy';
  if (key === 'v') return 'paste';
  if (key === 'd') return 'duplicate';
  return null;
}
