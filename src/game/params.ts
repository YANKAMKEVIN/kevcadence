/** Paramètres d'URL (tests automatisés et démonstration). */

export interface Params {
  /** Joueur automatique. */
  bot: boolean;
  /** Vitesse de l'horloge virtuelle (implique le mode muet). 0 = horloge audio. */
  rate: number;
  mute: boolean;
  /** Ouvre directement une étape (index) — pour les captures. */
  stage: number | null;
  /** Débloque tout (captures). */
  unlockAll: boolean;
}

export function parseParams(search: string): Params {
  const q = new URLSearchParams(search);
  const rate = Number(q.get('vitesse') ?? '0');
  const stage = q.get('etape');
  return {
    bot: q.get('bot') === '1',
    rate: Number.isFinite(rate) && rate > 0 ? Math.min(20, rate) : 0,
    mute: q.get('muet') === '1' || (Number.isFinite(rate) && rate > 0),
    stage: stage !== null && /^\d$/.test(stage) ? Number(stage) : null,
    unlockAll: q.get('tout') === '1',
  };
}
