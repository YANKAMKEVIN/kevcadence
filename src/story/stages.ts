/** Le récit : les sept étapes de la caravane, leurs couleurs et leurs dialogues. */

export interface Line {
  who: 'Nour' | 'Zaïna' | 'Sélim' | 'Kader' | 'Le Cadran';
  text: string;
}

export interface Stage {
  songId: string;
  /** Nom de l'illustration (public/assets/<art>.webp). */
  art: string;
  /** Couleur d'accent de l'étape. */
  accent: string;
  /** Couleur secondaire (aiguille, halos). */
  glow: string;
  intro: readonly Line[];
  outro: Line;
  /** Mécanique introduite, présentée avant la première partie. */
  lesson?: { title: string; text: string };
}

export const PROLOGUE: readonly Line[] = [
  { who: 'Zaïna', text: 'Depuis trois lunes, les dunes ne chantent plus. Sans leur rythme, même les étoiles perdent leur chemin.' },
  { who: 'Sélim', text: "Le Grand Cadran de l'Observatoire s'est arrêté. Il faut qu'un tambour le remette en marche." },
  { who: 'Nour', text: "Alors on y va. Je jouerai à chaque étape, jusqu'à ce que le désert se souvienne de sa cadence." },
];

export const EPILOGUE: readonly Line[] = [
  { who: 'Le Cadran', text: 'Sept anneaux réveillés. La cadence revient au monde.' },
  { who: 'Zaïna', text: 'Écoute, Nour… Les dunes répondent. Elles chantent avec toi.' },
  { who: 'Nour', text: 'Ce n’était pas le Cadran qui gardait le rythme. C’était nous, tous ensemble.' },
];

export const STAGES: readonly Stage[] = [
  {
    songId: 'puits',
    art: 'puits',
    accent: '#f2b84b',
    glow: '#5fd3d0',
    intro: [
      { who: 'Zaïna', text: "Avant le départ, on remonte l'eau du Puits d'Azur. Chaque coup de tambour fait monter le seau." },
      { who: 'Nour', text: "L'aiguille fait le tour du cadran à chaque mesure. Je frappe quand elle passe sur un signe." },
    ],
    outro: { who: 'Zaïna', text: 'Les outres sont pleines. En route, petite tambourineuse !' },
    lesson: { title: 'Frappe', text: "Touche l'écran (ou Espace, F, J) quand l'aiguille passe sur un signe doré." },
  },
  {
    songId: 'dunes',
    art: 'dunes',
    accent: '#ef7d4a',
    glow: '#ffd27a',
    intro: [
      { who: 'Kader', text: "Tu crois qu'un tambour suffit à faire chanter le sable ? Les dunes aiment les notes longues." },
      { who: 'Nour', text: 'Alors je tiendrai le son aussi longtemps que le vent.' },
    ],
    outro: { who: 'Kader', text: "…Bon. Le sable a vibré. Je l'admets." },
    lesson: { title: 'Tenue', text: "Garde le doigt appuyé tout le long de l'arc corail, jusqu'à ce que l'aiguille l'ait parcouru." },
  },
  {
    songId: 'marche',
    art: 'marche',
    accent: '#e8a13a',
    glow: '#44d1c4',
    intro: [
      { who: 'Zaïna', text: 'Sabla ! On y échange des épices contre des chansons. Fais danser le bazar et ils nous donneront des vivres.' },
      { who: 'Nour', text: 'Les danseurs tournoient… je vais faire claquer le tambour d’un revers.' },
    ],
    outro: { who: 'Zaïna', text: 'Des dattes, du thé, des lanternes neuves. Le bazar t’adore.' },
    lesson: { title: 'Éclat', text: "Sur un losange turquoise, glisse le doigt dans n'importe quelle direction (ou une flèche du clavier)." },
  },
  {
    songId: 'canyon',
    art: 'canyon',
    accent: '#d9825b',
    glow: '#8fb8ff',
    intro: [
      { who: 'Sélim', text: "Les gorges répètent tout. Je jouerai une phrase à la flûte ney, et tu me la rendras à l'identique." },
      { who: 'Nour', text: "Un tour pour écouter, un tour pour répondre. Et la réponse n'est écrite nulle part…" },
    ],
    outro: { who: 'Sélim', text: 'Tu as l’oreille, enfant. Les visages de pierre se sont tournés vers toi.' },
    lesson: {
      title: 'Écho',
      text: "Quand l'anneau devient bleu, Sélim joue un appel : écoute et regarde. Au tour suivant, rejoue le même rythme. En Caravane les signes sont voilés, en Mirage ils sont invisibles.",
    },
  },
  {
    songId: 'tempete',
    art: 'tempete',
    accent: '#c58bff',
    glow: '#7ef0ff',
    intro: [
      { who: 'Kader', text: 'La tempête de verre ! Si on perd le rythme, on perd la caravane. Joue, Nour, et je te suis à la flûte.' },
      { who: 'Nour', text: 'Plus vite que le vent. Plus fort que le sable.' },
    ],
    outro: { who: 'Kader', text: 'On est passés… On est tous là. Merci.' },
  },
  {
    songId: 'palais',
    art: 'palais',
    accent: '#6fb7e8',
    glow: '#f2d58a',
    intro: [
      { who: 'Sélim', text: 'Sous le sable dort le palais des Musiciens de Lune. Son rythme boite, il danse à contretemps.' },
      { who: 'Nour', text: 'Alors je frapperai entre les temps, là où personne ne s’attend.' },
    ],
    outro: { who: 'Sélim', text: 'Les bassins frémissent encore. Le palais se souviendra de toi.' },
  },
  {
    songId: 'observatoire',
    art: 'observatoire',
    accent: '#f5c86b',
    glow: '#b9a3ff',
    intro: [
      { who: 'Le Cadran', text: 'Qui ose toucher les anneaux du Grand Cadran ?' },
      { who: 'Nour', text: "Une caravane entière. Et toutes les cadences qu'on a apprises en chemin." },
    ],
    outro: { who: 'Le Cadran', text: 'Le temps reprend sa course.' },
  },
];

export function stageFor(songId: string): Stage {
  const s = STAGES.find((x) => x.songId === songId);
  if (!s) throw new Error(`étape inconnue : ${songId}`);
  return s;
}
