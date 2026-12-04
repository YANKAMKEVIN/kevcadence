/**
 * HUD de la partie, dans la matière de la partition : le nom du morceau posé sur une portée d'argent,
 * le score gravé sur une plaque d'argent ciselé, la pause en chevillier de cuir à deux cordes.
 */
import './hud.css';
import { h } from '../dom';
import { portee } from './portee';

const SVG = 'http://www.w3.org/2000/svg';

/** Deux cordes verticales tendues entre chevilles : le signe « pause » de l'imzad. */
function deuxCordes(): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'deux-cordes');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  for (const x of [8.5, 15.5]) {
    const line = document.createElementNS(SVG, 'line');
    line.setAttribute('x1', String(x));
    line.setAttribute('x2', String(x));
    line.setAttribute('y1', '4');
    line.setAttribute('y2', '20');
    svg.append(line);
    for (const y of [3, 21]) {
      const peg = document.createElementNS(SVG, 'rect');
      peg.setAttribute('x', String(x - 2));
      peg.setAttribute('y', String(y - 2));
      peg.setAttribute('width', '4');
      peg.setAttribute('height', '4');
      peg.setAttribute('transform', `rotate(45 ${x} ${y})`);
      svg.append(peg);
    }
  }
  return svg;
}

export function pauseButton(onClick: () => void): HTMLButtonElement {
  return h('button', { class: 'pause', type: 'button', 'aria-label': 'Pause', onclick: () => onClick() }, h('span', { class: 'pause-fond', 'aria-hidden': 'true' }), deuxCordes());
}

export function scorePlate(): HTMLDivElement {
  return h('div', { class: 'score plaque', 'data-test': 'score' }, '0');
}

/** Nom du morceau et étape, posés sur une portée d'argent immobile. */
export function songStaff(title: string, sub: string): HTMLDivElement {
  return h('div', { class: 'song' }, h('b', {}, title), h('span', {}, sub), portee({ lignes: 5, ecart: 3, grains: 0, classe: 'argent hud-portee' }));
}
