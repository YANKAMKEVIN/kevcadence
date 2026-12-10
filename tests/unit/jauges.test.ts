import { describe, expect, it } from 'vitest';
import {
  COULEUR_SOUFFLE,
  alerte,
  boutArc,
  epaisseurAlerte,
  libelleJauge,
  motAlerte,
  niveauSouffle,
  pourcent,
  recadre,
  tailleLibelle,
} from '../../src/render/jauges';

describe('les jauges parlent', () => {
  it('classe le souffle en trois niveaux, aux mêmes seuils que les couleurs d’avant', () => {
    expect(niveauSouffle(1)).toBe('ok');
    expect(niveauSouffle(0.36)).toBe('ok');
    expect(niveauSouffle(0.35)).toBe('bas');
    expect(niveauSouffle(0.16)).toBe('bas');
    expect(niveauSouffle(0.15)).toBe('critique');
    expect(niveauSouffle(0)).toBe('critique');
    expect(new Set(Object.values(COULEUR_SOUFFLE)).size).toBe(3);
  });

  it('écrit le nom et la valeur en pour cent, bornée et arrondie', () => {
    expect(pourcent(0.924)).toBe(92);
    expect(pourcent(-1)).toBe(0);
    expect(pourcent(3)).toBe(100);
    expect(pourcent(Number.NaN)).toBe(0);
    expect(libelleJauge('Souffle', 0.92)).toBe('SOUFFLE 92 %');
    expect(libelleJauge('Voyage', 0)).toBe('VOYAGE 0 %');
  });

  it('dit l’alerte en toutes lettres, pas seulement en couleur', () => {
    expect(motAlerte('ok')).toBe('');
    expect(motAlerte('bas')).toBe('SOUFFLE BAS');
    expect(motAlerte('critique')).toBe('À BOUT DE SOUFFLE');
  });

  it('garde un texte d’au moins 13 px, sans grossir sans fin', () => {
    expect(tailleLibelle(60)).toBe(13);
    expect(tailleLibelle(148)).toBe(13);
    expect(tailleLibelle(180)).toBe(16);
    expect(tailleLibelle(1000)).toBe(20);
  });

  it('bat lentement quand le souffle est bas, vite quand il est critique, jamais quand tout va bien', () => {
    const pics = (niveau: 'ok' | 'bas' | 'critique') => {
      let max = 0;
      let passages = 0;
      let avant = alerte(0, niveau);
      for (let t = 0.01; t <= 1; t += 0.01) {
        const v = alerte(t, niveau);
        max = Math.max(max, v);
        if (avant < 0.25 && v >= 0.25) passages++;
        avant = v;
      }
      return { max, passages };
    };
    expect(pics('ok').max).toBe(0);
    expect(pics('bas').max).toBeLessThanOrEqual(0.5);
    expect(pics('critique').max).toBeGreaterThan(0.95);
    expect(pics('critique').passages).toBeGreaterThan(pics('bas').passages);
  });

  it('ne bat pas en mouvement réduit, mais garde une intensité fixe', () => {
    expect(alerte(0.1, 'critique', true)).toBe(alerte(0.37, 'critique', true));
    expect(alerte(0.1, 'bas', true)).toBeGreaterThan(0);
    expect(alerte(0.1, 'ok', true)).toBe(0);
  });

  it('épaissit l’arc avec l’alerte, au plus de 60 %', () => {
    expect(epaisseurAlerte(4, 0)).toBe(4);
    expect(epaisseurAlerte(4, 1)).toBeCloseTo(6.4);
    expect(epaisseurAlerte(4, 5)).toBeCloseTo(6.4);
  });

  it('place la perle au bout de la partie remplie', () => {
    expect(boutArc(0, 1, 0)).toBe(1);
    expect(boutArc(0, 1, 1)).toBe(0);
    expect(boutArc(0, 1, 0.25)).toBeCloseTo(0.75);
    expect(boutArc(0, 1, Number.NaN)).toBe(1);
  });

  it('recadre un libellé pour qu’il ne sorte jamais de l’écran', () => {
    expect(recadre(195, 100, 390)).toBe(195);
    expect(recadre(20, 120, 390)).toBe(70);
    expect(recadre(380, 120, 390)).toBe(320);
    expect(recadre(50, 500, 390)).toBe(195);
  });
});
