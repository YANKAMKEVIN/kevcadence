/**
 * Moteur audio : contexte, bus (musique / effets / réverbération) et séquenceur à anticipation.
 * Le séquenceur programme les événements ~150 ms à l'avance sur l'horloge du contexte audio,
 * qui est la seule référence de temps du jeu.
 */
import type { MusicEvent } from '../music/arrange';
import * as S from './synth';

const LOOKAHEAD = 0.15;

export class AudioEngine {
  readonly ctx: AudioContext;
  private readonly music: GainNode;
  private readonly sfx: GainNode;
  private readonly musicVoice: S.Voice;
  private readonly sfxVoice: S.Voice;
  private events: readonly MusicEvent[] = [];
  private cursor = 0;
  /** Temps contexte correspondant au temps 0 du morceau. */
  private origin = 0;
  private timer: number | null = null;

  constructor() {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new Ctor({ latencyHint: 'interactive' });
    const ctx = this.ctx;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    comp.connect(ctx.destination);
    const verb = ctx.createConvolver();
    verb.buffer = S.makeImpulse(ctx);
    const verbGain = ctx.createGain();
    verbGain.gain.value = 0.22;
    verb.connect(verbGain).connect(comp);
    this.music = ctx.createGain();
    this.sfx = ctx.createGain();
    for (const bus of [this.music, this.sfx]) {
      bus.connect(comp);
      bus.connect(verb);
    }
    const noise = S.makeNoise(ctx);
    this.musicVoice = { ctx, out: this.music, noise };
    this.sfxVoice = { ctx, out: this.sfx, noise };
  }

  setVolumes(music: number, sfx: number): void {
    this.music.gain.value = music * 0.9;
    this.sfx.gain.value = sfx;
  }

  async unlock(): Promise<void> {
    if (this.ctx.state !== 'running') await this.ctx.resume().catch(() => undefined);
  }

  /** Latence de sortie estimée par le navigateur (s). */
  get outputLatency(): number {
    const c = this.ctx as AudioContext & { outputLatency?: number };
    return (c.outputLatency ?? 0) + (c.baseLatency ?? 0);
  }

  /** Lance la lecture d'un arrangement ; le temps 0 tombe `delay` secondes plus tard. Renvoie l'origine. */
  play(events: readonly MusicEvent[], delay = 0.6): number {
    this.stop();
    this.events = events;
    this.cursor = 0;
    this.origin = this.ctx.currentTime + delay;
    this.pump();
    this.timer = window.setInterval(() => this.pump(), 25);
    return this.origin;
  }

  stop(): void {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
    this.events = [];
  }

  pause(): Promise<void> {
    return this.ctx.suspend().catch(() => undefined);
  }

  resume(): Promise<void> {
    return this.ctx.resume().catch(() => undefined);
  }

  private pump(): void {
    const horizon = this.ctx.currentTime + LOOKAHEAD - this.origin;
    while (this.cursor < this.events.length) {
      const e = this.events[this.cursor] as MusicEvent;
      if (e.time > horizon) break;
      this.cursor++;
      const t = this.origin + e.time;
      if (t < this.ctx.currentTime - 0.05) continue;
      const v = this.musicVoice;
      switch (e.type) {
        case 'drum':
          S.drum(v, e.inst, t, e.vel);
          break;
        case 'bass':
          S.bass(v, t, e.midi, e.dur, e.vel);
          break;
        case 'pad':
          S.pad(v, t, e.midis, e.dur, e.timbre);
          break;
        case 'lead':
          S.lead(v, t, e.midi, e.dur, e.vel, e.timbre);
          break;
      }
    }
  }

  hit(kind: 'tap' | 'swipe' | 'hold', perfect: boolean): void {
    S.bendir(this.sfxVoice, this.ctx.currentTime, perfect, kind);
  }

  /** Palier de série : l'accord monte, égrené au kanun, avec une cloche au sommet. */
  palier(notes: readonly number[]): void {
    const t = this.ctx.currentTime;
    notes.forEach((m, i) => S.lead(this.sfxVoice, t + i * 0.055, m, 0.5, 0.55, 'kanun'));
    const top = notes[notes.length - 1];
    if (top !== undefined) S.lead(this.sfxVoice, t + notes.length * 0.055, top + 12, 0.7, 0.35, 'cloche');
  }

  miss(): void {
    S.missSound(this.sfxVoice, this.ctx.currentTime);
  }

  click(high = false, at?: number): void {
    S.uiClick(this.sfxVoice, at ?? this.ctx.currentTime, high);
  }
}
