import { describe, expect, it } from 'vitest';
import { offsetFromDeltas } from '../../src/ui/calibrate';
import { parseParams } from '../../src/game/params';
import { clamp, hash, median, midiToHz, rng } from '../../src/core/math';
import { SCALES, degreeToMidi, triad } from '../../src/music/theory';
import { Timeline, cyc, gridBar } from '../../src/music/timeline';
import { SONGS } from '../../src/music/songs';
import { STAGES, stageFor } from '../../src/story/stages';

describe('étalonnage', () => {
  it('prend la médiane des écarts et ignore les aberrations', () => {
    expect(offsetFromDeltas([0.03, 0.04, 0.05, 0.04, 0.9, -0.8])).toBe(40);
    expect(offsetFromDeltas([0.01, 0.02])).toBeNull();
  });
});

describe('paramètres d’URL', () => {
  it('lit le bot, la vitesse et l’étape', () => {
    expect(parseParams('?bot=1&vitesse=8&etape=3')).toMatchObject({ bot: true, rate: 8, mute: true, stage: 3 });
    expect(parseParams('')).toMatchObject({ bot: false, rate: 0, mute: false, stage: null, unlockAll: false });
    expect(parseParams('?vitesse=-4&etape=99').rate).toBe(0);
    expect(parseParams('?vitesse=500').rate).toBe(20);
  });
});

describe('outils', () => {
  it('math', () => {
    expect(clamp(5, 0, 1)).toBe(1);
    expect(median([3, 1, 2])).toBe(2);
    expect(median([1, 2, 3, 4])).toBe(2.5);
    expect(median([])).toBe(0);
    expect(midiToHz(69)).toBe(440);
    const a = rng(42);
    const b = rng(42);
    expect(a()).toBe(b());
    expect(hash('puits')).not.toBe(hash('dunes'));
  });

  it('théorie', () => {
    expect(degreeToMidi(60, SCALES.dorien, 7)).toBe(72);
    expect(degreeToMidi(60, SCALES.dorien, -1)).toBe(58);
    expect(triad(60, SCALES.lydien, 0)).toEqual([60, 64, 67]);
  });

  it('grilles cycliques', () => {
    expect(cyc([1, 2, 3], 4)).toBe(2);
    expect(cyc([1, 2, 3], -1)).toBe(3);
    expect(gridBar('a'.repeat(16) + 'b'.repeat(16), 3)).toBe('b'.repeat(16));
    expect(() => cyc([], 0)).toThrow();
  });

  it('swing : les doubles-croches impaires sont retardées', () => {
    const tl = new Timeline(SONGS[2]!);
    expect(tl.stepTime(1) - tl.stepTime(0)).toBeGreaterThan(tl.stepTime(2) - tl.stepTime(1));
    expect(tl.stepTime(2)).toBeCloseTo(2 * tl.stepDur);
    expect(tl.barAt(-5)).toBe(0);
    expect(tl.barAt(1e9)).toBe(tl.bars.length - 1);
  });
});

describe('récit', () => {
  it('chaque morceau a son étape et réciproquement', () => {
    expect(STAGES.map((s) => s.songId)).toEqual(SONGS.map((s) => s.id));
    expect(() => stageFor('inconnu')).toThrow();
  });
  it('les mécaniques sont enseignées dans l’ordre', () => {
    expect(STAGES.filter((s) => s.lesson).map((s) => s.lesson!.title)).toEqual(['Frappe', 'Tenue', 'Éclat', 'Écho']);
  });
});
