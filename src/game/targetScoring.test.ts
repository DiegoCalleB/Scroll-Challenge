import { describe, it, expect } from 'vitest';
import {
  targetDeltaCm,
  isPerfectTargetHit,
  attemptFeedbackText,
  holeSinkProgress,
  HOLE_SINK_DURATION_MS,
} from './targetScoring';

describe('targetDeltaCm', () => {
  it('devuelve la diferencia con signo redondeada a 0,1 cm', () => {
    expect(targetDeltaCm(49.0, 49.0)).toBe(0);
    expect(targetDeltaCm(52.34, 49.0)).toBe(3.3);
    expect(targetDeltaCm(45.26, 49.0)).toBe(-3.7);
  });

  it('redondea profundidad y objetivo antes de restar, como el juego', () => {
    // 49.04 se redondea a 49.0: delta 0 aunque la resta cruda daría 0.04
    expect(targetDeltaCm(49.04, 49.0)).toBe(0);
    expect(targetDeltaCm(49.06, 49.0)).toBe(0.1);
  });
});

describe('isPerfectTargetHit', () => {
  it('clavado exacto es perfecto', () => {
    expect(isPerfectTargetHit(49.0, 49.0)).toBe(true);
  });

  it('el borde de ±0,2 cm (2 mm) cuenta como perfecto', () => {
    expect(isPerfectTargetHit(49.2, 49.0)).toBe(true);
    expect(isPerfectTargetHit(48.8, 49.0)).toBe(true);
  });

  it('±0,3 cm ya no es perfecto', () => {
    expect(isPerfectTargetHit(49.3, 49.0)).toBe(false);
    expect(isPerfectTargetHit(48.7, 49.0)).toBe(false);
  });

  it('el redondeo puede convertir un 49,04 en perfecto', () => {
    expect(isPerfectTargetHit(49.04, 49.0)).toBe(true);
  });

  it('respeta una tolerancia personalizada', () => {
    expect(isPerfectTargetHit(50.0, 49.0, 1.0)).toBe(true);
    expect(isPerfectTargetHit(50.0, 49.0)).toBe(false);
  });
});

describe('attemptFeedbackText', () => {
  it('quedarse corto dice cuántos cm faltan', () => {
    expect(attemptFeedbackText(36.7, 49.0, 'es')).toBe('TE FALTAN 12.3 CM');
    expect(attemptFeedbackText(36.7, 49.0, 'en')).toBe('12.3 CM SHORT');
  });

  it('pasarse dice por cuántos cm, aunque el modo ya lo trate aparte', () => {
    expect(attemptFeedbackText(49.8, 49.0, 'es')).toBe('TE PASASTE POR 0.8 CM');
  });

  it('en un perfecto devuelve null (tiene su propia celebración)', () => {
    expect(attemptFeedbackText(49.1, 49.0, 'es')).toBeNull();
    expect(attemptFeedbackText(49.0, 49.0, 'en')).toBeNull();
  });
});

describe('holeSinkProgress', () => {  it('sin inicio (0) el progreso es 0', () => {
    expect(holeSinkProgress(0, 5000)).toBe(0);
  });

  it('antes del inicio es 0 y a mitad de la ventana es 0,5', () => {
    expect(holeSinkProgress(1000, 999)).toBe(0);
    expect(holeSinkProgress(1000, 1000 + HOLE_SINK_DURATION_MS / 2)).toBe(0.5);
  });

  it('se capa a 1 al completar la duración', () => {
    expect(holeSinkProgress(1000, 1000 + HOLE_SINK_DURATION_MS)).toBe(1);
    expect(holeSinkProgress(1000, 1000 + HOLE_SINK_DURATION_MS * 3)).toBe(1);
  });
});
