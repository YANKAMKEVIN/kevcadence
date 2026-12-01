import { describe, expect, it } from 'vitest';
import { GUIDE_KEY, PRESS_LEAD, guideCue, guideText, needsGuide, type GuideCue } from '../../src/play/guide';
import { Session } from '../../src/play/session';
import { SONGS } from '../../src/music/songs';
import { note } from './helpers';

const out = (): GuideCue => ({ index: -1, phase: 'attente' });

describe('premier geste guidé', () => {
  it('ne se montre qu’au tout premier voyage, et jamais après la première frappe réussie', () => {
    expect(needsGuide([], 0)).toBe(true);
    expect(needsGuide(['prologue', 'intro:puits'], 0)).toBe(true);
    expect(needsGuide([GUIDE_KEY], 0)).toBe(false);
    expect(needsGuide([], 1)).toBe(false);
  });

  it('désigne la première frappe du Puits : attente, approche, puis « touche » juste avant l’aiguille', () => {
    const s = new Session(SONGS[0]!, 'caravane', null);
    const first = s.notes.findIndex((n) => n.kind === 'tap');
    const t0 = s.notes[first]!.time;
    const bd = s.timeline.barDur;
    const notDone = () => false;
    expect(guideCue(s.notes, notDone, -1.2, bd, out())).toEqual({ index: first, phase: 'attente' });
    expect(guideCue(s.notes, notDone, t0 - bd * 0.9, bd, out())?.phase).toBe('approche');
    expect(guideCue(s.notes, notDone, t0 - PRESS_LEAD + 0.01, bd, out())?.phase).toBe('frappe');
    expect(guideCue(s.notes, notDone, t0 + 0.1, bd, out())?.index).toBe(first);
  });

  it('passe au signe suivant quand le premier est jugé ou dépassé, ignore tenues, éclats et échos', () => {
    const notes = [note(0, 1, 'hold', 2), note(1, 2, 'swipe'), { ...note(2, 2.5), echo: true }, note(3, 3), note(4, 4)];
    expect(guideCue(notes, () => false, 0, 2, out())?.index).toBe(3);
    expect(guideCue(notes, (i) => i === 3, 0, 2, out())?.index).toBe(4);
    expect(guideCue(notes, () => false, 3.5, 2, out())?.index).toBe(4);
    expect(guideCue(notes, () => true, 0, 2, out())).toBeNull();
  });

  it('réutilise l’objet fourni : aucune allocation par image', () => {
    const o = out();
    expect(guideCue([note(0, 1)], () => false, 0, 2, o)).toBe(o);
  });

  it('consignes en français, différentes à chaque phase', () => {
    const texts = (['attente', 'approche', 'frappe'] as const).map(guideText);
    expect(new Set(texts).size).toBe(3);
    expect(guideText('approche')).toContain('signe doré');
  });
});
