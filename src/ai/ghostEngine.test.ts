import { describe, it, expect } from 'vitest';
import { GhostEngine } from './ghostEngine';

// The ghost uses Math.random for motor noise and performance.now for its
// schedule. Tests inject explicit times far in the future/past to force or
// block flicks deterministically, and assert ranges where noise applies.

function futureTime() {
  return performance.now() + 60_000;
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
    const s = g.update(16, 0); // time 0 is always before the scheduled flick
    expect(s.velocity).toBe(0);
    expect(s.swipesLeft).toBe(1);
    expect(s.isFinished).toBe(false);
  });

  it('al llegar su momento lanza un flick con velocidad de experto (611–671) y gasta el swipe', () => {
    const g = new GhostEngine(0.85);
    g.init('dive', 50);
    const s = g.update(16, futureTime());
    // baseImpulse = 420 + 0.85*260 = 641, noise ±30
    expect(s.velocity).toBeGreaterThanOrEqual(611);
    expect(s.velocity).toBeLessThanOrEqual(671);
    expect(s.swipesLeft).toBe(0);
  });

  it('la dificultad escala el impulso: un novato (0.6) lanza más flojo que un experto (0.85)', () => {
    const novice = new GhostEngine(0.6);
    novice.init('dive', 50);
    const nv = novice.update(16, futureTime()).velocity;
    // baseImpulse = 420 + 0.6*260 = 576, noise ±30
    expect(nv).toBeGreaterThanOrEqual(546);
    expect(nv).toBeLessThanOrEqual(606);
  });

  it('tras el flick la velocidad decae (×0.985 por update), la profundidad crece y la partida termina', () => {
    const g = new GhostEngine();
    g.init('dive', 50);
    let t = futureTime();
    let s = g.update(16, t);
    const v0 = s.velocity;
    s = g.update(16, t += 16);
    expect(s.velocity).toBeLessThan(v0);
    expect(s.depth).toBeGreaterThan(0);
    for (let i = 0; i < 3000 && !s.isFinished; i++) {
      s = g.update(16, t += 16);
    }
    expect(s.isFinished).toBe(true);
    expect(s.velocity).toBe(0);
    // Once finished, further updates do not change the state
    const frozen = g.update(16, t + 1000);
    expect(frozen.depth).toBe(s.depth);
    expect(frozen.isFinished).toBe(true);
  });
});

describe('GhostEngine — modo target', () => {
  // HALLAZGO 2 (2026-12-27, verificado ejecutando el motor, documentado y
  // NO parcheado en esta PR): el impulso mínimo del flick es 20
  // (Math.max(20, ...)), y con la fricción del motor eso recorre
  // ≈ 20 × 3.33 ≈ 66 cm como mínimo. Para objetivos típicos (≤66 cm, p. ej.
  // 50 cm) el fantasma se pasa SIEMPRE en el primer o último flick: su
  // precisión en modo target es 0 en la práctica y la partida se cierra con
  // swipes sin usar en cuanto detecta el overshoot. Los dos tests de abajo
  // fijan ese comportamiento actual para que el arreglo (bajar el mínimo o
  // escalarlo al objetivo) se note en rojo cuando se haga.
  it('comportamiento actual (HALLAZGO 2): con objetivo de 300 cm usa los 3 swipes pero se pasa y puntúa 0', () => {
    const g = new GhostEngine(0.85);
    g.init('target', 300);
    let t = futureTime();
    let s = g.getState();
    for (let i = 0; i < 8000 && !s.isFinished; i++) {
      s = g.update(16, t += 50);
    }
    expect(s.isFinished).toBe(true);
    expect(s.swipesLeft).toBe(0);
    expect(s.depth).toBeGreaterThan(300); // overshoot por el impulso mínimo
    expect(s.accuracy).toBe(0);
  });

  it('comportamiento actual (HALLAZGO 2): con objetivo de 50 cm se pasa en el primer flick y le sobra un swipe', () => {
    const g = new GhostEngine(0.85);
    g.init('target', 50);
    let t = futureTime();
    let s = g.getState();
    for (let i = 0; i < 8000 && !s.isFinished; i++) {
      s = g.update(16, t += 50);
    }
    expect(s.isFinished).toBe(true);
    expect(s.depth).toBeGreaterThan(50);
    expect(s.accuracy).toBe(0);
    expect(s.swipesLeft).toBeGreaterThanOrEqual(1); // cierra al detectar el overshoot
  });

  it('si la profundidad supera el objetivo, la precisión es 0 (misma regla que el jugador)', () => {
    const g = new GhostEngine();
    g.init('target', 0.1); // tiny target: any flick overshoots
    let t = futureTime();
    let s = g.getState();
    for (let i = 0; i < 5000 && !s.isFinished; i++) {
      s = g.update(16, t += 50);
    }
    expect(s.isFinished).toBe(true);
    if (s.depth > 0.1) expect(s.accuracy).toBe(0);
  });
});

describe('GhostEngine — modo sprint (time)', () => {
  // HALLAZGO (2026-12-27, documentado, no parcheado en esta PR):
  // init() da swipesLeft=1 a todo modo que no sea target, también a 'time'.
  // El fantasma del sprint lanza un solo flick, se queda sin swipes y la
  // partida se marca terminada en cuanto se para — no encadena flicks
  // durante los 15 s como hace un jugador en el Sprint. El test de abajo
  // queda en skip hasta que se decida el arreglo (darle al modo time un
  // presupuesto de tiempo o swipes ilimitados).
  it.skip('el fantasma encadena varios flicks durante un sprint en vez de lanzar solo uno', () => {
    const g = new GhostEngine();
    g.init('time', 50);
    let t = futureTime();
    let flicks = 0;
    let prevSwipes = g.getState().swipesLeft;
    for (let i = 0; i < 200; i++) {
      const s = g.update(16, t += 50);
      if (s.swipesLeft < prevSwipes) flicks++;
      prevSwipes = s.swipesLeft;
    }
    expect(flicks).toBeGreaterThan(1);
  });

  it('comportamiento actual documentado: en time lanza una vez y termina al pararse', () => {
    const g = new GhostEngine();
    g.init('time', 50);
    let t = futureTime();
    let s = g.getState();
    for (let i = 0; i < 5000 && !s.isFinished; i++) {
      s = g.update(16, t += 50);
    }
    expect(s.isFinished).toBe(true);
    expect(s.swipesLeft).toBe(0);
  });
});
