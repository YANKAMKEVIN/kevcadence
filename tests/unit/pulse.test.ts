import { describe, expect, it } from 'vitest';
import { beatPulse, IMPACT_LIFE, impactWave, PALIER_LIFE, palierFlare, palierFranchi } from '../../src/render/pulse';

describe('battement du cadran', () => {
  it('culmine pile sur le temps et retombe avant le temps suivant', () => {
    expect(beatPulse(0, 0.5)).toBeCloseTo(1);
    expect(beatPulse(0.05, 0.5)).toBeLessThan(1);
    expect(beatPulse(0.25, 0.5)).toBe(0);
    expect(beatPulse(0.5, 0.5)).toBeGreaterThan(0);
  });
  it('marque plus fort le premier temps de la mesure', () => {
    expect(beatPulse(0, 0.5)).toBeGreaterThan(beatPulse(0.5, 0.5));
    expect(beatPulse(2, 0.5)).toBeCloseTo(beatPulse(0, 0.5));
  });
  it('se tait avant le début du morceau', () => {
    expect(beatPulse(-0.2, 0.5)).toBe(0);
    expect(beatPulse(1, 0)).toBe(0);
  });
});

describe('paliers de série', () => {
  it('se déclenchent une seule fois en franchissant 10, 25, 50, 100', () => {
    expect(palierFranchi(9, 10)).toBe(10);
    expect(palierFranchi(10, 11)).toBe(0);
    expect(palierFranchi(24, 25)).toBe(25);
    expect(palierFranchi(49, 50)).toBe(50);
    expect(palierFranchi(99, 100)).toBe(100);
  });
  it('continuent tous les 50 au-delà de 100', () => {
    expect(palierFranchi(149, 150)).toBe(150);
    expect(palierFranchi(150, 151)).toBe(0);
    expect(palierFranchi(199, 200)).toBe(200);
  });
  it('ne se déclenchent pas quand la série casse', () => {
    expect(palierFranchi(30, 0)).toBe(0);
    expect(palierFranchi(0, 9)).toBe(0);
  });
});

describe('ondes', () => {
  it("l'impact s'élargit et s'efface, plus ample sur un parfait", () => {
    const a = impactWave(0.05, true)!;
    const b = impactWave(0.3, true)!;
    expect(b.radius).toBeGreaterThan(a.radius);
    expect(b.alpha).toBeLessThan(a.alpha);
    expect(impactWave(0.3, true)!.radius).toBeGreaterThan(impactWave(0.3, false)!.radius);
    expect(impactWave(IMPACT_LIFE, true)).toBeNull();
  });
  it('le palier surgit, se pose puis disparaît', () => {
    expect(palierFlare(0)!.scale).toBeLessThan(palierFlare(0.18)!.scale);
    expect(palierFlare(0.6)!.scale).toBeCloseTo(1);
    expect(palierFlare(PALIER_LIFE)).toBeNull();
  });
});
