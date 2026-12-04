/**
 * Feuille de sable : la partition posée sur le désert. Bord en crête de dune (en haut sur un écran
 * debout, à gauche sur un écran couché), sable ridé dessous. La peinture reste visible au-delà.
 */
import { h } from '../dom';

const SVG = 'http://www.w3.org/2000/svg';

function crete(cls: string, viewBox: string, d: string): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', `crete ${cls}`);
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const path = document.createElementNS(SVG, 'path');
  path.setAttribute('d', d);
  svg.append(path);
  return svg;
}

export function feuille(): HTMLElement {
  return h(
    'div',
    { class: 'feuille sable', 'aria-hidden': 'true' },
    crete('crete-haut', '0 0 400 40', 'M0 41L0 24C60 6 112 2 172 15S292 36 332 20S384 4 400 10L400 41Z'),
    crete('crete-gauche', '0 0 40 400', 'M41 0L24 0C6 60 2 112 15 172S36 292 20 332S4 384 10 400L41 400Z'),
  );
}
