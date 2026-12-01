/**
 * Main fantôme du premier geste : un voile assombrit l'écran sauf autour du signe désigné,
 * la main pointe ce signe et presse quand l'aiguille l'atteint. Rien ici ne prend de toucher
 * (`pointer-events: none`) : on frappe « à travers » la main. Le DOM n'est écrit qu'aux changements.
 */
import { guideText, type GuideCue, type GuidePhase } from '../play/guide';
import { h } from './dom';

const SVG = 'http://www.w3.org/2000/svg';
/** Main (index pointé vers le haut) dans une boîte de 64 × 64 ; le bout du doigt est en (29, 8). */
const HAND_PATH =
  'M24 30V12a5 5 0 0110 0v14l12.6 3.2A6 6 0 0151 35.6L49 50a8 8 0 01-8 7H30.5a8 8 0 01-6.4-3.2L13.6 39.7a4.4 4.4 0 016.8-5.5L24 38z';

function hand(): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 64 64');
  svg.setAttribute('class', 'guide-hand');
  svg.setAttribute('data-test', 'main-guide');
  const path = document.createElementNS(SVG, 'path');
  path.setAttribute('d', HAND_PATH);
  svg.append(path);
  return svg;
}

export class GuideOverlay {
  readonly el: HTMLElement;
  private readonly tip: HTMLElement;
  private index = -1;
  private phase: GuidePhase | '' = '';
  private ended = false;

  constructor() {
    this.tip = h('p', { class: 'guide-tip', role: 'status' });
    this.el = h('div', { class: 'guide', 'data-test': 'guide' }, h('div', { class: 'guide-veil' }), hand(), this.tip);
  }

  /** Place la main sur le signe désigné ; `point` n'est appelé que si le signe change. */
  update(cue: GuideCue | null, point: (index: number) => { x: number; y: number; r: number }): void {
    if (this.ended) return;
    if (this.el.hidden !== (cue === null)) this.el.hidden = cue === null;
    if (!cue) return;
    if (cue.index !== this.index) {
      this.index = cue.index;
      const p = point(cue.index);
      this.el.style.setProperty('--x', `${p.x.toFixed(1)}px`);
      this.el.style.setProperty('--y', `${p.y.toFixed(1)}px`);
      this.el.style.setProperty('--r', `${p.r.toFixed(1)}px`);
    }
    if (cue.phase !== this.phase) {
      this.phase = cue.phase;
      this.el.dataset.phase = cue.phase;
      this.tip.textContent = guideText(cue.phase);
    }
  }

  /** La taille de l'écran a changé : la position sera recalculée à la prochaine image. */
  relayout(): void {
    this.index = -1;
  }

  /** Premier geste réussi : la main s'efface pour de bon. */
  finish(): void {
    if (this.ended) return;
    this.ended = true;
    this.el.classList.add('fin');
    window.setTimeout(() => this.el.remove(), 450);
  }

  get active(): boolean {
    return !this.ended;
  }
}
