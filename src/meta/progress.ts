/** Progression du voyage : déblocage des étapes, sceaux, enregistrement des résultats. */
import { DIFFICULTIES, type Difficulty, type Grade, type Judgement } from '../core/types';
import { SONGS } from '../music/songs';
import { betterGrade } from '../play/score';
import { emptyRecord, type ChartRecord, type SaveData } from '../save/schema';

export interface RunResult {
  songId: string;
  difficulty: Difficulty;
  score: number;
  grade: Grade;
  maxCombo: number;
  fullCombo: boolean;
  allPerfect: boolean;
  cleared: boolean;
  notesHit: number;
  seconds: number;
  counts: Record<Judgement, number>;
  early: number;
  late: number;
}

export function record(save: SaveData, songId: string, d: Difficulty): ChartRecord | undefined {
  return save.records[songId]?.[d];
}

export function isCleared(save: SaveData, songId: string): boolean {
  return DIFFICULTIES.some((d) => (record(save, songId, d)?.clears ?? 0) > 0);
}

/** Une étape est ouverte si la précédente a été réussie (dans n'importe quelle difficulté). */
export function isUnlocked(save: SaveData, index: number): boolean {
  if (index <= 0) return true;
  const prev = SONGS[index - 1];
  return prev ? isCleared(save, prev.id) : false;
}

export function clearedCount(save: SaveData): number {
  return SONGS.filter((s) => isCleared(save, s.id)).length;
}

/** Sceaux : un par difficulté réussie, plus un pour une série complète en Mirage. */
export function seals(save: SaveData, songId: string): number {
  let n = 0;
  for (const d of DIFFICULTIES) if ((record(save, songId, d)?.clears ?? 0) > 0) n++;
  if (record(save, songId, 'mirage')?.fullCombo) n++;
  return n;
}

export const MAX_SEALS = SONGS.length * 4;

export function totalSeals(save: SaveData): number {
  return SONGS.reduce((n, s) => n + seals(save, s.id), 0);
}

/** Intègre un résultat. Renvoie vrai si c'est un nouveau record. */
export function applyResult(save: SaveData, r: RunResult): boolean {
  const bySong = (save.records[r.songId] ??= {});
  const rec = (bySong[r.difficulty] ??= emptyRecord());
  rec.plays++;
  save.stats.plays++;
  save.stats.notesHit += r.notesHit;
  save.stats.playSeconds += r.seconds;
  save.lastDifficulty = r.difficulty;
  if (!r.cleared) return false;
  rec.clears++;
  const best = r.score > rec.bestScore;
  rec.bestScore = Math.max(rec.bestScore, r.score);
  rec.bestGrade = betterGrade(rec.bestGrade, r.grade);
  rec.maxCombo = Math.max(rec.maxCombo, r.maxCombo);
  rec.fullCombo ||= r.fullCombo;
  rec.allPerfect ||= r.allPerfect;
  return best;
}
