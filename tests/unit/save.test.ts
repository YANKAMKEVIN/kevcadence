import { describe, expect, it } from 'vitest';
import { BACKUP_KEY, SAVE_KEY, SaveStore, decode, sanitize, type KV } from '../../src/save/save';
import { SAVE_VERSION, freshSave } from '../../src/save/schema';

class MemKV implements KV {
  m = new Map<string, string>();
  fail = false;
  getItem(k: string) {
    if (this.fail) throw new Error('bloqué');
    return this.m.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    if (this.fail) throw new Error('plein');
    this.m.set(k, v);
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
}

describe('sauvegarde', () => {
  it('démarre neuve sans stockage', () => {
    const s = new SaveStore(null);
    expect(s.source).toBe('neuve');
    expect(s.save()).toBe(false);
  });

  it('écrit puis relit à l’identique', () => {
    const kv = new MemKV();
    const s = new SaveStore(kv);
    s.data.settings.offsetMs = 42;
    s.data.records.puits = { sentier: { bestScore: 900000, bestGrade: 'A', maxCombo: 50, fullCombo: true, allPerfect: false, plays: 2, clears: 1 } };
    expect(s.save()).toBe(true);
    const t = new SaveStore(kv);
    expect(t.source).toBe('principale');
    expect(t.data.settings.offsetMs).toBe(42);
    expect(t.data.records.puits?.sentier?.bestGrade).toBe('A');
  });

  it('garde une copie de secours et la reprend si la principale est corrompue', () => {
    const kv = new MemKV();
    const s = new SaveStore(kv);
    s.data.stats.plays = 3;
    s.save();
    s.data.stats.plays = 4;
    s.save();
    expect(kv.m.has(BACKUP_KEY)).toBe(true);
    kv.m.set(SAVE_KEY, '{tronqué');
    const t = new SaveStore(kv);
    expect(t.source).toBe('secours');
    expect(t.data.stats.plays).toBe(3);
  });

  it('migre le format v1 du prototype', () => {
    const d = decode(JSON.stringify({ version: 1, cleared: ['puits', 'dunes'], volume: 0.3 }));
    expect(d?.version).toBe(SAVE_VERSION);
    expect(d?.records.dunes?.caravane?.clears).toBe(1);
    expect(d?.settings.music).toBe(0.3);
  });

  it('refuse une version inconnue', () => {
    expect(decode(JSON.stringify({ version: 99 }))).toBeNull();
    expect(decode('null')).toBeNull();
    expect(decode('[]')).toBeNull();
  });

  it('nettoie les champs invalides', () => {
    const d = sanitize({
      version: 2,
      settings: { music: 7, sfx: 'fort', offsetMs: 9999, haptics: 'oui' },
      records: { puits: { mirage: { bestScore: -5, bestGrade: 'Z', plays: Infinity }, facile: {} } },
      lastDifficulty: 'impossible',
      story: { seen: ['a', 3] },
    });
    expect(d.settings.music).toBe(1);
    expect(d.settings.sfx).toBe(freshSave().settings.sfx);
    expect(d.settings.offsetMs).toBe(300);
    expect(d.settings.haptics).toBe(true);
    expect(d.records.puits?.mirage?.bestScore).toBe(0);
    expect(d.records.puits?.mirage?.bestGrade).toBeNull();
    expect(Object.keys(d.records.puits ?? {})).toEqual(['mirage']);
    expect(d.lastDifficulty).toBe('caravane');
    expect(d.story.seen).toEqual(['a']);
  });

  it('survit à un stockage qui lève des exceptions', () => {
    const kv = new MemKV();
    kv.fail = true;
    const s = new SaveStore(kv);
    expect(s.source).toBe('neuve');
    expect(s.save()).toBe(false);
    expect(() => s.reset()).not.toThrow();
  });
});
