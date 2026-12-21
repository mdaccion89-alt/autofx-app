import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createAfterEffectsTrackScript,
  createMochaExchangeDocument,
  mapMochaPointToCanvas,
  mapMochaTrackToCanvas,
  parseMochaTrackingData,
} from '../src/fx/mochaExchange.ts';

const cornerPinData = `Adobe After Effects 2024 Keyframe Data

Units Per Second	24
Source Width	1920
Source Height	1080

Corner Pin
	Upper Left
		Frame	X pixels	Y pixels
		0	480	260
		24	500	280
	Upper Right
		Frame	X pixels	Y pixels
		0	900	250
		24	930	255
	Lower Right
		Frame	X pixels	Y pixels
		0	910	700
		24	925	710
	Lower Left
		Frame	X pixels	Y pixels
		0	470	710
		24	485	720
`;

test('imports Mocha Pro / After Effects Corner Pin keyframe data as a planar track', () => {
  const imported = parseMochaTrackingData(cornerPinData);
  assert.equal(imported.format, 'after-effects-keyframes');
  assert.equal(imported.source.width, 1920);
  assert.equal(imported.source.height, 1080);
  assert.equal(imported.mochaTrack?.keyframes.length, 2);
  assert.equal(imported.mochaTrack?.keyframes[1]?.time, 1);
  assert.deepEqual(imported.mochaTrack?.keyframes[0]?.quad, [
    { x: 480, y: 260 },
    { x: 900, y: 250 },
    { x: 910, y: 700 },
    { x: 470, y: 710 },
  ]);
});

test('imports standard After Effects Transform keyframes with frame-rate conversion', () => {
  const text = `Adobe After Effects 2024 Keyframe Data
Units Per Second\t24
Source Width\t1920
Source Height\t1080
Transform\tPosition
\t\tFrame\tX pixels\tY pixels
\t\t0\t100\t200
\t\t24\t220\t320
Transform\tScale
\t\tFrame\tX percent\tY percent
\t\t0\t100\t100
\t\t24\t125\t125
Transform\tRotation
\t\tFrame\tdegrees
\t\t0\t0
\t\t24\t90
`;
  const imported = parseMochaTrackingData(text);
  assert.equal(imported.transformKeyframes.length, 2);
  assert.deepEqual(imported.transformKeyframes[1], { time: 1, x: 220, y: 320, scale: 1.25, rotation: 90 });
});

test('imports the AutoFX JSON exchange format and maps corner points to the project cover canvas', () => {
  const imported = parseMochaTrackingData(JSON.stringify({
    format: 'autofx-mocha-track',
    version: 1,
    source: { width: 1920, height: 1080, frameRate: 30 },
    effect: 'blood',
    mochaTrack: {
      initialQuad: [[480, 260], [900, 250], [910, 700], [470, 710]],
      keyframes: [{ time: 0.5, quad: [[480, 260], [900, 250], [910, 700], [470, 710]], trackedPoints: 15 }],
      anchorTime: 0.5,
      status: 'paused',
      trackedPoints: 15,
      engine: 'opencv',
    },
    transformKeyframes: [{ time: 0.5, x: 690, y: 480, scale: 1.2, rotation: 4 }],
  }));
  assert.equal(imported.format, 'autofx-json');
  assert.equal(imported.mochaTrack?.engine, 'opencv');
  assert.equal(imported.transformKeyframes[0]?.scale, 1.2);
  assert.deepEqual(mapMochaPointToCanvas({ x: 960, y: 540 }, 1920, 1080, 1280, 720), { x: 640, y: 360 });
  const mapped = mapMochaTrackToCanvas(imported.mochaTrack, imported.source, { width: 1280, height: 720 });
  assert.equal(mapped.initialQuad[0].x, 320);
  assert.ok(Math.abs(mapped.initialQuad[0].y - 173.333333) < 1e-5);
});

test('exports an After Effects JSX script that applies Corner Pin and can round-trip its embedded data', () => {
  const imported = parseMochaTrackingData(cornerPinData);
  const document = {
    format: 'autofx-mocha-track',
    version: 1,
    source: imported.source,
    effect: 'blood',
    mochaTrack: imported.mochaTrack,
    transformKeyframes: imported.transformKeyframes,
  };
  const jsx = createAfterEffectsTrackScript(document);
  assert.match(jsx, /ADBE Corner Pin/);
  assert.match(jsx, /setValueAtTime/);
  assert.match(jsx, /AUTOFX_TRACK_JSON_BEGIN/);
  assert.doesNotThrow(() => new Function(jsx));
  const roundTrip = parseMochaTrackingData(jsx);
  assert.equal(roundTrip.mochaTrack?.keyframes.length, 2);
  assert.deepEqual(roundTrip.mochaTrack?.keyframes[1]?.quad, imported.mochaTrack?.keyframes[1]?.quad);
});

test('exports transform-only marks as After Effects Position, Scale, and Rotation keyframes', () => {
  const document = createMochaExchangeDocument({
    id: 7,
    vfx: 'blood',
    x: 100,
    y: 150,
    time: 0,
    keyframes: [{ time: 0, x: 100, y: 150, scale: 1.25, rotation: 30 }],
  }, { width: 1280, height: 720, frameRate: 30 });
  const jsx = createAfterEffectsTrackScript(document);
  assert.match(jsx, /ADBE Position/);
  assert.match(jsx, /ADBE Scale/);
  assert.match(jsx, /ADBE Rotate Z/);
  assert.doesNotThrow(() => new Function(jsx));
  const roundTrip = parseMochaTrackingData(jsx);
  assert.deepEqual(roundTrip.transformKeyframes[0], { time: 0, x: 100, y: 150, scale: 1.25, rotation: 30 });
});
