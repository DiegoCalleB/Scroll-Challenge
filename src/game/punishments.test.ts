import { describe, it, expect } from 'vitest';
import { PUNISHMENTS, DEFAULT_AGE_RANGE } from './punishments';

describe('Punishments — librería y defecto', () => {
  it('el rango por defecto es mixto (apto para jugar en familia)', () => {
    expect(DEFAULT_AGE_RANGE).toBe('mixed');
  });

  it('los cuatro rangos tienen castigos en español e inglés', () => {
    for (const range of ['kids', 'teens', 'adults', 'mixed'] as const) {
      expect(PUNISHMENTS[range].es.length).toBeGreaterThanOrEqual(10);
      expect(PUNISHMENTS[range].en.length).toBeGreaterThanOrEqual(10);
    }
  });

  it('ningún castigo queda vacío', () => {
    for (const range of ['kids', 'teens', 'adults', 'mixed'] as const) {
      for (const lang of ['es', 'en'] as const) {
        for (const p of PUNISHMENTS[range][lang]) {
          expect(p.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });
});
