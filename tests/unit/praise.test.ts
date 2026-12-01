import { describe, expect, it } from 'vitest';
import { FAIL_TITLE, WIN_TITLES, failLine, nextReward, performanceLine, winTitle } from '../../src/meta/praise';
import { applyResult, type RunResult } from '../../src/meta/progress';
import { freshSave } from '../../src/save/schema';
import { SONGS } from '../../src/music/songs';

const run = (over: Partial<RunResult> = {}): RunResult => ({
  songId: 'puits', difficulty: 'caravane', score: 920_000, grade: 'A', maxCombo: 50, fullCombo: false, allPerfect: false, cleared: true, notesHit: 78, seconds: 90, counts: { parfait: 60, bien: 15, juste: 3, rate: 2 }, early: 0, late: 0, ...over,
});

describe('fin de morceau', () => {
  it('8 titres de victoire distincts, qui varient d’une partie à l’autre', () => {
    expect(new Set(WIN_TITLES).size).toBe(8);
    const seen = new Set<string>();
    for (let k = 0; k < 40; k++) seen.add(winTitle(run({ score: 700_000 + k * 7_321, maxCombo: 20 + k })));
    expect(seen.size).toBeGreaterThanOrEqual(6);
    expect(winTitle(run())).toBe(winTitle(run()));
    expect(WIN_TITLES).not.toContain(FAIL_TITLE);
  });

  it('la phrase nomme la performance', () => {
    expect(performanceLine(run({ allPerfect: true, fullCombo: true, counts: { parfait: 64, bien: 0, juste: 0, rate: 0 } }))).toBe('Tout parfait : 64 signes sur 64, au cordeau.');
    expect(performanceLine(run({ fullCombo: true, counts: { parfait: 50, bien: 14, juste: 0, rate: 0 } }))).toBe('Série complète : aucun signe manqué, 50 parfaits sur 64.');
    expect(performanceLine(run())).toBe('Série de 50, 75 % de parfaits et 2 signes manqués.');
    expect(performanceLine(run({ counts: { parfait: 1, bien: 0, juste: 0, rate: 1 } }))).toContain('1 signe manqué');
  });

  it('l’échec dit pourquoi : signes manqués et point du voyage', () => {
    expect(failLine(run({ counts: { parfait: 3, bien: 0, juste: 0, rate: 15 } }), 0.234)).toBe('Trop de signes manqués (15) : le souffle est tombé à zéro à 23 % du voyage.');
  });

  it('la suite annonce l’étape ouverte et son nouveau geste', () => {
    const s = freshSave();
    applyResult(s, run());
    expect(nextReward(s, 0, run(), true)).toBe(`Étape 2 ouverte : ${SONGS[1]!.title} · nouveau geste : Tenue.`);
  });

  it('puis la note suivante, puis le prochain sceau', () => {
    const s = freshSave();
    applyResult(s, run({ score: 812_345, grade: 'B' }));
    expect(nextReward(s, 0, run({ score: 812_345, grade: 'B' }), false)).toBe(`Encore ${(87_655).toLocaleString('fr-FR')} points pour la note A.`);
    const top = run({ score: 995_000, grade: 'S+' });
    applyResult(s, top);
    expect(nextReward(s, 0, top, false)).toBe('Prochain sceau : réussir l’étape en Sentier.');
    for (const d of ['sentier', 'mirage'] as const) applyResult(s, run({ difficulty: d }));
    expect(nextReward(s, 0, top, false)).toBe('Prochain sceau : une série complète en Mirage.');
    applyResult(s, run({ difficulty: 'mirage', fullCombo: true }));
    expect(nextReward(s, 0, top, false)).toBe('Les quatre sceaux de cette étape sont à toi.');
  });

  it('la dernière étape annonce l’épilogue', () => {
    const s = freshSave();
    const last = SONGS.length - 1;
    expect(nextReward(s, last, run({ songId: SONGS[last]!.id }), true)).toBe('Le Grand Cadran est réveillé : l’épilogue t’attend.');
  });
});
