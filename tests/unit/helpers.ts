import { Judge, type JudgeEvent } from '../../src/play/judge';
import { botActions, type BotAction } from '../../src/play/bot';
import { Scorer } from '../../src/play/score';
import { objectCount } from '../../src/chart/build';
import type { Difficulty, Note } from '../../src/core/types';

/** Rejoue une liste d'actions dans l'arbitre en avançant le temps par pas de `dt`. */
export function simulate(notes: readonly Note[], actions: readonly BotAction[], difficulty: Difficulty = 'mirage', dt = 1 / 120) {
  const judge = new Judge(notes);
  const scorer = new Scorer(objectCount(notes), difficulty);
  const events: JudgeEvent[] = [];
  const end = (notes.at(-1)?.end ?? 0) + 1;
  let k = 0;
  for (let t = 0; t <= end; t += dt) {
    while (k < actions.length && (actions[k] as BotAction).t <= t) {
      const a = actions[k++] as BotAction;
      if (a.type === 'press') judge.press(a.t, a.gesture);
      else judge.release(a.t);
    }
    judge.update(t);
    for (const e of judge.drain()) {
      events.push(e);
      scorer.add(e);
    }
  }
  return { judge, scorer, events };
}

export const perfectRun = (notes: readonly Note[], difficulty: Difficulty = 'mirage') => simulate(notes, botActions(notes), difficulty);

export function note(id: number, time: number, kind: Note['kind'] = 'tap', end = time): Note {
  return { id, time, end, kind, step: 0, bar: 0, echo: false };
}
