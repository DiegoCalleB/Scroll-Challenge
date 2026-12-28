/**
 * First-run intro flag: the welcome overlay shows exactly once per device.
 * If storage is unavailable or throws, we treat the intro as seen — a
 * broken storage must never trap the player behind the overlay.
 */
export const INTRO_SEEN_KEY = 'sc_seen_intro';

type Getter = Pick<Storage, 'getItem'>;
type Setter = Pick<Storage, 'setItem'>;

export function hasSeenIntro(storage: Getter): boolean {
  try {
    return storage.getItem(INTRO_SEEN_KEY) === '1';
  } catch {
    return true;
  }
}

export function markIntroSeen(storage: Setter): void {
  try {
    storage.setItem(INTRO_SEEN_KEY, '1');
  } catch {
    // Non-fatal: worst case the intro shows again next session.
  }
}
