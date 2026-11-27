import type { SongDef } from '../song';
import { puits } from './puits';
import { dunes } from './dunes';
import { marche } from './marche';
import { canyon } from './canyon';
import { tempete } from './tempete';
import { palais } from './palais';
import { observatoire } from './observatoire';

/** Les sept étapes du voyage, dans l'ordre. */
export const SONGS: readonly SongDef[] = [puits, dunes, marche, canyon, tempete, palais, observatoire];

export function songById(id: string): SongDef | undefined {
  return SONGS.find((s) => s.id === id);
}
