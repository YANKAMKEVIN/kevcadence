/**
 * Lecture / écriture robustes : validation champ par champ, migration des anciens formats,
 * copie de secours, et aucune exception qui remonte jusqu'au jeu.
 */
import { clamp } from '../core/math';
import { DIFFICULTIES, type Difficulty, type Grade } from '../core/types';
import { GRADE_ORDER } from '../play/score';
import { DEFAULT_SETTINGS, SAVE_VERSION, emptyRecord, freshSave, type ChartRecord, type SaveData, type SaveDataV1, type Settings } from './schema';

export const SAVE_KEY = 'kevcadence.save';
export const BACKUP_KEY = 'kevcadence.save.bak';

export interface KV {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, d: number, lo: number, hi: number): number => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, lo, hi) : d);
const bool = (v: unknown, d: boolean): boolean => (typeof v === 'boolean' ? v : d);
const isDiff = (v: unknown): v is Difficulty => typeof v === 'string' && (DIFFICULTIES as readonly string[]).includes(v);
const isGrade = (v: unknown): v is Grade => typeof v === 'string' && (GRADE_ORDER as readonly string[]).includes(v);

function sanitizeSettings(v: unknown): Settings {
  const s = isObj(v) ? v : {};
  const d = DEFAULT_SETTINGS;
  return {
    music: num(s.music, d.music, 0, 1),
    sfx: num(s.sfx, d.sfx, 0, 1),
    offsetMs: Math.round(num(s.offsetMs, d.offsetMs, -300, 300)),
    approach: num(s.approach, d.approach, 0.5, 1),
    haptics: bool(s.haptics, d.haptics),
    reducedMotion: bool(s.reducedMotion, d.reducedMotion),
    assist: bool(s.assist, d.assist),
    highContrast: bool(s.highContrast, d.highContrast),
  };
}

function sanitizeRecord(v: unknown): ChartRecord {
  const r = isObj(v) ? v : {};
  const e = emptyRecord();
  return {
    bestScore: Math.round(num(r.bestScore, 0, 0, 1_000_000)),
    bestGrade: isGrade(r.bestGrade) ? r.bestGrade : e.bestGrade,
    maxCombo: Math.round(num(r.maxCombo, 0, 0, 100_000)),
    fullCombo: bool(r.fullCombo, false),
    allPerfect: bool(r.allPerfect, false),
    plays: Math.round(num(r.plays, 0, 0, 1e9)),
    clears: Math.round(num(r.clears, 0, 0, 1e9)),
  };
}

/** Valide une sauvegarde au format courant ; tout champ invalide reprend sa valeur par défaut. */
export function sanitize(v: unknown): SaveData {
  const o = isObj(v) ? v : {};
  const out = freshSave();
  if (isObj(o.records)) {
    for (const [song, byDiff] of Object.entries(o.records)) {
      if (!isObj(byDiff) || song.length > 40) continue;
      const rec: Partial<Record<Difficulty, ChartRecord>> = {};
      for (const [d, r] of Object.entries(byDiff)) if (isDiff(d)) rec[d] = sanitizeRecord(r);
      out.records[song] = rec;
    }
  }
  out.settings = sanitizeSettings(o.settings);
  const story = isObj(o.story) ? o.story : {};
  out.story = {
    seen: Array.isArray(story.seen) ? story.seen.filter((x): x is string => typeof x === 'string').slice(0, 64) : [],
    endingSeen: bool(story.endingSeen, false),
  };
  const st = isObj(o.stats) ? o.stats : {};
  out.stats = { plays: Math.round(num(st.plays, 0, 0, 1e9)), notesHit: Math.round(num(st.notesHit, 0, 0, 1e12)), playSeconds: num(st.playSeconds, 0, 0, 1e10) };
  out.lastDifficulty = isDiff(o.lastDifficulty) ? o.lastDifficulty : out.lastDifficulty;
  out.writes = Math.round(num(o.writes, 0, 0, 1e12));
  return out;
}

/** v1 → v2 : chaque étape finie devient une réussite en Caravane (note C), le volume règle musique et effets. */
export function migrateV1(v: SaveDataV1): SaveData {
  const out = freshSave();
  for (const id of Array.isArray(v.cleared) ? v.cleared : []) {
    if (typeof id !== 'string') continue;
    out.records[id] = { caravane: { ...emptyRecord(), bestScore: 700_000, bestGrade: 'C', plays: 1, clears: 1 } };
  }
  const vol = num(v.volume, DEFAULT_SETTINGS.music, 0, 1);
  out.settings.music = vol;
  out.settings.sfx = vol;
  return out;
}

/** Interprète un texte brut ; null si illisible. */
export function decode(raw: string | null): SaveData | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isObj(data)) return null;
  if (data.version === 1) return migrateV1(data as unknown as SaveDataV1);
  if (data.version === SAVE_VERSION) return sanitize(data);
  return null;
}

export class SaveStore {
  data: SaveData;
  /** Origine de la dernière lecture (diagnostic et tests). */
  source: 'principale' | 'secours' | 'neuve' = 'neuve';

  constructor(private readonly kv: KV | null) {
    this.data = this.load();
  }

  private read(key: string): string | null {
    try {
      return this.kv ? this.kv.getItem(key) : null;
    } catch {
      return null;
    }
  }

  load(): SaveData {
    const main = decode(this.read(SAVE_KEY));
    if (main) {
      this.source = 'principale';
      return main;
    }
    const bak = decode(this.read(BACKUP_KEY));
    if (bak) {
      this.source = 'secours';
      return bak;
    }
    this.source = 'neuve';
    return freshSave();
  }

  /** Écrit la sauvegarde ; la précédente version valide devient la copie de secours. */
  save(): boolean {
    if (!this.kv) return false;
    this.data.writes++;
    try {
      const prev = this.kv.getItem(SAVE_KEY);
      if (prev && decode(prev)) this.kv.setItem(BACKUP_KEY, prev);
      this.kv.setItem(SAVE_KEY, JSON.stringify(this.data));
      return true;
    } catch {
      return false;
    }
  }

  reset(): void {
    this.data = freshSave();
    try {
      this.kv?.removeItem(SAVE_KEY);
      this.kv?.removeItem(BACKUP_KEY);
    } catch {
      /* stockage indisponible : on garde la partie en mémoire */
    }
  }
}
