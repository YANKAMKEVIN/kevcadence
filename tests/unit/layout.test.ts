// Placement du cadran : les jauges Souffle / Voyage ne doivent jamais sortir de l'écran.
import { describe, expect, it } from 'vitest';
import { dialLayout, EDGE, GAUGE_K, gaugeWidth } from '../../src/render/layout';

const SCREENS: Array<[string, number, number]> = [
  ['Pixel 7 portrait', 412, 839],
  ['iPhone SE portrait', 375, 667],
  ['petit Android portrait', 320, 640],
  ['Pixel 7 paysage', 915, 412],
  ['tablette portrait', 820, 1180],
  ['ordinateur', 1366, 768],
  ['ordinateur large', 2560, 1080],
];

describe('placement du cadran', () => {
  it.each(SCREENS)('%s : jauges entièrement visibles', (_n, w, h) => {
    const { cx, cy, r } = dialLayout(w, h);
    const outer = r * GAUGE_K + gaugeWidth(r) / 2;
    expect(cx - outer).toBeGreaterThanOrEqual(EDGE);
    expect(cx + outer).toBeLessThanOrEqual(w - EDGE);
    // Les jauges ne couvrent que ±0,38 π autour de l'horizontale : leur hauteur est bornée par sin(0,38 π).
    const vert = r * GAUGE_K * Math.sin(Math.PI * 0.38);
    expect(cy - vert).toBeGreaterThan(0);
    expect(cy + vert).toBeLessThan(h);
  });

  it('le cadran reste grand : au moins 30 % de la largeur en portrait', () => {
    for (const [, w, h] of SCREENS.filter(([, w, h]) => h > w)) expect(dialLayout(w, h).r / w).toBeGreaterThan(0.33);
  });

  it("sur ordinateur, le rayon ne change pas par rapport à l'ancien réglage", () => {
    expect(dialLayout(1366, 768).r).toBeCloseTo(768 * 0.33);
  });
});
