/** Décor fixe du cadran (disque, anneau de laiton, graduations, rosace), pré-rendu une fois par taille. */

const TAU = Math.PI * 2;

export function drawDialBase(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, highContrast: boolean): void {
  const at = (angle: number, radius: number): [number, number] => [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
  // Disque intérieur : nuit profonde, légèrement translucide.
  const disc = g.createRadialGradient(cx, cy, r * 0.1, cx, cy, r * 1.08);
  disc.addColorStop(0, highContrast ? 'rgba(6,8,22,0.92)' : 'rgba(18,20,52,0.62)');
  disc.addColorStop(1, highContrast ? 'rgba(4,5,15,0.95)' : 'rgba(8,9,28,0.82)');
  g.fillStyle = disc;
  g.beginPath();
  g.arc(cx, cy, r * 1.12, 0, TAU);
  g.fill();
  // Anneau de laiton gravé.
  const brass = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  brass.addColorStop(0, '#f7d488');
  brass.addColorStop(0.45, '#a8742c');
  brass.addColorStop(0.7, '#f1c56a');
  brass.addColorStop(1, '#7a4f1d');
  g.strokeStyle = brass;
  g.lineWidth = Math.max(3, r * 0.035);
  g.beginPath();
  g.arc(cx, cy, r * 1.14, 0, TAU);
  g.stroke();
  g.lineWidth = 1.5;
  g.globalAlpha = 0.6;
  g.beginPath();
  g.arc(cx, cy, r * 0.86, 0, TAU);
  g.stroke();
  g.globalAlpha = 0.35;
  g.beginPath();
  g.arc(cx, cy, r * 0.62, 0, TAU);
  g.stroke();
  g.globalAlpha = 1;
  // Graduations : 16 doubles-croches, 4 temps marqués.
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU - Math.PI / 2;
    const major = i % 4 === 0;
    const [x1, y1] = at(a, r * (major ? 1.03 : 1.07));
    const [x2, y2] = at(a, r * 1.12);
    g.strokeStyle = major ? '#f7d488' : 'rgba(247,212,136,0.55)';
    g.lineWidth = major ? 3 : 1.5;
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
    if (major) {
      const [sx, sy] = at(a, r * 1.24);
      g.fillStyle = '#f7d488';
      g.beginPath();
      // Petite étoile à quatre branches.
      const s = r * 0.035;
      g.moveTo(sx, sy - s * 1.6);
      g.lineTo(sx + s * 0.4, sy - s * 0.4);
      g.lineTo(sx + s * 1.6, sy);
      g.lineTo(sx + s * 0.4, sy + s * 0.4);
      g.lineTo(sx, sy + s * 1.6);
      g.lineTo(sx - s * 0.4, sy + s * 0.4);
      g.lineTo(sx - s * 1.6, sy);
      g.lineTo(sx - s * 0.4, sy - s * 0.4);
      g.closePath();
      g.fill();
    }
  }
  // Rosace centrale.
  g.strokeStyle = 'rgba(247,212,136,0.25)';
  g.lineWidth = 1;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    g.beginPath();
    g.ellipse(cx, cy, r * 0.5, r * 0.16, a, 0, TAU);
    g.stroke();
  }
}
