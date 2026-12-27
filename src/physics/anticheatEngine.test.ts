import { describe, it, expect, vi } from 'vitest';
import { AnticheatEngine } from './anticheatEngine';

// All times are injected explicitly: the engine accepts `time` params, so the
// tests are fully deterministic without mocking performance.now (except
// getStatus().fingerContactDuration, which is not asserted exactly).

describe('AnticheatEngine — puntero único', () => {
  it('acepta el primer puntero y registra el inicio del gesto', () => {
    const e = new AnticheatEngine();
    expect(e.handlePointerDown(1, 100, 500, 1000)).toBe(true);
    expect(e.getStatus().activePointerId).toBe(1);
  });

  it('rechaza un segundo puntero con penalización MULTITOUCH y -10 de confianza', () => {
    const onViolation = vi.fn();
    const e = new AnticheatEngine(onViolation);
    e.handlePointerDown(1, 100, 500, 1000);
    expect(e.handlePointerDown(2, 120, 500, 1010)).toBe(false);
    const s = e.getStatus();
    expect(s.violationCount).toBe(1);
    expect(s.lastViolation?.type).toBe('MULTITOUCH_DETECTED');
    expect(s.lastViolation?.severity).toBe('penalty');
    expect(s.biometricTrustScore).toBe(90);
    expect(onViolation).toHaveBeenCalledTimes(1);
    // The original pointer is still the active one
    expect(s.activePointerId).toBe(1);
  });

  it('ignora movimientos de un puntero que no es el activo', () => {
    const e = new AnticheatEngine();
    e.handlePointerDown(1, 100, 500, 1000);
    const r = e.handlePointerMove(99, 100, 400, 1100);
    expect(r.valid).toBe(false);
    expect(r.forceRelease).toBe(false);
    expect(r.dampedVelocityFactor).toBe(0);
  });

  it('soltar un puntero ajeno no libera el activo; soltar el activo sí', () => {
    const e = new AnticheatEngine();
    e.handlePointerDown(1, 100, 500, 1000);
    e.handlePointerUp(99);
    expect(e.getStatus().activePointerId).toBe(1);
    e.handlePointerUp(1);
    expect(e.getStatus().activePointerId).toBeNull();
    // After releasing, a new gesture can start cleanly
    expect(e.handlePointerDown(2, 100, 500, 2000)).toBe(true);
  });
});

describe('AnticheatEngine — ventana balística de 500 ms', () => {
  it('un movimiento hacia arriba dentro de la ventana es válido con factor 1.0', () => {
    const e = new AnticheatEngine();
    e.handlePointerDown(1, 100, 500, 1000);
    const r = e.handlePointerMove(1, 100, 420, 1200);
    expect(r.valid).toBe(true);
    expect(r.forceRelease).toBe(false);
    expect(r.dampedVelocityFactor).toBe(1.0);
  });

  it('borde exacto: 500 ms de contacto todavía es válido', () => {
    const e = new AnticheatEngine();
    e.handlePointerDown(1, 100, 500, 1000);
    const r = e.handlePointerMove(1, 100, 420, 1500);
    expect(r.valid).toBe(true);
  });

  it('501 ms de contacto es DRAG_TIMEOUT: fuerza soltar, factor 0.1 y -2 de confianza', () => {
    const e = new AnticheatEngine();
    e.handlePointerDown(1, 100, 500, 1000);
    const r = e.handlePointerMove(1, 100, 420, 1501);
    expect(r.valid).toBe(false);
    expect(r.forceRelease).toBe(true);
    expect(r.dampedVelocityFactor).toBe(0.1);
    const s = e.getStatus();
    expect(s.lastViolation?.type).toBe('DRAG_TIMEOUT');
    expect(s.lastViolation?.severity).toBe('warning');
    expect(s.biometricTrustScore).toBe(98);
  });
});

describe('AnticheatEngine — inversión de dirección', () => {
  it('bajar más de 2 px sin soltar es DIRECTION_INVERSION y fuerza soltar', () => {
    const e = new AnticheatEngine();
    e.handlePointerDown(1, 100, 500, 1000);
    e.handlePointerMove(1, 100, 400, 1100);
    const r = e.handlePointerMove(1, 100, 403, 1150); // dy = +3 vs last point
    expect(r.valid).toBe(false);
    expect(r.forceRelease).toBe(true);
    expect(r.dampedVelocityFactor).toBe(0.05);
    expect(e.getStatus().lastViolation?.type).toBe('DIRECTION_INVERSION');
  });

  it('borde exacto: bajar justo 2 px no es violación', () => {
    const e = new AnticheatEngine();
    e.handlePointerDown(1, 100, 500, 1000);
    e.handlePointerMove(1, 100, 400, 1100);
    const r = e.handlePointerMove(1, 100, 402, 1150); // dy = +2, rule is dy > 2
    expect(r.valid).toBe(true);
    expect(e.getStatus().violationCount).toBe(0);
  });

  it('la comparación es contra el último punto, no contra el inicio del gesto', () => {
    const e = new AnticheatEngine();
    e.handlePointerDown(1, 100, 500, 1000);
    e.handlePointerMove(1, 100, 300, 1100); // far above start
    const r = e.handlePointerMove(1, 100, 303, 1150); // still above start, but +3 vs last
    expect(r.valid).toBe(false);
    expect(e.getStatus().lastViolation?.type).toBe('DIRECTION_INVERSION');
  });
});

describe('AnticheatEngine — confianza e historial', () => {
  it('la confianza nunca baja de 20 y el historial se capa a 20 violaciones', () => {
    const e = new AnticheatEngine();
    for (let i = 0; i < 30; i++) {
      e.handlePointerDown(1, 0, 0, i * 100);
      e.handlePointerDown(2, 0, 0, i * 100 + 10); // penalty each time
      e.handlePointerUp(1);
    }
    const s = e.getStatus();
    expect(s.violationCount).toBe(20);
    expect(s.biometricTrustScore).toBe(20);
    expect(e.getViolations()).toHaveLength(20);
  });

  it('getViolations devuelve una copia: mutarla no altera el motor', () => {
    const e = new AnticheatEngine();
    e.handlePointerDown(1, 0, 0, 0);
    e.handlePointerDown(2, 0, 0, 10);
    const copy = e.getViolations();
    copy.length = 0;
    expect(e.getViolations()).toHaveLength(1);
  });

  it('reset() libera el puntero activo pero conserva el historial de violaciones de la sesión', () => {
    const e = new AnticheatEngine();
    e.handlePointerDown(1, 0, 0, 0);
    e.handlePointerDown(2, 0, 0, 10);
    e.reset();
    expect(e.getStatus().activePointerId).toBeNull();
    expect(e.getStatus().violationCount).toBe(1);
  });
});
