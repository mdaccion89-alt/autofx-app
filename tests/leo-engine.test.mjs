import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPlanarMesh4x4,
  createKalmanState,
  findLostTargetRange,
  formatTimeRange,
  interpolatePlanarMesh,
  transformPlanarMesh,
  updateKalmanState,
} from '../src/fx/leoEngine.mjs';

test('4x4 homography mesh projects corners and preserves the center grid', () => {
  const mesh = buildPlanarMesh4x4([1.1, 0.1, 12, -0.05, 0.9, 7, 0.0008, -0.0004], 100, 80, 48, 32);
  assert.equal(mesh.points.length, 16);
  const localX = -8;
  const localY = (1 / 3 - 0.5) * 32;
  const divisor = 1 + 0.0008 * localX - 0.0004 * localY;
  assert.deepEqual(mesh.points[5], [
    100 + (1.1 * localX + 0.1 * localY + 12) / divisor,
    80 + (-0.05 * localX + 0.9 * localY + 7) / divisor,
  ]);
  assert.notDeepEqual(mesh.points[0], mesh.points[3]);
});

test('mesh interpolation produces stable 60fps intermediate geometry', () => {
  const first = buildPlanarMesh4x4([1, 0, 0, 0, 1, 0, 0, 0], 10, 20, 40, 40);
  const second = buildPlanarMesh4x4([1, 0, 15, 0, 1, -6, 0, 0], 10, 20, 40, 40);
  const middle = interpolatePlanarMesh(first, second, 0.5);
  assert.equal(middle.points[0][0], first.points[0][0] + 7.5);
  assert.equal(middle.points[0][1], first.points[0][1] - 3);
});

test('manual keyframe corrections translate, scale, and rotate the baked mesh', () => {
  const original = buildPlanarMesh4x4([1, 0, 0, 0, 1, 0, 0, 0], 0, 0, 20, 20);
  const corrected = transformPlanarMesh(original, { x: 0, y: 0 }, { x: 10, y: 5 }, 2, 90);
  assert.equal(corrected.spanX, 20);
  assert.equal(corrected.spanY, 20);
  assert.ok(Math.abs(corrected.points[0][0] - 30) < 1e-9);
  assert.ok(Math.abs(corrected.points[0][1] - (-15)) < 1e-9);
});

test('Kalman stabilization reduces a one-frame position spike', () => {
  let state = createKalmanState({ x: 0, y: 0 }, 0);
  state = updateKalmanState(state, { x: 1, y: 0 }, 1 / 15);
  const stable = updateKalmanState(state, { x: 35, y: 0 }, 2 / 15);
  assert.ok(stable.x < 20, 'the position spike should be attenuated');
  assert.ok(stable.x > state.x, 'the filter should still follow measured motion');
});

test('long low-confidence runs report the exact lost-target interval', () => {
  const frames = [
    { time: 1, confidence: 0.9 },
    { time: 1.1, confidence: 0.2 },
    { time: 1.2, confidence: 0.1 },
    { time: 1.3, confidence: 0.15 },
    { time: 1.4, confidence: 0.18 },
    { time: 1.5, confidence: 0.8 },
  ];
  assert.deepEqual(findLostTargetRange(frames, 0.32, 0.25), { startTime: 1.1, endTime: 1.4 });
  assert.equal(findLostTargetRange(frames, 0.32, 0.5), null);
  assert.equal(formatTimeRange(61.25, 62.5), '01:01.25–01:02.50');
});
