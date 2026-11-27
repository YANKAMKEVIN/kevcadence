/** Horloges du morceau : l'audio fait foi ; une horloge virtuelle sert aux tests et au mode muet. */

export interface Clock {
  /** Temps du morceau (s). */
  now(): number;
  /** Convertit l'horodatage d'un événement DOM (ms, base performance.now) en temps du morceau. */
  fromEvent(timeStamp: number): number;
  pause(): void;
  resume(): void;
}

export class AudioClock implements Clock {
  constructor(
    private readonly ctx: AudioContext,
    private readonly origin: number,
    /** Latence de sortie + décalage d'étalonnage (s). */
    private readonly latency: number,
  ) {}

  private ctxNow(): number {
    const ts = this.ctx.getOutputTimestamp?.();
    if (ts && ts.contextTime !== undefined && ts.performanceTime !== undefined && ts.performanceTime > 0) {
      // Interpolation : l'horloge audio avance par blocs, performance.now() est continue.
      return ts.contextTime + (performance.now() - ts.performanceTime) / 1000;
    }
    return this.ctx.currentTime;
  }

  now(): number {
    return this.ctxNow() - this.origin - this.latency;
  }

  fromEvent(timeStamp: number): number {
    const age = Math.max(0, Math.min(0.1, (performance.now() - timeStamp) / 1000));
    return this.now() - age;
  }

  // La pause est portée par le contexte audio (suspendu) : rien à faire ici.
  pause(): void {}
  resume(): void {}
}

export class VirtualClock implements Clock {
  private base = performance.now();
  private paused: number | null = null;

  constructor(
    private readonly rate = 1,
    private readonly start = -0.6,
  ) {}

  now(): number {
    const at = this.paused ?? performance.now();
    return this.start + ((at - this.base) / 1000) * this.rate;
  }

  fromEvent(timeStamp: number): number {
    return this.start + ((Math.min(timeStamp, performance.now()) - this.base) / 1000) * this.rate;
  }

  pause(): void {
    this.paused ??= performance.now();
  }

  resume(): void {
    if (this.paused === null) return;
    this.base += performance.now() - this.paused;
    this.paused = null;
  }
}
