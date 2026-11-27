import type { SongDef } from '../song';

const E = '................';
const maqsum = { doum: 'x......x........', tek: '..x..x.....x....', ka: '...x.......x..x.', shaker: 'x.x.x.x.x.x.x.x.' };
const fete = { ...maqsum, clap: '....x.......x...', doum: 'x......xx.......' };

/** Étape 3 — Le Marché de Sabla : les éclats (glisser) arrivent, rythme balancé. */
export const marche: SongDef = {
  id: 'marche',
  title: 'Le Marché de Sabla',
  place: 'Bazar de Sabla, la nuit',
  bpm: 112,
  root: 52,
  scale: 'hijaz',
  swing: 0.12,
  progression: [0, 0, 1, 0, 3, 3, 1, 0],
  lead: 'oud',
  echoLead: 'kanun',
  pad: 'chaud',
  sections: [
    { name: 'Lanternes', bars: 2, chart: [E], drums: { tek: '..x..x.....x....', shaker: 'x.x.x.x.x.x.x.x.' } },
    { name: 'Étals', bars: 8, chart: ['x...x...>.......', 'x.x.x...>...x...'], drums: maqsum, bass: 'x......x5.......', pad: true },
    { name: 'Marchandage', bars: 8, chart: ['x...>...x...>...', 'x.x.>...x.x.>...'], drums: maqsum, bass: 'x..x...x5...x...', pad: true },
    {
      name: 'Épices',
      bars: 8,
      chart: ['x.xx>...x.xx>...', '>...>...x.x.x.x.', 'x...x.x.>.>.>...', 'o-------x...>...'],
      drums: fete,
      bass: 'x..x...x5..x8...',
      pad: true,
    },
    { name: 'Danseurs', bars: 8, chart: ['x.x.>.x.x.x.>...', '>.x.>.x.o---x...'], drums: fete, bass: 'x..x...x5...x...', pad: true },
    { name: 'Grand bazar', bars: 6, chart: ['x.xxx.x.>...>...', 'o---x.x.>.>.x...'], drums: { ...fete, ka: '.x.x...x.x.x..x.' }, bass: 'x..x..xx5..x8.5.', pad: true },
    { name: 'Volets clos', bars: 4, chart: ['>...>...>...>...', 'x...x...x...x...', 'o-------........', E], drums: maqsum, bass: 'x...............', pad: true },
  ],
};
