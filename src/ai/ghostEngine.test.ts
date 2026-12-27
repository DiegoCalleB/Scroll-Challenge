import { describe, it, expect } from 'vitest';
import { GhostEngine, GHOST_DIFFICULTY_FACTOR } from './ghostEngine';

// Motor nuevo (versión del ZIP de AI Studio, aterrizada en la PR #6):
// dificultades con nombre (novice/pro/legend), física normalizada por dt,
// flicks «humanizados» con fracciones planificadas en modo target y sprint
// de 15 s con flicks rítmicos. Los tests inyectan tiempos explícitos y
// afirman rangos donde el motor aplica ruido aleatorio.

function futureTime() {
  return performance.now() + 60_000;
}

const DT = 1 / 60;

function runUntilFinished(g: GhostEngine, maxSteps = 20000) {
  let t = futureTime();
  let s = g.getState();
  for (let i = 0; i < maxSteps && !s.isFinished; i++) {
    s = g.update(DT, (t += 50));
  }
  return s;
}

describe('GhostEngine — inicialización por modo', () => {
  it('modo dive: 1 swipe, profundidad 0 y sin terminar', () => {
    const g = new GhostEngine();
    g.init('dive', 50);
    const s = g.getState();
    expect(s.swipesLeft).toBe(1);
    expect(s.depth).toBe(0);
    expect(s.velocity).toBe(0);
    expect(s.isFinished).toBe(false);
    expect(s.targetDepth).toBe(50);
  });

  it('modo target: 3 swipes', () => {
    const g = new GhostEngine();
    g.init('target', 80);
    expect(g.getState().swipesLeft).toBe(3);
  });

  it('modo time: swipes ilimitados (999), la partida dura 15 s', () => {
    const g = new GhostEngine();
    g.init('time', 50);
    expect(g.getState().swipesLeft).toBe(999);
  });

  it('la dificultad por defecto es pro (factor 0.85) y el estado la expone', () => {
    const g = new GhostEngine();
    expect(g.getDifficulty()).toBe('pro');
    expect(GHOST_DIFFICULTY_FACTOR).toEqual({ novice: 0.65, pro: 0.85, legend: 0.96 });
    g.init('dive', 50);
    expect(g.getState().difficulty).toBe('pro');
  });

  it('la precisión con profundidad 0 es 0', () => {
    const g = new GhostEngine();
    g.init('target', 50);
    expect(g.getState().accuracy).toBe(0);
  });
});

describe('GhostEngine — decisión y flick en modo dive', () => {
  it('no lanza antes de su tiempo de reacción programado', () => {
    const g = new GhostEngine();
    g.init('dive', 50);
    const s = g.update(DT, 0); // time 0 is always before the scheduled flick
    expect(s.velocity).toBe(0);
    expect(s.swipesLeft).toBe(1);
    expect(s.isFinished).toBe(false);
  });

  it('al llegar su momento lanza un flick con velocidad de pro (42,6–50,6) y gasta el swipe', () => {
    const g = new GhostEngine('pro');
    g.init('dive', 50);
    const s = g.update(DT, futureTime());
    // baseImpulse = 16 + 0.85*36 = 46.6, noise ±4, floor 12
    expect(s.velocity).toBeGreaterThanOrEqual(42.6);
    expect(s.velocity).toBeLessThanOrEqual(50.6);
    expect(s.swipesLeft).toBe(0);
    expect(s.currentAction).toBe('EXECUTING_FLICK');
  });

  it('la dificultad escala el impulso: la media crece de novice a pro a legend', () => {
    const meanVelocity = (d: 'novice' | 'pro' | 'legend') => {
      let sum = 0;
      const N = 40;
      for (let i = 0; i < N; i++) {
        const g = new GhostEngine(d);
        g.init('dive', 50);
        sum += g.update(DT, futureTime()).velocity;
      }
      return sum / N;
    };
    const novice = meanVelocity('novice'); // base 39.4 ±4
    const pro = meanVelocity('pro'); // base 46.6 ±4
    const legend = meanVelocity('legend'); // base 50.6 ±4
    expect(novice).toBeLessThan(pro);
    expect(pro).toBeLessThan(legend);
  });

  it('tras el flick la velocidad decae, la profundidad crece y la partida termina', () => {
    const g = new GhostEngine();
    g.init('dive', 50);
    let t = futureTime();
    let s = g.update(DT, t);
    const v0 = s.velocity;
    s = g.update(DT, (t += 1000 / 60));
    expect(s.velocity).toBeLessThan(v0);
    expect(s.depth).toBeGreaterThan(0);
    for (let i = 0; i < 3000 && !s.isFinished; i++) {
      s = g.update(DT, (t += 1000 / 60));
    }
    expect(s.isFinished).toBe(true);
    expect(s.velocity).toBe(0);
    // Once finished, further updates do not change the state
    const frozen = g.update(DT, t + 1000);
    expect(frozen.depth).toBe(s.depth);
    expect(frozen.isFinished).toBe(true);
  });
});

describe('GhostEngine — modo target', () => {
  // El HALLAZGO 2 de la suite anterior (el fantasma se pasaba siempre por
  // su impulso mínimo de ≈66 cm y puntuaba 0) quedó CORREGIDO en el motor
  // nuevo: planifica fracciones del recorrido restante (62 % / 85 % /
  // 100 %) con la velocidad requerida para el objetivo. Estos tests fijan
  // el comportamiento corregido: converge al objetivo sin pasarse de forma
  // apreciable y puntúa de verdad.
  it('con objetivo de 50 cm usa los 3 swipes, converge y puntúa alto sin pasarse', () => {
    const g = new GhostEngine('pro');
    g.init('target', 50);
    const s = runUntilFinished(g);
    expect(s.isFinished).toBe(true);
    expect(s.swipesLeft).toBe(0);
    expect(s.depth).toBeGreaterThanOrEqual(42);
    expect(s.depth).toBeLessThanOrEqual(50.3); // el bug viejo lo mandaba más allá de 66 cm
    expect(s.accuracy).toBeGreaterThanOrEqual(80);
  });

  it('con objetivo de 300 cm también converge: ni el 0 % de antes ni un overshoot grande', () => {
    const g = new GhostEngine('pro');
    g.init('target', 300);
    const s = runUntilFinished(g);
    expect(s.isFinished).toBe(true);
    expect(s.swipesLeft).toBe(0);
    expect(s.depth).toBeGreaterThanOrEqual(255);
    expect(s.depth).toBeLessThanOrEqual(303);
  });

  it('si la profundidad supera el objetivo, la precisión es 0 (misma regla que el jugador)', () => {
    const g = new GhostEngine();
    g.init('target', 0.1); // tiny target: any flick overshoots
    const s = runUntilFinished(g, 5000);
    expect(s.isFinished).toBe(true);
    if (s.depth > 0.1) expect(s.accuracy).toBe(0);
  });
});

describe('GhostEngine — modo sprint (time)', () => {
  // El HALLAZGO de la suite anterior (un solo flick y fin) también quedó
  // corregido: el sprint dura 15 s de tiempo de motor con flicks rítmicos
  // (cadencia ≈250–340 ms según dificultad) y swipes ilimitados.
  it('encadena muchos flicks durante los 15 s y no termina antes de tiempo', () => {
    const g = new GhostEngine('pro');
    g.init('time', 50);
    let t = futureTime();
    let flicks = 0;
    let prevVelocity = 0;
    let s = g.getState();
    // 5 simulated seconds: still playing, several flicks already chained
    for (let i = 0; i < 300; i++) {
      s = g.update(DT, (t += 1000 / 60));
      if (s.velocity > prevVelocity + 1) flicks++;
      prevVelocity = s.velocity;
    }
    expect(flicks).toBeGreaterThanOrEqual(5);
    expect(s.isFinished).toBe(false);
    expect(s.depth).toBeGreaterThan(50);
    // Up to 16 s total: the engine clock closes the sprint at 15 s
    for (let i = 0; i < 660 && !s.isFinished; i++) {
      s = g.update(DT, (t += 1000 / 60));
    }
    expect(s.isFinished).toBe(true);
    expect(s.velocity).toBe(0);
  });
});
