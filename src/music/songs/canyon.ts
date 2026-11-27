import type { SongDef } from '../song';

const E = '................';
const pas = { doum: 'x.......x.x.....', tek: '....x.......x...', shaker: '..x...x...x...x.' };
const echo = { doum: 'x.......x.......', ka: '..x...x...x...x.', tek: '....x.......x...' };

/** Étape 4 — Le Canyon des Échos : le vieux Sélim joue un appel, Nour doit le répéter de mémoire. */
export const canyon: SongDef = {
  id: 'canyon',
  title: 'Le Canyon des Échos',
  place: 'Gorges de Sélim, au crépuscule',
  bpm: 96,
  root: 48,
  scale: 'eolien',
  swing: 0,
  progression: [0, 0, 5, 5, 3, 3, 4, 4],
  lead: 'kanun',
  echoLead: 'ney',
  pad: 'choeur',
  sections: [
    { name: 'Entrée des gorges', bars: 2, chart: [E], drums: { doum: 'x.......x.......' } },
    { name: 'Pas dans la roche', bars: 8, chart: ['x...x...x.x.x...', 'x.x.x...o-------'], drums: pas, bass: 'x.......x...5...', pad: true },
    {
      name: 'Premier écho',
      bars: 8,
      echo: true,
      chart: ['x...x...x...x...', E, 'x.x.x...x.x.x...', E, 'x...x.x.x...x...', E, 'x.x.x.x.x.......', E],
      drums: echo,
      bass: 'x.......5.......',
      pad: true,
    },
    { name: 'Visages de pierre', bars: 8, chart: ['o---x...x.x.o---', 'x.x.o-------x...'], drums: { ...pas, ka: '..........x...x.' }, bass: 'x..x....x...5...', pad: true },
    {
      name: 'Second écho',
      bars: 8,
      echo: true,
      chart: ['x.x.>...x.x.>...', E, 'o-------x.x.x...', E, 'x..xx...x..xx...', E, '>.>.x.x.o-------', E],
      drums: { ...echo, clap: '....x.......x...' },
      bass: 'x..x....5.......',
      pad: true,
    },
    { name: 'Sortie', bars: 6, chart: ['x...x...x...x...', 'o-----------....', 'x.x.x.x.x...x...', 'o-----------....', E, E], drums: pas, bass: 'x.......5.......', pad: true },
  ],
};
