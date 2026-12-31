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

/**
 * Feedback text after a target-mode attempt that did not finish the run:
 * how many cm are missing (or over). Returns null for a perfect hit,
 * which has its own celebration.
 */
export function attemptFeedbackText(
  depthCm: number,
  targetCm: number,
  lang: 'es' | 'en'
): string | null {
  const delta = targetDeltaCm(depthCm, targetCm);
  if (Math.abs(delta) <= PERFECT_TOLERANCE_CM) return null;
  const abs = Math.abs(delta).toFixed(1);
  if (delta < 0) {
    return lang === 'es' ? `TE FALTAN ${abs} CM` : `${abs} CM SHORT`;
  }
  return lang === 'es' ? `TE PASASTE POR ${abs} CM` : `${abs} CM TOO FAR`;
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

/* ------------------------------------------------------------------ */
/* Golf aiming (2D): the hole can sit off the centre line and the      */
/* flick's diagonal steers the ball. Lateral positions are cm from     */
/* the centre line (negative = left, positive = right).                */
/* ------------------------------------------------------------------ */

/** Hard cap for the hole's lateral offset, in cm. */
export const MAX_HOLE_LATERAL_CM = 20;

/** How far the ball itself may travel sideways before it leaves the green. */
export const BALL_LATERAL_LIMIT_CM = 36;

/**
 * Lateral offset for a hole at `targetCm`, driven by a signed random
 * value in [-1, 1]. Longer holes may sit further off line; the offset is
 * never trivially small for its range, and short holes stay near centre.
 */
export function computeHoleLateralCm(targetCm: number, randSigned: number): number {
  const r = Math.max(-1, Math.min(1, randSigned));
  const maxOff = Math.min(MAX_HOLE_LATERAL_CM, Math.max(0, (targetCm - 18) * 0.32));
  if (maxOff <= 0) return 0;
  const magnitude = maxOff * (0.45 + 0.55 * Math.abs(r));
  return parseFloat((Math.sign(r) * magnitude).toFixed(1));
}

/** Signed lateral miss in cm (ball − hole), with the game's 0.1 cm rounding. */
export function lateralDeltaCm(ballLateralCm: number, holeLateralCm: number): number {
  return parseFloat(
    (parseFloat(ballLateralCm.toFixed(1)) - parseFloat(holeLateralCm.toFixed(1))).toFixed(1)
  );
}

/** 2D distance from the ball's resting place to the cup, in cm. */
export function targetError2DCm(
  depthCm: number,
  targetCm: number,
  ballLateralCm: number,
  holeLateralCm: number
): number {
  const dDepth = targetDeltaCm(depthCm, targetCm);
  const dLat = lateralDeltaCm(ballLateralCm, holeLateralCm);
  return parseFloat(Math.hypot(dDepth, dLat).toFixed(1));
}

/** True when the ball drops: within the perfect tolerance in 2D. */
export function isPerfectTargetHit2D(
  depthCm: number,
  targetCm: number,
  ballLateralCm: number,
  holeLateralCm: number,
  toleranceCm: number = PERFECT_TOLERANCE_CM
): boolean {
  return targetError2DCm(depthCm, targetCm, ballLateralCm, holeLateralCm) <= toleranceCm;
}

/**
 * Accuracy % for a golf shot, mirroring the 1D rules: overshooting the
 * hole's depth line scores 0, a 2D bullseye scores 100, and anything
 * short degrades with the true 2D error. With no lateral offset it
 * reproduces the classic 1D numbers exactly.
 */
export function targetAccuracy2D(
  depthCm: number,
  targetCm: number,
  ballLateralCm: number,
  holeLateralCm: number
): number {
  if (targetCm <= 0) return 0;
  if (targetDeltaCm(depthCm, targetCm) > PERFECT_TOLERANCE_CM) return 0;
  const err = targetError2DCm(depthCm, targetCm, ballLateralCm, holeLateralCm);
  if (err <= PERFECT_TOLERANCE_CM) return 100;
  return Math.max(0, parseFloat((100 * (1 - err / targetCm)).toFixed(1)));
}

/**
 * Per-attempt feedback for golf: depth correction plus, when the ball
 * finished off line, how much further the next flick must aim toward
 * the hole's side. Returns null for a holed shot.
 */
export function attemptFeedbackText2D(
  depthCm: number,
  targetCm: number,
  ballLateralCm: number,
  holeLateralCm: number,
  lang: 'es' | 'en'
): string | null {
  if (isPerfectTargetHit2D(depthCm, targetCm, ballLateralCm, holeLateralCm)) return null;
  const dDepth = targetDeltaCm(depthCm, targetCm);
  const dLat = lateralDeltaCm(ballLateralCm, holeLateralCm);
  const parts: string[] = [];
  if (Math.abs(dDepth) > PERFECT_TOLERANCE_CM) {
    const abs = Math.abs(dDepth).toFixed(1);
    if (dDepth < 0) parts.push(lang === 'es' ? `TE FALTAN ${abs} CM` : `${abs} CM SHORT`);
    else parts.push(lang === 'es' ? `TE PASASTE POR ${abs} CM` : `${abs} CM TOO FAR`);
  } else {
    parts.push(lang === 'es' ? 'DISTANCIA CLAVADA' : 'DISTANCE PERFECT');
  }
  if (Math.abs(dLat) > PERFECT_TOLERANCE_CM) {
    // The ball sits at ballLateral; the hole is dLat cm to the other side,
    // so the correction points from the ball toward the hole.
    const need = Math.abs(dLat).toFixed(1);
    const toRight = dLat < 0;
    if (lang === 'es') {
      parts.push(`${need} CM MÁS A LA ${toRight ? 'DERECHA' : 'IZQUIERDA'}`);
    } else {
      parts.push(`${need} CM MORE TO THE ${toRight ? 'RIGHT' : 'LEFT'}`);
    }
  }
  return parts.join(' · ');
}
