import { describe, it, expect } from 'vitest';
import { hasSeenIntro, markIntroSeen, INTRO_SEEN_KEY } from './firstRun';

function fakeStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k: string) => (map.has(k) ? map.get(k)! : null),
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}

describe('firstRun — intro de primera sesión', () => {
  it('sin marca, la intro no se ha visto', () => {
    expect(hasSeenIntro(fakeStorage())).toBe(false);
  });

  it('tras marcarla, queda vista', () => {
    const s = fakeStorage();
    markIntroSeen(s);
    expect(hasSeenIntro(s)).toBe(true);
    expect(s.getItem(INTRO_SEEN_KEY)).toBe('1');
  });

  it('un valor distinto de "1" no cuenta como vista', () => {
    expect(hasSeenIntro(fakeStorage({ [INTRO_SEEN_KEY]: 'yes' }))).toBe(false);
  });

  it('si el almacenamiento falla, se considera vista (nunca bloquear al jugador)', () => {
    const broken = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('denied');
      },
    };
    expect(hasSeenIntro(broken)).toBe(true);
    expect(() => markIntroSeen(broken)).not.toThrow();
  });
});
