/** Score, série, souffle de la caravane et note finale. */
import { clamp } from '../core/math';
import type { Difficulty, Grade, Judgement } from '../core/types';
import type { JudgeEvent } from './judge';

const WEIGHT: Record<Judgement, number> = { parfait: 1, bien: 0.7, juste: 0.4, rate: 0 };
const SOUFFLE_GAIN: Record<Judgement, number> = { parfait: 0.02, bien: 0.012, juste: 0.004, rate: 0 };
const SOUFFLE_LOSS: Record<Difficulty, number> = { sentier: 0.05, caravane: 0.07, mirage: 0.09 };

export const MAX_SCORE = 1_000_000;

export interface ScoreSnapshot {
  score: number;
  combo: number;
  maxCombo: number;
  counts: Record<Judgement, number>;
  /** Précision 0..1. */
  accuracy: number;
  souffle: number;
  early: number;
  late: number;
}

export class Scorer {
  combo = 0;
  maxCombo = 0;
  souffle = 1;
  early = 0;
  late = 0;
  private weight = 0;
  private judged = 0;
  readonly counts: Record<Judgement, number> = { parfait: 0, bien: 0, juste: 0, rate: 0 };

  constructor(
    readonly total: number,
    readonly difficulty: Difficulty,
  ) {}

  add(ev: JudgeEvent): void {
    this.counts[ev.judgement]++;
    this.judged++;
    this.weight += WEIGHT[ev.judgement];
    if (ev.judgement === 'rate') {
      this.combo = 0;
      this.souffle = clamp(this.souffle - SOUFFLE_LOSS[this.difficulty], 0, 1);
    } else {
      this.combo++;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.souffle = clamp(this.souffle + SOUFFLE_GAIN[ev.judgement], 0, 1);
      if (ev.part === 'head' && ev.judgement !== 'parfait') {
        if (ev.delta < 0) this.early++;
        else this.late++;
      }
    }
  }

  get score(): number {
    if (this.total === 0) return 0;
    return Math.round((900_000 * this.weight) / this.total + (100_000 * this.maxCombo) / this.total);
  }

  get accuracy(): number {
    return this.judged === 0 ? 1 : this.weight / this.judged;
  }

  get fullCombo(): boolean {
    return this.counts.rate === 0 && this.judged === this.total;
  }

  get allPerfect(): boolean {
    return this.fullCombo && this.counts.parfait === this.total;
  }

  snapshot(): ScoreSnapshot {
    return {
      score: this.score,
      combo: this.combo,
      maxCombo: this.maxCombo,
      counts: { ...this.counts },
      accuracy: this.accuracy,
      souffle: this.souffle,
      early: this.early,
      late: this.late,
    };
  }
}

/** Seuil de chaque note, de la meilleure à la moins bonne (D : en dessous de C). */
export const GRADE_FLOORS: readonly (readonly [Grade, number])[] = [
  ['S+', 990_000],
  ['S', 950_000],
  ['A', 900_000],
  ['B', 800_000],
  ['C', 700_000],
];

export function gradeOf(score: number): Grade {
  for (const [grade, floor] of GRADE_FLOORS) if (score >= floor) return grade;
  return 'D';
}

export const GRADE_ORDER: readonly Grade[] = ['D', 'C', 'B', 'A', 'S', 'S+'];

export function betterGrade(a: Grade | null, b: Grade): Grade {
  if (!a) return b;
  return GRADE_ORDER.indexOf(b) > GRADE_ORDER.indexOf(a) ? b : a;
}
