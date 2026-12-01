/**
 * Premier geste guidé : sur la toute première partie, une main désigne le prochain signe doré
 * et presse au moment où l'aiguille l'atteint. Elle s'efface à la première frappe réussie et ne
 * revient plus (repère « guide:frappe » dans la liste des choses vues, sauvegarde inchangée).
 * Module pur : ni DOM ni horloge, l'état arrive en paramètre.
 */
import type { Note } from '../core/types';

/** Repère gardé dans `story.seen` une fois le premier geste réussi. */
export const GUIDE_KEY = 'guide:frappe';

/** Avance (s) à laquelle la main presse : l'aiguille est sur le point de toucher le signe. */
export const PRESS_LEAD = 0.28;
/** Un signe dépassé de plus que cela (s) n'est plus montré : la main passe au suivant. */
const LATE = 0.15;

export type GuidePhase = 'attente' | 'approche' | 'frappe';

export interface GuideCue {
  /** Indice du signe désigné dans la liste des notes. */
  index: number;
  phase: GuidePhase;
}

/** La main n'apparaît qu'au tout premier voyage : rien de réussi, premier geste jamais fait. */
export function needsGuide(seen: readonly string[], clearedStages: number): boolean {
  return clearedStages === 0 && !seen.includes(GUIDE_KEY);
}

/**
 * Le signe à désigner à l'instant `t` : la prochaine frappe pas encore jugée.
 * `out` est réutilisé d'une image à l'autre (aucune allocation dans la boucle d'affichage).
 */
export function guideCue(notes: readonly Note[], isDone: (i: number) => boolean, t: number, barDur: number, out: GuideCue): GuideCue | null {
  for (let i = 0; i < notes.length; i++) {
    const n = notes[i] as Note;
    if (n.kind !== 'tap' || n.echo || isDone(i)) continue;
    const until = n.time - t;
    if (until < -LATE) continue;
    out.index = i;
    out.phase = until <= PRESS_LEAD ? 'frappe' : until <= barDur ? 'approche' : 'attente';
    return out;
  }
  return null;
}

/** Consigne affichée sous la main, selon la phase. */
export function guideText(phase: GuidePhase): string {
  if (phase === 'frappe') return 'Maintenant : touche !';
  if (phase === 'approche') return 'Touche l’écran (ou Espace) quand l’aiguille passe sur le signe doré';
  return 'Écoute la cadence… l’aiguille arrive sur le signe doré';
}
