/** Étincelles à mémoire fixe (aucune allocation pendant le jeu). */

export class Particles {
  private readonly x: Float32Array;
  private readonly y: Float32Array;
  private readonly vx: Float32Array;
  private readonly vy: Float32Array;
  private readonly life: Float32Array;
  private readonly size: Float32Array;
  private readonly color: string[];
  private next = 0;

  constructor(readonly capacity: number) {
    this.x = new Float32Array(capacity);
    this.y = new Float32Array(capacity);
    this.vx = new Float32Array(capacity);
    this.vy = new Float32Array(capacity);
    this.life = new Float32Array(capacity);
    this.size = new Float32Array(capacity);
    this.color = new Array<string>(capacity).fill('#fff');
  }

  burst(x: number, y: number, n: number, color: string, size: number, power = 1): void {
    for (let k = 0; k < n; k++) {
      const i = this.next;
      this.next = (this.next + 1) % this.capacity;
      const a = Math.random() * Math.PI * 2;
      const v = (60 + Math.random() * 160) * power;
      this.x[i] = x;
      this.y[i] = y;
      this.vx[i] = Math.cos(a) * v;
      this.vy[i] = Math.sin(a) * v;
      this.life[i] = 0.35 + Math.random() * 0.35;
      this.size[i] = size * (0.8 + Math.random() * 1.6);
      this.color[i] = color;
    }
  }

  step(dt: number): void {
    for (let i = 0; i < this.capacity; i++) {
      if (this.life[i]! <= 0) continue;
      this.life[i]! -= dt;
      this.x[i]! += this.vx[i]! * dt;
      this.y[i]! += this.vy[i]! * dt;
      this.vx[i]! *= 0.92;
      this.vy[i]! = this.vy[i]! * 0.92 + 40 * dt;
    }
  }

  draw(g: CanvasRenderingContext2D): void {
    for (let i = 0; i < this.capacity; i++) {
      const l = this.life[i]!;
      if (l <= 0) continue;
      g.globalAlpha = Math.min(1, l * 2.5);
      g.fillStyle = this.color[i]!;
      g.beginPath();
      g.arc(this.x[i]!, this.y[i]!, this.size[i]! * (0.5 + l), 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  get alive(): number {
    let n = 0;
    for (let i = 0; i < this.capacity; i++) if (this.life[i]! > 0) n++;
    return n;
  }
}
