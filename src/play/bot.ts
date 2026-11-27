/** Joueur automatique : produit les gestes parfaits (ou bruités) pour une liste de notes. */
import { rng } from '../core/math';
import type { Note } from '../core/types';

export type BotAction =
  | { t: number; type: 'press'; gesture: 'tap' | 'swipe' }
  | { t: number; type: 'release' };

/** `jitter` : écart maximal (s) appliqué à chaque geste, pour simuler un humain. */
export function botActions(notes: readonly Note[], jitter = 0, seed = 1): BotAction[] {
  const r = rng(seed);
  const out: BotAction[] = [];
  notes.forEach((n, i) => {
    const j = jitter ? (r() * 2 - 1) * jitter : 0;
    const press = n.time + j;
    out.push({ t: press, type: 'press', gesture: n.kind === 'swipe' ? 'swipe' : 'tap' });
    const next = notes[i + 1];
    const wanted = (n.kind === 'hold' ? n.end : n.time) + 0.03;
    // On relâche avant le prochain contact (un seul doigt), sans jamais relâcher avant d'avoir appuyé.
    const limit = next ? next.time - jitter - 0.004 : Infinity;
    out.push({ t: Math.max(press + 0.002, Math.min(wanted, limit)), type: 'release' });
  });
  return out.sort((a, b) => a.t - b.t);
}
