/**
 * Mots de fin de morceau : titre de victoire qui change d'une partie à l'autre, phrase qui nomme
 * la performance, raison d'un échec, et récompense suivante (affichée en dernier).
 * Module pur : il lit la sauvegarde et le résultat, sans DOM.
 */
import { DIFFICULTIES, DIFFICULTY_LABEL } from '../core/types';
import { hash } from '../core/math';
import { SONGS } from '../music/songs';
import { GRADE_FLOORS, GRADE_ORDER } from '../play/score';
import type { SaveData } from '../save/schema';
import { STAGES } from '../story/stages';
import { record, seals, type RunResult } from './progress';

/** Titres de victoire : l'un d'eux, choisi d'après le morceau et le score. */
export const WIN_TITLES = [
  'Belle cadence !',
  'Les dunes chantent !',
  'La caravane avance !',
  'Le sable vibre !',
  'Quel tambour !',
  'En plein rythme !',
  'Le désert t’écoute !',
  'Cadence tenue !',
] as const;

export const FAIL_TITLE = 'La caravane s’est égarée';

export function winTitle(r: Pick<RunResult, 'songId' | 'score' | 'maxCombo'>): string {
  return WIN_TITLES[hash(`${r.songId}:${r.score}:${r.maxCombo}`) % WIN_TITLES.length] as string;
}

const pct = (n: number, total: number): number => (total > 0 ? Math.round((100 * n) / total) : 0);
const plural = (n: number, one: string, many: string): string => `${n} ${n > 1 ? many : one}`;

/** Une phrase qui dit ce que le joueur vient de réussir. */
export function performanceLine(r: RunResult): string {
  const c = r.counts;
  const total = c.parfait + c.bien + c.juste + c.rate;
  if (r.allPerfect) return `Tout parfait : ${total} signes sur ${total}, au cordeau.`;
  if (r.fullCombo) return `Série complète : aucun signe manqué, ${plural(c.parfait, 'parfait', 'parfaits')} sur ${total}.`;
  return `Série de ${r.maxCombo}, ${pct(c.parfait, total)} % de parfaits et ${plural(c.rate, 'signe manqué', 'signes manqués')}.`;
}

/** Pourquoi la partie s'arrête : le souffle est tombé, à tel point du voyage. */
export function failLine(r: Pick<RunResult, 'counts'>, progress: number): string {
  const where = Math.round(Math.max(0, Math.min(1, progress)) * 100);
  return `Trop de signes manqués (${r.counts.rate}) : le souffle est tombé à zéro à ${where} % du voyage.`;
}

/** Ce qui attend le joueur ensuite : étape débloquée, note suivante, sceau à gagner. */
export function nextReward(save: SaveData, index: number, r: RunResult, firstClear: boolean): string {
  const last = index === SONGS.length - 1;
  if (firstClear && last && !save.story.endingSeen) return 'Le Grand Cadran est réveillé : l’épilogue t’attend.';
  if (firstClear && !last) {
    const next = SONGS[index + 1];
    const lesson = STAGES[index + 1]?.lesson;
    if (next) return `Étape ${index + 2} ouverte : ${next.title}${lesson ? ` · nouveau geste : ${lesson.title}` : ''}.`;
  }
  const better = GRADE_FLOORS.filter(([g]) => GRADE_ORDER.indexOf(g) > GRADE_ORDER.indexOf(r.grade)).at(-1);
  if (better) return `Encore ${(better[1] - r.score).toLocaleString('fr-FR')} points pour la note ${better[0]}.`;
  const song = SONGS[index];
  if (!song || seals(save, song.id) >= 4) return 'Les quatre sceaux de cette étape sont à toi.';
  const missing = DIFFICULTIES.find((d) => (record(save, song.id, d)?.clears ?? 0) === 0);
  if (missing) return `Prochain sceau : réussir l’étape en ${DIFFICULTY_LABEL[missing]}.`;
  return 'Prochain sceau : une série complète en Mirage.';
}
