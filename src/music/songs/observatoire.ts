import type { SongDef } from '../song';

const E = '................';
const astre = { kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', doum: '..x.....x.x.....', tek: '.......x.......x' };
const comete = { kick: 'x..xx..xx..xx...', snare: '....x.......x.xx', hat: 'xxxxxxxxxxxxxxxx', ka: '..x...x...x...x.' };
const appel = { doum: 'x.......x.......', tek: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' };

/** Étape 7 — L'Observatoire des Étoiles : final, toutes les mécaniques réunies. */
export const observatoire: SongDef = {
  id: 'observatoire',
  title: "L'Observatoire des Étoiles",
  place: 'Mesa du Grand Cadran, sous la voie lactée',
  bpm: 132,
  root: 50,
  scale: 'doubleHarmonique',
  swing: 0,
  progression: [0, 1, 4, 0, 5, 6, 1, 0],
  lead: 'kanun',
  echoLead: 'ney',
  pad: 'choeur',
  sections: [
    { name: 'Ascension', bars: 2, chart: [E, 'x...x...x...x...'], drums: { hat: 'x.x.x.x.x.x.x.x.', doum: 'x.......x.......' } },
    { name: 'Les anneaux tournent', bars: 8, chart: ['x.x.x.x.>...x.x.', 'o---x.x.o---x.x.'], drums: astre, bass: 'x.x.x.x.5.5.8.5.', pad: true },
    {
      name: 'Écho des étoiles',
      bars: 8,
      echo: true,
      chart: ['x.x.x.x.>...>...', E, 'xx.xxx.x>.......', E, 'o-------x.x.x.x.', E, 'x..x..x.>.>.>...', E],
      drums: appel,
      bass: 'x.......5.......',
      pad: true,
    },
    {
      name: 'Sphère armillaire',
      bars: 8,
      chart: ['xxxx>...xxxx>...', 'o---o---o---x.x.', 'x.xxx.xxx.xxo---', '>.>.>.>.xxxxx...'],
      drums: comete,
      bass: 'xxx.xxx.5.5.8.5.',
      pad: true,
    },
    { name: 'Comètes', bars: 8, chart: ['x.x.>.x.x.x.>.x.', 'o-------xx.x>.>.'], drums: astre, bass: 'x.x.x.x.5.5.8.5.', pad: true },
    {
      name: 'Dernier écho',
      bars: 8,
      echo: true,
      chart: ['xxxxx.x.>...x...', E, 'o---x.x.>.>.x.x.', E, 'x.x.xxxx>...>...', E, 'xxxxxxxx>.>.>...', E],
      drums: { ...appel, kick: 'x...x...x...x...' },
      bass: 'x...x...5...5...',
      pad: true,
    },
    { name: 'Le Grand Cadran', bars: 8, chart: ['xx.xx.x.>.x.x.x.', 'x.x.o---xxxx>.>.'], drums: comete, bass: 'xxx.xxx.5.5.8.5.', pad: true },
    { name: 'Aurore', bars: 6, chart: ['x.x.x.x.x.x.x.x.', 'xxxxxxxxxxxx>...', '>.>.>.>.>.>.>...', 'o-----------....', 'x...............', E], drums: astre, bass: 'x.......5.......', pad: true },
  ],
};
