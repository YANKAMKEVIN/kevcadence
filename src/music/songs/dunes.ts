import type { SongDef } from '../song';

const E = '................';
const groove = { doum: 'x.....x...x.....', tek: '....x.......x.x.', ka: '..x.......x.....', shaker: 'x.x.x.x.x.x.x.x.' };

/** Étape 2 — Les Dunes Rousses : les tenues apparaissent. */
export const dunes: SongDef = {
  id: 'dunes',
  title: 'Les Dunes Rousses',
  place: 'Mer de sable, au couchant',
  bpm: 100,
  root: 45,
  scale: 'hijaz',
  swing: 0,
  progression: [0, 1, 5, 0],
  lead: 'oud',
  echoLead: 'ney',
  pad: 'chaud',
  sections: [
    { name: 'Horizon', bars: 2, chart: [E], drums: { doum: 'x.......x.......', shaker: '..x...x...x...x.' } },
    { name: 'Le vent se lève', bars: 8, chart: ['x...o-------x...', 'x...x...o-------'], drums: groove, bass: 'x.......x...5...', pad: true },
    { name: 'Crêtes', bars: 8, chart: ['o-------x.x.x...', 'x.x.o-------x...'], drums: { ...groove, ka: '..x...x...x...x.' }, bass: 'x..x....x...5...', pad: true },
    {
      name: 'Sable qui vibre',
      bars: 8,
      chart: ['x.x.x...o---x...', 'o---x...o---x.x.', 'x.xxx...o-------', 'o-------o-------'],
      drums: { ...groove, doum: 'x.....x.x.x.....', clap: '....x.......x...' },
      bass: 'x..x..x.x...5.8.',
      pad: true,
    },
    { name: 'Dernière dune', bars: 8, chart: ['x...x.x.o---x.x.', 'x.x.o-------x...'], drums: groove, bass: 'x..x....x...5...', pad: true },
    { name: 'Nuit tombée', bars: 6, chart: ['o-----------x...', 'x...x...x...x...', 'o-------x.......', 'x...x...o-------', E, E], drums: { doum: 'x.......x.......', shaker: '..x...x...x...x.' }, bass: 'x...............', pad: true },
  ],
};
