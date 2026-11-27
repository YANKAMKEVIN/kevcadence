/** Types partagés par tout le jeu. */

export type Difficulty = 'sentier' | 'caravane' | 'mirage';
export const DIFFICULTIES: readonly Difficulty[] = ['sentier', 'caravane', 'mirage'];
export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  sentier: 'Sentier',
  caravane: 'Caravane',
  mirage: 'Mirage',
};

export type NoteKind = 'tap' | 'hold' | 'swipe';

/** Une note du cadran. Les temps sont en secondes depuis le début du morceau. */
export interface Note {
  id: number;
  kind: NoteKind;
  time: number;
  /** Fin de la tenue (égal à time pour une frappe ou un éclat). */
  end: number;
  /** Position dans la mesure, en doubles-croches (0..15). Sert à placer la note sur le cadran. */
  step: number;
  /** Numéro de mesure. */
  bar: number;
  /** Note de réponse d'un passage Écho : affichée voilée. */
  echo: boolean;
}

export type Grade = 'S+' | 'S' | 'A' | 'B' | 'C' | 'D';
export type Judgement = 'parfait' | 'bien' | 'juste' | 'rate';
