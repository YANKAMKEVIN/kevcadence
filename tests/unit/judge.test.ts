import { describe, expect, it } from 'vitest';
import { HOLD_TOLERANCE, Judge, SWIPE_GRACE, WINDOWS, judgeDelta } from '../../src/play/judge';
import { note, perfectRun, simulate } from './helpers';

describe('fenêtres de jugement', () => {
  it('classe les écarts', () => {
    expect(judgeDelta(0)).toBe('parfait');
    expect(judgeDelta(-WINDOWS.parfait)).toBe('parfait');
    expect(judgeDelta(WINDOWS.parfait + 0.001)).toBe('bien');
    expect(judgeDelta(-WINDOWS.bien - 0.001)).toBe('juste');
    expect(judgeDelta(WINDOWS.juste + 0.001)).toBe('rate');
  });
});

describe('arbitre', () => {
  it('juge une frappe à l’heure', () => {
    const j = new Judge([note(0, 1)]);
    expect(j.press(1.01, 'tap')?.judgement).toBe('parfait');
    expect(j.finished).toBe(false);
    j.update(1.02);
    expect(j.finished).toBe(true);
  });

  it('ignore un contact hors fenêtre', () => {
    const j = new Judge([note(0, 1)]);
    expect(j.press(0.5, 'tap')).toBeNull();
    expect(j.drain()).toHaveLength(0);
  });

  it('compte une note manquée après la fenêtre', () => {
    const j = new Judge([note(0, 1)]);
    j.update(1 + WINDOWS.juste + 0.01);
    const ev = j.drain();
    expect(ev).toHaveLength(1);
    expect(ev[0]?.judgement).toBe('rate');
  });

  it('prend la plus ancienne note en attente', () => {
    const j = new Judge([note(0, 1), note(1, 1.1)]);
    expect(j.press(1.08, 'tap')?.note.id).toBe(0);
    expect(j.press(1.1, 'tap')?.note.id).toBe(1);
  });

  it('une tenue manquée coûte attaque et fin', () => {
    const j = new Judge([note(0, 1, 'hold', 2)]);
    j.update(1.5);
    expect(j.drain().map((e) => e.part)).toEqual(['head', 'tail']);
  });

  it('une tenue relâchée trop tôt est lâchée', () => {
    const j = new Judge([note(0, 1, 'hold', 2)]);
    j.press(1, 'tap');
    j.release(1.5);
    const ev = j.drain();
    expect(ev[1]).toMatchObject({ part: 'tail', judgement: 'rate' });
  });

  it('une tenue relâchée dans la tolérance est réussie', () => {
    const j = new Judge([note(0, 1, 'hold', 2)]);
    j.press(1, 'tap');
    j.release(2 - HOLD_TOLERANCE + 0.01);
    expect(j.drain()[1]).toMatchObject({ part: 'tail', judgement: 'parfait' });
  });

  it('une tenue gardée jusqu’au bout se termine seule', () => {
    const j = new Judge([note(0, 1, 'hold', 2)]);
    j.press(1, 'tap');
    j.update(2);
    expect(j.drain()[1]).toMatchObject({ part: 'tail', judgement: 'parfait' });
  });

  it('un éclat attend le glissé et garde le temps du contact', () => {
    const j = new Judge([note(0, 1, 'swipe')]);
    expect(j.press(0.98, 'tap')).toBeNull();
    const ev = j.swipe(1.1);
    expect(ev?.judgement).toBe('parfait');
    expect(ev?.delta).toBeCloseTo(-0.02);
  });

  it('un éclat sans glissé est raté', () => {
    const j = new Judge([note(0, 1, 'swipe')]);
    j.press(1, 'tap');
    j.update(1 + SWIPE_GRACE + 0.01);
    expect(j.drain()[0]?.judgement).toBe('rate');
  });

  it('les touches fléchées valident directement un éclat', () => {
    const j = new Judge([note(0, 1, 'swipe')]);
    expect(j.press(1.05, 'swipe')?.judgement).toBe('bien');
  });

  it('le joueur automatique fait un sans-faute', () => {
    const notes = [note(0, 1), note(1, 1.5, 'hold', 2), note(2, 2, 'swipe'), note(3, 2.2), note(4, 2.3, 'hold', 3)];
    const { scorer } = perfectRun(notes);
    expect(scorer.allPerfect).toBe(true);
    expect(scorer.score).toBe(1_000_000);
  });

  it('ne rien faire donne zéro', () => {
    const { scorer } = simulate([note(0, 1), note(1, 2, 'hold', 3)], []);
    expect(scorer.score).toBe(0);
    expect(scorer.counts.rate).toBe(3);
  });
});
