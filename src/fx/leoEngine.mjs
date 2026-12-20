export class AutoVfxPipelineError extends Error {
  constructor(code, message, startTime, endTime, suggestion) {
    super(message);
    this.name = 'AutoVfxPipelineError';
    this.code = code;
    this.startTime = startTime;
    this.endTime = endTime;
    this.suggestion = suggestion || 'Ajusta manualmente el efecto en la línea de tiempo y vuelve a ejecutar AUTO VFX.';
  }
}

function updateAxis(position, velocity, covariance, measurement, deltaTime, noise) {
  const dt = Math.max(1 / 60, Math.min(0.5, deltaTime));
  const [p00, p01, p10, p11] = covariance;
  const predictedPosition = position + velocity * dt;
  const predictedVelocity = velocity;
  const processNoise = Math.max(0.0001, noise) * dt;
  const predictedCovariance = [
    p00 + dt * (p10 + p01) + dt * dt * p11 + processNoise,
    p01 + dt * p11,
    p10 + dt * p11,
    p11 + processNoise,
  ];
  const measurementNoise = Math.max(0.05, noise * 4);
  const denominator = predictedCovariance[0] + measurementNoise;
  const gainPosition = predictedCovariance[0] / denominator;
  const gainVelocity = predictedCovariance[2] / denominator;
  const residual = measurement - predictedPosition;
  const nextCovariance = [
    (1 - gainPosition) * predictedCovariance[0],
    (1 - gainPosition) * predictedCovariance[1],
    predictedCovariance[2] - gainVelocity * predictedCovariance[0],
    predictedCovariance[3] - gainVelocity * predictedCovariance[1],
  ];
  return {
    position: predictedPosition + gainPosition * residual,
    velocity: predictedVelocity + gainVelocity * residual,
    covariance: nextCovariance,
  };
}

export function createKalmanState(point, time) {
  return {
    time,
    x: point.x,
    y: point.y,
    velocityX: 0,
    velocityY: 0,
    covarianceX: [4, 0, 0, 64],
    covarianceY: [4, 0, 0, 64],
  };
}

export function updateKalmanState(state, measurement, time, noise = 1.8) {
  const dt = Math.max(1 / 60, time - state.time);
  const x = updateAxis(state.x, state.velocityX, state.covarianceX, measurement.x, dt, noise);
  const y = updateAxis(state.y, state.velocityY, state.covarianceY, measurement.y, dt, noise);
  return {
    time,
    x: x.position,
    y: y.position,
    velocityX: x.velocity,
    velocityY: y.velocity,
    covarianceX: x.covariance,
    covarianceY: y.covariance,
  };
}

export function buildPlanarMesh4x4(homography, centerX, centerY, spanX, spanY) {
  const h = homography && homography.length === 8
    ? homography
    : [1, 0, 0, 0, 1, 0, 0, 0];
  const columns = 4;
  const rows = 4;
  const points = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const localX = (column / (columns - 1) - 0.5) * spanX;
      const localY = (row / (rows - 1) - 0.5) * spanY;
      const divisor = h[6] * localX + h[7] * localY + 1;
      if (!Number.isFinite(divisor) || Math.abs(divisor) < 0.0001) {
        throw new Error('The fitted surface mesh is singular.');
      }
      const mappedX = (h[0] * localX + h[1] * localY + h[2]) / divisor;
      const mappedY = (h[3] * localX + h[4] * localY + h[5]) / divisor;
      points.push([centerX + mappedX, centerY + mappedY]);
    }
  }
  return { columns, rows, spanX, spanY, points };
}

export function interpolatePlanarMesh(start, end, progress) {
  if (!start || !end || start.points.length !== 16 || end.points.length !== 16) return end || start;
  const t = Math.max(0, Math.min(1, progress));
  return {
    columns: 4,
    rows: 4,
    spanX: start.spanX + (end.spanX - start.spanX) * t,
    spanY: start.spanY + (end.spanY - start.spanY) * t,
    points: start.points.map((point, index) => [
      point[0] + ((end.points[index]?.[0] ?? point[0]) - point[0]) * t,
      point[1] + ((end.points[index]?.[1] ?? point[1]) - point[1]) * t,
    ]),
  };
}

export function transformPlanarMesh(mesh, fromCenter, toCenter, scale = 1, rotationDegrees = 0) {
  if (!mesh || mesh.points.length !== 16) return mesh;
  const safeScale = Math.max(0.1, Math.min(8, Number.isFinite(scale) ? scale : 1));
  const angle = rotationDegrees * Math.PI / 180;
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  return {
    ...mesh,
    points: mesh.points.map(([x, y]) => {
      const offsetX = (x - fromCenter.x) * safeScale;
      const offsetY = (y - fromCenter.y) * safeScale;
      return [
        toCenter.x + offsetX * cosine - offsetY * sine,
        toCenter.y + offsetX * sine + offsetY * cosine,
      ];
    }),
  };
}

export function findLostTargetRange(keyframes, confidenceThreshold = 0.32, minimumDuration = 0.4) {
  let rangeStart = null;
  let previousTime = null;
  for (const frame of keyframes) {
    const lost = (frame.confidence ?? 0) < confidenceThreshold;
    if (!lost) {
      if (rangeStart !== null && previousTime !== null && previousTime - rangeStart >= minimumDuration) {
        return { startTime: rangeStart, endTime: previousTime };
      }
      rangeStart = null;
      previousTime = null;
      continue;
    }
    if (rangeStart === null) rangeStart = frame.time;
    previousTime = frame.time;
  }
  if (rangeStart !== null && previousTime !== null && previousTime - rangeStart >= minimumDuration) {
    return { startTime: rangeStart, endTime: previousTime };
  }
  return null;
}

export function measureLumaContrast(imageData, centerX, centerY, radius = 24) {
  const { data, width, height } = imageData;
  if (!data || width < 2 || height < 2) return { standardDeviation: 0, meanGradient: 0 };
  const left = Math.max(1, Math.floor(centerX - radius));
  const right = Math.min(width - 1, Math.ceil(centerX + radius));
  const top = Math.max(1, Math.floor(centerY - radius));
  const bottom = Math.min(height - 1, Math.ceil(centerY + radius));
  const values = [];
  let gradientSum = 0;
  let gradientCount = 0;
  const lumaAt = (x, y) => {
    const offset = (y * width + x) * 4;
    return (data[offset] || 0) * 0.2126 + (data[offset + 1] || 0) * 0.7152 + (data[offset + 2] || 0) * 0.0722;
  };
  for (let y = top; y <= bottom; y += 2) {
    for (let x = left; x <= right; x += 2) {
      const luma = lumaAt(x, y);
      values.push(luma);
      gradientSum += Math.abs(lumaAt(x + 1, y) - lumaAt(x - 1, y));
      gradientSum += Math.abs(lumaAt(x, y + 1) - lumaAt(x, y - 1));
      gradientCount += 2;
    }
  }
  const mean = values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
  const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / Math.max(1, values.length);
  return {
    standardDeviation: Math.sqrt(variance),
    meanGradient: gradientSum / Math.max(1, gradientCount),
  };
}

export function formatTime(seconds) {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const minutes = Math.floor(safe / 60);
  const remainder = safe - minutes * 60;
  return String(minutes).padStart(2, '0') + ':' + remainder.toFixed(2).padStart(5, '0');
}

export function formatTimeRange(startTime, endTime) {
  return formatTime(startTime) + '–' + formatTime(endTime);
}
