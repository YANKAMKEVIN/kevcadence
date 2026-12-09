/**
 * Le désert s'éveille (version 1.6) : le décor peint, éteint au début du morceau, s'éclaire à mesure
 * que la série monte (étoiles et lueur d'aube sur l'horizon), souffle sur le premier temps de
 * chaque mesure, et se rendort d'un coup sur un raté. Fonctions pures, testées dans
 * tests/unit/eveil.test.ts ; play.ts les applique au décor par attributs et classes CSS (pas de
 * filtre animé, une seule transformation brève par mesure).
 */

/** Séries à partir desquelles le décor monte d'un cran (cran 0 : décor éteint). */
export const CRANS = [5, 10, 25, 50, 100] as const;

/** Cran d'éveil du décor pour une série donnée (0 à 5). */
export function cranEveil(serie: number): number {
  let n = 0;
  for (const c of CRANS) if (serie >= c) n++;
  return n;
}

/** Opacité du voile sombre posé sur le décor selon le cran : de 1 (éteint) à 0,35 (grand jour). */
export function voileEveil(cran: number): number {
  const k = Math.max(0, Math.min(CRANS.length, cran)) / CRANS.length;
  return Math.round((1 - 0.65 * k) * 100) / 100;
}

/** Intensité de la lueur d'aube sur l'horizon selon le cran (0 à 1) : elle pointe dès le premier cran. */
export function aubeEveil(cran: number): number {
  if (cran < 1) return 0;
  const k = (Math.min(CRANS.length, cran) - 1) / (CRANS.length - 1);
  return Math.round((0.3 + 0.7 * k) * 100) / 100;
}

/** Indice de mesure à l'instant t, ou -1 avant le début du morceau. */
export function mesure(t: number, barDur: number): number {
  if (t < 0 || barDur <= 0) return -1;
  return Math.floor(t / barDur + 1e-9);
}

/** Le décor souffle sur le premier temps d'une nouvelle mesure, seulement une fois éveillé. */
export function souffle(avant: number, apres: number, cran: number): boolean {
  return cran >= 1 && apres > avant && apres >= 0;
}

/** Notes (midi) de l'accord joué en franchissant un palier de série : plus le palier est haut, plus l'accord monte. */
export function accordPalier(palier: number): number[] {
  const base = palier >= 100 ? 69 : palier >= 50 ? 67 : palier >= 25 ? 64 : 62;
  return [base, base + 4, base + 7, base + 12];
}
