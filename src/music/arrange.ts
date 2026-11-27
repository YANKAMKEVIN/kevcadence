/**
 * Arrangement : transforme un morceau en une liste d'événements sonores datés.
 * Pur et déterministe : testé sans audio.
 */
import { hash, rng } from '../core/math';
import { buildChart } from '../chart/build';
import type { DrumInst, LeadTimbre, PadTimbre } from './song';
import { DRUM_INSTS } from './song';
import { SCALES, degreeToMidi, triad } from './theory';
import { STEPS_PER_BAR, gridBar, type Timeline } from './timeline';

export type MusicEvent =
  | { type: 'drum'; time: number; inst: DrumInst; vel: number }
  | { type: 'bass'; time: number; midi: number; dur: number; vel: number }
  | { type: 'pad'; time: number; midis: number[]; dur: number; timbre: PadTimbre }
  | { type: 'lead'; time: number; midi: number; dur: number; vel: number; timbre: LeadTimbre };

const BASS_OFFSET: Record<string, number> = { x: 0, '5': 7, '8': 12 };

export function arrange(tl: Timeline): MusicEvent[] {
  const song = tl.song;
  const scale = SCALES[song.scale];
  const events: MusicEvent[] = [];
  for (const bar of tl.bars) {
    const s0 = bar.index * STEPS_PER_BAR;
    const t0 = tl.stepTime(s0);
    for (const inst of DRUM_INSTS) {
      const grid = bar.section.drums[inst];
      if (!grid) continue;
      const g = gridBar(grid, bar.local);
      for (let i = 0; i < g.length; i++) {
        const c = g[i];
        if (c === 'x' || c === 'X') events.push({ type: 'drum', time: tl.stepTime(s0 + i), inst, vel: c === 'X' ? 1 : 0.75 });
      }
    }
    const chordRoot = degreeToMidi(song.root, scale, bar.chord);
    if (bar.section.bass) {
      const g = gridBar(bar.section.bass, bar.local);
      for (let i = 0; i < g.length; i++) {
        const off = BASS_OFFSET[g[i] ?? '.'];
        if (off === undefined) continue;
        let j = i + 1;
        while (j < g.length && g[j] === '.' && j - i < 4) j++;
        events.push({ type: 'bass', time: tl.stepTime(s0 + i), midi: chordRoot - 12 + off, dur: (j - i) * tl.stepDur * 0.9, vel: i % 4 === 0 ? 0.9 : 0.7 });
      }
    }
    if (bar.section.pad) {
      events.push({ type: 'pad', time: t0, midis: triad(song.root + 12, scale, bar.chord), dur: tl.barDur, timbre: song.pad });
    }
  }
  // Mélodie guide : suit la grille complète (Mirage) ; dans les Échos, le compagnon joue l'appel et se tait pendant la réponse.
  const chart = buildChart(tl, 'mirage');
  const r = rng(hash(song.id));
  let deg = 7;
  const melodic = [...chart.notes.filter((n) => !n.echo).map((n) => ({ n, call: false })), ...chart.calls.map((n) => ({ n, call: true }))].sort(
    (a, b) => a.n.time - b.n.time,
  );
  for (const { n, call } of melodic) {
    const bar = tl.bars[n.bar];
    if (!bar || bar.section.lead === false) continue;
    const chordDeg = bar.chord;
    if (n.step % 4 === 0) {
      // Temps fort : on vise une note de l'accord proche de la précédente.
      const targets = [chordDeg + 7, chordDeg + 9, chordDeg + 11, chordDeg + 14];
      deg = targets.reduce((best, t) => (Math.abs(t - deg) < Math.abs(best - deg) ? t : best), targets[0] as number);
    } else {
      deg += Math.floor(r() * 5) - 2;
    }
    deg = Math.max(5, Math.min(16, deg));
    const dur = n.kind === 'hold' ? n.end - n.time : tl.stepDur * 1.6;
    events.push({
      type: 'lead',
      time: n.time,
      midi: degreeToMidi(song.root, scale, deg),
      dur,
      vel: n.step % 4 === 0 ? 0.8 : 0.62,
      timbre: call ? song.echoLead : song.lead,
    });
  }
  return events.sort((a, b) => a.time - b.time);
}
