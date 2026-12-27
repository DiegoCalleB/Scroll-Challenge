import { describe, it, expect } from 'vitest';
import { PCGEngine, TerrainFeature } from './pcgEngine';

const FRICTION_BY_TYPE: Record<TerrainFeature['type'], number> = {
  BOOST_PAD: 0.65,
  GRAVEL_PATCH: 1.55,
  WIND_SHEAR: 1.25,
  PRECISION_GATE: 0.9,
};

describe('PCGEngine — determinismo (misma semilla, mismo circuito)', () => {
  it('dos motores con la misma semilla generan el corredor idéntico', () => {
    const a = new PCGEngine(42).generateCorridor(300);
    const b = new PCGEngine(42).generateCorridor(300);
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(0);
  });

  it('la semilla por defecto es 42 y el parámetro de generateCorridor manda sobre ella', () => {
    const byDefault = new PCGEngine().generateCorridor(300);
    const explicit = new PCGEngine(999).generateCorridor(300, 42);
    expect(byDefault).toEqual(explicit);
  });

  it('semillas distintas generan corredores distintos', () => {
    const a = new PCGEngine(1).generateCorridor(500);
    const b = new PCGEngine(2).generateCorridor(500);
    expect(a).not.toEqual(b);
  });

  it('generar dos veces con el mismo motor no acumula estado: el resultado se repite', () => {
    const e = new PCGEngine(7);
    expect(e.generateCorridor(300)).toEqual(e.generateCorridor(300));
  });
});

describe('PCGEngine — estructura del corredor', () => {
  it('distancias cortas no generan nada: la primera anomalía cae tras la ventana de lanzamiento', () => {
    const e = new PCGEngine(42);
    expect(e.generateCorridor(0)).toEqual([]);
    expect(e.generateCorridor(10)).toEqual([]);
    expect(e.generateCorridor(-100)).toEqual([]);
  });

  it('todas las anomalías empiezan dentro del corredor, en orden y sin solaparse', () => {
    const features = new PCGEngine(42).generateCorridor(1000);
    expect(features.length).toBeGreaterThan(5);
    for (let i = 0; i < features.length; i++) {
      const f = features[i];
      expect(f.startDepth).toBeLessThan(1000);
      expect(f.endDepth).toBeGreaterThan(f.startDepth);
      // length between 5 and 17 cm
      expect(f.endDepth - f.startDepth).toBeGreaterThanOrEqual(4.9);
      expect(f.endDepth - f.startDepth).toBeLessThanOrEqual(17.1);
      if (i > 0) expect(f.startDepth).toBeGreaterThan(features[i - 1].endDepth);
    }
  });

  it('la primera anomalía empieza entre 35 y 75 cm (15 de margen + hueco de 20 a 60)', () => {
    const first = new PCGEngine(42).generateCorridor(300)[0];
    expect(first.startDepth).toBeGreaterThan(35);
    expect(first.startDepth).toBeLessThanOrEqual(75);
  });

  it('cada tipo lleva su fricción, etiqueta y color fijos, y los ids son únicos con la semilla', () => {
    const features = new PCGEngine(42).generateCorridor(2000);
    const types = new Set(features.map(f => f.type));
    expect(types.size).toBe(4); // over 2000 cm all four types show up
    for (const f of features) {
      expect(f.frictionFactor).toBe(FRICTION_BY_TYPE[f.type]);
      expect(f.label.length).toBeGreaterThan(0);
      expect(f.color).toMatch(/^#[0-9a-f]{6}$/);
      expect(f.id.startsWith('feat_42_')).toBe(true);
    }
    expect(new Set(features.map(f => f.id)).size).toBe(features.length);
  });
});

describe('PCGEngine — getActiveFeature', () => {
  const feats: TerrainFeature[] = [
    { id: 'a', type: 'BOOST_PAD', startDepth: 100, endDepth: 110, frictionFactor: 0.65, label: '', color: '' },
    { id: 'b', type: 'GRAVEL_PATCH', startDepth: 110, endDepth: 120, frictionFactor: 1.55, label: '', color: '' },
  ];

  it('devuelve la anomalía que contiene la profundidad, bordes incluidos', () => {
    const e = new PCGEngine();
    expect(e.getActiveFeature(100, feats)?.id).toBe('a');
    expect(e.getActiveFeature(105, feats)?.id).toBe('a');
    expect(e.getActiveFeature(110, feats)?.id).toBe('a'); // first match wins on a shared edge
    expect(e.getActiveFeature(115, feats)?.id).toBe('b');
    expect(e.getActiveFeature(120, feats)?.id).toBe('b');
  });

  it('fuera de toda anomalía devuelve null, también con la lista vacía', () => {
    const e = new PCGEngine();
    expect(e.getActiveFeature(99.9, feats)).toBeNull();
    expect(e.getActiveFeature(120.1, feats)).toBeNull();
    expect(e.getActiveFeature(105, [])).toBeNull();
  });
});
