/**
 * Boutons de la partition de sable.
 * - La corde : bande indigo touareg, liseré d'argent ciselé, une corde d'imzad tendue entre deux
 *   chevilles d'argent. On la pince : elle vibre (oscillation amortie, transform seulement).
 * - La note : action secondaire, une tête de note posée sur une ligne de dune, sans fond.
 */
import './corde.css';
import { h } from '../dom';

const SVG = 'http://www.w3.org/2000/svg';

type Extra = Record<string, string | number | boolean | undefined>;

/** La corde elle-même : un trait légèrement bombé, écrasé à plat au repos (scaleY 0), qui vibre au pincement. */
export function fil(cls = 'fil'): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', cls);
  svg.setAttribute('viewBox', '0 0 100 12');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const g = document.createElementNS(SVG, 'g');
  g.setAttribute('class', 'fil-vibre');
  const path = document.createElementNS(SVG, 'path');
  path.setAttribute('d', 'M0 6 Q50 12 100 6');
  path.setAttribute('vector-effect', 'non-scaling-stroke');
  g.append(path);
  svg.append(g);
  return svg;
}

/** Fait vibrer la corde d'un bouton (classe retirée à la fin de l'animation, rejouable). */
export function pluck(el: HTMLElement): void {
  el.classList.remove('pince');
  // Relance l'animation même si elle tournait encore (lecture de la mise en page voulue).
  void el.offsetWidth;
  el.classList.add('pince');
}

function wirePluck(el: HTMLElement): void {
  el.addEventListener('pointerdown', () => pluck(el));
  el.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && pluck(el));
  el.addEventListener('animationend', (e) => (e.target as Element).classList.contains('fil-vibre') && el.classList.remove('pince'));
}

/** Bouton d'action principal : la corde tendue. `sub` : seconde ligne sous la corde. */
export function cordeButton(label: string, onClick: () => void, extra: Extra = {}, sub?: string, cls = ''): HTMLButtonElement {
  const el = h(
    'button',
    { class: `corde ${cls}`.trim(), type: 'button', onclick: () => onClick(), ...extra },
    h('span', { class: 'corde-fond', 'aria-hidden': 'true' }),
    h('span', { class: 'corde-texte' }, label),
    h('span', { class: 'corde-tendue', 'aria-hidden': 'true' }, fil()),
    sub ? h('small', {}, sub) : null,
  );
  wirePluck(el);
  return el;
}

/** Action secondaire : une note posée sur la ligne de dune. */
export function noteButton(label: string, onClick: () => void, extra: Extra = {}, cls = ''): HTMLButtonElement {
  const el = h('button', { class: `note ${cls}`.trim(), type: 'button', onclick: () => onClick(), ...extra }, h('span', {}, label));
  return el;
}
