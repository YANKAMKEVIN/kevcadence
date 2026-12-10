/** Dessin des libellés et des perles des jauges (voir jauges.ts pour les règles). */
import { outlined } from './dialFx';
import { recadre } from './jauges';

const TAU = Math.PI * 2;

/** Perle au bout de la partie remplie d'un arc : on voit où en est la jauge d'un coup d'œil. */
export function perle(g: CanvasRenderingContext2D, x: number, y: number, epaisseur: number, couleur: string): void {
  const rr = Math.max(4, epaisseur * 1.15);
  g.fillStyle = couleur;
  g.beginPath();
  g.arc(x, y, rr, 0, TAU);
  g.fill();
  g.fillStyle = '#fff8e8';
  g.beginPath();
  g.arc(x, y, rr * 0.45, 0, TAU);
  g.fill();
}

export type Icone = 'souffle' | 'voyage';

/** Libellé d'une jauge : icône (forme propre à chaque jauge) puis texte, recadré dans l'écran. */
export function libelle(g: CanvasRenderingContext2D, texte: string, x: number, y: number, taille: number, couleur: string, icone: Icone, largeur: number): void {
  g.font = `800 ${taille}px "Nunito Sans", sans-serif`;
  const lt = g.measureText(texte).width;
  const li = taille * 1.1;
  const total = li + lt;
  const x0 = recadre(x, total, largeur) - total / 2;
  dessineIcone(g, icone, x0 + taille * 0.45, y - taille * 0.32, taille * 0.5, couleur);
  g.textAlign = 'left';
  outlined(g, texte, x0 + li, y, couleur, taille * 0.2);
  g.textAlign = 'center';
}

function dessineIcone(g: CanvasRenderingContext2D, kind: Icone, x: number, y: number, s: number, couleur: string): void {
  g.save();
  g.strokeStyle = couleur;
  g.lineWidth = Math.max(1.6, s * 0.28);
  g.lineCap = 'round';
  g.beginPath();
  if (kind === 'souffle') {
    // Trois traits de vent.
    for (const [dy, l] of [[-0.55, 1.6], [0, 2], [0.55, 1.3]] as const) {
      g.moveTo(x - s, y + dy * s);
      g.lineTo(x - s + l * s, y + dy * s);
    }
  } else {
    // Double chevron : on avance.
    for (const dx of [-0.5, 0.35]) {
      g.moveTo(x + (dx - 0.4) * s, y - 0.7 * s);
      g.lineTo(x + (dx + 0.25) * s, y);
      g.lineTo(x + (dx - 0.4) * s, y + 0.7 * s);
    }
  }
  g.stroke();
  g.restore();
}
