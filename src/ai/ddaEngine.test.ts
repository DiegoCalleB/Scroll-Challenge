import { describe, it, expect } from 'vitest';
import { DDAEngine } from './ddaEngine';

describe('DDAEngine — estado inicial y reset', () => {
  it('arranca en equilibrio: habilidad 50, reto 50, flow óptimo y multiplicadores neutros', () => {
    const s = new DDAEngine().getState();
    expect(s.skillRating).toBe(50);
    expect(s.challengeLevel).toBe(50);
    expect(s.flowIndex).toBe(0);
    expect(s.flowState).toBe('FLOW_OPTIMAL');
    expect(s.frictionMultiplier).toBe(1);
    expect(s.thermalDissipationMod).toBe(1);
    expect(s.targetWindowModifier).toBe(1);
    expect(s.consecutiveFails).toBe(0);
    expect(s.consecutiveSuccesses).toBe(0);
  });

  it('reset() vuelve al estado inicial y vacía el historial', () => {
    const e = new DDAEngine();
    e.recordPerformance(95, false, false);
    e.recordPerformance(10, false, false);
    e.reset();
    const s = e.getState();
    expect(s.skillRating).toBe(50);
    expect(s.challengeLevel).toBe(50);
    expect(s.adaptationHistory).toHaveLength(0);
  });
});

describe('DDAEngine — registro de rendimiento', () => {
  it('un éxito (≥90% sin atasco) suma +4 de habilidad y cuenta la racha', () => {
    const e = new DDAEngine();
    e.recordPerformance(95, false, false);
    const s = e.getState();
    expect(s.skillRating).toBe(54);
    expect(s.consecutiveSuccesses).toBe(1);
    expect(s.consecutiveFails).toBe(0);
  });

  it('borde exacto: 90% cuenta como éxito; 89.9% es resultado equilibrado', () => {
    const ok = new DDAEngine();
    ok.recordPerformance(90, false, false);
    expect(ok.getState().consecutiveSuccesses).toBe(1);

    const mid = new DDAEngine();
    mid.recordPerformance(89.9, false, false);
    const s = mid.getState();
    expect(s.consecutiveSuccesses).toBe(0);
    expect(s.consecutiveFails).toBe(0);
    expect(s.skillRating).toBe(50); // balanced outcome does not move skill
  });

  it('un fallo (<50%) resta −5 de habilidad y cuenta la racha de fallos', () => {
    const e = new DDAEngine();
    e.recordPerformance(30, false, false);
    const s = e.getState();
    expect(s.skillRating).toBe(45);
    expect(s.consecutiveFails).toBe(1);
    expect(s.consecutiveSuccesses).toBe(0);
  });

  it('borde exacto: 50% no es fallo, es equilibrado', () => {
    const e = new DDAEngine();
    e.recordPerformance(50, false, false);
    expect(e.getState().consecutiveFails).toBe(0);
    expect(e.getState().skillRating).toBe(50);
  });

  it('el atasco (jam) convierte incluso un 95% en fallo: manda el atasco sobre la precisión', () => {
    const e = new DDAEngine();
    e.recordPerformance(95, true, false);
    const s = e.getState();
    expect(s.consecutiveFails).toBe(1);
    expect(s.skillRating).toBe(45);
  });

  it('pasarse del objetivo (overflow) con precisión media cuenta como fallo', () => {
    const e = new DDAEngine();
    e.recordPerformance(70, false, true); // 70% is not <50, but overflow triggers the fail branch
    expect(e.getState().consecutiveFails).toBe(1);
    expect(e.getState().skillRating).toBe(45);
  });

  it('pero el overflow NO anula un éxito de ≥90% sin atasco: la primera condición manda', () => {
    // Documented current contract: the success branch checks accuracy and jam
    // only. In real gameplay this combination does not occur in target mode,
    // because an overshoot scores 0 there (see App.tsx triggerGameOver).
    const e = new DDAEngine();
    e.recordPerformance(95, false, true);
    expect(e.getState().consecutiveSuccesses).toBe(1);
  });

  it('las rachas se reinician mutuamente: éxito tras fallo y viceversa', () => {
    const e = new DDAEngine();
    e.recordPerformance(10, false, false);
    e.recordPerformance(10, false, false);
    e.recordPerformance(95, false, false);
    let s = e.getState();
    expect(s.consecutiveFails).toBe(0);
    expect(s.consecutiveSuccesses).toBe(1);
    e.recordPerformance(10, false, false);
    s = e.getState();
    expect(s.consecutiveSuccesses).toBe(0);
    expect(s.consecutiveFails).toBe(1);
  });
});

describe('DDAEngine — límites y estabilidad del PID', () => {
  it('la habilidad se capa a 100 por arriba y a 10 por abajo', () => {
    const pro = new DDAEngine();
    for (let i = 0; i < 40; i++) pro.recordPerformance(100, false, false);
    expect(pro.getState().skillRating).toBe(100);

    const noob = new DDAEngine();
    for (let i = 0; i < 40; i++) noob.recordPerformance(0, false, false);
    expect(noob.getState().skillRating).toBe(10);
  });

  it('el nivel de reto nunca sale de [15, 95] ni el flowIndex de [-1, 1]', () => {
    const e = new DDAEngine();
    for (let i = 0; i < 100; i++) e.recordPerformance(i % 2 ? 100 : 0, false, false);
    const s = e.getState();
    expect(s.challengeLevel).toBeGreaterThanOrEqual(15);
    expect(s.challengeLevel).toBeLessThanOrEqual(95);
    expect(s.flowIndex).toBeGreaterThanOrEqual(-1);
    expect(s.flowIndex).toBeLessThanOrEqual(1);
  });

  it('la fricción derivada nunca sale de [0.92, 1.08]', () => {
    const e = new DDAEngine();
    for (let i = 0; i < 60; i++) {
      e.recordPerformance(i % 3 ? 0 : 100, i % 5 === 0, false);
      const s = e.getState();
      expect(s.frictionMultiplier).toBeGreaterThanOrEqual(0.92);
      expect(s.frictionMultiplier).toBeLessThanOrEqual(1.08);
    }
  });

  it('los modificadores térmicos y de ventana son coherentes con el estado de flow', () => {
    const e = new DDAEngine();
    for (let i = 0; i < 30; i++) {
      e.recordPerformance(70, false, false);
      const s = e.getState();
      if (s.flowState === 'FRUSTRATION') {
        expect(s.thermalDissipationMod).toBe(1.4);
        expect(s.targetWindowModifier).toBe(1.25);
      } else if (s.flowState === 'BOREDOM') {
        expect(s.thermalDissipationMod).toBe(0.8);
        expect(s.targetWindowModifier).toBe(0.85);
      } else {
        expect(s.thermalDissipationMod).toBe(1);
        expect(s.targetWindowModifier).toBe(1);
      }
    }
  });

  it('el historial de adaptación se capa a 50 entradas', () => {
    const e = new DDAEngine();
    for (let i = 0; i < 70; i++) e.recordPerformance(80, false, false);
    expect(e.getState().adaptationHistory).toHaveLength(50);
  });
});
