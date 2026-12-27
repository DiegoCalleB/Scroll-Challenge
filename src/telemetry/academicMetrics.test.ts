import { describe, it, expect } from 'vitest';
import { AcademicTelemetrySuite } from './academicMetrics';

describe('AcademicTelemetrySuite — Fitts (recordFittsTrial)', () => {
  it('tiro perfecto: ID = log2(2D/W), throughput = ID/MT y precisión 100', () => {
    const t = new AcademicTelemetrySuite();
    const m = t.recordFittsTrial(50, 5, 50, 1000);
    expect(m.indexOfDifficulty).toBe(4.32); // log2(100/5) = log2(20)
    expect(m.movementTime).toBe(1);
    expect(m.throughput).toBe(4.32);
    expect(m.accuracy).toBe(100);
    expect(m.effectiveError).toBe(0);
  });

  it('pasarse del objetivo: precisión 0 y error absoluto correcto', () => {
    const t = new AcademicTelemetrySuite();
    const m = t.recordFittsTrial(50, 5, 62.5, 1000);
    expect(m.accuracy).toBe(0);
    expect(m.effectiveError).toBe(12.5);
  });

  it('quedarse a mitad: precisión proporcional y throughput con MT real', () => {
    const t = new AcademicTelemetrySuite();
    const m = t.recordFittsTrial(50, 5, 25, 500);
    expect(m.accuracy).toBe(50);
    expect(m.movementTime).toBe(0.5);
    expect(m.throughput).toBe(8.64); // 4.32 / 0.5
  });

  it('clamps de seguridad: D mínimo 1, W mínimo 0.5 y MT mínimo 0.1 s', () => {
    const t = new AcademicTelemetrySuite();
    const m = t.recordFittsTrial(0, 0, 0, 0);
    expect(m.indexOfDifficulty).toBe(2); // log2(2*1 / 0.5) = log2(4)
    expect(m.movementTime).toBe(0.1);
    expect(m.throughput).toBe(20);
    expect(m.accuracy).toBe(100); // reached === target (0 === 0)
  });

  it('el historial de trials se capa a 50 registros', () => {
    const t = new AcademicTelemetrySuite();
    for (let i = 0; i < 60; i++) t.recordFittsTrial(50, 5, 40, 1000);
    expect(t.getFittsRecords()).toHaveLength(50);
  });
});

describe('AcademicTelemetrySuite — muestras cinemáticas (recordFrame)', () => {
  it('descarta muestras demasiado pegadas (<20 ms) y registra las espaciadas', () => {
    const t = new AcademicTelemetrySuite();
    t.resetSession();
    const base = performance.now();
    t.recordFrame(10, 100, base + 1000); // dt = ~1 s from reset → recorded
    expect(t.getRecentSamples()).toHaveLength(1);
    t.recordFrame(11, 110, base + 1010); // dt = 10 ms → discarded
    expect(t.getRecentSamples()).toHaveLength(1);
    t.recordFrame(12, 120, base + 1100); // dt = 100 ms → recorded
    expect(t.getRecentSamples()).toHaveLength(2);
  });

  it('calcula aceleración y jerk a partir de la velocidad anterior', () => {
    const t = new AcademicTelemetrySuite();
    t.resetSession();
    const base = performance.now();
    t.recordFrame(0, 0, base + 1000); // v=0, a=0
    t.recordFrame(5, 100, base + 2000); // dt=1s → a = 100, jerk = 100
    const [s1, s2] = t.getRecentSamples();
    expect(s1.velocity).toBe(0);
    expect(s2.velocity).toBe(100);
    expect(s2.accel).toBe(100);
    expect(s2.jerk).toBe(100);
  });

  it('el buffer de muestras se capa a 120', () => {
    const t = new AcademicTelemetrySuite();
    t.resetSession();
    const base = performance.now();
    for (let i = 0; i < 200; i++) t.recordFrame(i, i * 2, base + 1000 + i * 50);
    expect(t.getRecentSamples().length).toBeLessThanOrEqual(120);
  });

  it('resetSession vacía las muestras (pero no los trials de Fitts)', () => {
    const t = new AcademicTelemetrySuite();
    const base = performance.now();
    t.recordFrame(1, 10, base + 1000);
    t.recordFittsTrial(50, 5, 50, 1000);
    t.resetSession();
    expect(t.getRecentSamples()).toHaveLength(0);
    expect(t.getFittsRecords()).toHaveLength(1);
  });
});

describe('AcademicTelemetrySuite — exportación', () => {
  it('exportCSV lleva cabecera y una fila por muestra', () => {
    const t = new AcademicTelemetrySuite();
    t.resetSession();
    const base = performance.now();
    t.recordFrame(1, 10, base + 1000);
    t.recordFrame(2, 20, base + 2000);
    const csv = t.exportCSV();
    const lines = csv.split('\n');
    expect(lines[0]).toBe('Timestamp_ms,Depth_cm,Velocity_px_s,Accel_px_s2,Jerk_px_s3');
    expect(lines).toHaveLength(3); // header + 2 samples, no trailing newline
  });

  it('exportJSON es JSON válido con trials y muestras', () => {
    const t = new AcademicTelemetrySuite();
    t.recordFittsTrial(50, 5, 50, 1000);
    const parsed = JSON.parse(t.exportJSON());
    expect(parsed.fittsTrials).toHaveLength(1);
    expect(Array.isArray(parsed.kinematicSamples)).toBe(true);
    expect(typeof parsed.exportDate).toBe('string');
  });
});
