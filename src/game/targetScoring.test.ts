import { describe, it, expect } from 'vitest';
import {
  targetDeltaCm,
  isPerfectTargetHit,
  attemptFeedbackText,
  holeSinkProgress,
  HOLE_SINK_DURATION_MS,
  computeHoleLateralCm,
  lateralDeltaCm,
  targetError2DCm,
  isPerfectTargetHit2D,
  targetAccuracy2D,
  attemptFeedbackText2D,
  MAX_HOLE_LATERAL_CM,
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

describe('computeHoleLateralCm', () => {
  it('un hoyo corto no se desplaza (18 cm o menos)', () => {
    expect(computeHoleLateralCm(18, 1)).toBe(0);
    expect(computeHoleLateralCm(10, -1)).toBe(0);
  });

  it('nunca supera el tope de 20 cm ni en el hoyo más largo', () => {
    expect(Math.abs(computeHoleLateralCm(115, 1))).toBeLessThanOrEqual(MAX_HOLE_LATERAL_CM);
    expect(Math.abs(computeHoleLateralCm(200, -1))).toBeLessThanOrEqual(MAX_HOLE_LATERAL_CM);
  });

  it('el signo sigue al azar firmado y la magnitud crece con la distancia', () => {
    expect(computeHoleLateralCm(90, 1)).toBeGreaterThan(0);
    expect(computeHoleLateralCm(90, -1)).toBeLessThan(0);
    expect(Math.abs(computeHoleLateralCm(90, 1))).toBeGreaterThan(
      Math.abs(computeHoleLateralCm(40, 1))
    );
  });

  it('con azar 0 el desplazamiento es el mínimo de su rango, no cero', () => {
    const v = computeHoleLateralCm(90, 0);
    expect(v).toBe(0); // sin signo no hay lado: 0 es el centro
    expect(Math.abs(computeHoleLateralCm(90, 0.01))).toBeGreaterThan(3);
  });
});

describe('puntería 2D', () => {
  it('el error 2D es la hipotenusa de profundidad y lateral', () => {
    expect(targetError2DCm(47, 50, 3, 0)).toBe(4.2); // sqrt(3² + 3²) = 4,24 -> 4,2
    expect(targetError2DCm(50, 50, 0, 0)).toBe(0);
    expect(lateralDeltaCm(-4, 6)).toBe(-10);
  });

  it('emboca solo si el error 2D entra en la tolerancia', () => {
    expect(isPerfectTargetHit2D(50, 50, 5, 5)).toBe(true);
    expect(isPerfectTargetHit2D(50, 50, 0, 5)).toBe(false); // fondo clavado, 5 cm al lado
    expect(isPerfectTargetHit2D(49.9, 50, 5.1, 5)).toBe(true); // 0,1 y 0,1 -> 0,14
  });

  it('la precisión 2D reproduce la 1D cuando no hay desplazamiento', () => {
    expect(targetAccuracy2D(45, 50, 0, 0)).toBe(targetAccuracy2D(45, 50, 7, 7));
    expect(targetAccuracy2D(45, 50, 0, 0)).toBe(90);
    expect(targetAccuracy2D(50, 50, 0, 0)).toBe(100);
  });

  it('pasarse de fondo sigue siendo 0 aunque el lateral sea perfecto', () => {
    expect(targetAccuracy2D(51, 50, 5, 5)).toBe(0);
  });

  it('el lateral empeora la precisión de un tiro corto', () => {
    expect(targetAccuracy2D(45, 50, -5, 0)).toBeLessThan(targetAccuracy2D(45, 50, 0, 0));
  });
});

describe('attemptFeedbackText2D', () => {
  it('combina fondo y corrección de puntería hacia el hoyo', () => {
    // bola a 40 de 50, 6 cm a la izquierda del hoyo (bola -6, hoyo 0... bola en -6, hoyo en 2)
    expect(attemptFeedbackText2D(40, 50, -6, 2, 'es')).toBe(
      'TE FALTAN 10.0 CM · 8.0 CM MÁS A LA DERECHA'
    );
    expect(attemptFeedbackText2D(40, 50, 6, -2, 'en')).toBe(
      '10.0 CM SHORT · 8.0 CM MORE TO THE LEFT'
    );
  });

  it('con el fondo clavado solo corrige la puntería', () => {
    expect(attemptFeedbackText2D(50, 50, 0, 4, 'es')).toBe(
      'DISTANCIA CLAVADA · 4.0 CM MÁS A LA DERECHA'
    );
  });

  it('sin error lateral se comporta como el feedback clásico', () => {
    expect(attemptFeedbackText2D(40, 50, 3, 3, 'es')).toBe('TE FALTAN 10.0 CM');
  });

  it('embocado devuelve null', () => {
    expect(attemptFeedbackText2D(50, 50, 5, 5, 'es')).toBeNull();
  });
});
