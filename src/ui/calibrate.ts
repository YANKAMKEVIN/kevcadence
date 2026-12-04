/**
 * Étalonnage : un métronome joue 12 temps ; on tape sur chacun. La médiane des écarts
 * (après les 4 premiers temps d'écoute) devient le décalage audio.
 */
import type { App, Screen } from '../game/app';
import { median } from '../core/math';
import { backdrop, h } from './dom';
import { cordeButton, noteButton } from './sable/corde';

const BPM = 100;
const BEATS = 12;
const LISTEN = 4;

/** Calcule le décalage (ms) à partir des écarts mesurés (s). Ignore les valeurs aberrantes. */
export function offsetFromDeltas(deltas: readonly number[]): number | null {
  const ok = deltas.filter((d) => Math.abs(d) < 0.3);
  if (ok.length < 4) return null;
  return Math.round(median(ok) * 1000);
}

export function calibrateScreen(app: App): Screen {
  const pulse = h('div', { class: 'pulse', 'aria-hidden': 'true' }, '♩');
  const info = h('p', { 'aria-live': 'polite' }, 'Écoute quatre temps, puis touche le cercle (ou Espace) sur chaque temps suivant.');
  const startBtn = cordeButton('Commencer', () => run(), {}, undefined, 'petite');
  const startLabel = startBtn.querySelector('.corde-texte') as HTMLElement;
  const abort = new AbortController();
  let beats: number[] = [];
  let origin = 0;
  const deltas: number[] = [];
  let timers: number[] = [];

  const ctxTime = (): number | null => app.audio()?.ctx.currentTime ?? null;

  function run(): void {
    const engine = app.audio();
    if (!engine) {
      info.textContent = 'Le son est indisponible sur cet appareil.';
      return;
    }
    deltas.length = 0;
    startBtn.disabled = true;
    const spb = 60 / BPM;
    origin = engine.ctx.currentTime + 0.5;
    beats = Array.from({ length: BEATS }, (_, i) => origin + i * spb);
    beats.forEach((t, i) => engine.click(i % 4 === 0, t));
    timers = beats.map((t, i) =>
      window.setTimeout(() => {
        pulse.classList.add('on');
        pulse.textContent = i < LISTEN ? String(i + 1) : '♩';
        window.setTimeout(() => pulse.classList.remove('on'), 90);
      }, (t - engine.ctx.currentTime) * 1000),
    );
    timers.push(window.setTimeout(finish, ((beats.at(-1) ?? 0) - engine.ctx.currentTime + 0.6) * 1000));
  }

  function tap(e: Event): void {
    const now = ctxTime();
    if (now === null || beats.length === 0) return;
    const age = 'timeStamp' in e ? Math.max(0, Math.min(0.1, (performance.now() - e.timeStamp) / 1000)) : 0;
    const t = now - age - (app.audio()?.outputLatency ?? 0);
    const listened = beats.slice(LISTEN);
    const nearest = listened.reduce((b, x) => (Math.abs(x - t) < Math.abs(b - t) ? x : b), listened[0] ?? 0);
    deltas.push(t - nearest);
  }

  function finish(): void {
    beats = [];
    startBtn.disabled = false;
    startLabel.textContent = 'Recommencer';
    const off = offsetFromDeltas(deltas);
    if (off === null) {
      info.textContent = 'Pas assez de frappes. Réessaie en tapant sur chaque temps.';
      return;
    }
    app.save.data.settings.offsetMs = Math.max(-300, Math.min(300, off));
    app.persist();
    info.textContent = `Décalage enregistré : ${off} ms. ${Math.abs(off) < 15 ? 'Ton appareil est bien synchronisé.' : 'Le jeu en tiendra compte.'}`;
  }

  pulse.addEventListener('pointerdown', tap, { signal: abort.signal });
  window.addEventListener('keydown', (e) => e.code === 'Space' && (e.preventDefault(), tap(e)), { signal: abort.signal });

  const el = h(
    'section',
    { class: 'screen calib', 'aria-label': 'Étalonnage' },
    backdrop('titre', '#d99a4e'),
    h(
      'div',
      { class: 'panel cuir layer' },
      h('div', { class: 'cisele', 'aria-hidden': 'true' }),
      h('h2', {}, 'Étalonner le son'),
      pulse,
      info,
      h('div', { class: 'row' }, startBtn, noteButton('Retour', () => app.goTitle())),
    ),
  );
  el.querySelector('.backdrop')?.classList.add('dim');
  return {
    el,
    dispose: () => {
      abort.abort();
      timers.forEach((t) => window.clearTimeout(t));
    },
  };
}
