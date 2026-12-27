/**
 * Target-mode scoring helpers (pure): perfect-hit detection and the
 * hole-sink celebration timing for golf mode.
 *
 * The perfect rule mirrors the in-game one: depth and target are rounded
 * to 0.1 cm before comparing, and |delta| <= 0.2 cm (2 mm) is a bullseye.
 */

export const PERFECT_TOLERANCE_CM = 0.2;

/** Signed distance to the target in cm, with the game's 0.1 cm rounding. */
export function targetDeltaCm(depthCm: number, targetCm: number): number {
  return parseFloat(
    (parseFloat(depthCm.toFixed(1)) - parseFloat(targetCm.toFixed(1))).toFixed(1)
  );
}

/** True when the shot lands within the perfect tolerance of the target. */
export function isPerfectTargetHit(
  depthCm: number,
  targetCm: number,
  toleranceCm: number = PERFECT_TOLERANCE_CM
): boolean {
  return Math.abs(targetDeltaCm(depthCm, targetCm)) <= toleranceCm;
}

/** Total celebration window: zoom-in, ball drop and a beat before results. */
export const HOLE_SINK_DURATION_MS = 1700;

/**
 * Celebration progress 0..1 for a sink that started at `startedAt`
 * (0 when it has not started). The ball reaches the cup around p≈0.75;
 * the remaining quarter is the held beat before the results card.
 */
export function holeSinkProgress(
  startedAt: number,
  now: number,
  durationMs: number = HOLE_SINK_DURATION_MS
): number {
  if (!startedAt || now <= startedAt) return 0;
  return Math.min(1, (now - startedAt) / durationMs);
}
