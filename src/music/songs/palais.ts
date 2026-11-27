import type { SongDef } from '../song';

const E = '................';
const eau = { doum: 'x..x..x...x.....', tek: '....x.......x...', shaker: 'x.xxx.xxx.xxx.xx', ka: '.......x.......x' };
const salle = { ...eau, clap: '....x.......x...', doum: 'x..x..x.x.x.....' };

/** Étape 6 — Le Palais Englouti : contretemps et rythmes balancés. */
export const palais: SongDef = {
  id: 'palais',
  title: 'Le Palais Englouti',
  place: 'Sous les dunes, à la lueur de la lune',
  bpm: 108,
  root: 43,
  scale: 'dorien',
  swing: 0.18,
  progression: [0, 0, 3, 3, 4, 4, 6, 6],
  lead: 'cloche',
  echoLead: 'ney',
  pad: 'choeur',
  sections: [
    { name: 'Coupoles brisées', bars: 2, chart: [E], drums: { shaker: 'x.xxx.xxx.xxx.xx' } },
    { name: 'Couloirs bleus', bars: 8, chart: ['x..x..x...x.....', 'x..x..x.o---....'], drums: eau, bass: 'x..x..x...x.....', pad: true },
    { name: 'Bassins', bars: 8, chart: ['..x...x...x.x...', 'x..x..x.x..x..x.'], drums: eau, bass: 'x..x..x.5..x....', pad: true },
    {
      name: 'Salle du trône',
      bars: 8,
      chart: ['o-----x...x..x..', 'x..x..>...>..x..', '..x..x..o-------', '>..>..>.x.x.x...'],
      drums: salle,
      bass: 'x..x..x.5..x..8.',
      pad: true,
    },
    { name: 'Mosaïques', bars: 8, chart: ['x..xx..xx..x>...', 'o--x..x.o--x..x.'], drums: salle, bass: 'x..x..x.5..x....', pad: true },
    { name: 'Marée de lune', bars: 8, chart: ['x..x..x.x..x>...', '..x..x..>..>o---'], drums: { ...salle, ka: '.x.....x.x.....x' }, bass: 'x..x..xx5..x..8.', pad: true },
    { name: 'Remontée', bars: 4, chart: ['x..x..x...x.....', 'o-----------....', E, E], drums: eau, bass: 'x...............', pad: true },
  ],
};
