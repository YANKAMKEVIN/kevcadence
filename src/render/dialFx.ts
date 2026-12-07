/**
 * Le cadran vivant (version 1.5) : battement de l'anneau, ondes d'impact, arcs rouges des ratés,
 * embrasement des paliers de série. Les courbes sont dans pulse.ts (fonctions pures, testées).
 */
import type { Particles } from './particles';
import { beatPulse, impactWave, IMPACT_LIFE, palierFlare, palierFranchi } from './pulse';

const TAU = Math.PI * 2;
/** Rouge du « Raté » (JUDGE_COLOR.rate dans dial.ts). */
const RATE = '#ff7a6b';

/** Texte à liseré sombre : il se lit par-dessus l'astrolabe et les étincelles. */
export function outlined(g: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, edge: number): void {
  g.lineJoin = 'round';
  g.lineWidth = Math.max(3, edge);
  g.strokeStyle = 'rgba(12,10,30,0.82)';
  g.strokeText(text, x, y);
  g.fillStyle = color;
  g.fillText(text, x, y);
}

export interface FxGeo {
  cx: number;
  cy: number;
  r: number;
  accent: string;
  glow: string;
  reduced: boolean;
}

export interface Impact {
  x: number;
  y: number;
  born: number;
  strong: boolean;
  color: string;
}

export class DialFx {
  private readonly impacts: Impact[] = [];
  private readonly misses: { angle: number; born: number }[] = [];
  private palier: { value: number; born: number } | null = null;
  private lastCombo = 0;

  impact(i: Impact): void {
    if (this.impacts.length >= 16) this.impacts.shift();
    this.impacts.push(i);
  }

  miss(angle: number, born: number): void {
    if (this.misses.length >= 8) this.misses.shift();
    this.misses.push({ angle, born });
  }

  /** Suit la série ; au franchissement d'un palier, lance l'embrasement et une gerbe tout autour de l'anneau. */
  track(combo: number, t: number, fx: Particles, o: FxGeo): number {
    const p = palierFranchi(this.lastCombo, combo);
    this.lastCombo = combo;
    if (!p) return 0;
    this.palier = { value: p, born: t };
    const n = o.reduced ? 6 : 16;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU;
      fx.burst(o.cx + Math.cos(a) * o.r, o.cy + Math.sin(a) * o.r, 3, k % 2 ? o.accent : o.glow, o.r * 0.014, o.reduced ? 0.3 : 0.9);
    }
    return p;
  }

  /** L'anneau de laiton respire sur chaque temps, plus fort sur le premier de la mesure. */
  drawBeat(g: CanvasRenderingContext2D, o: FxGeo, t: number, beatDur: number): void {
    if (o.reduced) return;
    const p = beatPulse(t, beatDur);
    if (p <= 0) return;
    g.strokeStyle = o.accent;
    g.shadowColor = o.accent;
    g.shadowBlur = 18 * p;
    g.globalAlpha = 0.55 * p;
    g.lineWidth = o.r * (0.025 + 0.03 * p);
    g.beginPath();
    g.arc(o.cx, o.cy, o.r * (1.005 + 0.012 * p), 0, TAU);
    g.stroke();
    g.globalAlpha = 0.18 * p;
    g.lineWidth = 2;
    g.beginPath();
    g.arc(o.cx, o.cy, o.r * (1.06 + 0.06 * p), 0, TAU);
    g.stroke();
    g.shadowBlur = 0;
    g.globalAlpha = 1;
  }

  /** Signe manqué : l'anneau rougit un instant à cet endroit. */
  drawMisses(g: CanvasRenderingContext2D, o: FxGeo, t: number): void {
    for (const m of this.misses) {
      const age = t - m.born;
      if (age < 0 || age > 0.5) continue;
      g.strokeStyle = RATE;
      g.globalAlpha = (1 - age / 0.5) * 0.8;
      g.lineWidth = o.r * 0.07;
      g.lineCap = 'round';
      g.beginPath();
      g.arc(o.cx, o.cy, o.r, m.angle - 0.16, m.angle + 0.16);
      g.stroke();
      g.lineCap = 'butt';
    }
    g.globalAlpha = 1;
  }

  /** Onde d'impact qui part du signe frappé : le signe « éclate » au lieu de disparaître. */
  drawImpacts(g: CanvasRenderingContext2D, o: FxGeo, t: number): void {
    const nr = o.r * 0.085;
    for (const i of this.impacts) {
      const w = impactWave(t - i.born, i.strong);
      if (!w) continue;
      const age = t - i.born;
      // Le signe lui-même, qui gonfle et blanchit pendant le premier dixième de seconde.
      if (age < 0.12) {
        g.globalAlpha = 1 - age / 0.12;
        g.fillStyle = '#fff6d8';
        g.beginPath();
        g.arc(i.x, i.y, nr * (1 + age * 4), 0, TAU);
        g.fill();
      }
      g.globalAlpha = w.alpha;
      g.strokeStyle = i.color;
      g.lineWidth = Math.max(1.5, nr * 0.28 * (1 - age / IMPACT_LIFE));
      g.beginPath();
      g.arc(i.x, i.y, nr * (o.reduced ? 1.2 : w.radius), 0, TAU);
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  /** Palier de série : une onde dorée part du centre et « 25 D'AFFILÉE ! » surgit au cœur du cadran. */
  drawPalier(g: CanvasRenderingContext2D, o: FxGeo, t: number): void {
    const p = this.palier;
    if (!p) return;
    const f = palierFlare(t - p.born);
    if (!f) {
      this.palier = null;
      return;
    }
    if (!o.reduced) {
      g.strokeStyle = o.accent;
      g.shadowColor = o.accent;
      g.shadowBlur = 24;
      g.globalAlpha = f.alpha * 0.8;
      g.lineWidth = o.r * 0.05 * f.alpha + 2;
      g.beginPath();
      g.arc(o.cx, o.cy, o.r * f.radius, 0, TAU);
      g.stroke();
      g.shadowBlur = 0;
    }
    g.globalAlpha = f.alpha;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const size = Math.round(o.r * 0.2 * (o.reduced ? 1 : f.scale));
    g.font = `500 ${size}px "Reem Kufi", serif`;
    outlined(g, `${p.value} D'AFFILÉE !`, o.cx, o.cy - o.r * 0.55, '#ffe08a', size * 0.14);
    g.textBaseline = 'alphabetic';
    g.globalAlpha = 1;
  }
}
