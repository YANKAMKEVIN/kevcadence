/** Construction des notes du cadran à partir d'un morceau, pour chaque difficulté. */
import type { Difficulty, Note, NoteKind } from '../core/types';
import { STEPS_PER_BAR, type Timeline } from '../music/timeline';

export interface RawNote {
  kind: NoteKind;
  step: number;
  /** Double-croche de fin (exclue) ; égale à step+0 pour frappe/éclat. */
  endStep: number;
  echo: 'none' | 'call' | 'response';
}

export const CHART_CHARS = /^[.x>o-]{16}$/;

/** Lit la grille complète du morceau (toutes mesures bout à bout). Les tenues peuvent chevaucher les mesures. */
export function parseRaw(tl: Timeline): RawNote[] {
  const grid = tl.bars.map((b) => b.chart).join('');
  const out: RawNote[] = [];
  for (let i = 0; i < grid.length; i++) {
    const c = grid[i];
    const bar = tl.bars[Math.floor(i / STEPS_PER_BAR)];
    if (!bar) break;
    if (c === 'x' || c === '>') {
      out.push({ kind: c === 'x' ? 'tap' : 'swipe', step: i, endStep: i, echo: bar.echo });
    } else if (c === 'o') {
      let j = i + 1;
      while (grid[j] === '-') j++;
      // Une tenue d'une seule double-croche n'a pas de sens : on la traite comme une frappe.
      if (j - i < 2) out.push({ kind: 'tap', step: i, endStep: i, echo: bar.echo });
      else out.push({ kind: 'hold', step: i, endStep: j, echo: bar.echo });
      i = j - 1;
    }
  }
  return out;
}

/** Espacement minimal (s) entre deux notes jouées, par difficulté. */
export const MIN_GAP: Record<Difficulty, number> = { sentier: 0.42, caravane: 0.2, mirage: 0 };

function keep(n: RawNote, diff: Difficulty): RawNote | null {
  if (diff === 'mirage') return n;
  const grid = diff === 'sentier' ? 4 : 2;
  if (n.step % grid !== 0) return null;
  if (diff === 'sentier' && n.kind === 'swipe') return { ...n, kind: 'tap' };
  if (n.kind === 'hold') {
    // Les tenues gardent leur fin, arrondie à la grille de la difficulté (au moins un cran).
    const end = Math.max(n.step + grid, Math.round(n.endStep / grid) * grid);
    return { ...n, endStep: end };
  }
  return n;
}

export interface Chart {
  difficulty: Difficulty;
  /** Notes à jouer, triées. */
  notes: Note[];
  /** Notes jouées par le compagnon (appels Écho), affichées mais non jugées. */
  calls: Note[];
}

export function buildChart(tl: Timeline, diff: Difficulty): Chart {
  const raw = parseRaw(tl);
  const notes: Note[] = [];
  const calls: Note[] = [];
  let lastEnd = -Infinity;
  let id = 0;
  for (const r of raw) {
    const k = keep(r, diff);
    if (!k) continue;
    const time = tl.stepTime(k.step);
    const end = k.kind === 'hold' ? tl.stepTime(k.endStep) : time;
    const note: Note = {
      id: id++,
      kind: k.kind,
      time,
      end,
      step: k.step % STEPS_PER_BAR,
      bar: Math.floor(k.step / STEPS_PER_BAR),
      echo: k.echo === 'response',
    };
    if (k.echo === 'call') {
      calls.push(note);
      continue;
    }
    if (time - lastEnd < MIN_GAP[diff] - 1e-6) continue;
    notes.push(note);
    lastEnd = end;
  }
  return { difficulty: diff, notes, calls };
}

/** Nombre d'objets notés (une tenue compte double : attaque + fin). */
export function objectCount(notes: readonly Note[]): number {
  return notes.reduce((n, x) => n + (x.kind === 'hold' ? 2 : 1), 0);
}
