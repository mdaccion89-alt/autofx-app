import { useRef } from 'react';
import { Film, Sparkles, Video, Trash2, Scissors, Music2, Volume2, X, Plus } from 'lucide-react';
import { FILTERS, OVERLAYS, type FilterId, type OverlayId } from '../fx/definitions';
import { vfxColor, vfxLabel, type VfxMark } from '../fx/vfx';

export interface VideoSegment {
  id: number;
  start: number;
  end: number;
}

export interface TimelineAudioTrack {
  name: string;
  volume: number;
  startOffset: number;
  duration: number;
}

interface TimelineProps {
  hasVideo: boolean;
  videoName: string;
  duration: number;
  currentTime: number;
  activeFilter: FilterId;
  activeOverlay: OverlayId;
  vfxMarks: VfxMark[];
  onClearVfx: () => void;
  onSelectVfxMark: (id: number) => void;
  selectedVfxMarkId: number | null;
  segments: VideoSegment[];
  selectedSegmentId: number | null;
  manualMode: boolean;
  editDuration: number;
  editCurrentTime: number;
  onSplit: () => void;
  onDeleteSegment: () => void;
  onSelectSegment: (id: number) => void;
  onTrimSegment: (id: number, edge: 'start' | 'end', time: number) => void;
  onMoveSegment: (id: number, start: number) => void;
  onMoveVfxMark: (id: number, time: number) => void;
  audioTrack: TimelineAudioTrack | null;
  onAudioSelect: (file: File) => void;
  onAudioRemove: () => void;
  onAudioVolumeChange: (volume: number) => void;
  onAudioOffsetChange: (offset: number) => void;
}

interface TrimDrag {
  id: number;
  edge: 'start' | 'end';
  pointerId: number;
}

interface TimelineDrag {
  kind: 'segment' | 'audio' | 'vfx';
  id: number;
  pointerId: number;
  grabOffset: number;
}

function effectLabel(id: FilterId | OverlayId): string {
  return [...FILTERS, ...OVERLAYS].find((d) => d.id === id)?.label ?? id;
}

export default function Timeline({
  hasVideo,
  videoName,
  duration,
  currentTime,
  activeFilter,
  activeOverlay,
  vfxMarks,
  onClearVfx,
  onSelectVfxMark,
  selectedVfxMarkId,
  segments,
  selectedSegmentId,
  manualMode,
  editDuration,
  editCurrentTime,
  onSplit,
  onDeleteSegment,
  onSelectSegment,
  onTrimSegment,
  onMoveSegment,
  onMoveVfxMark,
  audioTrack,
  onAudioSelect,
  onAudioRemove,
  onAudioVolumeChange,
  onAudioOffsetChange,
}: TimelineProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const vfxLaneRef = useRef<HTMLDivElement | null>(null);
  const audioLaneRef = useRef<HTMLDivElement | null>(null);
  const trimDragRef = useRef<TrimDrag | null>(null);
  const timelineDragRef = useRef<TimelineDrag | null>(null);
  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const editProgress = editDuration > 0 ? Math.min(100, (editCurrentTime / editDuration) * 100) : 0;
  const canSplit = segments.some((segment) => currentTime > segment.start + 0.04 && currentTime < segment.end - 0.04);

  const beginTrim = (event: React.PointerEvent<HTMLButtonElement>, segmentId: number, edge: 'start' | 'end') => {
    if (!manualMode) return;
    event.preventDefault();
    event.stopPropagation();
    trimDragRef.current = { id: segmentId, edge, pointerId: event.pointerId };
    onSelectSegment(segmentId);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveTrim = (event: React.PointerEvent<HTMLButtonElement>) => {
    const drag = trimDragRef.current;
    const lane = trackRef.current;
    if (!manualMode || !drag || drag.pointerId !== event.pointerId || !lane || duration <= 0) return;
    const rect = lane.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    onTrimSegment(drag.id, drag.edge, ratio * duration);
  };

  const finishTrim = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (trimDragRef.current?.pointerId === event.pointerId) trimDragRef.current = null;
  };

  const beginTimelineDrag = (event: React.PointerEvent<HTMLElement>, kind: TimelineDrag['kind'], id: number, start: number) => {
    const interactiveTarget = (event.target as HTMLElement).closest(kind === 'segment' ? 'button, input, label' : 'input, label');
    if (!manualMode || event.button !== 0 || interactiveTarget) return;
    const lane = kind === 'audio' ? audioLaneRef.current : kind === 'vfx' ? vfxLaneRef.current : trackRef.current;
    const laneDuration = kind === 'audio' ? editDuration : duration;
    if (!lane || laneDuration <= 0) return;
    const rect = lane.getBoundingClientRect();
    const pointerTime = Math.max(0, Math.min(laneDuration, ((event.clientX - rect.left) / rect.width) * laneDuration));
    timelineDragRef.current = { kind, id, pointerId: event.pointerId, grabOffset: pointerTime - start };
    if (kind === 'segment') onSelectSegment(id);
    if (kind === 'vfx') onSelectVfxMark(id);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveTimelineDrag = (event: React.PointerEvent<HTMLElement>) => {
    const drag = timelineDragRef.current;
    if (!manualMode || !drag || drag.pointerId !== event.pointerId) return;
    const lane = drag.kind === 'audio' ? audioLaneRef.current : drag.kind === 'vfx' ? vfxLaneRef.current : trackRef.current;
    const laneDuration = drag.kind === 'audio' ? editDuration : duration;
    if (!lane || laneDuration <= 0) return;
    const rect = lane.getBoundingClientRect();
    const pointerTime = Math.max(0, Math.min(laneDuration, ((event.clientX - rect.left) / rect.width) * laneDuration));
    const nextStart = Math.max(0, Math.min(laneDuration, pointerTime - drag.grabOffset));
    if (drag.kind === 'segment') onMoveSegment(drag.id, nextStart);
    else if (drag.kind === 'vfx') onMoveVfxMark(drag.id, nextStart);
    else onAudioOffsetChange(nextStart);
  };

  const finishTimelineDrag = (event: React.PointerEvent<HTMLElement>) => {
    if (timelineDragRef.current?.pointerId === event.pointerId) timelineDragRef.current = null;
  };

  return (
    <div className="border-t border-night-700 bg-night-900/80 px-4 py-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-gray-400">
          <Video className="h-3.5 w-3.5 text-neon-blue" /> Línea de tiempo
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          {hasVideo && (
            <>
              <button
                onClick={onSplit}
                disabled={!canSplit}
                className="flex items-center gap-1.5 rounded-md border border-night-600 bg-night-800 px-2.5 py-1 text-[11px] font-medium text-gray-300 transition hover:border-neon-cyan/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Scissors className="h-3 w-3" /> Split / Cortar
              </button>
              <button
                onClick={onDeleteSegment}
                disabled={selectedSegmentId === null}
                className="flex items-center gap-1.5 rounded-md border border-red-500/30 bg-red-950/30 px-2.5 py-1 text-[11px] font-medium text-red-300 transition hover:border-red-400 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Trash2 className="h-3 w-3" /> Eliminar clip
              </button>
            </>
          )}
          {vfxMarks.length > 0 && (
            <button
              onClick={onClearVfx}
              className="flex items-center gap-1.5 rounded-md border border-red-500/40 bg-red-950/40 px-2.5 py-1 text-[11px] font-medium text-red-300 transition hover:border-red-400 hover:text-red-200"
            >
              <Trash2 className="h-3 w-3" /> Limpiar VFX ({vfxMarks.length})
            </button>
          )}
          {hasVideo && (
            <span className="font-mono text-[11px] text-gray-500">
              {videoName.length > 28 ? `…${videoName.slice(-26)}` : videoName}
            </span>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <div ref={trackRef} className="relative h-10 overflow-hidden rounded-md border border-night-600 bg-night-800">
          {hasVideo ? (
            segments.map((segment, index) => {
              const left = duration > 0 ? (segment.start / duration) * 100 : 0;
              const width = duration > 0 ? ((segment.end - segment.start) / duration) * 100 : 0;
              const selected = segment.id === selectedSegmentId;
              return (
                <div
                  key={segment.id}
                  onClick={() => onSelectSegment(segment.id)}
                  onPointerDown={(event) => beginTimelineDrag(event, 'segment', segment.id, segment.start)}
                  onPointerMove={moveTimelineDrag}
                  onPointerUp={finishTimelineDrag}
                  onPointerCancel={finishTimelineDrag}
                  className={`absolute inset-y-0 touch-none overflow-hidden border-r border-night-950 bg-gradient-to-r from-night-700 via-night-600 to-night-700 ${manualMode ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'} ${selected ? 'ring-2 ring-inset ring-neon-cyan' : 'hover:brightness-125'}`}
                  style={{ left: `${left}%`, width: `${width}%`, minWidth: '12px' }}
                  title={`Clip ${index + 1}: ${segment.start.toFixed(2)}s – ${segment.end.toFixed(2)}s. Arrastra los bordes para recortar.`}
                >
                  <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center gap-2 overflow-hidden text-[11px] font-medium text-gray-200">
                    {index === 0 && <Film className="h-3.5 w-3.5 flex-shrink-0 text-neon-cyan" />}
                    <span className="truncate">Clip {index + 1}</span>
                  </span>
                  <button
                    type="button"
                    aria-label={`Recortar inicio del clip ${index + 1}`}
                    onPointerDown={(event) => beginTrim(event, segment.id, 'start')}
                    onPointerMove={moveTrim}
                    onPointerUp={finishTrim}
                    onPointerCancel={finishTrim}
                    className="absolute inset-y-0 left-0 z-10 w-2 cursor-ew-resize bg-neon-cyan/80 hover:bg-white"
                  />
                  <button
                    type="button"
                    aria-label={`Recortar final del clip ${index + 1}`}
                    onPointerDown={(event) => beginTrim(event, segment.id, 'end')}
                    onPointerMove={moveTrim}
                    onPointerUp={finishTrim}
                    onPointerCancel={finishTrim}
                    className="absolute inset-y-0 right-0 z-10 w-2 cursor-ew-resize bg-neon-cyan/80 hover:bg-white"
                  />
                </div>
              );
            })
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-gray-600">Sube un video para comenzar</div>
          )}
          {hasVideo && (
            <div className="pointer-events-none absolute inset-y-0 z-20 w-0.5 bg-neon-violet shadow-neon-sm" style={{ left: `${progress}%` }} />
          )}
        </div>

        <div className="relative h-8 overflow-hidden rounded-md border border-night-600 bg-night-850">
          {hasVideo ? (
            <div className="flex h-full items-center gap-2 px-3">
              <Sparkles className="h-3.5 w-3.5 flex-shrink-0 text-neon-pink" />
              <span className="truncate text-xs text-gray-300">
                Efecto: {effectLabel(activeFilter)}
                {(activeFilter !== 'none' || activeOverlay !== 'none') && ' + '}
                {activeOverlay !== 'none' && effectLabel(activeOverlay)}
              </span>
            </div>
          ) : (
            <div className="flex h-full items-center justify-center text-[11px] text-gray-600">Sin efectos</div>
          )}
        </div>

        <div ref={vfxLaneRef} className="relative h-8 overflow-hidden rounded-md border border-night-600 bg-night-850">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-gray-500">VFX</span>
          {duration > 0 && vfxMarks.map((mark) => {
            const left = `${Math.min(100, (mark.time / duration) * 100)}%`;
            const selected = mark.id === selectedVfxMarkId;
            return (
              <button
                key={mark.id}
                title={`${vfxLabel(mark.vfx)} @ ${mark.time.toFixed(2)}s — clic para seleccionar, Supr para borrar`}
                onClick={() => onSelectVfxMark(mark.id)}
                onPointerDown={(event) => beginTimelineDrag(event, 'vfx', mark.id, mark.time)}
                onPointerMove={moveTimelineDrag}
                onPointerUp={finishTimelineDrag}
                onPointerCancel={finishTimelineDrag}
                className={`absolute top-1 h-6 w-3 touch-none -translate-x-1/2 rounded-sm transition ${manualMode ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'} ${selected ? 'ring-2 ring-white' : 'hover:scale-y-110'}`}
                style={{ left, backgroundColor: vfxColor(mark.vfx) }}
              />
            );
          })}
          {vfxMarks.length === 0 && (
            <span className="absolute left-12 top-1/2 -translate-y-1/2 text-[11px] text-gray-600">
              {hasVideo ? 'Selecciona un efecto VFX y haz clic en el video para marcarlo aquí' : 'Sin marcas VFX'}
            </span>
          )}
        </div>

        <div className="rounded-md border border-night-600 bg-night-850 px-3 py-2">
          {!audioTrack ? (
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-gray-400 transition hover:text-white">
              <Plus className="h-3.5 w-3.5 text-neon-cyan" />
              <Music2 className="h-3.5 w-3.5" /> Agregar Audio / Música
              <input
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) onAudioSelect(file);
                  event.target.value = '';
                }}
              />
            </label>
          ) : (
            <div className="space-y-2">
              <div className="flex min-w-0 items-center gap-2">
                <Music2 className="h-3.5 w-3.5 flex-shrink-0 text-neon-cyan" />
                <span className="min-w-0 flex-1 truncate text-xs font-medium text-cyan-100">{audioTrack.name}</span>
                <button onClick={onAudioRemove} aria-label="Quitar pista de audio" className="rounded p-1 text-gray-500 hover:text-red-300">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <div ref={audioLaneRef} className="relative h-7 min-w-0 flex-1 overflow-hidden rounded border border-night-700 bg-night-900">
                  <div
                    onPointerDown={(event) => beginTimelineDrag(event, 'audio', 0, audioTrack.startOffset)}
                    onPointerMove={moveTimelineDrag}
                    onPointerUp={finishTimelineDrag}
                    onPointerCancel={finishTimelineDrag}
                    className={`absolute inset-y-0 touch-none rounded bg-gradient-to-r from-cyan-700/70 to-neon-blue/50 px-2 text-[10px] leading-7 text-cyan-50 ${manualMode ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'}`}
                    style={{
                      left: `${editDuration > 0 ? Math.min(100, (audioTrack.startOffset / editDuration) * 100) : 0}%`,
                      width: `${editDuration > 0 ? Math.max(1, Math.min(100, (Math.min(audioTrack.duration, Math.max(0, editDuration - audioTrack.startOffset)) / editDuration) * 100)) : 100}%`,
                    }}
                  >
                    Música
                  </div>
                  <div className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-neon-violet" style={{ left: `${editProgress}%` }} />
                </div>
                <label className="flex w-28 flex-shrink-0 items-center gap-1 text-[10px] text-gray-400">
                  <Volume2 className="h-3 w-3" />
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={audioTrack.volume}
                    onChange={(event) => onAudioVolumeChange(Number(event.target.value))}
                    aria-label="Volumen de audio"
                    className="min-w-0 flex-1 accent-cyan-400"
                  />
                </label>
                <label className="flex flex-shrink-0 items-center gap-1 text-[10px] text-gray-400">
                  Inicio
                  <input
                    type="number"
                    min="0"
                    max={editDuration}
                    step="0.1"
                    value={audioTrack.startOffset}
                    onChange={(event) => onAudioOffsetChange(Number(event.target.value))}
                    aria-label="Desfase inicial del audio en segundos"
                    className="w-14 rounded border border-night-600 bg-night-900 px-1.5 py-1 text-xs text-white outline-none focus:border-neon-cyan"
                  />
                  s
                </label>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
