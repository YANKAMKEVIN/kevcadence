/**
 * Format des morceaux. Tout est écrit en grilles de 16 doubles-croches par mesure,
 * ce qui garantit que la musique et les notes du cadran partagent exactement la même horloge.
 */
import type { ScaleName } from './theory';

export type DrumInst = 'doum' | 'tek' | 'ka' | 'kick' | 'snare' | 'hat' | 'shaker' | 'clap';
export const DRUM_INSTS: readonly DrumInst[] = ['doum', 'tek', 'ka', 'kick', 'snare', 'hat', 'shaker', 'clap'];

export type LeadTimbre = 'oud' | 'ney' | 'kanun' | 'cloche' | 'lame';
export type PadTimbre = 'chaud' | 'verre' | 'choeur';

/** Grilles de percussions : 16 caractères par mesure, plusieurs mesures possibles (cycle). 'x' coup, 'X' accent. */
export type DrumGrid = Partial<Record<DrumInst, string>>;

export interface SectionDef {
  name: string;
  bars: number;
  /**
   * Rythme du cadran : une chaîne de 16 caractères par mesure, répétée en cycle.
   * '.' rien · 'x' frappe · '>' éclat (glisser) · 'o' début de tenue · '-' tenue qui continue.
   */
  chart: readonly string[];
  drums: DrumGrid;
  /** Basse : 'x' fondamentale, '5' quinte, '8' octave, '.' silence (16 caractères, cycle). */
  bass?: string;
  pad?: boolean;
  /** Passage Écho : mesures paires = appel du compagnon, impaires = réponse du joueur (même rythme). */
  echo?: boolean;
  /** Mélodie guide jouée sur les notes du cadran (vrai par défaut). */
  lead?: boolean;
}

export interface SongDef {
  id: string;
  title: string;
  place: string;
  bpm: number;
  /** Tonique (MIDI). */
  root: number;
  scale: ScaleName;
  /** Retard des doubles-croches impaires, en fraction de double-croche (0 = droit). */
  swing: number;
  /** Degrés des accords, un par mesure, en cycle. */
  progression: readonly number[];
  lead: LeadTimbre;
  /** Timbre du compagnon dans les passages Écho. */
  echoLead: LeadTimbre;
  pad: PadTimbre;
  sections: readonly SectionDef[];
}

/** Répète un motif n fois (aide à l'écriture des grilles). */
export const rep = (pattern: string, n: number): string => pattern.repeat(n);
