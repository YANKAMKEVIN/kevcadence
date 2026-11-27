import { describe, expect, it } from 'vitest';
import { Session, type SoundSink } from '../../src/play/session';
import { SONGS } from '../../src/music/songs';
import { botActions } from '../../src/play/bot';

class Sink implements SoundSink {
  hits = 0;
  misses = 0;
  hit() {
    this.hits++;
  }
  miss() {
    this.misses++;
  }
}

function play(session: Session, actions = botActions(session.notes), dt = 1 / 60) {
  let k = 0;
  for (let t = -0.5; t < session.endTime + 1 && session.state === 'jeu'; t += dt) {
    while (k < actions.length && actions[k]!.t <= t) {
      const a = actions[k++]!;
      if (a.type === 'press') session.press(a.t, a.gesture);
      else session.release(a.t);
    }
    session.update(t);
  }
}

describe('partie', () => {
  it('le bot réussit la première étape avec un sans-faute', () => {
    const sink = new Sink();
    const s = new Session(SONGS[0]!, 'caravane', sink);
    play(s);
    expect(s.state).toBe('reussi');
    const r = s.result(90);
    expect(r).toMatchObject({ cleared: true, grade: 'S+', fullCombo: true, allPerfect: true, score: 1_000_000 });
    expect(sink.hits).toBe(s.notes.length);
    expect(sink.misses).toBe(0);
  });

  it('sans jouer, la caravane s’égare', () => {
    const s = new Session(SONGS[0]!, 'mirage', new Sink());
    play(s, []);
    expect(s.state).toBe('echoue');
    expect(s.result(10).cleared).toBe(false);
  });

  it('en mode Aide, on va au bout même sans jouer', () => {
    const s = new Session(SONGS[0]!, 'mirage', null, true);
    play(s, []);
    expect(s.state).toBe('reussi');
    expect(s.result(10).grade).toBe('D');
  });

  it('le final est réussi par le bot en Mirage', () => {
    const s = new Session(SONGS.at(-1)!, 'mirage', null);
    play(s);
    expect(s.state).toBe('reussi');
    expect(s.result(100).allPerfect).toBe(true);
  });

  it('relâcher en plein milieu d’une tenue la casse', () => {
    const s = new Session(SONGS[1]!, 'caravane', null);
    const hold = s.notes.find((n) => n.kind === 'hold')!;
    s.press(hold.time, 'tap');
    s.update(hold.time + 0.05);
    s.releaseAll(hold.time + 0.06);
    const tail = s.feedback.find((f) => f.part === 'tail');
    expect(tail?.judgement).toBe('rate');
  });

  it('les retours sont enregistrés pour l’affichage', () => {
    const s = new Session(SONGS[0]!, 'sentier', null);
    const n = s.notes[0]!;
    s.press(n.time + 0.06, 'tap');
    expect(s.feedback[0]).toMatchObject({ judgement: 'bien', part: 'head' });
    expect(s.progress(s.timeline.duration / 2)).toBeCloseTo(0.5);
  });
});
