import type { VfxKeyframe, VfxMark } from './vfx.ts';
import type { MochaQuad, MochaQuadKeyframe, MochaTrackRecord } from './mochaOpenCvTracker.ts';

export interface MochaExchangeSource {
  width: number;
  height: number;
  frameRate: number;
}

export interface MochaExchangeDocument {
  format: 'autofx-mocha-track';
  version: 1;
  source: MochaExchangeSource;
  effect: string;
  mochaTrack?: MochaTrackRecord;
  transformKeyframes: VfxKeyframe[];
}

export interface ParsedMochaTrack {
  format: 'autofx-json' | 'after-effects-keyframes' | 'after-effects-jsx' | 'csv';
  source: MochaExchangeSource;
  mochaTrack?: MochaTrackRecord;
  transformKeyframes: VfxKeyframe[];
}

export interface MochaImportFallback {
  width?: number;
  height?: number;
  frameRate?: number;
}

type JsonRecord = Record<string, unknown>;
type CornerName = 'upperLeft' | 'upperRight' | 'lowerRight' | 'lowerLeft';

const DEFAULT_SOURCE: MochaExchangeSource = { width: 1280, height: 720, frameRate: 30 };
const MAX_TRACK_SAMPLES = 20_000;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function finite(value: unknown): number | null {
  const number = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(number) ? number : null;
}

function sourceFrom(value: unknown, fallback: MochaImportFallback = {}): MochaExchangeSource {
  const source = isRecord(value) ? value : {};
  return {
    width: Math.max(1, Math.round(finite(source.width) ?? fallback.width ?? DEFAULT_SOURCE.width)),
    height: Math.max(1, Math.round(finite(source.height) ?? fallback.height ?? DEFAULT_SOURCE.height)),
    frameRate: Math.max(1, Math.min(240, finite(source.frameRate) ?? fallback.frameRate ?? DEFAULT_SOURCE.frameRate)),
  };
}

function readQuad(value: unknown): MochaQuad | null {
  if (!Array.isArray(value) || value.length !== 4) return null;
  const points = value.map((item) => {
    if (Array.isArray(item)) {
      const x = finite(item[0]);
      const y = finite(item[1]);
      return x === null || y === null ? null : { x, y };
    }
    if (!isRecord(item)) return null;
    const x = finite(item.x);
    const y = finite(item.y);
    return x === null || y === null ? null : { x, y };
  });
  return points.every((point) => point !== null) ? points as MochaQuad : null;
}

function sanitizeMochaTrack(value: unknown): MochaTrackRecord | null {
  if (!isRecord(value) || !Array.isArray(value.keyframes)) return null;
  const rows: MochaQuadKeyframe[] = [];
  for (const item of value.keyframes.slice(0, MAX_TRACK_SAMPLES)) {
    if (!isRecord(item)) continue;
    const time = finite(item.time);
    const quad = readQuad(item.quad);
    if (time === null || !quad) continue;
    rows.push({ time: Math.max(0, time), quad, trackedPoints: Math.max(4, Math.round(finite(item.trackedPoints) ?? 4)) });
  }
  rows.sort((a, b) => a.time - b.time);
  const uniqueRows = rows.filter((row, index) => index === 0 || row.time - (rows[index - 1]?.time ?? row.time) > 0.0001);
  const initialQuad = readQuad(value.initialQuad) ?? uniqueRows[0]?.quad;
  if (!initialQuad || uniqueRows.length === 0) return null;
  const anchorTime = finite(value.anchorTime) ?? uniqueRows[0]!.time;
  const engine = value.engine === 'opencv' ? 'opencv' : 'js';
  const trackedPoints = Math.max(4, Math.round(finite(value.trackedPoints) ?? uniqueRows[0]!.trackedPoints));
  return {
    initialQuad,
    keyframes: uniqueRows,
    anchorTime: Math.max(0, anchorTime),
    status: value.status === 'lost' ? 'lost' : 'paused',
    trackedPoints,
    ...(typeof value.lostReason === 'string' ? { lostReason: value.lostReason.slice(0, 500) } : {}),
    engine,
  };
}

function sanitizeTransformKeyframes(value: unknown): VfxKeyframe[] {
  if (!Array.isArray(value)) return [];
  const rows: VfxKeyframe[] = [];
  for (const item of value.slice(0, MAX_TRACK_SAMPLES)) {
    if (!isRecord(item)) continue;
    const time = finite(item.time);
    const x = finite(item.x);
    const y = finite(item.y);
    if (time === null || x === null || y === null) continue;
    const scale = finite(item.scale);
    const rotation = finite(item.rotation);
    const affine = Array.isArray(item.affine) && item.affine.length === 4
      ? item.affine.map(finite)
      : null;
    rows.push({
      time: Math.max(0, time), x, y,
      ...(scale === null ? {} : { scale }),
      ...(rotation === null ? {} : { rotation }),
      ...(affine?.every((value): value is number => value !== null) ? { affine: affine as [number, number, number, number] } : {}),
    });
  }
  rows.sort((a, b) => a.time - b.time);
  return rows.filter((row, index) => index === 0 || row.time - (rows[index - 1]?.time ?? row.time) > 0.0001);
}

function decodeJsonTracking(value: unknown, fallback: MochaImportFallback, format: ParsedMochaTrack['format']): ParsedMochaTrack {
  if (!isRecord(value)) throw new Error('El archivo no contiene un objeto de tracking válido.');
  const source = sourceFrom(value.source, fallback);
  const trackValue = value.mochaTrack
    ?? (isRecord(value.track) ? value.track.mochaTrack ?? value.track.record : undefined)
    ?? value.record;
  const mochaTrack = sanitizeMochaTrack(trackValue);
  const transformValue = value.transformKeyframes
    ?? value.keyframes
    ?? (isRecord(value.track) ? value.track.transformKeyframes : undefined);
  const transformKeyframes = sanitizeTransformKeyframes(transformValue);
  if (!mochaTrack && transformKeyframes.length === 0) {
    throw new Error('No encontré un track planar de 4 esquinas ni keyframes Position/Scale/Rotation.');
  }
  return {
    format,
    source,
    ...(mochaTrack ? { mochaTrack } : {}),
    transformKeyframes,
  };
}

function sectionFromLine(line: string): 'position' | 'scale' | 'rotation' | CornerName | null {
  const normalized = line.trim().toLowerCase().replace(/[^a-z]/g, '');
  if (normalized === 'position' || normalized.endsWith('transformposition')) return 'position';
  if (normalized === 'scale' || normalized.endsWith('transformscale')) return 'scale';
  if (normalized === 'rotation' || normalized.endsWith('zrotation') || normalized.endsWith('transformrotation')) return 'rotation';
  if (normalized.endsWith('upperleft') || normalized === 'topleft') return 'upperLeft';
  if (normalized.endsWith('upperright') || normalized === 'topright') return 'upperRight';
  if (normalized.endsWith('lowerright') || normalized === 'bottomright') return 'lowerRight';
  if (normalized.endsWith('lowerleft') || normalized === 'bottomleft') return 'lowerLeft';
  return null;
}

function numbersOnLine(line: string): number[] {
  const cells = line.trim().replace(/^[,;]+|[,;]+$/g, '').split(/[\t,; ]+/).filter(Boolean);
  if (cells.length < 2) return [];
  const values = cells.map((cell) => Number(cell.replace(/px$/i, '')));
  if (values.some((value) => !Number.isFinite(value))) return [];
  return values;
}

function buildQuadTrack(rows: Map<number, Partial<Record<CornerName, { x: number; y: number }>>>): MochaTrackRecord | null {
  const keyframes: MochaQuadKeyframe[] = [];
  for (const [time, corners] of [...rows.entries()].sort((a, b) => a[0] - b[0])) {
    const ordered = [corners.upperLeft, corners.upperRight, corners.lowerRight, corners.lowerLeft];
    if (ordered.every((point): point is { x: number; y: number } => !!point)) {
      keyframes.push({ time: Math.max(0, time), quad: ordered as MochaQuad, trackedPoints: 4 });
    }
  }
  if (keyframes.length === 0) return null;
  return {
    initialQuad: keyframes[0]!.quad,
    keyframes,
    anchorTime: keyframes[0]!.time,
    status: 'paused',
    trackedPoints: 4,
    engine: 'js',
  };
}

function parseCsv(text: string, fallback: MochaImportFallback): ParsedMochaTrack | null {
  const lines = text.split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2) return null;
  const delimiter = lines[0]!.includes('\t') ? '\t' : lines[0]!.includes(';') ? ';' : ',';
  const headers = lines[0]!.split(delimiter).map((value) => value.trim().toLowerCase());
  const timeIndex = headers.findIndex((value) => /^(time|seconds|second|frame|frames|t)$/.test(value));
  const xIndex = headers.findIndex((value) => /^(x|position x|x pixels)$/.test(value));
  const yIndex = headers.findIndex((value) => /^(y|position y|y pixels)$/.test(value));
  if (timeIndex < 0 || xIndex < 0 || yIndex < 0) return null;
  const scaleIndex = headers.findIndex((value) => value === 'scale' || value === 'scale x');
  const rotationIndex = headers.findIndex((value) => value === 'rotation' || value === 'z rotation');
  const source = sourceFrom(null, fallback);
  const frameTime = /frame/.test(headers[timeIndex]!) ? 1 / source.frameRate : 1;
  const transformKeyframes = lines.slice(1, MAX_TRACK_SAMPLES + 1).flatMap((line): VfxKeyframe[] => {
    const cells = line.split(delimiter).map((cell) => Number(cell.trim()));
    const time = cells[timeIndex];
    const x = cells[xIndex];
    const y = cells[yIndex];
    if (![time, x, y].every(Number.isFinite)) return [];
    const scale = scaleIndex >= 0 ? cells[scaleIndex] : undefined;
    const rotation = rotationIndex >= 0 ? cells[rotationIndex] : undefined;
    return [{
      time: Math.max(0, time! * frameTime), x: x!, y: y!,
      ...(Number.isFinite(scale) ? { scale: scale! } : {}),
      ...(Number.isFinite(rotation) ? { rotation: rotation! } : {}),
    }];
  }).sort((a, b) => a.time - b.time);
  return transformKeyframes.length ? { format: 'csv', source, transformKeyframes } : null;
}

function parseAfterEffectsText(text: string, fallback: MochaImportFallback): ParsedMochaTrack {
  const fallbackSource = sourceFrom(null, fallback);
  const fpsMatch = text.match(/(?:Units Per Second|Frames Per Second|Frame Rate)\s*[\t:= ]+([\d.]+)/i);
  const widthMatch = text.match(/Source Width\s*[\t:= ]+([\d.]+)/i);
  const heightMatch = text.match(/Source Height\s*[\t:= ]+([\d.]+)/i);
  const source = sourceFrom({
    width: widthMatch?.[1] ? Number(widthMatch[1]) : fallbackSource.width,
    height: heightMatch?.[1] ? Number(heightMatch[1]) : fallbackSource.height,
    frameRate: fpsMatch?.[1] ? Number(fpsMatch[1]) : fallbackSource.frameRate,
  }, fallback);
  const timePerFrame = 1 / source.frameRate;
  const transformRows = new Map<number, Partial<VfxKeyframe>>();
  const quadRows = new Map<number, Partial<Record<CornerName, { x: number; y: number }>>>();
  let section: 'position' | 'scale' | 'rotation' | CornerName | null = null;
  let timeIsSeconds = false;
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (/^time\b/i.test(trimmed) && /\b(seconds?|s)\b/i.test(trimmed)) timeIsSeconds = true;
    const nextSection = sectionFromLine(trimmed);
    if (nextSection) {
      section = nextSection;
      continue;
    }
    if (!section) continue;
    const values = numbersOnLine(line);
    if (values.length < (section === 'rotation' ? 2 : 3)) continue;
    const seconds = Math.max(0, values[0]! * (timeIsSeconds ? 1 : timePerFrame));
    const x = values[1]!;
    const y = values[2]!;
    if (section === 'position') {
      const row = transformRows.get(seconds) ?? { time: seconds };
      row.x = x;
      row.y = y;
      transformRows.set(seconds, row);
    } else if (section === 'scale') {
      const row = transformRows.get(seconds) ?? { time: seconds };
      row.scale = ((x + y) / 2) / 100;
      transformRows.set(seconds, row);
    } else if (section === 'rotation') {
      const row = transformRows.get(seconds) ?? { time: seconds };
      row.rotation = x;
      transformRows.set(seconds, row);
    } else {
      const row = quadRows.get(seconds) ?? {};
      row[section] = { x, y };
      quadRows.set(seconds, row);
    }
  }
  const mochaTrack = buildQuadTrack(quadRows);
  const transformKeyframes = [...transformRows.values()]
    .filter((row): row is Partial<VfxKeyframe> & Pick<VfxKeyframe, 'time' | 'x' | 'y'> => Number.isFinite(row.time) && Number.isFinite(row.x) && Number.isFinite(row.y))
    .sort((a, b) => a.time - b.time)
    .map((row) => ({ ...row } as VfxKeyframe));
  if (!mochaTrack && transformKeyframes.length === 0) {
    throw new Error('No encontré datos de Corner Pin ni Position en el texto. Exporta desde Mocha Pro como “After Effects Corner Pin” o copia keyframes del panel Position.');
  }
  return {
    format: 'after-effects-keyframes',
    source,
    ...(mochaTrack ? { mochaTrack } : {}),
    transformKeyframes,
  };
}

/** Parses AutoFX JSON, After Effects keyframe text, and Mocha Pro Corner Pin data copied from AE. */
export function parseMochaTrackingData(text: string, fallback: MochaImportFallback = {}): ParsedMochaTrack {
  const trimmed = text.trim();
  if (!trimmed) throw new Error('El archivo de tracking está vacío.');
  if (trimmed.length > 20_000_000) throw new Error('El archivo de tracking supera el límite de 20 MB.');

  const embedded = trimmed.match(/AUTOFX_TRACK_JSON_BEGIN\s*([\s\S]*?)\s*AUTOFX_TRACK_JSON_END/);
  if (embedded?.[1]) {
    try {
      return decodeJsonTracking(JSON.parse(embedded[1]), fallback, 'after-effects-jsx');
    } catch (error) {
      if (error instanceof Error && error.message.startsWith('No encontré')) throw error;
      throw new Error('El bloque AutoFX incluido en el JSX no es JSON válido.');
    }
  }

  try {
    const json = JSON.parse(trimmed) as unknown;
    return decodeJsonTracking(json, fallback, 'autofx-json');
  } catch (error) {
    if (error instanceof Error && !error.message.includes('Unexpected token') && !error.message.includes('JSON')) throw error;
  }

  const csv = parseCsv(trimmed, fallback);
  if (csv) return csv;
  return parseAfterEffectsText(trimmed, fallback);
}

export function mapMochaPointToCanvas(
  point: { x: number; y: number },
  sourceWidth: number,
  sourceHeight: number,
  targetWidth: number,
  targetHeight: number,
): { x: number; y: number } {
  const sourceAspect = sourceWidth / Math.max(1, sourceHeight);
  const targetAspect = targetWidth / Math.max(1, targetHeight);
  const normalizedX = point.x / Math.max(1, sourceWidth);
  const normalizedY = point.y / Math.max(1, sourceHeight);
  if (sourceAspect > targetAspect) {
    const visibleWidth = targetAspect / sourceAspect;
    return { x: ((normalizedX - (1 - visibleWidth) / 2) / visibleWidth) * targetWidth, y: normalizedY * targetHeight };
  }
  if (sourceAspect < targetAspect) {
    const visibleHeight = sourceAspect / targetAspect;
    return { x: normalizedX * targetWidth, y: ((normalizedY - (1 - visibleHeight) / 2) / visibleHeight) * targetHeight };
  }
  return { x: normalizedX * targetWidth, y: normalizedY * targetHeight };
}

export function mapMochaTrackToCanvas(
  track: MochaTrackRecord,
  source: Pick<MochaExchangeSource, 'width' | 'height'>,
  target: Pick<MochaExchangeSource, 'width' | 'height'>,
): MochaTrackRecord {
  const mapQuad = (quad: MochaQuad): MochaQuad => quad.map((point) => mapMochaPointToCanvas(
    point, source.width, source.height, target.width, target.height,
  )) as MochaQuad;
  return {
    ...track,
    initialQuad: mapQuad(track.initialQuad),
    keyframes: track.keyframes.map((frame) => ({ ...frame, quad: mapQuad(frame.quad) })),
  };
}

export function mapTransformKeyframesToCanvas(
  keyframes: VfxKeyframe[],
  source: Pick<MochaExchangeSource, 'width' | 'height'>,
  target: Pick<MochaExchangeSource, 'width' | 'height'>,
): VfxKeyframe[] {
  return keyframes.map((frame) => {
    const point = mapMochaPointToCanvas(frame, source.width, source.height, target.width, target.height);
    return { ...frame, x: point.x, y: point.y };
  });
}

export function createMochaExchangeDocument(
  mark: VfxMark,
  source: MochaExchangeSource,
): MochaExchangeDocument {
  const mochaTrack = mark.mochaTrack ? sanitizeMochaTrack(mark.mochaTrack) : null;
  const transforms = mark.keyframes?.length
    ? mark.keyframes
    : [{ time: mark.time, x: mark.x, y: mark.y, scale: mark.scale ?? 1, rotation: mark.rotation ?? 0 }];
  return {
    format: 'autofx-mocha-track',
    version: 1,
    source: sourceFrom(source),
    effect: mark.vfx,
    ...(mochaTrack ? { mochaTrack } : {}),
    transformKeyframes: sanitizeTransformKeyframes(transforms),
  };
}

function scriptSafeJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/** Creates an After Effects ExtendScript that writes a Corner Pin or Transform track onto the selected layer. */
export function createAfterEffectsTrackScript(document: MochaExchangeDocument): string {
  const payload = {
    source: sourceFrom(document.source),
    mochaTrack: document.mochaTrack ?? null,
    transformKeyframes: sanitizeTransformKeyframes(document.transformKeyframes),
  };
  const encodedPayload = scriptSafeJson(payload);
  const effectName = String(document.effect || 'VFX')
    .replace(/[\r\n]/g, ' ')
    .replace(/\*\//g, '* /')
    .slice(0, 40);
  const effectNameLiteral = scriptSafeJson(effectName);
  return `/* AutoFX Mocha Pro / After Effects track export
Open with File > Scripts > Run Script File.
The embedded JSON can be pasted or imported back into AutoFX.
AUTOFX_TRACK_JSON_BEGIN
${encodedPayload}
AUTOFX_TRACK_JSON_END */
(function () {
  app.beginUndoGroup("AutoFX tracking import");
  try {
    var data = ${encodedPayload};
    var comp = app.project.activeItem;
    if (!(comp instanceof CompItem)) { throw new Error("Open a composition before running this AutoFX script."); }
    var layer = comp.selectedLayers.length ? comp.selectedLayers[0] : null;
    if (!layer) {
      layer = data.mochaTrack
        ? comp.layers.addSolid([0, 0, 0], "AutoFX Mocha Track - " + ${effectNameLiteral}, comp.width, comp.height, comp.pixelAspect, comp.duration)
        : comp.layers.addNull(comp.duration);
      layer.name = "AutoFX Track - " + ${effectNameLiteral};
    }
    var sourceWidth = Math.max(1, data.source.width);
    var sourceHeight = Math.max(1, data.source.height);
    var timeOffset = comp.displayStartTime || 0;
    var pinWidth = layer.source && layer.source.width ? layer.source.width : comp.width;
    var pinHeight = layer.source && layer.source.height ? layer.source.height : comp.height;
    if (data.mochaTrack && data.mochaTrack.keyframes.length) {
      var parade = layer.property("ADBE Effect Parade");
      var pin = parade.addProperty("ADBE Corner Pin");
      var names = ["Upper Left", "Upper Right", "Lower Right", "Lower Left"];
      for (var i = 0; i < data.mochaTrack.keyframes.length; i++) {
        var frame = data.mochaTrack.keyframes[i];
        var t = timeOffset + frame.time;
        for (var c = 0; c < 4; c++) {
          var p = frame.quad[c];
          pin.property(names[c]).setValueAtTime(t, [p.x * pinWidth / sourceWidth, p.y * pinHeight / sourceHeight]);
        }
      }
    } else {
      var transform = layer.property("ADBE Transform Group");
      var position = transform.property("ADBE Position");
      var scale = transform.property("ADBE Scale");
      var rotation = transform.property("ADBE Rotate Z");
      for (var k = 0; k < data.transformKeyframes.length; k++) {
        var key = data.transformKeyframes[k];
        var time = timeOffset + key.time;
        var nextPosition = [key.x * comp.width / sourceWidth, key.y * comp.height / sourceHeight];
        if (position.value.length > 2) nextPosition.push(position.value[2]);
        position.setValueAtTime(time, nextPosition);
        if (key.scale !== undefined) {
          var nextScale = [key.scale * 100, key.scale * 100];
          if (scale.value.length > 2) nextScale.push(scale.value[2]);
          scale.setValueAtTime(time, nextScale);
        }
        if (key.rotation !== undefined) rotation.setValueAtTime(time, key.rotation);
      }
    }
  } catch (error) {
    alert("AutoFX could not apply the track: " + error.toString());
    throw error;
  } finally {
    app.endUndoGroup();
  }
})();
`;
}
