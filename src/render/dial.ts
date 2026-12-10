/**
 * Rendu du cadran (Canvas 2D). Le décor fixe (anneau gravé, graduations) est pré-rendu
 * dans une toile hors écran à chaque redimensionnement ; chaque image ne dessine que
 * l'aiguille, les signes et les effets.
 */
import { clamp, easeOutCubic } from '../core/math';
import type { Note } from '../core/types';
import type { Session } from '../play/session';
import { Particles } from './particles';
import { drawDialBase } from './dialBase';
import { dialLayout, GAUGE_K, gaugeWidth } from './layout';
import { DialFx, outlined } from './dialFx';
import { COULEUR_SOUFFLE, alerte, boutArc, epaisseurAlerte, libelleJauge, motAlerte, niveauSouffle, pourcent, recadre, tailleLibelle } from './jauges';
import { libelle, perle } from './jaugesDessin';

const TAU = Math.PI * 2;
const JUDGE_LABEL = { parfait: 'PARFAIT', bien: 'BIEN', juste: 'JUSTE', rate: 'RATÉ' } as const;
export const JUDGE_COLOR = { parfait: '#ffe08a', bien: '#8ff0d8', juste: '#c9b8ff', rate: '#ff7a6b' } as const;
/**
 * Couleur de chaque signe, la même à toutes les étapes : frappe dorée, tenue corail, éclat turquoise.
 * Les formes (disque, arc, losange fléché) portent aussi la règle ; les couleurs restent distinctes
 * dans les trois daltonismes (tests/unit/palette.test.ts).
 */
export const NOTE_COLOR = { tap: '#f2c46b', hold: '#ff8a6b', swipe: '#3fd6c6' } as const;

export interface DialStyle {
  accent: string;
  glow: string;
  approach: number;
  highContrast: boolean;
  reducedMotion: boolean;
}

interface Popup {
  text: string;
  sub: string;
  color: string;
  born: number;
}

export class DialRenderer {
  private readonly g: CanvasRenderingContext2D;
  private readonly base = document.createElement('canvas');
  private w = 0;
  private h = 0;
  private dpr = 1;
  cx = 0;
  cy = 0;
  r = 100;
  private popup: Popup | null = null;
  private readonly fx = new Particles(180);
  private flash = 0;
  private readonly vivant = new DialFx();
  private lastFrame = performance.now();
  private style: DialStyle = { accent: '#f2b84b', glow: '#5fd3d0', approach: 1, highContrast: false, reducedMotion: false };

  constructor(private readonly canvas: HTMLCanvasElement) {
    const g = canvas.getContext('2d', { alpha: true });
    if (!g) throw new Error('Canvas 2D indisponible');
    this.g = g;
  }

  setStyle(s: DialStyle): void {
    this.style = s;
    this.prerender();
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = Math.max(1, rect.width);
    this.h = Math.max(1, rect.height);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    ({ cx: this.cx, cy: this.cy, r: this.r } = dialLayout(this.w, this.h));
    this.prerender();
  }

  /** Position écran d'un angle sur l'anneau. */
  private at(angle: number, radius = this.r): [number, number] {
    return [this.cx + Math.cos(angle) * radius, this.cy + Math.sin(angle) * radius];
  }

  private prerender(): void {
    const b = this.base;
    b.width = this.canvas.width;
    b.height = this.canvas.height;
    const g = b.getContext('2d');
    if (!g) return;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    drawDialBase(g, this.cx, this.cy, this.r, this.style.highContrast);
  }

  /** Déclenche les effets d'un retour de jugement. */
  private react(session: Session, t: number): void {
    for (const f of session.feedback) {
      const n = f.note;
      const a = this.angleOf(session, n.kind === 'hold' && f.part === 'tail' ? n.end : n.time);
      const [x, y] = this.at(a);
      if (f.judgement !== 'rate') {
        const strong = f.judgement === 'parfait';
        this.fx.burst(x, y, strong ? 18 : 10, strong ? this.style.glow : this.style.accent, this.r * 0.012, this.style.reducedMotion ? 0.4 : 1);
        if (strong && f.part === 'head') this.flash = 1;
        if (f.part === 'head') this.vivant.impact({ x, y, born: t, strong, color: strong ? this.style.glow : NOTE_COLOR[n.kind] });
      } else {
        this.vivant.miss(a, t);
      }
      if (f.part === 'head' || f.judgement === 'rate') {
        const sub = f.part === 'head' && f.judgement !== 'parfait' && f.judgement !== 'rate' ? (f.delta < 0 ? 'TÔT' : 'TARD') : f.part === 'tail' && f.judgement === 'rate' ? 'LÂCHÉ' : '';
        this.popup = { text: JUDGE_LABEL[f.judgement], sub, color: JUDGE_COLOR[f.judgement], born: t };
      }
    }
    session.feedback.length = 0;
  }

  /** Position (px CSS) d'un instant du morceau sur l'anneau, et rayon d'un signe (main du guide). */
  pointOf(session: Session, time: number): { x: number; y: number; r: number } {
    const [x, y] = this.at(this.angleOf(session, time));
    return { x, y, r: this.r * 0.085 };
  }

  private angleOf(session: Session, time: number): number {
    const bd = session.timeline.barDur;
    return ((((time / bd) % 1) + 1) % 1) * TAU - Math.PI / 2;
  }

  draw(session: Session, t: number): void {
    const g = this.g;
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    this.react(session, t);
    const geo = { cx: this.cx, cy: this.cy, r: this.r, accent: this.style.accent, glow: this.style.glow, reduced: this.style.reducedMotion };
    this.vivant.track(session.scorer.combo, t, this.fx, geo);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    g.drawImage(this.base, 0, 0);
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const tl = session.timeline;
    const bar = tl.bars[tl.barAt(Math.max(0, t))];
    const echoCall = t >= 0 && bar?.echo === 'call';
    const echoResp = t >= 0 && bar?.echo === 'response';
    this.drawGauges(session, t);
    this.vivant.drawBeat(g, geo, t, session.timeline.stepDur * 4);
    this.vivant.drawMisses(g, geo, t);
    if (echoCall || echoResp) this.drawEchoRing(echoCall);
    this.drawCalls(session, t);
    this.drawNotes(session, t);
    this.drawNeedle(session, t, echoCall);
    this.vivant.drawImpacts(g, geo, t);
    this.drawCenter(session, t);
    this.fx.step(dt);
    this.fx.draw(g);
    this.vivant.drawPalier(g, geo, t);
    this.drawPopup(t);
  }

  private drawGauges(session: Session, t: number): void {
    const g = this.g;
    const { cx, cy, r } = this;
    const souffle = session.scorer.souffle;
    const voyage = clamp(session.progress(t), 0, 1);
    const niveau = niveauSouffle(souffle);
    const couleur = COULEUR_SOUFFLE[niveau];
    const pouls = alerte(t, niveau, this.style.reducedMotion);
    const base = gaugeWidth(r);
    // Souffle de la caravane : arc gauche ; progression : arc droit.
    const sDebut = Math.PI * 0.62;
    const sFin = Math.PI * 1.38;
    const vDebut = -Math.PI * 0.38;
    const vFin = Math.PI * 0.38;
    g.lineCap = 'round';
    g.lineWidth = base;
    g.strokeStyle = 'rgba(255,255,255,0.12)';
    g.beginPath();
    g.arc(cx, cy, r * GAUGE_K, sDebut, sFin);
    g.stroke();
    g.beginPath();
    g.arc(cx, cy, r * GAUGE_K, vDebut, vFin);
    g.stroke();
    const sBout = boutArc(sDebut, sFin, souffle);
    g.strokeStyle = couleur;
    g.lineWidth = epaisseurAlerte(base, pouls);
    if (pouls > 0 && !this.style.reducedMotion) {
      g.shadowColor = couleur;
      g.shadowBlur = 16 * pouls;
    }
    g.beginPath();
    g.arc(cx, cy, r * GAUGE_K, sBout, sFin);
    g.stroke();
    g.shadowBlur = 0;
    g.lineWidth = base;
    const vBout = boutArc(vDebut, vFin, voyage);
    g.strokeStyle = this.style.accent;
    g.beginPath();
    g.arc(cx, cy, r * GAUGE_K, vBout, vFin);
    g.stroke();
    g.lineCap = 'butt';
    // Perle au bout de chaque arc : on voit où en est la jauge d'un coup d'œil.
    if (souffle > 0) perle(g, ...this.at(sBout, r * GAUGE_K), base, couleur);
    if (voyage > 0) perle(g, ...this.at(vBout, r * GAUGE_K), base, this.style.accent);
    // Libellés : icône, nom et valeur, dans la couleur de l'arc, avec contour sombre.
    const taille = tailleLibelle(r);
    // Sous le bout bas de chaque arc, sans le chevaucher.
    const [lx, ly] = [cx - r * 0.66, cy + r * 1.42 + taille * 0.4];
    const [rx, ry] = [cx + r * 0.66, ly];
    libelle(g, libelleJauge('Souffle', souffle), lx, ly, taille, couleur, 'souffle', this.w);
    libelle(g, libelleJauge('Voyage', voyage), rx, ry, taille, this.style.accent, 'voyage', this.w);
    const mot = motAlerte(niveau);
    if (mot) {
      g.globalAlpha = 0.55 + 0.45 * pouls;
      g.font = `800 ${Math.round(taille * 0.8)}px "Nunito Sans", sans-serif`;
      const l = g.measureText(mot).width;
      outlined(g, mot, recadre(lx, l, this.w), ly + taille * 1.25, couleur, taille * 0.2);
      g.globalAlpha = 1;
    }
    this.canvas.dataset.souffle = niveau;
    this.canvas.dataset.jauges = `${pourcent(souffle)},${pourcent(voyage)}`;
    g.textAlign = 'center';
    // Nom du passage en cours, sous le cadran.
    const bar = session.timeline.bars[session.timeline.barAt(Math.max(0, t))];
    if (bar && t >= 0) {
      g.fillStyle = 'rgba(255,241,207,0.85)';
      g.font = `500 ${Math.round(Math.max(14, r * 0.1))}px "Reem Kufi", serif`;
      g.fillText(bar.section.name, cx, cy + r * 1.84);
    }
  }

  private drawEchoRing(call: boolean): void {
    const g = this.g;
    g.strokeStyle = call ? 'rgba(143,184,255,0.85)' : 'rgba(143,184,255,0.35)';
    g.lineWidth = call ? 5 : 3;
    g.setLineDash(call ? [] : [8, 10]);
    g.beginPath();
    g.arc(this.cx, this.cy, this.r * 0.74, 0, TAU);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = 'rgba(190,214,255,0.95)';
    g.font = `600 ${Math.round(this.r * 0.085)}px "Nunito Sans", sans-serif`;
    g.textAlign = 'center';
    g.fillText(call ? 'ÉCOUTE…' : 'À TOI', this.cx, this.cy - this.r * 0.42);
  }

  /** Appels du compagnon (Écho) : petits signes bleus sur l'anneau intérieur, visibles pendant leur mesure. */
  private drawCalls(session: Session, t: number): void {
    const g = this.g;
    const bd = session.timeline.barDur;
    for (const n of session.chart.calls) {
      if (n.time > t + bd || n.end < t - bd * 0.15) continue;
      const barStart = n.bar * bd;
      if (t < barStart - bd * 0.1 || t > barStart + bd) continue;
      const a = this.angleOf(session, n.time);
      const lit = t >= n.time;
      const pulse = lit ? Math.max(0, 1 - (t - n.time) * 4) : 0;
      const rr = this.r * 0.74;
      if (n.kind === 'hold') {
        g.strokeStyle = 'rgba(143,184,255,0.5)';
        g.lineWidth = this.r * 0.05;
        g.lineCap = 'round';
        g.beginPath();
        g.arc(this.cx, this.cy, rr, a, this.angleOf(session, n.end) + (n.end - n.time >= bd ? TAU : 0));
        g.stroke();
        g.lineCap = 'butt';
      }
      const [x, y] = this.at(a, rr);
      g.fillStyle = lit ? `rgba(190,214,255,${0.6 + pulse * 0.4})` : 'rgba(143,184,255,0.45)';
      g.beginPath();
      if (n.kind === 'swipe') this.diamond(x, y, this.r * (0.05 + pulse * 0.03));
      else g.arc(x, y, this.r * (0.04 + pulse * 0.03), 0, TAU);
      g.fill();
    }
  }

  private visibility(session: Session, n: Note, t: number): number {
    const bd = session.timeline.barDur;
    const lead = bd * 0.92 * this.style.approach;
    let window = lead;
    if (n.echo) {
      // Réponse Écho : voilée en Caravane, invisible jusqu'au dernier instant en Mirage.
      if (session.difficulty === 'mirage') window = Math.min(lead, 0.22);
    }
    const until = n.time - t;
    if (until > window) return 0;
    return clamp((window - until) / (window * 0.3), 0, 1);
  }

  private drawNotes(session: Session, t: number): void {
    const g = this.g;
    const notes = session.notes;
    const nr = this.r * 0.085;
    const bd = session.timeline.barDur;
    // Parcours à rebours : les plus proches sont dessinées par-dessus.
    for (let i = notes.length - 1; i >= 0; i--) {
      const n = notes[i] as Note;
      if (n.time > t + bd) continue;
      if (n.end < t - 0.3) continue;
      const holding = session.judge.isHolding(i);
      if (session.judge.isDone(i) && !holding) continue;
      const vis = this.visibility(session, n, t);
      if (vis <= 0) continue;
      const veiled = n.echo && session.difficulty !== 'sentier';
      const a = this.angleOf(session, n.time);
      const color = NOTE_COLOR[n.kind];
      g.globalAlpha = vis * (veiled ? 0.75 : 1);
      if (n.kind === 'hold') {
        const from = holding ? this.angleOf(session, Math.max(t, n.time)) : a;
        let to = this.angleOf(session, n.end);
        if (to <= from) to += TAU;
        g.strokeStyle = holding ? '#ffb199' : 'rgba(255,138,107,0.75)';
        g.lineWidth = nr * (holding ? 1.25 : 1.05);
        g.lineCap = 'round';
        g.beginPath();
        g.arc(this.cx, this.cy, this.r, from, to);
        g.stroke();
        g.lineCap = 'butt';
        const [ex, ey] = this.at(to);
        g.fillStyle = '#ffd2c4';
        g.beginPath();
        g.arc(ex, ey, nr * 0.38, 0, TAU);
        g.fill();
        if (holding) {
          const [hx, hy] = this.at(from);
          g.fillStyle = '#fff1e8';
          g.beginPath();
          g.arc(hx, hy, nr * 0.85, 0, TAU);
          g.fill();
          g.globalAlpha = 1;
          continue;
        }
      }
      const [x, y] = this.at(a);
      // Halo d'approche : se resserre jusqu'au signe au moment de frapper.
      const until = n.time - t;
      const k = clamp(until / (bd * 0.5), 0, 1);
      if (k > 0 && !this.style.reducedMotion) {
        g.strokeStyle = color;
        g.lineWidth = 2;
        g.globalAlpha = vis * (1 - k) * 0.9;
        g.beginPath();
        g.arc(x, y, nr * (1 + k * 1.6), 0, TAU);
        g.stroke();
        g.globalAlpha = vis * (veiled ? 0.75 : 1);
      }
      if (veiled) {
        g.strokeStyle = color;
        g.lineWidth = 2.5;
        g.setLineDash([4, 4]);
        g.beginPath();
        if (n.kind === 'swipe') this.diamond(x, y, nr * 1.2);
        else g.arc(x, y, nr, 0, TAU);
        g.stroke();
        g.setLineDash([]);
      } else if (n.kind === 'swipe') {
        g.fillStyle = color;
        g.beginPath();
        this.diamond(x, y, nr * 1.25);
        g.fill();
        // Chevron tourné vers l'extérieur.
        g.strokeStyle = '#0b2a33';
        g.lineWidth = 2.5;
        const [ox, oy] = [Math.cos(a), Math.sin(a)];
        const [px, py] = [-oy, ox];
        g.beginPath();
        g.moveTo(x - ox * nr * 0.2 + px * nr * 0.45, y - oy * nr * 0.2 + py * nr * 0.45);
        g.lineTo(x + ox * nr * 0.35, y + oy * nr * 0.35);
        g.lineTo(x - ox * nr * 0.2 - px * nr * 0.45, y - oy * nr * 0.2 - py * nr * 0.45);
        g.stroke();
      } else {
        const grad = g.createRadialGradient(x - nr * 0.3, y - nr * 0.3, nr * 0.1, x, y, nr);
        grad.addColorStop(0, '#fff6d8');
        grad.addColorStop(0.5, color);
        grad.addColorStop(1, n.kind === 'hold' ? '#a8452e' : '#8a5a1c');
        g.fillStyle = grad;
        g.beginPath();
        g.arc(x, y, nr, 0, TAU);
        g.fill();
        g.fillStyle = 'rgba(20,14,30,0.55)';
        g.beginPath();
        g.arc(x, y, nr * 0.32, 0, TAU);
        g.fill();
      }
      g.globalAlpha = 1;
    }
  }

  private diamond(x: number, y: number, s: number): void {
    const g = this.g;
    g.moveTo(x, y - s);
    g.lineTo(x + s, y);
    g.lineTo(x, y + s);
    g.lineTo(x - s, y);
    g.closePath();
  }

  private drawNeedle(session: Session, t: number, echoCall: boolean): void {
    const g = this.g;
    const a = this.angleOf(session, Math.max(0, t));
    const glow = echoCall ? '#8fb8ff' : this.style.glow;
    // Traînée lumineuse derrière l'aiguille.
    const trail = Math.PI * 0.35;
    const steps = 10;
    for (let i = 0; i < steps; i++) {
      g.strokeStyle = glow;
      g.globalAlpha = 0.18 * (1 - i / steps);
      g.lineWidth = this.r * 0.16;
      g.beginPath();
      g.arc(this.cx, this.cy, this.r, a - (trail * (i + 1)) / steps, a - (trail * i) / steps);
      g.stroke();
    }
    g.globalAlpha = 1;
    const [x, y] = this.at(a, this.r * 1.1);
    g.strokeStyle = '#fff4d6';
    g.lineWidth = 3;
    g.shadowColor = glow;
    g.shadowBlur = this.style.reducedMotion ? 0 : 14;
    g.beginPath();
    g.moveTo(this.cx, this.cy);
    g.lineTo(x, y);
    g.stroke();
    g.shadowBlur = 0;
    g.fillStyle = '#f7d488';
    g.beginPath();
    g.arc(this.cx, this.cy, this.r * 0.06, 0, TAU);
    g.fill();
  }

  private drawCenter(session: Session, t: number): void {
    const g = this.g;
    const combo = session.scorer.combo;
    if (this.flash > 0) {
      g.fillStyle = this.style.glow;
      g.globalAlpha = this.flash * 0.12;
      g.beginPath();
      g.arc(this.cx, this.cy, this.r * 0.98, 0, TAU);
      g.fill();
      g.globalAlpha = 1;
      this.flash = Math.max(0, this.flash - 0.08);
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (t < 0) {
      g.fillStyle = '#fff4d6';
      g.font = `500 ${Math.round(this.r * 0.2)}px "Reem Kufi", serif`;
      g.fillText('Prête…', this.cx, this.cy + this.r * 0.3);
    }
    if (combo >= 3) {
      g.fillStyle = '#fff4d6';
      g.font = `500 ${Math.round(this.r * 0.26)}px "Reem Kufi", serif`;
      g.fillText(String(combo), this.cx, this.cy + this.r * 0.28);
      g.fillStyle = 'rgba(247,212,136,0.8)';
      g.font = `700 ${Math.round(this.r * 0.07)}px "Nunito Sans", sans-serif`;
      g.fillText('SÉRIE', this.cx, this.cy + this.r * 0.5);
    }
    g.textBaseline = 'alphabetic';
  }

  private drawPopup(t: number): void {
    const p = this.popup;
    if (!p) return;
    const age = t - p.born;
    if (age > 0.6 || age < -0.2) {
      this.popup = null;
      return;
    }
    const g = this.g;
    const k = easeOutCubic(age / 0.15);
    g.globalAlpha = clamp(1 - (age - 0.35) / 0.25, 0, 1);
    g.textAlign = 'center';
    const size = Math.round(this.r * (0.13 + 0.03 * (1 - k)));
    g.font = `500 ${size}px "Reem Kufi", serif`;
    outlined(g, p.text, this.cx, this.cy - this.r * 0.12, p.color, size * 0.16);
    if (p.sub) {
      g.font = `700 ${Math.round(this.r * 0.065)}px "Nunito Sans", sans-serif`;
      g.fillStyle = 'rgba(255,255,255,0.75)';
      g.fillText(p.sub, this.cx, this.cy - this.r * 0.0);
    }
    g.globalAlpha = 1;
  }
}
