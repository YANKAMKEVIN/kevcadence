/**
 * Les jauges parlent (version 1.7) : les deux arcs autour du cadran, Souffle à gauche et Voyage
 * à droite, portent maintenant leur nom, leur valeur en pour cent et une icône, en gros caractères
 * de la couleur de l'arc. Quand le souffle baisse, la jauge le dit par le texte (« bas »,
 * « critique ») et par un battement, pas seulement par la couleur. Fonctions pures, testées dans
 * tests/unit/jauges.test.ts ; dial.ts les dessine.
 */

export type NiveauSouffle = 'ok' | 'bas' | 'critique';

/** Seuils du souffle : au-dessus de 35 % tout va bien, sous 15 % la caravane s'essouffle. */
export const SEUIL_BAS = 0.35;
export const SEUIL_CRITIQUE = 0.15;

export const COULEUR_SOUFFLE: Record<NiveauSouffle, string> = { ok: '#5fe0c8', bas: '#f2b84b', critique: '#ff6b5b' };

export function niveauSouffle(souffle: number): NiveauSouffle {
  return souffle > SEUIL_BAS ? 'ok' : souffle > SEUIL_CRITIQUE ? 'bas' : 'critique';
}

/** Valeur entière en pour cent, bornée de 0 à 100. */
export function pourcent(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.round(Math.max(0, Math.min(1, v)) * 100);
}

/** Texte de la jauge : « SOUFFLE 92 % » (espace fine insécable avant le signe). */
export function libelleJauge(nom: string, v: number): string {
  return `${nom.toUpperCase()} ${pourcent(v)}\u202f%`;
}

/** Mot écrit sous la jauge de souffle quand il baisse : l'alerte ne passe pas par la couleur seule. */
export function motAlerte(niveau: NiveauSouffle): string {
  return niveau === 'critique' ? 'À BOUT DE SOUFFLE' : niveau === 'bas' ? 'SOUFFLE BAS' : '';
}

/** Abscisse du centre d'un texte de largeur `l`, recadrée pour rester entre les marges de l'écran. */
export function recadre(x: number, l: number, largeur: number, marge = 10): number {
  const min = marge + l / 2;
  const max = largeur - marge - l / 2;
  if (min > max) return largeur / 2;
  return Math.max(min, Math.min(max, x));
}

/** Taille du texte des jauges (px CSS) : au moins 13 px, lisible même sur un petit téléphone. */
export function tailleLibelle(r: number): number {
  return Math.round(Math.max(13, Math.min(20, r * 0.09)));
}

/**
 * Intensité du battement d'alerte (0 à 1) à l'instant t : nul quand tout va bien, lent quand le
 * souffle est bas, rapide quand il est critique. Mouvement réduit : intensité fixe, sans battement.
 */
export function alerte(t: number, niveau: NiveauSouffle, reduit = false): number {
  if (niveau === 'ok') return 0;
  if (reduit) return niveau === 'critique' ? 0.8 : 0.4;
  const hz = niveau === 'critique' ? 3 : 1.2;
  const crete = niveau === 'critique' ? 1 : 0.5;
  return Math.round(crete * (0.5 + 0.5 * Math.sin(t * hz * Math.PI * 2)) * 1000) / 1000;
}

/** Épaisseur de l'arc de souffle : il gonfle avec l'alerte pour attirer l'œil. */
export function epaisseurAlerte(base: number, intensite: number): number {
  return base * (1 + 0.6 * Math.max(0, Math.min(1, intensite)));
}

/** Angle (radians, sens du canevas) de l'extrémité remplie d'un arc qui va de `fin` vers `debut`. */
export function boutArc(debut: number, fin: number, v: number): number {
  const k = Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
  return fin - (fin - debut) * k;
}
