/**
 * Vocabulaire de la partition de sable : on ne « joue » pas, on pince la corde de l'imzad et la dune chante.
 * Tous les libellés d'action du jeu passent par ici (testé : « Jouer » n'apparaît plus nulle part).
 */
export const VERBE = 'Pincer la corde';

export const MOTS = {
  /** Bouton principal de l'accueil et du récit, quand une étape attend. */
  pincer: VERBE,
  /** Toutes les étapes réussies : l'accueil mène à la carte. */
  relire: 'Relire la partition',
  /** Fin de morceau : refaire la même étape. */
  rechanter: 'Rechanter',
  /** Fin de morceau : étape suivante après une première réussite. */
  suivante: 'Étape suivante',
  continuer: 'Continuer',
  reprendre: 'Reprendre',
  recommencer: 'Recommencer',
  quitter: 'Quitter',
  reessayer: 'Réessayer',
} as const;

export interface MenuEntry {
  id: 'carte' | 'etalonner' | 'reglages';
  label: string;
  aria?: string;
}

/**
 * Notes posées sous la corde de l'accueil. La carte n'apparaît qu'une fois le voyage commencé, et pas
 * quand le bouton principal y mène déjà.
 */
export function titleMenu(started: boolean, heroGoesToMap: boolean): MenuEntry[] {
  const out: MenuEntry[] = [];
  if (started && !heroGoesToMap) out.push({ id: 'carte', label: 'Carte' });
  out.push({ id: 'etalonner', label: 'Étalonner', aria: 'Étalonner le son' });
  out.push({ id: 'reglages', label: 'Réglages' });
  return out;
}
