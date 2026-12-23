import { useEffect, useRef, useState } from 'react';
import { Film, Sparkles, Video, Trash2, Scissors, Copy, ClipboardPaste, CopyPlus, Music2, Volume2, VolumeX, X, Plus, Gauge, Keyboard, Lock, Unlock, Eye, EyeOff, Type } from 'lucide-react';
import { FILTERS, OVERLAYS, type FilterId, type OverlayId } from '../fx/definitions';
import { getVfxMarkDuration, vfxColor, vfxLabel, type VfxMark } from '../fx/vfx';

export interface VideoSegment {
  id: number;
  start: number;
  end: number;
  speed?: number;
  reverse?: boolean;
}

export interface TimelineAudioClip {
  id: number;
  start: number;
  end: number;
  sourceStart: number;
}

export interface TimelineAudioTrack {
  name: string;
  volume: number;
  startOffset: number;
  duration: number;
  clips?: TimelineAudioClip[];
}

export interface TimelineEffectClip {
  id: string;
  label: string;
  start: number;
  end: number;
  color: string;
}

interface TimelineProps {
  hasVideo: boolean;
  videoName: string;
  duration: number;
  currentTime: number;
  activeFilter: FilterId;
  activeOverlay: OverlayId;
  vfxMarks: VfxMark[];
  studioEffects: TimelineEffectClip[];
  selectedStudioEffectId: string | null;
  onSelectStudioEffect: (id: string) => void;
  onMoveStudioEffect: (id: string, time: number) => void;
  onTrimStudioEffect: (id: string, edge: 'start' | 'end', time: number) => void;
  onClearVfx: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  hasSelectedItem: boolean;
  hasSelectedEffect?: boolean;
  onDeleteSelected: () => void;
  showAutomaticEffectToggle: boolean;
  automaticEffectIntegration: boolean;
  onAutomaticEffectIntegrationChange: (enabled: boolean) => void;
  onSelectVfxMark: (id: number) => void;
  selectedVfxMarkId: number | null;
  segments: VideoSegment[];
  selectedSegmentId: number | null;
  selectedAudioClipId: number | null;
  manualMode: boolean;
  language: 'es' | 'en';
  editDuration: number;
  editCurrentTime: number;
  onSplit: () => void;
  onCut?: () => void;
  onCopy?: () => void;
  onPaste?: () => void;
  onDuplicate?: () => void;
  canPaste?: boolean;
  onSelectSegment: (id: number) => void;
  onTrimSegment: (id: number, edge: 'start' | 'end', time: number) => void;
  onMoveSegment: (id: number, start: number) => void;
  onSegmentSpeedChange: (id: number, speed: number) => void;
  onSegmentReverseChange: (id: number, reverse: boolean) => void;
  onOpenShortcuts: () => void;
  onMoveVfxMark: (id: number, time: number) => void;
  onTrimVfxMark: (id: number, edge: 'start' | 'end', time: number) => void;
  onMoveTitleMark: (id: number, time: number) => void;
  onTrimTitleMark: (id: number, edge: 'start' | 'end', time: number) => void;
  onSeek: (time: number) => void;
  onSeekEditTime: (time: number) => void;
  audioTrack: TimelineAudioTrack | null;
  onAudioSelect: (file: File) => void;
  onAudioRemove: () => void;
  onAudioVolumeChange: (volume: number) => void;
  onAudioOffsetChange: (offset: number) => void;
  onSelectAudioClip: (id: number) => void;
  onMoveAudioClip: (id: number, start: number) => void;
  onTrimAudioClip: (id: number, edge: 'start' | 'end', time: number) => void;
  videoVolume: number;
  onVideoVolumeChange: (volume: number) => void;
  masterAudioLevel: number;
  onMediaDrop: (event: React.DragEvent<HTMLElement>, target: 'video' | 'music') => void;
  onToggleVideoMute?: () => void;
  onToggleAudioMute?: () => void;
  isAudioMuted?: boolean;
}

type TimelineDragKind = 'video' | 'audio' | 'vfx' | 'title' | 'studio';
type PointerDrag = { kind: Exclude<TimelineDragKind, 'studio'>; id: number; pointerId: number; offset: number }
  | { kind: 'studio'; id: string; pointerId: number; offset: number };
type EdgeDrag = { kind: Exclude<TimelineDragKind, 'studio'>; id: number; edge: 'start' | 'end'; pointerId: number }
  | { kind: 'studio'; id: string; edge: 'start' | 'end'; pointerId: number };
interface ScrubDrag { pointerId: number; lane: HTMLDivElement; editTimeline: boolean }

function effectLabel(id: FilterId | OverlayId): string {
  return [...FILTERS, ...OVERLAYS].find((definition) => definition.id === id)?.label ?? id;
}

function formatTimelineTime(time: number): string {
  const minutes = Math.floor(Math.max(0, time) / 60);
  const seconds = Math.floor(Math.max(0, time) % 60);
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export default function Timeline(props: TimelineProps) {
  const {
    hasVideo, videoName, duration, currentTime, activeFilter, activeOverlay, vfxMarks, onClearVfx,
    studioEffects, selectedStudioEffectId, onSelectStudioEffect, onMoveStudioEffect, onTrimStudioEffect,
    canUndo, canRedo, onUndo, onRedo, hasSelectedItem, hasSelectedEffect, onDeleteSelected, showAutomaticEffectToggle,
    automaticEffectIntegration, onAutomaticEffectIntegrationChange,
    onSelectVfxMark, selectedVfxMarkId, segments, selectedSegmentId, selectedAudioClipId, manualMode,
    language, editDuration, editCurrentTime, onSplit, onCut, onCopy, onPaste, onDuplicate, canPaste = false, onSelectSegment, onTrimSegment,
    onMoveSegment, onSegmentSpeedChange, onSegmentReverseChange, onOpenShortcuts, onMoveVfxMark, onTrimVfxMark, onMoveTitleMark, onTrimTitleMark, onSeek, onSeekEditTime, audioTrack, onAudioSelect, onAudioRemove, onAudioVolumeChange,
    onAudioOffsetChange, onSelectAudioClip, onMoveAudioClip, onTrimAudioClip,
    videoVolume, onVideoVolumeChange, masterAudioLevel, onMediaDrop, onToggleVideoMute, onToggleAudioMute, isAudioMuted,
  } = props;
  const effectSelected = hasSelectedEffect ?? hasSelectedItem;
  const hasAnyEffects = vfxMarks.length > 0 || studioEffects.length > 0;
  const [dropTarget, setDropTarget] = useState<'video' | 'music' | null>(null);
  const [isSpeedPopoverOpen, setIsSpeedPopoverOpen] = useState(false);
  const [lockedTracks, setLockedTracks] = useState<Record<string, boolean>>({});
  const [hiddenTracks, setHiddenTracks] = useState<Record<string, boolean>>({});
  const [localAudioMuted, setLocalAudioMuted] = useState(false);
  const toggleTrackLock = (track: string) => setLockedTracks((prev) => ({ ...prev, [track]: !prev[track] }));
  const toggleTrackHidden = (track: string) => setHiddenTracks((prev) => ({ ...prev, [track]: !prev[track] }));
  const effectiveAudioMuted = isAudioMuted ?? localAudioMuted;
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; kind: TimelineDragKind; id: number | string } | null>(null);
  useEffect(() => {
    if (!contextMenu) return undefined;
    const close = () => setContextMenu(null);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('pointerdown', close);
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', close, true);
    return () => {
      window.removeEventListener('pointerdown', close);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', close, true);
    };
  }, [contextMenu]);
  const openItemContextMenu = (
    event: React.MouseEvent<HTMLElement>,
    kind: TimelineDragKind,
    id: number | string,
  ) => {
    if (!manualMode || (kind !== 'vfx' && kind !== 'studio' && kind !== 'title')) return;
    event.preventDefault();
    event.stopPropagation();
    if (kind === 'studio') onSelectStudioEffect(id as string);
    else onSelectVfxMark(id as number);
    const menuW = 205;
    const menuH = 220;
    const x = Math.min(window.innerWidth - menuW - 8, Math.max(8, event.clientX));
    const y = Math.min(window.innerHeight - menuH - 8, Math.max(8, event.clientY));
    setContextMenu({ x, y, kind, id });
  };
  const videoLaneRef = useRef<HTMLDivElement | null>(null);
  const vfxLaneRef = useRef<HTMLDivElement | null>(null);
  const studioLaneRef = useRef<HTMLDivElement | null>(null);
  const titleLaneRef = useRef<HTMLDivElement | null>(null);
  const effectLaneRef = useRef<HTMLDivElement | null>(null);
  const rulerLaneRef = useRef<HTMLDivElement | null>(null);
  const audioLaneRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<PointerDrag | null>(null);
  const edgeDragRef = useRef<EdgeDrag | null>(null);
  const scrubDragRef = useRef<ScrubDrag | null>(null);
  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const editProgress = editDuration > 0 ? Math.min(100, (editCurrentTime / editDuration) * 100) : 0;
  const selectedVideo = selectedSegmentId !== null ? segments.find((segment) => segment.id === selectedSegmentId) ?? null : null;

  const seekFromPointer = (event: React.PointerEvent<HTMLDivElement>, lane: HTMLDivElement, editTimeline: boolean) => {
    const rect = lane.getBoundingClientRect();
    if (rect.width <= 0) return;
    const span = editTimeline ? editDuration : duration;
    const time = Math.max(0, Math.min(span, ((event.clientX - rect.left) / rect.width) * span));
    if (editTimeline) onSeekEditTime(time);
    else onSeek(time);
  };

  const beginScrub = (event: React.PointerEvent<HTMLDivElement>, editTimeline = false) => {
    if (!manualMode || event.button !== 0 || event.target !== event.currentTarget) return;
    const span = editTimeline ? editDuration : duration;
    if (span <= 0) return;
    scrubDragRef.current = { pointerId: event.pointerId, lane: event.currentTarget, editTimeline };
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    seekFromPointer(event, event.currentTarget, editTimeline);
  };

  const moveScrub = (event: React.PointerEvent<HTMLDivElement>) => {
    const scrub = scrubDragRef.current;
    if (!manualMode || !scrub || scrub.pointerId !== event.pointerId) return;
    seekFromPointer(event, scrub.lane, scrub.editTimeline);
  };

  const finishScrub = (event: React.PointerEvent<HTMLDivElement>) => {
    if (scrubDragRef.current?.pointerId === event.pointerId) scrubDragRef.current = null;
  };

  const beginDrag = (event: React.PointerEvent<HTMLElement>, kind: TimelineDragKind, id: number | string, start: number) => {
    const interactive = (event.target as HTMLElement).closest(kind === 'vfx' ? 'input, label' : 'button, input, label');
    if (!manualMode || event.button !== 0 || interactive || lockedTracks[kind]) return;
    if ((kind === 'studio') !== (typeof id === 'string')) return;
    const lane = kind === 'audio' ? audioLaneRef.current : kind === 'vfx' ? vfxLaneRef.current : kind === 'studio' ? studioLaneRef.current : kind === 'title' ? titleLaneRef.current : videoLaneRef.current;
    const span = kind === 'audio' ? editDuration : duration;
    if (!lane || span <= 0) return;
    const rect = lane.getBoundingClientRect();
    const pointerTime = Math.max(0, Math.min(span, ((event.clientX - rect.left) / rect.width) * span));
    dragRef.current = { kind, id, pointerId: event.pointerId, offset: pointerTime - start } as PointerDrag;
    if (kind === 'audio') onSeekEditTime(pointerTime);
    else onSeek(pointerTime);
    if (kind === 'video') onSelectSegment(id as number);
    if (kind === 'audio') onSelectAudioClip(id as number);
    if (kind === 'vfx' || kind === 'title') onSelectVfxMark(id as number);
    if (kind === 'studio') onSelectStudioEffect(id as string);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveDrag = (event: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!manualMode || !drag || drag.pointerId !== event.pointerId) return;
    const lane = drag.kind === 'audio' ? audioLaneRef.current : drag.kind === 'vfx' ? vfxLaneRef.current : drag.kind === 'studio' ? studioLaneRef.current : drag.kind === 'title' ? titleLaneRef.current : videoLaneRef.current;
    const span = drag.kind === 'audio' ? editDuration : duration;
    if (!lane || span <= 0) return;
    const rect = lane.getBoundingClientRect();
    const pointerTime = Math.max(0, Math.min(span, ((event.clientX - rect.left) / rect.width) * span));
    const next = Math.max(0, Math.min(span, pointerTime - drag.offset));
    if (drag.kind === 'video') onMoveSegment(drag.id, next);
    else if (drag.kind === 'audio') onMoveAudioClip(drag.id, next);
    else if (drag.kind === 'studio') onMoveStudioEffect(drag.id, next);
    else if (drag.kind === 'title') onMoveTitleMark(drag.id, next);
    else onMoveVfxMark(drag.id, next);
  };

  const finishDrag = (event: React.PointerEvent<HTMLElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
    if (edgeDragRef.current?.pointerId === event.pointerId) edgeDragRef.current = null;
  };

  const beginEdge = (event: React.PointerEvent<HTMLButtonElement>, kind: TimelineDragKind, id: number | string, edge: EdgeDrag['edge']) => {
    if (!manualMode || lockedTracks[kind]) return;
    if ((kind === 'studio') !== (typeof id === 'string')) return;
    event.preventDefault();
    event.stopPropagation();
    edgeDragRef.current = { kind, id, edge, pointerId: event.pointerId } as EdgeDrag;
    const lane = kind === 'audio' ? audioLaneRef.current : kind === 'vfx' ? vfxLaneRef.current : kind === 'studio' ? studioLaneRef.current : kind === 'title' ? titleLaneRef.current : videoLaneRef.current;
    const span = kind === 'audio' ? editDuration : duration;
    if (lane && span > 0) {
      const rect = lane.getBoundingClientRect();
      const time = Math.max(0, Math.min(span, ((event.clientX - rect.left) / rect.width) * span));
      if (kind === 'audio') onSeekEditTime(time);
      else onSeek(time);
    }
    if (kind === 'video') onSelectSegment(id as number);
    else if (kind === 'audio') onSelectAudioClip(id as number);
    else if (kind === 'studio') onSelectStudioEffect(id as string);
    else onSelectVfxMark(id as number);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveEdge = (event: React.PointerEvent<HTMLButtonElement>) => {
    const drag = edgeDragRef.current;
    const lane = drag?.kind === 'audio' ? audioLaneRef.current : drag?.kind === 'vfx' ? vfxLaneRef.current : drag?.kind === 'studio' ? studioLaneRef.current : drag?.kind === 'title' ? titleLaneRef.current : videoLaneRef.current;
    const span = drag?.kind === 'audio' ? editDuration : duration;
    if (!manualMode || !drag || drag.pointerId !== event.pointerId || !lane || span <= 0) return;
    const rect = lane.getBoundingClientRect();
    const time = Math.max(0, Math.min(span, ((event.clientX - rect.left) / rect.width) * span));
    if (drag.kind === 'audio') onSeekEditTime(time);
    else onSeek(time);
    if (drag.kind === 'audio') onTrimAudioClip(drag.id, drag.edge, time);
    else if (drag.kind === 'vfx') onTrimVfxMark(drag.id, drag.edge, time);
    else if (drag.kind === 'title') onTrimTitleMark(drag.id, drag.edge, time);
    else if (drag.kind === 'studio') onTrimStudioEffect(drag.id, drag.edge, time);
    else onTrimSegment(drag.id, drag.edge, time);
  };

  const onDrop = (event: React.DragEvent<HTMLElement>, target: 'video' | 'music') => {
    event.preventDefault();
    event.stopPropagation();
    setDropTarget(null);
    onMediaDrop(event, target);
  };

  const clips = audioTrack?.clips ?? (audioTrack ? [{ id: 0, start: audioTrack.startOffset, end: Math.min(editDuration, audioTrack.startOffset + audioTrack.duration), sourceStart: 0 }] : []);
  const titleMarks = vfxMarks.filter((mark) => mark.vfx === 'title' && !!mark.title);
  const studioLaneEnds: number[] = [];
  const studioLaneById = new Map<string, number>();
  for (const effect of [...studioEffects].sort((left, right) => left.start - right.start)) {
    const start = Math.max(0, Math.min(duration, effect.start));
    const end = Math.max(start + 0.2, Math.min(duration, effect.end));
    let lane = studioLaneEnds.findIndex((laneEnd) => laneEnd <= start + 0.02);
    if (lane < 0) lane = studioLaneEnds.length;
    studioLaneEnds[lane] = end;
    studioLaneById.set(effect.id, lane);
  }
  const rulerTicks = duration > 0 ? Array.from({ length: 11 }, (_, index) => ({ time: duration * index / 10, left: index * 10 })) : [];

  return (
    <div className="border-t border-night-700 bg-night-900/80 px-3 py-2">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-gray-400"><Video className="h-3.5 w-3.5 text-neon-blue" />{language === 'es' ? 'Línea de tiempo' : 'Timeline'}</h3>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onUndo} disabled={!canUndo} title="Deshacer (Ctrl+Z)" className="flex items-center gap-1.5 rounded-md border border-neon-violet/40 bg-neon-violet/10 px-2.5 py-1 text-[11px] font-semibold text-violet-100 transition hover:border-neon-violet disabled:cursor-not-allowed disabled:opacity-40">↩ Deshacer</button>
          <button type="button" onClick={onRedo} disabled={!canRedo} title="Rehacer (Ctrl+Y)" className="flex items-center gap-1.5 rounded-md border border-neon-cyan/40 bg-neon-cyan/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-100 transition hover:border-neon-cyan disabled:cursor-not-allowed disabled:opacity-40">↪ Rehacer</button>
          <button onClick={onSplit} disabled={!manualMode || !hasVideo || !hasAnyEffects} title={language === 'es' ? 'Dividir efecto seleccionado o efectos activos en el cabezal (Ctrl+B)' : 'Split selected or active effects at playhead (Ctrl+B)'} className="flex items-center gap-1 rounded-md border border-night-600 bg-night-800 px-2 py-1 text-[11px] font-medium text-gray-300 transition hover:border-neon-cyan/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"><Scissors className="h-3 w-3" />{language === 'es' ? 'Dividir FX' : 'Split FX'}<kbd className="ml-0.5 rounded border border-night-600 px-1 text-[9px] text-gray-500">^B</kbd></button>
          {onCut && <button type="button" onClick={onCut} disabled={!manualMode || !effectSelected} title={language === 'es' ? 'Cortar efecto seleccionado (Ctrl+X)' : 'Cut selected effect (Ctrl+X)'} className="flex items-center gap-1 rounded-md border border-night-600 bg-night-800 px-2 py-1 text-[11px] font-medium text-gray-300 transition hover:border-amber-400/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-40">{language === 'es' ? 'Cortar FX' : 'Cut FX'}</button>}
          {onCopy && <button type="button" onClick={onCopy} disabled={!manualMode || !effectSelected} title={language === 'es' ? 'Copiar efecto seleccionado (Ctrl+C)' : 'Copy selected effect (Ctrl+C)'} className="flex items-center gap-1 rounded-md border border-night-600 bg-night-800 px-2 py-1 text-[11px] font-medium text-gray-300 transition hover:border-neon-cyan/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"><Copy className="h-3 w-3" />{language === 'es' ? 'Copiar FX' : 'Copy FX'}</button>}
          {onPaste && <button type="button" onClick={onPaste} disabled={!manualMode || !canPaste || !hasVideo} title={language === 'es' ? 'Pegar efecto en cabezal (Ctrl+V)' : 'Paste effect at playhead (Ctrl+V)'} className="flex items-center gap-1 rounded-md border border-night-600 bg-night-800 px-2 py-1 text-[11px] font-medium text-gray-300 transition hover:border-emerald-400/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"><ClipboardPaste className="h-3 w-3" />{language === 'es' ? 'Pegar FX' : 'Paste FX'}</button>}
          {onDuplicate && <button type="button" onClick={onDuplicate} disabled={!manualMode || !effectSelected} title={language === 'es' ? 'Duplicar efecto seleccionado (Ctrl+D)' : 'Duplicate selected effect (Ctrl+D)'} className="flex items-center gap-1 rounded-md border border-night-600 bg-night-800 px-2 py-1 text-[11px] font-medium text-gray-300 transition hover:border-violet-400/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"><CopyPlus className="h-3 w-3" />{language === 'es' ? 'Duplicar FX' : 'Dup FX'}</button>}
          <div className="relative">
            <button type="button" onClick={() => setIsSpeedPopoverOpen((open) => !open)} disabled={!manualMode || !selectedVideo || selectedAudioClipId !== null} aria-expanded={isSpeedPopoverOpen} title={language === 'es' ? 'Reloj de Velocidad' : 'Speed Controls'} className="flex items-center gap-1.5 rounded-md border border-night-600 bg-night-800 px-2.5 py-1 text-[11px] font-medium text-gray-300 transition hover:border-neon-violet/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"><Gauge className="h-3 w-3" />{language === 'es' ? 'Velocidad' : 'Speed'}{selectedVideo && <span className="font-mono text-[10px] text-neon-cyan">{(selectedVideo.speed ?? 1).toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}×</span>}</button>
            {isSpeedPopoverOpen && selectedVideo && selectedAudioClipId === null && <div className="absolute right-0 top-full z-40 mt-2 w-72 rounded-xl border border-night-600 bg-night-900 p-4 shadow-2xl shadow-black/70" role="dialog" aria-label={language === 'es' ? 'Reloj de Velocidad' : 'Speed Controls'}>
              <div className="mb-3 flex items-center justify-between"><div><h4 className="text-sm font-semibold text-white">{language === 'es' ? 'Reloj de Velocidad' : 'Speed Controls'}</h4><p className="mt-0.5 text-[10px] text-gray-500">{language === 'es' ? 'Clip seleccionado' : 'Selected clip'}</p></div><span className="font-mono text-lg font-semibold text-neon-cyan">{(selectedVideo.speed ?? 1).toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}×</span></div>
              <div className="grid grid-cols-2 gap-1.5">{[
                { value: 0.25, es: '0.25× Cámara lenta', en: '0.25× Slow-Mo' },
                { value: 0.5, es: '0.5× Lento', en: '0.5× Slow' },
                { value: 1, es: '1× Normal', en: '1× Normal' },
                { value: 2, es: '2× Rápido', en: '2× Fast' },
                { value: 4, es: '4× Timelapse', en: '4× Timelapse' },
              ].map((preset) => <button key={preset.value} type="button" onClick={() => onSegmentSpeedChange(selectedVideo.id, preset.value)} className={`rounded-md border px-2 py-1.5 text-[10px] transition ${Math.abs((selectedVideo.speed ?? 1) - preset.value) < 0.001 ? 'border-neon-cyan/70 bg-neon-cyan/10 text-cyan-100' : 'border-night-700 bg-night-850 text-gray-300 hover:border-neon-cyan/40'}`}>{language === 'es' ? preset.es : preset.en}</button>)}</div>
              <label className="mt-4 block"><span className="mb-1.5 flex justify-between text-[10px] text-gray-400"><span>{language === 'es' ? 'Velocidad personalizada' : 'Custom speed'}</span><span>0.1×–8×</span></span><input type="range" min="0.1" max="8" step="0.1" value={selectedVideo.speed ?? 1} onChange={(event) => onSegmentSpeedChange(selectedVideo.id, Number(event.target.value))} aria-label={language === 'es' ? 'Velocidad personalizada' : 'Custom speed'} className="w-full accent-cyan-400"/><span className="mt-1 block text-right font-mono text-[10px] text-gray-500">{(selectedVideo.speed ?? 1).toFixed(1)}×</span></label>
              <button type="button" role="switch" aria-checked={!!selectedVideo.reverse} onClick={() => onSegmentReverseChange(selectedVideo.id, !selectedVideo.reverse)} className={`mt-3 flex w-full items-center justify-between rounded-md border px-3 py-2 text-xs transition ${selectedVideo.reverse ? 'border-amber-400/40 bg-amber-500/10 text-amber-100' : 'border-night-700 bg-night-850 text-gray-300 hover:border-night-500'}`}><span>{language === 'es' ? 'Reversa (Reverse)' : 'Reverse'}</span><span className={`h-4 w-7 rounded-full p-0.5 transition ${selectedVideo.reverse ? 'bg-amber-400' : 'bg-night-600'}`}><span className={`block h-3 w-3 rounded-full bg-white transition ${selectedVideo.reverse ? 'translate-x-3' : ''}`}/></span></button>
            </div>}
          </div>
          <button type="button" onClick={onOpenShortcuts} title={language === 'es' ? 'Mostrar atajos de teclado' : 'Show keyboard shortcuts'} className="flex items-center gap-1.5 rounded-md border border-night-600 bg-night-800 px-2.5 py-1 text-[11px] font-medium text-gray-300 transition hover:border-neon-violet/60 hover:text-white"><Keyboard className="h-3 w-3" />{language === 'es' ? 'Teclas / Atajos' : 'Shortcuts'}</button>
          <button type="button" onClick={onDeleteSelected} disabled={!manualMode || !hasSelectedItem} title="Elimina solo el elemento seleccionado" className="flex items-center gap-1.5 rounded-md border border-red-500/30 bg-red-950/30 px-2.5 py-1 text-[11px] font-semibold text-red-300 transition hover:border-red-400 disabled:cursor-not-allowed disabled:opacity-40">🗑 Eliminar Seleccionado<kbd className="ml-1 rounded border border-red-500/20 px-1 text-[9px] text-red-300/60">Del</kbd></button>
          {showAutomaticEffectToggle && <button type="button" role="switch" aria-checked={automaticEffectIntegration} onClick={() => onAutomaticEffectIntegrationChange(!automaticEffectIntegration)} className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${automaticEffectIntegration ? 'border-cyan-300/50 bg-cyan-400/10 text-cyan-100' : 'border-night-600 bg-night-800 text-gray-300 hover:border-cyan-400/40'}`}>⚡ Activar Efecto Automático</button>}
          {vfxMarks.length > 0 && <button onClick={onClearVfx} className="flex items-center gap-1.5 rounded-md border border-red-500/40 bg-red-950/40 px-2.5 py-1 text-[11px] font-medium text-red-300 transition hover:border-red-400"> <Trash2 className="h-3 w-3" />{language === 'es' ? 'Limpiar VFX' : 'Clear VFX'} ({vfxMarks.length})</button>}
          {hasVideo && <span className="font-mono text-[11px] text-gray-500">{videoName.length > 28 ? `…${videoName.slice(-26)}` : videoName}</span>}
        </div>
      </div>

      <div className="mb-1 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md border border-night-700 bg-night-850 px-3 py-1">
        <label className="flex min-w-40 flex-1 items-center gap-2 text-[10px] text-gray-400"><Video className="h-3 w-3 text-neon-cyan" />{language === 'es' ? 'Video' : 'Video'}<input type="range" min="0" max="200" value={videoVolume} onChange={(event) => onVideoVolumeChange(Number(event.target.value))} aria-label={language === 'es' ? 'Volumen de video' : 'Video volume'} className="min-w-16 flex-1 accent-cyan-400"/><span className="w-9 text-right font-mono text-gray-300">{videoVolume}%</span></label>
        <div className="flex min-w-36 items-center gap-2 text-[10px] text-gray-400"><Volume2 className="h-3 w-3"/>MASTER<div role="meter" aria-label={language === 'es' ? 'Nivel de audio master' : 'Master audio level'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(masterAudioLevel)} className="h-2 flex-1 overflow-hidden rounded-full bg-night-700"><div className={`h-full rounded-full transition-[width] duration-75 ${masterAudioLevel > 82 ? 'bg-red-400' : masterAudioLevel > 62 ? 'bg-amber-300' : 'bg-emerald-400'}`} style={{ width: `${Math.max(0, Math.min(100, masterAudioLevel))}%` }}/></div><span className="w-8 text-right font-mono text-gray-300">{Math.round(masterAudioLevel)}%</span></div>
      </div>

      <div className="mb-1 flex items-center gap-1.5">
        <div className="flex w-[4.75rem] flex-shrink-0 items-center justify-center rounded border border-night-700/80 bg-night-950/70 py-1 text-[9px] font-semibold uppercase tracking-wider text-gray-500">
          {language === 'es' ? 'Pistas' : 'Tracks'}
        </div>
        <div ref={rulerLaneRef} onPointerDown={beginScrub} onPointerMove={moveScrub} onPointerUp={finishScrub} onPointerCancel={finishScrub} className="relative h-6 flex-1 touch-none select-none rounded-md border border-night-700 bg-night-950/80" aria-label={language === 'es' ? 'Regla de tiempo; haz clic o arrastra para buscar' : 'Timeline ruler; click or drag to scrub'}>
          {rulerTicks.map((tick, index) => <div key={index} className="pointer-events-none absolute inset-y-0" style={{ left: `${tick.left}%` }}><span className="absolute bottom-0 h-2 w-px bg-night-500"/><span className={`absolute top-0.5 font-mono text-[9px] text-gray-500 ${index === 0 ? 'translate-x-1' : index === rulerTicks.length - 1 ? '-ml-1 -translate-x-full' : '-translate-x-1/2'}`}>{formatTimelineTime(tick.time)}</span></div>)}
          {hasVideo && <div className="pointer-events-none absolute inset-y-0 z-10 w-px bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]" style={{ left: `${progress}%` }}><span className="absolute -left-[4px] top-0 h-2 w-2 rotate-45 rounded-[1px] bg-red-500"/></div>}
        </div>
      </div>

      {/* Bounded scrollable tracks container (matches Filmora vertical scrollbar so timeline never swallows screen) */}
      <div className="max-h-[206px] space-y-1 overflow-y-auto overflow-x-hidden pr-1">
        {/* Track V1: Video */}
        <div className="flex items-stretch gap-1.5">
          <div className="flex w-[4.75rem] flex-shrink-0 items-center justify-between gap-0.5 rounded-md border border-night-700 bg-night-950/85 px-1.5 text-[10px] text-gray-300">
            <span className="flex items-center gap-0.5 font-mono font-semibold text-neon-cyan"><Video className="h-3 w-3" />V1</span>
            <span className="flex items-center">
              <button type="button" onClick={() => toggleTrackLock('video')} title={lockedTracks.video ? 'Desbloquear pista' : 'Bloquear pista'} aria-label="Bloquear pista video" className={`rounded p-0.5 transition hover:bg-night-700 ${lockedTracks.video ? 'text-amber-300' : 'text-gray-500 hover:text-gray-200'}`}>
                {lockedTracks.video ? <Lock className="h-2.5 w-2.5" /> : <Unlock className="h-2.5 w-2.5" />}
              </button>
              <button type="button" onClick={() => toggleTrackHidden('video')} title={hiddenTracks.video ? 'Mostrar pista' : 'Ocultar pista'} aria-label="Visibilidad pista video" className={`rounded p-0.5 transition hover:bg-night-700 ${hiddenTracks.video ? 'text-red-300' : 'text-gray-400 hover:text-white'}`}>
                {hiddenTracks.video ? <EyeOff className="h-2.5 w-2.5" /> : <Eye className="h-2.5 w-2.5" />}
              </button>
            </span>
          </div>
          <div ref={videoLaneRef} onPointerDown={beginScrub} onPointerMove={moveScrub} onPointerUp={finishScrub} onPointerCancel={finishScrub} onDragOver={(event) => event.preventDefault()} onDragEnter={(event) => { event.preventDefault(); setDropTarget('video'); }} onDragLeave={(event) => { if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDropTarget(null); }} onDrop={(event) => onDrop(event, 'video')} className={`relative h-8 min-w-0 flex-1 touch-none overflow-hidden rounded-md border bg-night-800 transition-all ${hiddenTracks.video ? 'opacity-40' : ''} ${dropTarget === 'video' ? 'border-neon-cyan bg-neon-cyan/10' : 'border-night-600'}`}>
            {hasVideo ? segments.map((segment, index) => {
              const left = duration > 0 ? segment.start / duration * 100 : 0;
              const width = duration > 0 ? (segment.end - segment.start) / duration * 100 : 0;
              const selected = segment.id === selectedSegmentId && selectedAudioClipId === null;
              return <div key={segment.id} onClick={() => onSelectSegment(segment.id)} onPointerDown={(event) => beginDrag(event, 'video', segment.id, segment.start)} onPointerMove={moveDrag} onPointerUp={finishDrag} onPointerCancel={finishDrag} className={`absolute inset-y-0 touch-none overflow-hidden border-r border-night-950 bg-gradient-to-r from-night-700 via-night-600 to-night-700 ${manualMode && !lockedTracks.video ? 'cursor-grab active:cursor-grabbing' : ''} ${selected ? 'ring-2 ring-inset ring-neon-cyan' : 'hover:brightness-125'}`} style={{ left: `${left}%`, width: `${width}%`, minWidth: 12 }} title={`Clip ${index + 1}: ${segment.start.toFixed(2)}s–${segment.end.toFixed(2)}s`}>
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center gap-2 overflow-hidden text-[11px] font-medium text-gray-200">{index === 0 && <Film className="h-3.5 w-3.5 flex-shrink-0 text-neon-cyan"/>}<span className="truncate">Clip {index + 1}</span>{(segment.speed ?? 1) !== 1 && <span className="flex-shrink-0 rounded bg-cyan-950/80 px-1 font-mono text-[9px] text-cyan-200">{(segment.speed ?? 1).toFixed(1)}×</span>}{segment.reverse && <span className="flex-shrink-0 rounded bg-amber-950/80 px-1 text-[9px] text-amber-200">REV</span>}</span>
                <button type="button" aria-label={language === 'es' ? 'Recortar inicio del clip' : 'Trim clip start'} onPointerDown={(event) => beginEdge(event, 'video', segment.id, 'start')} onPointerMove={moveEdge} onPointerUp={finishDrag} onPointerCancel={finishDrag} className="absolute inset-y-0 left-0 z-10 w-2 cursor-ew-resize bg-neon-cyan/80 hover:bg-white"/>
                <button type="button" aria-label={language === 'es' ? 'Recortar final del clip' : 'Trim clip end'} onPointerDown={(event) => beginEdge(event, 'video', segment.id, 'end')} onPointerMove={moveEdge} onPointerUp={finishDrag} onPointerCancel={finishDrag} className="absolute inset-y-0 right-0 z-10 w-2 cursor-ew-resize bg-neon-cyan/80 hover:bg-white"/>
              </div>;
            }) : <div className="flex h-full items-center justify-center text-xs text-gray-600">{language === 'es' ? 'Suelta un video aquí o impórtalo desde Medios del Proyecto' : 'Drop a video here or import it from Project Media'}</div>}
            {hasVideo && <div className="pointer-events-none absolute inset-y-0 z-20 w-px bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]" style={{ left: `${progress}%` }}/>}
          </div>
        </div>

        {/* Track FX: Global filter/overlay */}
        <div className="flex items-stretch gap-1.5">
          <div className="flex w-[4.75rem] flex-shrink-0 items-center justify-between gap-0.5 rounded-md border border-night-700 bg-night-950/85 px-1.5 text-[10px] text-gray-300">
            <span className="flex items-center gap-0.5 font-mono font-semibold text-neon-pink"><Sparkles className="h-3 w-3" />FX</span>
            <button type="button" onClick={() => toggleTrackHidden('fx')} title="Visibilidad filtros" aria-label="Visibilidad filtros" className={`rounded p-0.5 transition hover:bg-night-700 ${hiddenTracks.fx ? 'text-red-300' : 'text-gray-400 hover:text-white'}`}>
              {hiddenTracks.fx ? <EyeOff className="h-2.5 w-2.5" /> : <Eye className="h-2.5 w-2.5" />}
            </button>
          </div>
          <div ref={effectLaneRef} onPointerDown={beginScrub} onPointerMove={moveScrub} onPointerUp={finishScrub} onPointerCancel={finishScrub} className={`relative h-6 min-w-0 flex-1 touch-none overflow-hidden rounded-md border border-night-600 bg-night-850 ${hiddenTracks.fx ? 'opacity-40' : ''}`}>{hasVideo ? <div className="pointer-events-none flex h-full items-center gap-2 px-3"><Sparkles className="h-3 w-3 flex-shrink-0 text-neon-pink"/><span className="truncate text-[11px] text-gray-300">{language === 'es' ? 'Efecto' : 'Effect'}: {effectLabel(activeFilter)}{(activeFilter !== 'none' || activeOverlay !== 'none') && ' + '}{activeOverlay !== 'none' && effectLabel(activeOverlay)}</span></div> : <div className="pointer-events-none flex h-full items-center justify-center text-[11px] text-gray-600">{language === 'es' ? 'Sin efectos' : 'No effects'}</div>}{hasVideo && <div className="pointer-events-none absolute inset-y-0 z-10 w-px bg-red-500" style={{ left: `${progress}%` }}/>}</div>
        </div>

        {/* Track VFX: Timed VFX marks */}
        <div className="flex items-stretch gap-1.5">
          <div className="flex w-[4.75rem] flex-shrink-0 items-center justify-between gap-0.5 rounded-md border border-night-700 bg-night-950/85 px-1.5 text-[10px] text-gray-300">
            <span className="font-mono font-semibold text-violet-300">VFX</span>
            <span className="flex items-center">
              <button type="button" onClick={() => toggleTrackLock('vfx')} title={lockedTracks.vfx ? 'Desbloquear VFX' : 'Bloquear VFX'} aria-label="Bloquear VFX" className={`rounded p-0.5 transition hover:bg-night-700 ${lockedTracks.vfx ? 'text-amber-300' : 'text-gray-500 hover:text-gray-200'}`}>
                {lockedTracks.vfx ? <Lock className="h-2.5 w-2.5" /> : <Unlock className="h-2.5 w-2.5" />}
              </button>
              <button type="button" onClick={() => toggleTrackHidden('vfx')} title="Visibilidad VFX" aria-label="Visibilidad VFX" className={`rounded p-0.5 transition hover:bg-night-700 ${hiddenTracks.vfx ? 'text-red-300' : 'text-gray-400 hover:text-white'}`}>
                {hiddenTracks.vfx ? <EyeOff className="h-2.5 w-2.5" /> : <Eye className="h-2.5 w-2.5" />}
              </button>
            </span>
          </div>
          <div ref={vfxLaneRef} onPointerDown={beginScrub} onPointerMove={moveScrub} onPointerUp={finishScrub} onPointerCancel={finishScrub} className={`relative h-7 min-w-0 flex-1 touch-none overflow-hidden rounded-md border border-night-600 bg-night-850 ${hiddenTracks.vfx ? 'opacity-40' : ''}`} aria-label={language === 'es' ? 'Pista de efectos VFX; arrastra los bordes para alargar o recortar' : 'VFX effects track; drag the edges to stretch or trim'}>
            {duration > 0 && vfxMarks.filter((mark) => mark.vfx !== 'title').map((mark) => {
              const markDuration = Math.max(0.2, Math.min(duration - mark.time, getVfxMarkDuration(mark)));
              const left = Math.min(100, mark.time / duration * 100);
              const clipWidth = Math.max(markDuration / duration * 100, 2.2);
              return <div key={mark.id} role="group" aria-label={`${vfxLabel(mark.vfx)} · ${markDuration.toFixed(1)}s`} title={`${vfxLabel(mark.vfx)} · ${mark.time.toFixed(2)}s–${(mark.time + markDuration).toFixed(2)}s`} onClick={() => onSelectVfxMark(mark.id)} onContextMenu={(event) => openItemContextMenu(event, 'vfx', mark.id)} onPointerDown={(event) => beginDrag(event, 'vfx', mark.id, mark.time)} onPointerMove={moveDrag} onPointerUp={finishDrag} onPointerCancel={finishDrag} className={`absolute inset-y-1 touch-none overflow-hidden rounded-sm border border-white/15 text-[9px] leading-6 text-white/90 ${manualMode && !lockedTracks.vfx ? 'cursor-grab active:cursor-grabbing' : ''} ${mark.id === selectedVfxMarkId ? 'ring-2 ring-inset ring-white' : ''}`} style={{ left: `${left}%`, width: `${Math.min(100 - left, clipWidth)}%`, minWidth: 18, backgroundColor: vfxColor(mark.vfx) }}>
                <span className="pointer-events-none absolute inset-y-0 left-2 right-2 truncate drop-shadow">{vfxLabel(mark.vfx)}</span>
                {mark.id === selectedVfxMarkId && mark.keyframes?.filter((frame) => frame.time >= mark.time && frame.time <= mark.time + markDuration).map((frame, index) => <span key={`${mark.id}-key-${index}`} aria-hidden="true" className="pointer-events-none absolute top-1/2 z-[5] h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-white bg-white shadow-[0_0_4px_rgba(255,255,255,0.9)]" style={{ left: `${Math.max(0, Math.min(100, (frame.time - mark.time) / markDuration * 100))}%` }} />)}
                <button type="button" aria-label={language === 'es' ? `Alargar o recortar inicio de ${vfxLabel(mark.vfx)}` : `Stretch or trim start of ${vfxLabel(mark.vfx)}`} onPointerDown={(event) => beginEdge(event, 'vfx', mark.id, 'start')} onPointerMove={moveEdge} onPointerUp={finishDrag} onPointerCancel={finishDrag} className="absolute inset-y-0 left-0 z-10 w-2 cursor-ew-resize bg-white/70 hover:bg-white" />
                <button type="button" aria-label={language === 'es' ? `Alargar o recortar final de ${vfxLabel(mark.vfx)}` : `Stretch or trim end of ${vfxLabel(mark.vfx)}`} onPointerDown={(event) => beginEdge(event, 'vfx', mark.id, 'end')} onPointerMove={moveEdge} onPointerUp={finishDrag} onPointerCancel={finishDrag} className="absolute inset-y-0 right-0 z-10 w-2 cursor-ew-resize bg-white/70 hover:bg-white" />
              </div>;
            })}
            {hasVideo && <div className="pointer-events-none absolute inset-y-0 z-20 w-px bg-red-500" style={{ left: `${progress}%` }}/>}
          </div>
        </div>

        {/* Track FX/A: Studio / Weapons / Body-Track */}
        {studioEffects.length > 0 && (
          <div className="flex items-stretch gap-1.5">
            <div className="flex w-[4.75rem] flex-shrink-0 items-center justify-between gap-0.5 rounded-md border border-amber-500/40 bg-night-950/85 px-1.5 text-[10px] text-amber-200">
              <span className="font-mono font-semibold">IA/FX</span>
              <span className="flex items-center">
                <button type="button" onClick={() => toggleTrackLock('studio')} title={lockedTracks.studio ? 'Desbloquear efectos IA' : 'Bloquear efectos IA'} aria-label="Bloquear efectos IA" className={`rounded p-0.5 transition hover:bg-night-700 ${lockedTracks.studio ? 'text-amber-300' : 'text-gray-500 hover:text-gray-200'}`}>
                  {lockedTracks.studio ? <Lock className="h-2.5 w-2.5" /> : <Unlock className="h-2.5 w-2.5" />}
                </button>
                <button type="button" onClick={() => toggleTrackHidden('studio')} title="Visibilidad efectos IA" aria-label="Visibilidad efectos IA" className={`rounded p-0.5 transition hover:bg-night-700 ${hiddenTracks.studio ? 'text-red-300' : 'text-gray-400 hover:text-white'}`}>
                  {hiddenTracks.studio ? <EyeOff className="h-2.5 w-2.5" /> : <Eye className="h-2.5 w-2.5" />}
                </button>
              </span>
            </div>
            <div ref={studioLaneRef} onPointerDown={beginScrub} onPointerMove={moveScrub} onPointerUp={finishScrub} onPointerCancel={finishScrub} className={`relative min-w-0 flex-1 touch-none overflow-hidden rounded-md border border-amber-500/35 bg-night-850 ${hiddenTracks.studio ? 'opacity-40' : ''}`} style={{ height: `${Math.max(30, studioLaneEnds.length * 18 + 8)}px` }} aria-label={language === 'es' ? 'Pista de efectos corporales y armas; arrastra para mover y recorta los bordes' : 'Body and weapon effects track; drag to move and trim edges'}>
              {duration > 0 && studioEffects.map((effect) => {
                const start = Math.max(0, Math.min(Math.max(0, duration - 0.2), effect.start));
                const end = Math.max(start + 0.2, Math.min(duration, effect.end));
                const left = start / duration * 100;
                const clipWidth = Math.max((end - start) / duration * 100, 2.6);
                const selected = effect.id === selectedStudioEffectId;
                const lane = studioLaneById.get(effect.id) ?? 0;
                const top = 4 + lane * 18;
                return <div key={effect.id} role="group" aria-label={`${effect.label} · ${(end - start).toFixed(1)}s`} title={`${effect.label} · ${start.toFixed(2)}s–${end.toFixed(2)}s`} onClick={() => onSelectStudioEffect(effect.id)} onContextMenu={(event) => openItemContextMenu(event, 'studio', effect.id)} onPointerDown={(event) => beginDrag(event, 'studio', effect.id, start)} onPointerMove={moveDrag} onPointerUp={finishDrag} onPointerCancel={finishDrag} className={`absolute h-4 touch-none overflow-hidden rounded-sm border border-white/25 text-[9px] font-medium leading-[14px] text-white ${manualMode && !lockedTracks.studio ? 'cursor-grab active:cursor-grabbing' : ''} ${selected ? 'z-20 ring-2 ring-inset ring-white shadow-[0_0_8px_rgba(251,191,36,0.55)]' : 'z-[5]'}`} style={{ left: `${left}%`, top: `${top}px`, width: `${Math.min(100 - left, clipWidth)}%`, minWidth: 22, backgroundColor: effect.color }}>
                  <span className="pointer-events-none absolute inset-y-0 left-2.5 right-2.5 truncate drop-shadow">{effect.label}</span>
                  <button type="button" aria-label={language === 'es' ? `Recortar inicio de ${effect.label}` : `Trim start of ${effect.label}`} onPointerDown={(event) => beginEdge(event, 'studio', effect.id, 'start')} onPointerMove={moveEdge} onPointerUp={finishDrag} onPointerCancel={finishDrag} className="absolute inset-y-0 left-0 z-10 w-2 cursor-ew-resize bg-white/75 hover:bg-white" />
                  <button type="button" aria-label={language === 'es' ? `Recortar final de ${effect.label}` : `Trim end of ${effect.label}`} onPointerDown={(event) => beginEdge(event, 'studio', effect.id, 'end')} onPointerMove={moveEdge} onPointerUp={finishDrag} onPointerCancel={finishDrag} className="absolute inset-y-0 right-0 z-10 w-2 cursor-ew-resize bg-white/75 hover:bg-white" />
                </div>;
              })}
              {hasVideo && <div className="pointer-events-none absolute inset-y-0 z-30 w-px bg-red-500" style={{ left: `${progress}%` }} />}
            </div>
          </div>
        )}

        {/* Track T: Titles */}
        <div className="flex items-stretch gap-1.5">
          <div className="flex w-[4.75rem] flex-shrink-0 items-center justify-between gap-0.5 rounded-md border border-fuchsia-500/35 bg-night-950/85 px-1.5 text-[10px] text-fuchsia-200">
            <span className="flex items-center gap-0.5 font-mono font-semibold"><Type className="h-3 w-3" />T1</span>
            <span className="flex items-center">
              <button type="button" onClick={() => toggleTrackLock('title')} title={lockedTracks.title ? 'Desbloquear títulos' : 'Bloquear títulos'} aria-label="Bloquear títulos" className={`rounded p-0.5 transition hover:bg-night-700 ${lockedTracks.title ? 'text-amber-300' : 'text-gray-500 hover:text-gray-200'}`}>
                {lockedTracks.title ? <Lock className="h-2.5 w-2.5" /> : <Unlock className="h-2.5 w-2.5" />}
              </button>
              <button type="button" onClick={() => toggleTrackHidden('title')} title="Visibilidad títulos" aria-label="Visibilidad títulos" className={`rounded p-0.5 transition hover:bg-night-700 ${hiddenTracks.title ? 'text-red-300' : 'text-gray-400 hover:text-white'}`}>
                {hiddenTracks.title ? <EyeOff className="h-2.5 w-2.5" /> : <Eye className="h-2.5 w-2.5" />}
              </button>
            </span>
          </div>
          <div ref={titleLaneRef} onPointerDown={beginScrub} onPointerMove={moveScrub} onPointerUp={finishScrub} onPointerCancel={finishScrub} className={`relative h-7 min-w-0 flex-1 touch-none overflow-hidden rounded-md border border-fuchsia-500/30 bg-night-850 ${hiddenTracks.title ? 'opacity-40' : ''}`} aria-label={language === 'es' ? 'Pista de títulos y texto' : 'Titles and text track'}>
            {duration > 0 && titleMarks.map((mark) => {
              const titleDuration = mark.title?.duration ?? 4.5;
              const left = Math.min(100, mark.time / duration * 100);
              const clipWidth = Math.min(100 - left, titleDuration / duration * 100);
              const titleName = mark.title?.preset === 'viralSubtitle' ? 'Subtítulos Dinámicos'
                : mark.title?.preset === 'cinematic' ? 'Título Cinemático'
                  : mark.title?.preset === 'credits' ? 'Créditos Finales' : 'Lower Third';
              return <div key={mark.id} role="button" tabIndex={0} title={`${titleName} · ${mark.time.toFixed(2)}s–${(mark.time + titleDuration).toFixed(2)}s`} onClick={() => onSelectVfxMark(mark.id)} onContextMenu={(event) => openItemContextMenu(event, 'title', mark.id)} onPointerDown={(event) => beginDrag(event, 'title', mark.id, mark.time)} onPointerMove={moveDrag} onPointerUp={finishDrag} onPointerCancel={finishDrag} className={`absolute inset-y-1 touch-none overflow-hidden rounded border border-fuchsia-200/40 bg-gradient-to-r from-fuchsia-700/80 to-violet-600/70 text-[10px] font-medium leading-7 text-fuchsia-50 ${manualMode && !lockedTracks.title ? 'cursor-grab active:cursor-grabbing' : ''} ${mark.id === selectedVfxMarkId ? 'ring-2 ring-inset ring-white' : ''}`} style={{ left: `${left}%`, width: `${clipWidth}%`, minWidth: 22 }}>
                <span className="pointer-events-none absolute inset-y-0 left-3 right-3 truncate">{titleName}</span>
                {mark.id === selectedVfxMarkId && mark.keyframes?.filter((frame) => frame.time >= mark.time && frame.time <= mark.time + titleDuration).map((frame, index) => <span key={`${mark.id}-key-${index}`} aria-hidden="true" className="pointer-events-none absolute top-1/2 z-[5] h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-white bg-white shadow-[0_0_4px_rgba(255,255,255,0.9)]" style={{ left: `${Math.max(0, Math.min(100, (frame.time - mark.time) / titleDuration * 100))}%` }} />)}
                <button type="button" aria-label={language === 'es' ? 'Recortar inicio del título' : 'Trim title start'} onPointerDown={(event) => beginEdge(event, 'title', mark.id, 'start')} onPointerMove={moveEdge} onPointerUp={finishDrag} onPointerCancel={finishDrag} className="absolute inset-y-0 left-0 z-10 w-2 cursor-ew-resize bg-fuchsia-200/80 hover:bg-white" />
                <button type="button" aria-label={language === 'es' ? 'Recortar final del título' : 'Trim title end'} onPointerDown={(event) => beginEdge(event, 'title', mark.id, 'end')} onPointerMove={moveEdge} onPointerUp={finishDrag} onPointerCancel={finishDrag} className="absolute inset-y-0 right-0 z-10 w-2 cursor-ew-resize bg-fuchsia-200/80 hover:bg-white" />
              </div>;
            })}
            {hasVideo && <div className="pointer-events-none absolute inset-y-0 z-20 w-px bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]" style={{ left: `${progress}%` }} />}
          </div>
        </div>

        {/* Track A1: Audio / Music */}
        <div className="flex items-stretch gap-1.5">
          <div className="flex w-[4.75rem] flex-shrink-0 items-center justify-between gap-0.5 rounded-md border border-night-700 bg-night-950/85 px-1.5 text-[10px] text-cyan-200">
            <span className="flex items-center gap-0.5 font-mono font-semibold"><Music2 className="h-3 w-3" />A1</span>
            <span className="flex items-center">
              <button type="button" onClick={() => toggleTrackLock('audio')} title={lockedTracks.audio ? 'Desbloquear audio' : 'Bloquear audio'} aria-label="Bloquear pista audio" className={`rounded p-0.5 transition hover:bg-night-700 ${lockedTracks.audio ? 'text-amber-300' : 'text-gray-500 hover:text-gray-200'}`}>
                {lockedTracks.audio ? <Lock className="h-2.5 w-2.5" /> : <Unlock className="h-2.5 w-2.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (audioTrack) {
                    if (onToggleAudioMute) onToggleAudioMute();
                    else {
                      const next = !effectiveAudioMuted;
                      setLocalAudioMuted(next);
                      onAudioVolumeChange(next ? 0 : 100);
                    }
                  } else if (onToggleVideoMute) {
                    onToggleVideoMute();
                  } else {
                    onVideoVolumeChange(videoVolume > 0 ? 0 : 100);
                  }
                }}
                title={language === 'es' ? 'Silenciar / Activar sonido' : 'Mute / Unmute'}
                aria-label="Silenciar pista audio"
                className={`rounded p-0.5 transition hover:bg-night-700 ${(audioTrack ? effectiveAudioMuted || audioTrack.volume === 0 : videoVolume === 0) ? 'text-red-300' : 'text-gray-300 hover:text-white'}`}
              >
                {(audioTrack ? effectiveAudioMuted || audioTrack.volume === 0 : videoVolume === 0) ? <VolumeX className="h-2.5 w-2.5" /> : <Volume2 className="h-2.5 w-2.5" />}
              </button>
            </span>
          </div>
          <div onPointerDown={(event) => beginScrub(event, true)} onPointerMove={moveScrub} onPointerUp={finishScrub} onPointerCancel={finishScrub} onDragOver={(event) => event.preventDefault()} onDragEnter={(event) => { event.preventDefault(); setDropTarget('music'); }} onDragLeave={(event) => { if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDropTarget(null); }} onDrop={(event) => onDrop(event, 'music')} className={`min-w-0 flex-1 rounded-md border px-3 py-1.5 transition-colors ${dropTarget === 'music' ? 'border-neon-cyan bg-neon-cyan/10' : 'border-night-600 bg-night-850'}`}>
            {!audioTrack ? <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-gray-400 transition hover:text-white"><Plus className="h-3.5 w-3.5 text-neon-cyan"/><Music2 className="h-3.5 w-3.5"/>{language === 'es' ? 'Agregar Audio / Música' : 'Add Audio / Music'}<input type="file" accept="audio/*" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) onAudioSelect(file); event.target.value = ''; }}/></label> : <div className="space-y-1.5">
              <div className="flex min-w-0 items-center gap-2"><Music2 className="h-3.5 w-3.5 flex-shrink-0 text-neon-cyan"/><span className="min-w-0 flex-1 truncate text-xs font-medium text-cyan-100">{audioTrack.name}</span><label className="flex w-32 flex-shrink-0 items-center gap-1 text-[10px] text-gray-400"><Volume2 className="h-3 w-3"/><input type="range" min="0" max="200" value={audioTrack.volume} onChange={(event) => onAudioVolumeChange(Number(event.target.value))} aria-label={language === 'es' ? 'Volumen de música' : 'Music volume'} className="min-w-0 flex-1 accent-cyan-400"/><span className="w-8 text-right">{audioTrack.volume}%</span></label><label className="flex flex-shrink-0 items-center gap-1 text-[10px] text-gray-400">{language === 'es' ? 'Inicio' : 'Start'}<input type="number" min="0" max={editDuration} step="0.1" value={audioTrack.startOffset} onChange={(event) => onAudioOffsetChange(Number(event.target.value))} aria-label={language === 'es' ? 'Desfase inicial del audio en segundos' : 'Audio start offset in seconds'} className="w-14 rounded border border-night-600 bg-night-900 px-1.5 py-1 text-xs text-white outline-none focus:border-neon-cyan"/>s</label><button onClick={onAudioRemove} aria-label={language === 'es' ? 'Quitar pista de audio' : 'Remove audio track'} className="rounded p-1 text-gray-500 hover:text-red-300"><X className="h-3.5 w-3.5"/></button></div>
              <div ref={audioLaneRef} onPointerDown={(event) => beginScrub(event, true)} onPointerMove={moveScrub} onPointerUp={finishScrub} onPointerCancel={finishScrub} className="relative h-7 touch-none overflow-hidden rounded border border-night-700 bg-night-900">{clips.map((clip, index) => {
                const left = editDuration > 0 ? clip.start / editDuration * 100 : 0;
                const width = editDuration > 0 ? (clip.end - clip.start) / editDuration * 100 : 100;
                const selected = clip.id === selectedAudioClipId;
                return <div key={clip.id} onClick={() => onSelectAudioClip(clip.id)} onPointerDown={(event) => beginDrag(event, 'audio', clip.id, clip.start)} onPointerMove={moveDrag} onPointerUp={finishDrag} onPointerCancel={finishDrag} className={`absolute inset-y-0 touch-none overflow-hidden rounded bg-gradient-to-r from-cyan-700/80 to-neon-blue/60 text-[10px] leading-7 text-cyan-50 ${manualMode && !lockedTracks.audio ? 'cursor-grab active:cursor-grabbing' : ''} ${selected ? 'ring-2 ring-inset ring-white' : ''}`} style={{ left: `${left}%`, width: `${width}%`, minWidth: 14 }} title={`${clip.start.toFixed(2)}s–${clip.end.toFixed(2)}s`}>
                  <span className="pointer-events-none absolute inset-y-0 left-3 truncate">{language === 'es' ? 'Música' : 'Music'} {index + 1}</span><button type="button" aria-label={language === 'es' ? 'Recortar inicio del audio' : 'Trim audio start'} onPointerDown={(event) => beginEdge(event, 'audio', clip.id, 'start')} onPointerMove={moveEdge} onPointerUp={finishDrag} onPointerCancel={finishDrag} className="absolute inset-y-0 left-0 z-10 w-2 cursor-ew-resize bg-cyan-300/80"/><button type="button" aria-label={language === 'es' ? 'Recortar final del audio' : 'Trim audio end'} onPointerDown={(event) => beginEdge(event, 'audio', clip.id, 'end')} onPointerMove={moveEdge} onPointerUp={finishDrag} onPointerCancel={finishDrag} className="absolute inset-y-0 right-0 z-10 w-2 cursor-ew-resize bg-cyan-300/80"/>
                </div>;
              })}<div className="pointer-events-none absolute inset-y-0 z-10 w-px bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]" style={{ left: `${editProgress}%` }}/></div>
            </div>}
          </div>
        </div>
      </div>

      {contextMenu && (
        <div
          role="menu"
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed z-[220] w-52 overflow-hidden rounded-lg border border-night-600 bg-night-900/95 p-1 text-xs text-gray-200 shadow-2xl shadow-black/80 backdrop-blur"
          style={{ left: `${contextMenu.x}px`, top: `${contextMenu.y}px` }}
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => { setContextMenu(null); onSplit(); }}
            className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left transition hover:bg-night-700 hover:text-white"
          >
            <span className="flex items-center gap-2"><Scissors className="h-3.5 w-3.5 text-neon-cyan" />{language === 'es' ? 'Dividir efecto' : 'Split effect'}</span>
            <kbd className="text-[10px] text-gray-500">Ctrl+B</kbd>
          </button>
          {onCut && (
            <button
              type="button"
              role="menuitem"
              onClick={() => { setContextMenu(null); onCut(); }}
              className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left transition hover:bg-night-700 hover:text-white"
            >
              <span className="flex items-center gap-2"><Scissors className="h-3.5 w-3.5 text-amber-300" />{language === 'es' ? 'Cortar efecto' : 'Cut effect'}</span>
              <kbd className="text-[10px] text-gray-500">Ctrl+X</kbd>
            </button>
          )}
          {onCopy && (
            <button
              type="button"
              role="menuitem"
              onClick={() => { setContextMenu(null); onCopy(); }}
              className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left transition hover:bg-night-700 hover:text-white"
            >
              <span className="flex items-center gap-2"><Copy className="h-3.5 w-3.5 text-cyan-300" />{language === 'es' ? 'Copiar efecto' : 'Copy effect'}</span>
              <kbd className="text-[10px] text-gray-500">Ctrl+C</kbd>
            </button>
          )}
          {onPaste && (
            <button
              type="button"
              role="menuitem"
              disabled={!canPaste}
              onClick={() => { setContextMenu(null); onPaste(); }}
              className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left transition hover:bg-night-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span className="flex items-center gap-2"><ClipboardPaste className="h-3.5 w-3.5 text-emerald-300" />{language === 'es' ? 'Pegar efecto' : 'Paste effect'}</span>
              <kbd className="text-[10px] text-gray-500">Ctrl+V</kbd>
            </button>
          )}
          {onDuplicate && (
            <button
              type="button"
              role="menuitem"
              onClick={() => { setContextMenu(null); onDuplicate(); }}
              className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left transition hover:bg-night-700 hover:text-white"
            >
              <span className="flex items-center gap-2"><CopyPlus className="h-3.5 w-3.5 text-violet-300" />{language === 'es' ? 'Duplicar efecto' : 'Duplicate effect'}</span>
              <kbd className="text-[10px] text-gray-500">Ctrl+D</kbd>
            </button>
          )}
          <div className="my-1 border-t border-night-700" />
          <button
            type="button"
            role="menuitem"
            onClick={() => { setContextMenu(null); onDeleteSelected(); }}
            className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-red-300 transition hover:bg-red-950/60 hover:text-red-200"
          >
            <span className="flex items-center gap-2"><Trash2 className="h-3.5 w-3.5" />{language === 'es' ? 'Eliminar efecto' : 'Delete effect'}</span>
            <kbd className="text-[10px] text-red-300/60">Del</kbd>
          </button>
        </div>
      )}
    </div>
  );
}
