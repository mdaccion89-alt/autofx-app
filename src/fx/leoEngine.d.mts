export type PlanarMesh4x4 = {
  columns: 4;
  rows: 4;
  spanX: number;
  spanY: number;
  points: Array<[number, number]>;
};

export type AutoVfxErrorCode = 'model' | 'texture' | 'target-lost' | 'occlusion' | 'tracking';

export class AutoVfxPipelineError extends Error {
  code: AutoVfxErrorCode;
  startTime: number;
  endTime: number;
  suggestion: string;
  constructor(code: AutoVfxErrorCode, message: string, startTime: number, endTime: number, suggestion?: string);
}

export type KalmanState = {
  time: number;
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
  covarianceX: number[];
  covarianceY: number[];
};

export function createKalmanState(point: { x: number; y: number }, time: number): KalmanState;
export function updateKalmanState(state: KalmanState, measurement: { x: number; y: number }, time: number, noise?: number): KalmanState;
export function buildPlanarMesh4x4(homography: number[], centerX: number, centerY: number, spanX: number, spanY: number): PlanarMesh4x4;
export function interpolatePlanarMesh(start: PlanarMesh4x4 | undefined, end: PlanarMesh4x4 | undefined, progress: number): PlanarMesh4x4 | undefined;
export function transformPlanarMesh(mesh: PlanarMesh4x4 | undefined, fromCenter: { x: number; y: number }, toCenter: { x: number; y: number }, scale?: number, rotationDegrees?: number): PlanarMesh4x4 | undefined;
export function findLostTargetRange(keyframes: Array<{ time: number; confidence?: number }>, confidenceThreshold?: number, minimumDuration?: number): { startTime: number; endTime: number } | null;
export function measureLumaContrast(imageData: ImageData, centerX: number, centerY: number, radius?: number): { standardDeviation: number; meanGradient: number };
export function formatTime(seconds: number): string;
export function formatTimeRange(startTime: number, endTime: number): string;
