import { describe, expect, it } from 'vitest';
import { SONGS } from '../../src/music/songs';
import { Timeline, STEPS_PER_BAR } from '../../src/music/timeline';
import { CHART_CHARS, buildChart, objectCount, parseRaw } from '../../src/chart/build';
import { arrange } from '../../src/music/arrange';
import { DIFFICULTIES } from '../../src/core/types';
import { DRUM_INSTS } from '../../src/music/song';
import { botActions } from '../../src/play/bot';
import { perfectRun, simulate } from './helpers';

describe.each(SONGS.map((s) => [s.id, s] as const))('morceau %s', (_id, song) => {
  const tl = new Timeline(song);

  it('a des grilles bien formées', () => {
    for (const sec of song.sections) {
      for (const c of sec.chart) expect(c, `${sec.name}: ${c}`).toMatch(CHART_CHARS);
      for (const inst of DRUM_INSTS) {
        const g = sec.drums[inst];
        if (g) expect(g.length % STEPS_PER_BAR, `${sec.name}/${inst}`).toBe(0);
      }
      if (sec.bass) expect(sec.bass).toMatch(/^[.x58]{16}$/);
      if (sec.echo) expect(sec.bars % 2).toBe(0);
    }
  });

  it('dure entre 80 s et 2 min', () => {
    expect(tl.duration).toBeGreaterThan(80);
    expect(tl.duration).toBeLessThan(120);
  });

  it('ne laisse aucune tenue en suspens à la fin', () => {
    const raw = parseRaw(tl);
    for (const n of raw) expect(n.endStep).toBeLessThanOrEqual(tl.bars.length * STEPS_PER_BAR);
  });

  it('a des tenues plus courtes qu’un tour de cadran', () => {
    for (const n of buildChart(tl, 'mirage').notes) expect(n.end - n.time).toBeLessThan(tl.barDur);
  });

  it.each(DIFFICULTIES)('difficulté %s : notes triées, sans chevauchement, réussies par le bot', (d) => {
    const chart = buildChart(tl, d);
    expect(chart.notes.length).toBeGreaterThan(40);
    for (let i = 1; i < chart.notes.length; i++) {
      const a = chart.notes[i - 1]!;
      const b = chart.notes[i]!;
      expect(b.time).toBeGreaterThan(a.end - 1e-9);
    }
    const { scorer } = perfectRun(chart.notes, d);
    expect(scorer.allPerfect).toBe(true);
    expect(scorer.score).toBe(1_000_000);
  });

  it('les difficultés sont croissantes', () => {
    const [a, b, c] = DIFFICULTIES.map((d) => objectCount(buildChart(tl, d).notes));
    expect(a!).toBeLessThan(b!);
    expect(b!).toBeLessThanOrEqual(c!);
  });

  it('un joueur humain imprécis (±60 ms) termine avec un bon score', () => {
    const notes = buildChart(tl, 'caravane').notes;
    const { scorer } = simulate(notes, botActions(notes, 0.06, 7), 'caravane');
    expect(scorer.counts.rate).toBe(0);
    expect(scorer.score).toBeGreaterThan(700_000);
  });

  it('produit un arrangement daté dans la durée du morceau', () => {
    const ev = arrange(tl);
    expect(ev.length).toBeGreaterThan(200);
    expect(ev.every((e) => e.time >= 0 && e.time < tl.duration)).toBe(true);
    for (let i = 1; i < ev.length; i++) expect(ev[i]!.time).toBeGreaterThanOrEqual(ev[i - 1]!.time);
    expect(ev.some((e) => e.type === 'lead')).toBe(true);
  });

  it('la mélodie guide tombe exactement sur les notes du cadran', () => {
    const lead = new Set(arrange(tl).filter((e) => e.type === 'lead').map((e) => e.time.toFixed(6)));
    const chart = buildChart(tl, 'mirage');
    const melodic = [...chart.notes.filter((n) => !n.echo), ...chart.calls];
    for (const n of melodic) expect(lead.has(n.time.toFixed(6))).toBe(true);
  });
});

describe('progression des mécaniques', () => {
  const kinds = (i: number) => new Set(buildChart(new Timeline(SONGS[i]!), 'mirage').notes.map((n) => n.kind));
  it('étape 1 : frappes seules', () => expect([...kinds(0)]).toEqual(['tap']));
  it('étape 2 : les tenues arrivent', () => expect(kinds(1).has('hold')).toBe(true));
  it('étape 3 : les éclats arrivent', () => expect(kinds(2).has('swipe')).toBe(true));
  it('étape 4 : les passages Écho', () => {
    const c = buildChart(new Timeline(SONGS[3]!), 'mirage');
    expect(c.calls.length).toBeGreaterThan(10);
    expect(c.notes.some((n) => n.echo)).toBe(true);
  });
  it('les tempos montent vers le final', () => {
    expect(SONGS.at(-1)!.bpm).toBeGreaterThan(SONGS[0]!.bpm);
  });
});
