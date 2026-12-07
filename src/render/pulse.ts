/**
 * Ce qui fait vivre le cadran en musique (version 1.5) : le battement qui fait respirer l'anneau,
 * l'onde d'impact à chaque frappe réussie, le palier de série qui embrase le cadran.
 * Fonctions pures, testées dans tests/unit/pulse.test.ts.
 */

/** Durée de la retombée du battement, en fraction de temps. */
export const PULSE_DECAY = 0.35;
/** Durée de vie d'une onde d'impact (s). */
export const IMPACT_LIFE = 0.42;
/** Durée de l'embrasement d'un palier de série (s). */
export const PALIER_LIFE = 1.1;
/** Paliers de série qui embrasent le cadran. Au-delà de 100, tous les 50. */
export const PALIERS = [10, 25, 50, 100] as const;

/**
 * Intensité du battement à l'instant t (0 à 1) : 1 pile sur le temps, retombée rapide ensuite,
 * plus forte sur le premier temps de la mesure. 0 avant le début du morceau.
 */
export function beatPulse(t: number, beatDur: number): number {
  if (t < 0 || beatDur <= 0) return 0;
  const beat = Math.floor(t / beatDur + 1e-9);
  const phase = t / beatDur - beat;
  if (phase > PULSE_DECAY) return 0;
  const k = 1 - phase / PULSE_DECAY;
  const strong = beat % 4 === 0 ? 1 : 0.6;
  return k * k * strong;
}

/** Palier franchi en passant d'une série à l'autre (0 si aucun). */
export function palierFranchi(avant: number, apres: number): number {
  if (apres <= avant) return 0;
  for (const p of PALIERS) if (avant < p && apres >= p) return p;
  if (apres > 100) {
    const p = Math.floor(apres / 50) * 50;
    if (p > 100 && avant < p) return p;
  }
  return 0;
}

/** État d'une onde d'impact selon son âge : rayon (multiple du rayon du signe) et opacité. */
export function impactWave(age: number, strong: boolean): { radius: number; alpha: number } | null {
  if (age < 0 || age >= IMPACT_LIFE) return null;
  const k = age / IMPACT_LIFE;
  const ease = 1 - (1 - k) ** 3;
  return { radius: 1 + ease * (strong ? 2.6 : 1.8), alpha: (1 - k) * (strong ? 0.95 : 0.7) };
}

/** État de l'embrasement d'un palier : rayon de l'onde (multiple du rayon du cadran), opacité, échelle du texte. */
export function palierFlare(age: number): { radius: number; alpha: number; scale: number } | null {
  if (age < 0 || age >= PALIER_LIFE) return null;
  const k = age / PALIER_LIFE;
  const pop = age < 0.18 ? 0.6 + (age / 0.18) * 0.55 : 1.15 - Math.min(1, (age - 0.18) / 0.25) * 0.15;
  return { radius: 0.3 + (1 - (1 - k) ** 2) * 1.2, alpha: 1 - k * k, scale: pop };
}
