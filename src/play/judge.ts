/**
 * Arbitre : décide de la qualité de chaque geste. Pur (aucun DOM, aucune horloge interne) :
 * on lui donne des temps, il renvoie des jugements. C'est ce qui le rend testable au milliseconde près.
 */
import type { Judgement, Note } from '../core/types';

/** Fenêtres de jugement (demi-largeur, en secondes). */
export const WINDOWS = { parfait: 0.045, bien: 0.09, juste: 0.135 } as const;
/** Tolérance de relâchement avant la fin d'une tenue. */
export const HOLD_TOLERANCE = 0.12;
/** Délai pour glisser après avoir posé le doigt sur un éclat. */
export const SWIPE_GRACE = 0.2;

export type Gesture = 'tap' | 'swipe';

export interface JudgeEvent {
  note: Note;
  part: 'head' | 'tail';
  judgement: Judgement;
  /** Écart (s) : négatif = en avance. 0 pour une fin de tenue. */
  delta: number;
}

type NoteState = 'pending' | 'swipeWait' | 'holding' | 'done';

export function judgeDelta(delta: number): Judgement {
  const a = Math.abs(delta);
  if (a <= WINDOWS.parfait) return 'parfait';
  if (a <= WINDOWS.bien) return 'bien';
  if (a <= WINDOWS.juste) return 'juste';
  return 'rate';
}

export class Judge {
  private readonly state: NoteState[];
  private readonly downAt: number[];
  /** Premier indice potentiellement non résolu. */
  private cursor = 0;
  private out: JudgeEvent[] = [];

  constructor(readonly notes: readonly Note[]) {
    this.state = notes.map(() => 'pending');
    this.downAt = notes.map(() => 0);
  }

  /** Doigt posé / touche enfoncée au temps t. */
  press(t: number, gesture: Gesture): JudgeEvent | null {
    const i = this.candidate(t);
    if (i < 0) return null;
    const note = this.notes[i] as Note;
    const delta = t - note.time;
    if (note.kind === 'swipe' && gesture === 'tap') {
      // On attend le glissé : le temps retenu reste celui du contact.
      this.state[i] = 'swipeWait';
      this.downAt[i] = t;
      return null;
    }
    return this.head(i, delta);
  }

  /** Mouvement de glissé détecté au temps t (après un contact). */
  swipe(t: number): JudgeEvent | null {
    for (let i = this.cursor; i < this.notes.length; i++) {
      const note = this.notes[i] as Note;
      if (note.time > t + WINDOWS.juste) break;
      if (this.state[i] === 'swipeWait') return this.head(i, (this.downAt[i] as number) - note.time);
    }
    return null;
  }

  /** Tous les doigts / touches relâchés au temps t. */
  release(t: number): void {
    for (let i = this.cursor; i < this.notes.length; i++) {
      const note = this.notes[i] as Note;
      if (note.time > t) break;
      if (this.state[i] !== 'holding') continue;
      this.state[i] = 'done';
      this.emit({ note, part: 'tail', judgement: t >= note.end - HOLD_TOLERANCE ? 'parfait' : 'rate', delta: 0 });
    }
  }

  /** Avance le temps : notes manquées, tenues achevées, glissés non faits. */
  update(t: number): void {
    for (let i = this.cursor; i < this.notes.length; i++) {
      const note = this.notes[i] as Note;
      if (note.time - WINDOWS.juste > t) break;
      const s = this.state[i];
      if (s === 'pending' && t > note.time + WINDOWS.juste) {
        this.state[i] = 'done';
        this.emit({ note, part: 'head', judgement: 'rate', delta: t - note.time });
        if (note.kind === 'hold') this.emit({ note, part: 'tail', judgement: 'rate', delta: 0 });
      } else if (s === 'swipeWait' && t > (this.downAt[i] as number) + SWIPE_GRACE) {
        this.state[i] = 'done';
        this.emit({ note, part: 'head', judgement: 'rate', delta: 0 });
      } else if (s === 'holding' && t >= note.end) {
        this.state[i] = 'done';
        this.emit({ note, part: 'tail', judgement: 'parfait', delta: 0 });
      }
    }
    while (this.cursor < this.notes.length && this.state[this.cursor] === 'done') this.cursor++;
  }

  /** Une tenue est-elle en cours (pour l'affichage) ? */
  isHolding(i: number): boolean {
    return this.state[i] === 'holding';
  }

  isDone(i: number): boolean {
    return this.state[i] === 'done';
  }

  get finished(): boolean {
    return this.cursor >= this.notes.length;
  }

  /** Récupère les jugements émis depuis le dernier appel. */
  drain(): JudgeEvent[] {
    const o = this.out;
    this.out = [];
    return o;
  }

  private candidate(t: number): number {
    for (let i = this.cursor; i < this.notes.length; i++) {
      const note = this.notes[i] as Note;
      if (note.time - WINDOWS.juste > t) return -1;
      if (this.state[i] === 'pending' && Math.abs(t - note.time) <= WINDOWS.juste) return i;
    }
    return -1;
  }

  private head(i: number, delta: number): JudgeEvent {
    const note = this.notes[i] as Note;
    const judgement = judgeDelta(delta);
    const ev: JudgeEvent = { note, part: 'head', judgement, delta };
    this.emit(ev);
    if (note.kind === 'hold') this.state[i] = 'holding';
    else this.state[i] = 'done';
    return ev;
  }

  private emit(ev: JudgeEvent): void {
    this.out.push(ev);
  }
}
