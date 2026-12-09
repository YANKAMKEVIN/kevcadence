import { describe, expect, it } from 'vitest';
import { CRANS, accordPalier, aubeEveil, cranEveil, mesure, souffle, voileEveil } from '../../src/render/eveil';

describe('le désert s’éveille', () => {
  it('monte d’un cran à chaque palier de série, retombe à zéro sur un raté', () => {
    expect(cranEveil(0)).toBe(0);
    expect(cranEveil(4)).toBe(0);
    expect(cranEveil(5)).toBe(1);
    expect(cranEveil(24)).toBe(2);
    expect(cranEveil(25)).toBe(3);
    expect(cranEveil(100)).toBe(CRANS.length);
    expect(cranEveil(400)).toBe(CRANS.length);
  });

  it('le voile s’éclaircit à chaque cran, sans jamais disparaître', () => {
    let prev = 2;
    for (let c = 0; c <= CRANS.length; c++) {
      const v = voileEveil(c);
      expect(v).toBeLessThan(prev);
      prev = v;
    }
    expect(voileEveil(0)).toBe(1);
    expect(voileEveil(CRANS.length)).toBeCloseTo(0.35);
    expect(voileEveil(99)).toBeCloseTo(0.35);
  });

  it('l’aube pointe dès le premier cran, grandit et culmine au dernier', () => {
    expect(aubeEveil(0)).toBe(0);
    expect(aubeEveil(1)).toBeCloseTo(0.3);
    expect(aubeEveil(2)).toBeGreaterThan(aubeEveil(1));
    expect(aubeEveil(CRANS.length)).toBe(1);
  });

  it('souffle sur chaque nouvelle mesure, une fois éveillé', () => {
    expect(mesure(-0.5, 2)).toBe(-1);
    expect(mesure(0, 2)).toBe(0);
    expect(mesure(3.99, 2)).toBe(1);
    expect(mesure(4, 2)).toBe(2);
    expect(souffle(1, 2, 1)).toBe(true);
    expect(souffle(2, 2, 3)).toBe(false);
    expect(souffle(1, 2, 0)).toBe(false);
  });

  it('accord de palier : quatre notes, plus aigu pour un palier plus haut', () => {
    expect(accordPalier(10)).toHaveLength(4);
    expect(accordPalier(100)[0]!).toBeGreaterThan(accordPalier(10)[0]!);
  });
});
