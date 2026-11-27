import { describe, expect, it } from 'vitest';
import { applyResult, clearedCount, isUnlocked, seals, totalSeals, type RunResult } from '../../src/meta/progress';
import { freshSave } from '../../src/save/schema';
import { SONGS } from '../../src/music/songs';
import { betterGrade, gradeOf } from '../../src/play/score';

const run = (over: Partial<RunResult> = {}): RunResult => ({
  songId: 'puits', difficulty: 'caravane', score: 920_000, grade: 'A', maxCombo: 80, fullCombo: false, allPerfect: false, cleared: true, notesHit: 80, seconds: 90, counts: { parfait: 80, bien: 0, juste: 0, rate: 0 }, early: 0, late: 0, ...over,
});

describe('progression', () => {
  it('seule la première étape est ouverte au départ', () => {
    const s = freshSave();
    expect(isUnlocked(s, 0)).toBe(true);
    expect(isUnlocked(s, 1)).toBe(false);
  });

  it('réussir une étape ouvre la suivante', () => {
    const s = freshSave();
    applyResult(s, run());
    expect(isUnlocked(s, 1)).toBe(true);
    expect(clearedCount(s)).toBe(1);
  });

  it('un échec compte la partie mais n’ouvre rien', () => {
    const s = freshSave();
    expect(applyResult(s, run({ cleared: false }))).toBe(false);
    expect(isUnlocked(s, 1)).toBe(false);
    expect(s.records.puits?.caravane?.plays).toBe(1);
    expect(s.stats.plays).toBe(1);
  });

  it('garde le meilleur score et la meilleure note', () => {
    const s = freshSave();
    expect(applyResult(s, run({ score: 950_000, grade: 'S' }))).toBe(true);
    expect(applyResult(s, run({ score: 810_000, grade: 'B' }))).toBe(false);
    expect(s.records.puits?.caravane?.bestScore).toBe(950_000);
    expect(s.records.puits?.caravane?.bestGrade).toBe('S');
  });

  it('compte les sceaux', () => {
    const s = freshSave();
    for (const d of ['sentier', 'caravane', 'mirage'] as const) applyResult(s, run({ difficulty: d }));
    expect(seals(s, 'puits')).toBe(3);
    applyResult(s, run({ difficulty: 'mirage', fullCombo: true }));
    expect(seals(s, 'puits')).toBe(4);
    expect(totalSeals(s)).toBe(4);
  });

  it('tout le voyage ouvre les sept étapes', () => {
    const s = freshSave();
    SONGS.forEach((song) => applyResult(s, run({ songId: song.id })));
    expect(SONGS.every((_, i) => isUnlocked(s, i))).toBe(true);
    expect(clearedCount(s)).toBe(7);
  });
});

describe('notes', () => {
  it('barème', () => {
    expect(gradeOf(1_000_000)).toBe('S+');
    expect(gradeOf(960_000)).toBe('S');
    expect(gradeOf(900_000)).toBe('A');
    expect(gradeOf(850_000)).toBe('B');
    expect(gradeOf(700_000)).toBe('C');
    expect(gradeOf(10)).toBe('D');
    expect(betterGrade(null, 'C')).toBe('C');
    expect(betterGrade('A', 'B')).toBe('A');
    expect(betterGrade('A', 'S+')).toBe('S+');
  });
});
