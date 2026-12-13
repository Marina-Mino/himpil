import type { NudgeMinute } from '../types/himpil';

/**
 * Typical Metro Manila bus/jeepney fallback speed when GPS reports 0 m/s (traffic stop).
 * 6.5 m/s ≈ 23.4 km/h
 */
export const FALLBACK_COMMUTER_SPEED_MPS = 6.5;
const MIN_MOVING_SPEED_MPS = 1.5;
const MAX_CLAMPED_SPEED_MPS = 35; // ~126 km/h

export interface SpeedSample {
  speedMps: number;
  timestampMs: number;
}

/**
 * Computes a smoothed commuter speed (m/s) from recent GPS speed readings.
 * Uses a sensible fallback speed when stuck in traffic so ETA never jumps to Infinity.
 */
export function computeSmoothedSpeedMps(
  samples: SpeedSample[],
  fallbackMps = FALLBACK_COMMUTER_SPEED_MPS
): number {
  const valid = samples
    .map((s) => s.speedMps)
    .filter((v) => Number.isFinite(v) && v >= MIN_MOVING_SPEED_MPS)
    .map((v) => Math.min(MAX_CLAMPED_SPEED_MPS, v));

  if (valid.length === 0) return fallbackMps;

  // Weighted moving average giving slightly more weight to newer samples
  let weightSum = 0;
  let weightedTotal = 0;
  valid.forEach((v, idx) => {
    const w = idx + 1;
    weightSum += w;
    weightedTotal += v * w;
  });
  return weightedTotal / weightSum;
}

/**
 * Computes offline ETA in minutes from remaining meters and smoothed speed.
 */
export function computeEtaMinutes(
  remainingMeters: number,
  speedMps: number
): number {
  if (!Number.isFinite(remainingMeters) || remainingMeters <= 0) return 0;
  const safeSpeed =
    Number.isFinite(speedMps) && speedMps >= MIN_MOVING_SPEED_MPS
      ? speedMps
      : FALLBACK_COMMUTER_SPEED_MPS;
  return Math.max(0, remainingMeters / safeSpeed / 60);
}

/**
 * Computes trip completion percentage (0..100).
 */
export function computeProgressPercent(
  initialDistanceMeters: number | null,
  remainingMeters: number
): number {
  if (remainingMeters <= 0) return 100;
  if (!initialDistanceMeters || initialDistanceMeters <= 0) return 0;
  const covered = initialDistanceMeters - remainingMeters;
  return Math.max(0, Math.min(100, Math.round((covered / initialDistanceMeters) * 100)));
}

export interface MultiNudgeEvaluation {
  newlyTriggered: NudgeMinute[];
  allFired: NudgeMinute[];
}

/**
 * Evaluates multi-select Subtle Nudges (e.g. [2, 5] minutes before arrival).
 * Each chosen threshold fires strictly once when etaMinutes <= threshold and not yet arrived.
 */
export function evaluateMultiNudges(
  etaMinutes: number,
  configuredNudges: NudgeMinute[],
  alreadyFired: NudgeMinute[],
  hasArrived: boolean
): MultiNudgeEvaluation {
  if (hasArrived || configuredNudges.length === 0 || !Number.isFinite(etaMinutes)) {
    return { newlyTriggered: [], allFired: alreadyFired };
  }

  const firedSet = new Set<NudgeMinute>(alreadyFired);
  const newlyTriggered: NudgeMinute[] = [];

  // Sort descending so 5m triggers before 2m if ETA crosses smoothly
  const sorted = [...configuredNudges].sort((a, b) => b - a);
  for (const threshold of sorted) {
    if (!firedSet.has(threshold) && etaMinutes <= threshold) {
      firedSet.add(threshold);
      newlyTriggered.push(threshold);
    }
  }

  return {
    newlyTriggered,
    allFired: Array.from(firedSet).sort((a, b) => a - b),
  };
}
