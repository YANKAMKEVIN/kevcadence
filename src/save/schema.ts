/** Format de sauvegarde versionné. Toute évolution passe par une migration explicite. */
import type { Difficulty, Grade } from '../core/types';

export const SAVE_VERSION = 2;

export interface Settings {
  music: number;
  sfx: number;
  /** Décalage audio (ms) mesuré par l'étalonnage : positif = le son arrive en retard. */
  offsetMs: number;
  /** Durée d'annonce des notes sur le cadran (fraction de tour). */
  approach: number;
  haptics: boolean;
  reducedMotion: boolean;
  /** Mode Aide : le souffle ne peut pas tomber à zéro. */
  assist: boolean;
  highContrast: boolean;
}

export interface ChartRecord {
  bestScore: number;
  bestGrade: Grade | null;
  maxCombo: number;
  fullCombo: boolean;
  allPerfect: boolean;
  plays: number;
  clears: number;
}

export interface SaveData {
  version: typeof SAVE_VERSION;
  records: Record<string, Partial<Record<Difficulty, ChartRecord>>>;
  settings: Settings;
  story: { seen: string[]; endingSeen: boolean };
  stats: { plays: number; notesHit: number; playSeconds: number };
  lastDifficulty: Difficulty;
  /** Nombre d'écritures (diagnostic). */
  writes: number;
}

/** Prototype : liste des étapes finies et un volume unique. */
export interface SaveDataV1 {
  version: 1;
  cleared: string[];
  volume: number;
}

export const DEFAULT_SETTINGS: Settings = {
  music: 0.8,
  sfx: 0.8,
  offsetMs: 0,
  approach: 1,
  haptics: true,
  reducedMotion: false,
  assist: false,
  highContrast: false,
};

export function emptyRecord(): ChartRecord {
  return { bestScore: 0, bestGrade: null, maxCombo: 0, fullCombo: false, allPerfect: false, plays: 0, clears: 0 };
}

export function freshSave(): SaveData {
  return {
    version: SAVE_VERSION,
    records: {},
    settings: { ...DEFAULT_SETTINGS },
    story: { seen: [], endingSeen: false },
    stats: { plays: 0, notesHit: 0, playSeconds: 0 },
    lastDifficulty: 'caravane',
    writes: 0,
  };
}
