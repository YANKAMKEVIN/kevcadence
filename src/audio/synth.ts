/** Instruments synthétisés (Web Audio). Chaque fonction programme un son au temps `t` du contexte. */
import { midiToHz } from '../core/math';
import type { DrumInst, LeadTimbre, PadTimbre } from '../music/song';

export interface Voice {
  ctx: BaseAudioContext;
  out: AudioNode;
  noise: AudioBuffer;
}

export function makeNoise(ctx: BaseAudioContext): AudioBuffer {
  const len = ctx.sampleRate;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let s = 12345;
  for (let i = 0; i < len; i++) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    d[i] = (s / 0x7fffffff) * 2 - 1;
  }
  return buf;
}

/** Réverbération synthétique : bruit à décroissance exponentielle, stéréo. */
export function makeImpulse(ctx: BaseAudioContext, seconds = 2.2, decay = 3): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    let s = 777 + c * 31;
    for (let i = 0; i < len; i++) {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      d[i] = ((s / 0x7fffffff) * 2 - 1) * Math.pow(1 - i / len, decay);
    }
  }
  return buf;
}

function env(v: Voice, t: number, peak: number, attack: number, decay: number): GainNode {
  const g = v.ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  return g;
}

function noiseHit(v: Voice, t: number, type: BiquadFilterType, freq: number, q: number, peak: number, decay: number): void {
  const src = v.ctx.createBufferSource();
  src.buffer = v.noise;
  const f = v.ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = env(v, t, peak, 0.002, decay);
  src.connect(f).connect(g).connect(v.out);
  src.start(t, Math.random() * 0.5);
  src.stop(t + decay + 0.05);
}

function tone(v: Voice, t: number, type: OscillatorType, f0: number, f1: number, peak: number, decay: number, sweep = decay * 0.6): void {
  const o = v.ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + sweep);
  const g = env(v, t, peak, 0.003, decay);
  o.connect(g).connect(v.out);
  o.start(t);
  o.stop(t + decay + 0.05);
}

export function drum(v: Voice, inst: DrumInst, t: number, vel: number): void {
  switch (inst) {
    case 'doum':
      tone(v, t, 'sine', 110, 52, 0.9 * vel, 0.42, 0.18);
      noiseHit(v, t, 'lowpass', 600, 0.7, 0.18 * vel, 0.05);
      break;
    case 'tek':
      noiseHit(v, t, 'bandpass', 3200, 1.6, 0.5 * vel, 0.06);
      tone(v, t, 'triangle', 820, 700, 0.18 * vel, 0.05);
      break;
    case 'ka':
      noiseHit(v, t, 'bandpass', 1900, 1.4, 0.3 * vel, 0.045);
      break;
    case 'kick':
      tone(v, t, 'sine', 150, 42, 1.0 * vel, 0.38, 0.12);
      break;
    case 'snare':
      noiseHit(v, t, 'bandpass', 1800, 0.8, 0.45 * vel, 0.16);
      tone(v, t, 'triangle', 210, 160, 0.25 * vel, 0.1);
      break;
    case 'hat':
      noiseHit(v, t, 'highpass', 7500, 0.7, 0.16 * vel, 0.035);
      break;
    case 'shaker':
      noiseHit(v, t, 'highpass', 5200, 0.6, 0.12 * vel, 0.07);
      break;
    case 'clap':
      for (let i = 0; i < 3; i++) noiseHit(v, t + i * 0.011, 'bandpass', 1400, 1.1, 0.32 * vel, 0.07);
      break;
  }
}

export function bass(v: Voice, t: number, midi: number, dur: number, vel: number): void {
  const o = v.ctx.createOscillator();
  o.type = 'sawtooth';
  o.frequency.value = midiToHz(midi);
  const f = v.ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(900, t);
  f.frequency.exponentialRampToValueAtTime(220, t + Math.min(0.3, dur));
  const g = v.ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.32 * vel, t + 0.01);
  g.gain.setValueAtTime(0.32 * vel, t + Math.max(0.02, dur - 0.04));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.02);
  o.connect(f).connect(g).connect(v.out);
  o.start(t);
  o.stop(t + dur + 0.05);
}

const PAD_CUTOFF: Record<PadTimbre, number> = { chaud: 900, verre: 2600, choeur: 1400 };

export function pad(v: Voice, t: number, midis: readonly number[], dur: number, timbre: PadTimbre): void {
  const f = v.ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = PAD_CUTOFF[timbre];
  const g = v.ctx.createGain();
  const peak = 0.05;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + Math.min(0.6, dur * 0.3));
  g.gain.setValueAtTime(peak, t + dur * 0.75);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.25);
  f.connect(g).connect(v.out);
  for (const m of midis) {
    for (const det of timbre === 'verre' ? [0] : [-7, 7]) {
      const o = v.ctx.createOscillator();
      o.type = timbre === 'verre' ? 'triangle' : timbre === 'choeur' ? 'sine' : 'sawtooth';
      o.frequency.value = midiToHz(m);
      o.detune.value = det;
      o.connect(f);
      o.start(t);
      o.stop(t + dur + 0.3);
    }
  }
}

export function lead(v: Voice, t: number, midi: number, dur: number, vel: number, timbre: LeadTimbre): void {
  const hz = midiToHz(midi);
  const ctx = v.ctx;
  const g = ctx.createGain();
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.connect(g).connect(v.out);
  const osc = (type: OscillatorType, mul = 1, detune = 0): OscillatorNode => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = hz * mul;
    o.detune.value = detune;
    o.connect(f);
    o.start(t);
    o.stop(t + dur + 0.6);
    return o;
  };
  const sustained = dur > 0.3;
  const tail = sustained ? dur : 0.45;
  switch (timbre) {
    case 'oud':
      osc('sawtooth');
      osc('triangle', 2, 4);
      f.frequency.setValueAtTime(3200, t);
      f.frequency.exponentialRampToValueAtTime(700, t + 0.25);
      break;
    case 'kanun':
      osc('square');
      f.frequency.setValueAtTime(4200, t);
      f.frequency.exponentialRampToValueAtTime(1200, t + 0.12);
      break;
    case 'ney': {
      const o = osc('sine');
      osc('triangle', 2);
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = 5.2;
      depth.gain.value = hz * 0.012;
      lfo.connect(depth).connect(o.frequency);
      lfo.start(t);
      lfo.stop(t + dur + 0.6);
      f.frequency.value = 2400;
      break;
    }
    case 'cloche':
      osc('sine');
      osc('sine', 3.01);
      osc('sine', 5.4);
      f.frequency.value = 6000;
      break;
    case 'lame':
      osc('sawtooth', 1, -9);
      osc('sawtooth', 1, 9);
      f.frequency.setValueAtTime(2600, t);
      f.frequency.exponentialRampToValueAtTime(1100, t + 0.3);
      break;
  }
  const peak = 0.13 * vel;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + (timbre === 'ney' ? 0.04 : 0.006));
  if (sustained) g.gain.setValueAtTime(peak * 0.7, t + Math.max(0.05, dur - 0.05));
  g.gain.exponentialRampToValueAtTime(0.0001, t + tail + 0.15);
}

/** Tambour sur cadre de Nour : le son de chaque geste réussi. */
export function bendir(v: Voice, t: number, bright: boolean, kind: 'tap' | 'swipe' | 'hold'): void {
  tone(v, t, 'sine', kind === 'swipe' ? 260 : 190, 120, 0.55, 0.22, 0.08);
  noiseHit(v, t, 'bandpass', kind === 'swipe' ? 4200 : 2400, 1.2, bright ? 0.35 : 0.22, kind === 'swipe' ? 0.12 : 0.07);
  if (bright) tone(v, t, 'sine', 1760, 1760, 0.05, 0.25);
}

export function missSound(v: Voice, t: number): void {
  tone(v, t, 'triangle', 140, 90, 0.18, 0.18);
}

export function uiClick(v: Voice, t: number, high = false): void {
  tone(v, t, 'triangle', high ? 1320 : 880, high ? 1320 : 880, 0.12, 0.08);
}
