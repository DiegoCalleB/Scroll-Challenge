/**
 * Safety caps for transient canvas effects. Bursts and ambient spawns push
 * into shared arrays every frame; on a weak GPU an unbounded array turns
 * into jank. Trimming keeps the NEWEST items (the tail), dropping the
 * oldest, which are about to expire anyway.
 */
export const MAX_PARTICLES = 420;
export const MAX_CONFETTI = 260;

export function trimToCap<T>(list: T[], cap: number): T[] {
  if (cap >= 0 && list.length > cap) {
    list.splice(0, list.length - cap);
  }
  return list;
}
