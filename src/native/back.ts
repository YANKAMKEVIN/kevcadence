/** Bouton retour du téléphone : ce qu'il fait selon l'écran affiché. */
export type BackAction = 'pause' | 'resume' | 'title' | 'map' | 'exit' | 'none';

const MENUS = new Set(['carte', 'reglages', 'etalonnage', 'recit']);

/** `paused` : partie en pause (compte à rebours compris) ; `ended` : partie terminée. */
export function backAction(screen: string | undefined, paused: boolean, ended: boolean): BackAction {
  if (screen === 'jeu') return ended ? 'none' : paused ? 'resume' : 'pause';
  if (screen === 'titre') return 'exit';
  if (screen === 'resultats') return 'map';
  if (screen && MENUS.has(screen)) return 'title';
  return 'none';
}
