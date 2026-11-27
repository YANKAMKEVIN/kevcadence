import type { SongDef } from '../song';

const E = '................';
const rock = { kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', doum: '..x.......x.....' };
const furie = { kick: 'x..xx...x..xx...', snare: '....x.......x..x', hat: 'xxxxxxxxxxxxxxxx', tek: '..x...x...x...x.' };

/** Étape 5 — La Tempête de Verre : rapide, dense, toutes les mécaniques sauf l'Écho. */
export const tempete: SongDef = {
  id: 'tempete',
  title: 'La Tempête de Verre',
  place: 'Plateau de silice, en pleine tempête',
  bpm: 128,
  root: 54,
  scale: 'doubleHarmonique',
  swing: 0,
  progression: [0, 1, 0, 6, 0, 1, 3, 4],
  lead: 'lame',
  echoLead: 'cloche',
  pad: 'verre',
  sections: [
    { name: "L'orage approche", bars: 2, chart: [E, 'x...x...x...x...'], drums: { kick: 'x...x...x...x...', hat: '..x...x...x...x.' } },
    { name: 'Premières rafales', bars: 8, chart: ['x.x.x.x.x.x.>...', 'x.xxx.x.o---x.x.'], drums: rock, bass: 'x.x.x.x.x.x.5.5.', pad: true },
    { name: 'Éclats', bars: 8, chart: ['>.x.>.x.x.xxx.x.', 'o---o---x.x.>.>.'], drums: rock, bass: 'x.xxx.x.x.xx5.5.', pad: true },
    {
      name: 'Œil du cyclone',
      bars: 8,
      chart: ['xxxx>...xxxx>...', 'x.x.x.x.o-------', 'x.xxx.xxx.x.>...', '>.>.>.>.xxxxx...'],
      drums: furie,
      bass: 'xxx.xxx.xxx.5.5.',
      pad: true,
    },
    { name: 'Mur de sable', bars: 8, chart: ['x.x.>.x.x.x.>.x.', 'o-------xxxx>...'], drums: rock, bass: 'x.x.x.x.x.x.5.5.', pad: true },
    {
      name: 'Déchaînement',
      bars: 8,
      chart: ['xx.xx.x.>...x.x.', 'x.x.o---x.x.>.>.', 'xxxxxxxx>...>...', 'o-----------x...'],
      drums: furie,
      bass: 'xxx.xxx.xxx.8.5.',
      pad: true,
    },
    { name: 'Accalmie', bars: 6, chart: ['x.x.x.x.x.x.x.x.', '>...>...>...>...', 'xxxxxxxxxxxx>...', 'o-----------....', 'x...............', E], drums: rock, bass: 'x.......5.......', pad: true },
  ],
};
