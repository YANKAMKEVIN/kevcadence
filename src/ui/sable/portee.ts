/**
 * La portée de dunes : cinq lignes de crête ondulées (y = A·cos(2πx/P)) et des grains de sable qui
 * glissent le long. Mouvement en transform seulement : le grain avance d'un pas régulier en x pendant
 * qu'un second calque le fait monter et descendre (aller-retour adouci) au rythme exact de la vague.
 * Coupé sous prefers-reduced-motion et sous le réglage « Animations réduites » (voir portee.css).
 */
import './portee.css';
import { h } from '../dom';

const SVG = 'http://www.w3.org/2000/svg';

/** Période et amplitude des lignes (px). Les mêmes valeurs sont écrites dans portee.css (testé). */
export const PERIODE = 96;
export const AMPLITUDE = 4;
/** Durée d'une période parcourue par un grain (s) ; un grain glisse sur deux périodes puis s'efface. */
export const TEMPS = 3.5;
const LARGEUR = 2400;

export interface PorteeOptions {
  /** Nombre de lignes (5 pour une portée). */
  lignes?: number;
  /** Écart entre deux lignes (px). */
  ecart?: number;
  /** Grains par ligne ; 0 pour une portée immobile. */
  grains?: number;
  /** Classe ajoutée (couleur des lignes selon le support). */
  classe?: string;
}

/** Ordonnée de la ligne au point x (px), avant translation : crête en x = k·PERIODE. */
export function crest(x: number): number {
  return AMPLITUDE * Math.cos((2 * Math.PI * x) / PERIODE);
}

/** Tracé d'une ligne de dune, centrée sur `mid`. */
export function dunePath(mid: number, width = LARGEUR, step = 6): string {
  let d = `M0 ${(mid + crest(0)).toFixed(2)}`;
  for (let x = step; x <= width; x += step) d += `L${x} ${(mid + crest(x)).toFixed(2)}`;
  return d;
}

/** Positions de départ (en périodes) et avance de phase (s) des grains d'une ligne : réparties, déterministes. */
export function grainSeeds(line: number, count: number): { k: number; delay: number }[] {
  return Array.from({ length: count }, (_, g) => ({
    k: (line * 3 + g * 3 + (line % 2)) % 8,
    delay: -(((line * 1.7 + g * 2.9) % 2) * TEMPS),
  }));
}

export function portee(opts: PorteeOptions = {}): HTMLElement {
  const lignes = opts.lignes ?? 5;
  const ecart = opts.ecart ?? 14;
  const height = (lignes - 1) * ecart + AMPLITUDE * 2 + 4;
  const top = AMPLITUDE + 2;
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('width', String(LARGEUR));
  svg.setAttribute('height', String(height));
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const el = h('div', { class: `portee ${opts.classe ?? ''}`.trim(), 'aria-hidden': 'true', style: `height:${height}px` });
  el.append(svg);
  for (let i = 0; i < lignes; i++) {
    const mid = top + i * ecart;
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', dunePath(mid));
    svg.append(path);
    for (const seed of grainSeeds(i, opts.grains ?? 0)) {
      const delay = `animation-delay:${seed.delay.toFixed(2)}s`;
      el.append(h('span', { class: 'grain-x', style: `left:${seed.k * PERIODE - 2}px;top:${mid - 2}px;${delay}` }, h('span', { class: 'grain-y', style: delay }, h('i', {}))));
    }
  }
  return el;
}
