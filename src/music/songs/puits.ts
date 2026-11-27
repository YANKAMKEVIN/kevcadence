import type { SongDef } from '../song';

const E = '................';
const soft = { doum: 'x.......x.......', tek: '....x.......x...', shaker: '..x...x...x...x.' };
const full = { doum: 'x.....x.x.......', tek: '....x.......x.x.', shaker: 'x.x.x.x.x.x.x.x.', ka: '..........x.....' };

/** Étape 1 — Le Puits d'Azur : frappes seules, tempo calme. */
export const puits: SongDef = {
  id: 'puits',
  title: "Le Puits d'Azur",
  place: "Oasis d'Azur, à l'aube",
  bpm: 92,
  root: 50,
  scale: 'pentaMineure',
  swing: 0,
  progression: [0, 0, 2, 3],
  lead: 'kanun',
  echoLead: 'ney',
  pad: 'verre',
  sections: [
    { name: 'Réveil', bars: 2, chart: [E], drums: { shaker: '..x...x...x...x.' } },
    { name: 'Premiers pas', bars: 8, chart: ['x...x...x...x...', 'x...x...x.......'], drums: soft, bass: 'x.......5.......', pad: true },
    { name: 'Le seau monte', bars: 8, chart: ['x...x...x.x.x...', 'x.x.x...x...x...'], drums: full, bass: 'x.....x.5.......', pad: true },
    {
      name: "L'eau chante",
      bars: 8,
      chart: ['x...x.x.x...x.x.', 'x.x.x.x.x...x...', 'x...x.xxx...x.x.', 'x.x.x.x.x.x.x...'],
      drums: { ...full, doum: 'x.....x.x...x...' },
      bass: 'x.....x.5...8...',
      pad: true,
    },
    { name: 'Départ', bars: 6, chart: ['x...x...x...x...', 'x.......x.......', 'x...x...x.x.x...', 'x.x.x...x...x...', 'x...............', E], drums: soft, bass: 'x.......5.......', pad: true },
  ],
};
