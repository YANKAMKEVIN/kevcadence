/**
 * Une partie : un morceau, une difficulté. Relie l'arbitre, le score et le souffle.
 * Indépendante du DOM et de l'audio (le son passe par une interface), donc testable.
 */
import type { Difficulty, Judgement, Note } from '../core/types';
import { buildChart, objectCount, type Chart } from '../chart/build';
import { Timeline } from '../music/timeline';
import type { SongDef } from '../music/song';
import { Judge, type Gesture, type JudgeEvent } from './judge';
import { Scorer, gradeOf } from './score';
import type { RunResult } from '../meta/progress';

export interface SoundSink {
  hit(kind: Note['kind'], perfect: boolean): void;
  miss(): void;
}

export type SessionState = 'jeu' | 'reussi' | 'echoue';

export interface Feedback {
  judgement: Judgement;
  note: Note;
  part: 'head' | 'tail';
  delta: number;
  /** Temps du morceau auquel le retour a été émis. */
  at: number;
}

export class Session {
  readonly timeline: Timeline;
  readonly chart: Chart;
  readonly judge: Judge;
  readonly scorer: Scorer;
  state: SessionState = 'jeu';
  /** Derniers retours (pour l'affichage), vidés par le rendu. */
  feedback: Feedback[] = [];
  /** Nombre de doigts / touches actuellement appuyés. */
  private held = 0;
  private lastT = -Infinity;
  private failedAt: number | null = null;

  constructor(
    readonly song: SongDef,
    readonly difficulty: Difficulty,
    private readonly sound: SoundSink | null,
    readonly assist = false,
  ) {
    this.timeline = new Timeline(song);
    this.chart = buildChart(this.timeline, difficulty);
    this.judge = new Judge(this.chart.notes);
    this.scorer = new Scorer(objectCount(this.chart.notes), difficulty);
  }

  get notes(): readonly Note[] {
    return this.chart.notes;
  }

  /** Fin du morceau (dernière mesure + une seconde de résonance). */
  get endTime(): number {
    return this.timeline.duration + 0.5;
  }

  press(t: number, gesture: Gesture): void {
    if (this.state !== 'jeu') return;
    this.held++;
    this.judge.update(t);
    this.judge.press(t, gesture);
    this.flush(t);
  }

  swipe(t: number): void {
    if (this.state !== 'jeu') return;
    this.judge.swipe(t);
    this.flush(t);
  }

  release(t: number): void {
    if (this.state !== 'jeu') return;
    this.held = Math.max(0, this.held - 1);
    if (this.held === 0) this.judge.release(t);
    this.flush(t);
  }

  /** Relâche tout (perte de focus, pause). */
  releaseAll(t: number): void {
    this.held = 0;
    this.judge.release(t);
    this.flush(t);
  }

  update(t: number): void {
    if (this.state !== 'jeu') return;
    this.lastT = t;
    this.judge.update(t);
    this.flush(t);
    if (this.failedAt === null && !this.assist && this.scorer.souffle <= 0) {
      this.failedAt = t;
      this.state = 'echoue';
      return;
    }
    if (t >= this.endTime && this.judge.finished) this.state = 'reussi';
  }

  private flush(t: number): void {
    for (const ev of this.judge.drain()) this.apply(ev, t);
  }

  private apply(ev: JudgeEvent, t: number): void {
    this.scorer.add(ev);
    this.feedback.push({ judgement: ev.judgement, note: ev.note, part: ev.part, delta: ev.delta, at: t });
    if (ev.judgement === 'rate') this.sound?.miss();
    else if (ev.part === 'head') this.sound?.hit(ev.note.kind, ev.judgement === 'parfait');
  }

  /** Progression 0..1 dans le morceau. */
  progress(t = this.lastT): number {
    return Math.max(0, Math.min(1, t / this.timeline.duration));
  }

  result(seconds: number): RunResult {
    const s = this.scorer;
    const cleared = this.state === 'reussi';
    return {
      songId: this.song.id,
      difficulty: this.difficulty,
      score: s.score,
      grade: gradeOf(s.score),
      maxCombo: s.maxCombo,
      fullCombo: cleared && s.fullCombo,
      allPerfect: cleared && s.allPerfect,
      cleared,
      notesHit: s.counts.parfait + s.counts.bien + s.counts.juste,
      seconds,
      counts: { ...s.counts },
      early: s.early,
      late: s.late,
    };
  }
}
