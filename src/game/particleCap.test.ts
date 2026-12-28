import { describe, it, expect } from 'vitest';
import { trimToCap, MAX_PARTICLES, MAX_CONFETTI } from './particleCap';

describe('trimToCap — topes de efectos canvas', () => {
  it('no toca la lista si está por debajo del tope', () => {
    const list = [1, 2, 3];
    expect(trimToCap(list, 10)).toEqual([1, 2, 3]);
  });

  it('recorta los más viejos y conserva los más nuevos', () => {
    const list = [1, 2, 3, 4, 5];
    expect(trimToCap(list, 3)).toEqual([3, 4, 5]);
  });

  it('con tope 0 vacía la lista', () => {
    expect(trimToCap([1, 2], 0)).toEqual([]);
  });

  it('los topes del juego son positivos y razonables', () => {
    expect(MAX_PARTICLES).toBeGreaterThan(100);
    expect(MAX_CONFETTI).toBeGreaterThan(50);
    expect(MAX_CONFETTI).toBeLessThan(MAX_PARTICLES);
  });
});
