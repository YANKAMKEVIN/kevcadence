/** Placement du cadran : centre et rayon, de sorte que les jauges latérales restent dans l'écran. */

/** Rayon des jauges Souffle / Voyage, en multiple du rayon du cadran. */
export const GAUGE_K = 1.36;
/** Marge minimale entre une jauge et le bord de l'écran (px CSS). */
export const EDGE = 10;

export interface DialLayout {
  cx: number;
  cy: number;
  r: number;
}

export function gaugeWidth(r: number): number {
  return Math.max(4, r * 0.03);
}

export function dialLayout(w: number, h: number): DialLayout {
  const portrait = h > w;
  const cx = w / 2;
  const cy = portrait ? h * 0.47 : h * 0.53;
  // Les jauges (à GAUGE_K × r, épaisseur r × 0,03) doivent tenir dans la largeur.
  const fit = (w / 2 - EDGE - 2) / (GAUGE_K + 0.015);
  const r = Math.max(20, Math.min(w * (portrait ? 0.38 : 0.3), h * 0.33, fit));
  return { cx, cy, r };
}
