/** Déroulé d'un morceau : mesures, temps de chaque double-croche (swing compris). */
import type { SectionDef, SongDef } from './song';

export type EchoRole = 'none' | 'call' | 'response';

export interface BarInfo {
  index: number;
  section: SectionDef;
  /** Index de la mesure dans sa section. */
  local: number;
  /** Rythme du cadran de cette mesure (16 caractères). Pour une réponse Écho : celui de l'appel. */
  chart: string;
  echo: EchoRole;
  /** Degré d'accord de la mesure. */
  chord: number;
}

export const STEPS_PER_BAR = 16;

/** Prend l'élément i d'une liste cyclique. */
export function cyc<T>(list: readonly T[], i: number): T {
  const v = list[((i % list.length) + list.length) % list.length];
  if (v === undefined) throw new Error('liste vide');
  return v;
}

/** Extrait la mesure i d'une grille multi-mesures (16 caractères par mesure). */
export function gridBar(grid: string, i: number): string {
  const n = Math.max(1, Math.floor(grid.length / STEPS_PER_BAR));
  const k = ((i % n) + n) % n;
  return grid.slice(k * STEPS_PER_BAR, (k + 1) * STEPS_PER_BAR);
}

export class Timeline {
  readonly stepDur: number;
  readonly barDur: number;
  readonly bars: readonly BarInfo[];
  readonly duration: number;

  constructor(readonly song: SongDef) {
    this.stepDur = 60 / song.bpm / 4;
    this.barDur = this.stepDur * STEPS_PER_BAR;
    const bars: BarInfo[] = [];
    for (const section of song.sections) {
      let callChart = '';
      for (let local = 0; local < section.bars; local++) {
        const index = bars.length;
        let chart = cyc(section.chart, local);
        let echo: EchoRole = 'none';
        if (section.echo) {
          if (local % 2 === 0) {
            echo = 'call';
            callChart = chart;
          } else {
            echo = 'response';
            chart = callChart;
          }
        }
        bars.push({ index, section, local, chart, echo, chord: cyc(song.progression, index) });
      }
    }
    this.bars = bars;
    this.duration = bars.length * this.barDur;
  }

  /** Temps (s) d'une double-croche absolue (peut être fractionnaire pour les fins de tenue). */
  stepTime(absStep: number): number {
    const whole = Math.floor(absStep);
    const frac = absStep - whole;
    const swing = whole % 2 === 1 ? this.song.swing * this.stepDur : 0;
    const base = whole * this.stepDur + swing;
    if (frac === 0) return base;
    return base + frac * (this.stepTime(whole + 1) - base);
  }

  /** Mesure en cours au temps t (bornée). */
  barAt(t: number): number {
    return Math.max(0, Math.min(this.bars.length - 1, Math.floor(t / this.barDur)));
  }
}
