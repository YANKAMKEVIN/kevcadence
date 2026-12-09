/** Écran de jeu : boucle d'affichage, horloge, entrées, pause, fin de partie. */
import { DIFFICULTY_LABEL, type Difficulty } from '../core/types';
import { arrange } from '../music/arrange';
import { SONGS } from '../music/songs';
import { applyResult, clearedCount, isCleared } from '../meta/progress';
import { FAIL_TITLE, failLine } from '../meta/praise';
import { GUIDE_KEY, guideCue, needsGuide, type GuideCue } from '../play/guide';
import { GuideOverlay } from '../ui/guide';
import { Session } from '../play/session';
import { AudioClock, VirtualClock, type Clock } from '../play/clock';
import { botActions, type BotAction } from '../play/bot';
import { Input } from '../input/input';
import { DialRenderer } from '../render/dial';
import { stageFor } from '../story/stages';
import { backdrop, h } from '../ui/dom';
import { accordPalier, aubeEveil, cranEveil, mesure, souffle, voileEveil } from '../render/eveil';
import { palierFranchi } from '../render/pulse';
import { cordeButton, noteButton } from '../ui/sable/corde';
import { pauseButton, scorePlate, songStaff } from '../ui/sable/hud';
import { MOTS } from '../ui/sable/vocabulaire';
import type { App, Screen } from './app';

export class PlayScreen implements Screen {
  readonly el: HTMLElement;
  readonly session: Session;
  private readonly canvas = h('canvas', { 'aria-label': 'Cadran de jeu', 'data-test': 'cadran' });
  private readonly scoreEl = scorePlate();
  private readonly renderer: DialRenderer;
  private clock: Clock | null = null;
  private input: Input | null = null;
  private raf = 0;
  private paused = false;
  private resuming = false;
  private resumeRun = 0;
  private ended = false;
  private bot: BotAction[] = [];
  private botCursor = 0;
  private startedAt = performance.now();
  private overlay: HTMLElement | null = null;
  private readonly abort = new AbortController();
  private readonly observer: ResizeObserver;
  private shownScore = -1;
  /** Décor peint qui s'éveille avec la série. */
  private readonly decor: HTMLElement | null;
  private cran = 0;
  private mesureVue = -1;
  private serieVue = 0;
  /** Main fantôme de la toute première partie (null ensuite). */
  private readonly guide: GuideOverlay | null;
  private readonly cue: GuideCue = { index: -1, phase: 'attente' };

  constructor(
    private readonly app: App,
    readonly index: number,
    readonly difficulty: Difficulty,
  ) {
    const song = SONGS[index];
    if (!song) throw new Error('étape inconnue');
    const stage = stageFor(song.id);
    const settings = app.save.data.settings;
    this.session = new Session(song, difficulty, this.sink(), settings.assist);
    const pause = pauseButton(() => this.pause());
    this.el = h(
      'section',
      { class: 'screen play', 'aria-label': song.title },
      backdrop(stage.art, stage.accent),
      this.canvas,
      h('div', { class: 'hud' }, songStaff(song.title, `Étape ${index + 1} · ${DIFFICULTY_LABEL[difficulty]}`), this.scoreEl, pause),
    );
    this.decor = this.el.querySelector<HTMLElement>('.backdrop');
    this.decor?.classList.add('dim');
    this.decor?.append(h('div', { class: 'etoiles', 'aria-hidden': 'true' }), h('div', { class: 'aube', 'aria-hidden': 'true' }));
    this.decor?.style.setProperty('--voile', String(voileEveil(0)));
    this.guide = index === 0 && needsGuide(app.save.data.story.seen, clearedCount(app.save.data)) ? new GuideOverlay() : null;
    if (this.guide) this.el.append(this.guide.el);
    this.renderer = new DialRenderer(this.canvas);
    this.renderer.setStyle({ accent: stage.accent, glow: stage.glow, approach: settings.approach, highContrast: settings.highContrast, reducedMotion: settings.reducedMotion });
    this.observer = new ResizeObserver(() => {
      this.renderer.resize();
      this.guide?.relayout();
    });
  }

  private sink() {
    const app = this.app;
    return {
      hit: (kind: 'tap' | 'swipe' | 'hold', perfect: boolean) => {
        app.audio()?.hit(kind, perfect);
        this.firstGesture();
        if (app.save.data.settings.haptics) navigator.vibrate?.(perfect ? 12 : 6);
      },
      miss: () => app.audio()?.miss(),
    };
  }

  /** Première frappe réussie : la main s'efface et ne reviendra plus. */
  private firstGesture(): void {
    if (!this.guide?.active) return;
    this.guide.finish();
    const seen = this.app.save.data.story.seen;
    if (!seen.includes(GUIDE_KEY)) seen.push(GUIDE_KEY);
    this.app.persist();
  }

  private isDone = (i: number): boolean => this.session.judge.isDone(i);
  private point = (i: number): { x: number; y: number; r: number } => this.renderer.pointOf(this.session, this.session.notes[i]?.time ?? 0);

  start(): void {
    this.observer.observe(this.canvas);
    this.renderer.resize();
    const { params } = this.app;
    const engine = params.rate > 0 ? null : this.app.audio();
    if (engine) {
      const origin = engine.play(arrange(this.session.timeline), 1.2);
      const offset = this.app.save.data.settings.offsetMs / 1000;
      this.clock = new AudioClock(engine.ctx, origin, engine.outputLatency + offset);
    } else {
      this.clock = new VirtualClock(params.rate || 1, -1.2);
    }
    if (params.bot) this.bot = botActions(this.session.notes);
    this.input = new Input(this.canvas, {
      press: (ts, g) => this.session.press(this.time(ts), g),
      swipe: (ts) => this.session.swipe(this.time(ts)),
      release: (ts) => this.session.release(this.time(ts)),
      pause: () => (this.paused ? this.resume() : this.pause()),
    });
    document.addEventListener('visibilitychange', () => document.hidden && this.pause(), { signal: this.abort.signal });
    this.startedAt = performance.now();
    this.loop();
  }

  private time(ts: number): number {
    return this.clock ? this.clock.fromEvent(ts) : 0;
  }

  private loop = (): void => {
    this.raf = requestAnimationFrame(this.loop);
    if (!this.clock || this.paused) return;
    const t = this.clock.now();
    while (this.botCursor < this.bot.length && (this.bot[this.botCursor] as BotAction).t <= t) {
      const a = this.bot[this.botCursor++] as BotAction;
      if (a.type === 'press') this.session.press(a.t, a.gesture);
      else this.session.release(a.t);
    }
    this.session.update(t);
    const score = this.session.scorer.score;
    if (score !== this.shownScore) {
      this.shownScore = score;
      this.scoreEl.textContent = score.toLocaleString('fr-FR');
    }
    this.renderer.draw(this.session, t);
    this.eveiller(t);
    if (this.guide?.active) this.guide.update(guideCue(this.session.notes, this.isDone, t, this.session.timeline.barDur, this.cue), this.point);
    if (this.session.state !== 'jeu' && !this.ended) this.end();
  };

  /** Le décor s'éclaire avec la série, souffle sur chaque mesure, se rendort sur un raté. */
  private eveiller(t: number): void {
    const serie = this.session.scorer.combo;
    const palier = palierFranchi(this.serieVue, serie);
    if (palier) this.app.audio()?.palier(accordPalier(palier));
    this.serieVue = serie;
    const cran = cranEveil(serie);
    const d = this.decor;
    if (d && cran !== this.cran) {
      d.classList.toggle('chute', cran < this.cran);
      this.cran = cran;
      d.dataset.eveil = String(cran);
      d.style.setProperty('--voile', String(voileEveil(cran)));
      d.style.setProperty('--aube', String(aubeEveil(cran)));
      d.style.setProperty('--etoiles', cran >= 1 ? '1' : '0');
    }
    const m = mesure(t, this.session.timeline.barDur);
    if (souffle(this.mesureVue, m, this.cran) && !this.app.save.data.settings.reducedMotion) {
      d?.querySelector('img')?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.022)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
    }
    this.mesureVue = m;
  }

  /** État lu par le bouton retour de l'appli Android. */
  status(): { paused: boolean; ended: boolean } {
    return { paused: this.paused && !this.resuming, ended: this.ended };
  }

  /** Met en pause ; pendant le compte à rebours de reprise, l'annule et rouvre le menu. */
  pause(): void {
    if (this.ended || (this.paused && !this.resuming)) return;
    if (this.resuming) {
      this.resuming = false;
      this.resumeRun++;
    } else {
      this.paused = true;
      this.clock?.pause();
      this.input?.clear(performance.now());
      if (this.clock) this.session.releaseAll(this.clock.now());
      void this.app.audio()?.pause();
      if (this.input) this.input.enabled = false;
    }
    this.showOverlay(
      h(
        'div',
        { class: 'panel cuir', role: 'dialog', 'aria-label': 'Pause' },
        h('div', { class: 'cisele', 'aria-hidden': 'true' }),
        h('h2', {}, 'Pause'),
        cordeButton(MOTS.reprendre, () => this.resume(), { 'data-test': 'reprendre' }),
        noteButton(MOTS.recommencer, () => this.app.goPlay(this.index, this.difficulty)),
        noteButton(MOTS.quitter, () => this.app.goMap()),
      ),
    );
  }

  /** Reprise après un compte à rebours de trois temps. */
  resume(): void {
    if (!this.paused || this.resuming) return;
    this.resuming = true;
    const run = ++this.resumeRun;
    let n = 3;
    const count = h('div', { class: 'count', 'aria-live': 'assertive' }, String(n));
    this.showOverlay(count);
    const tick = (): void => {
      n--;
      if (run !== this.resumeRun) return;
      if (this.ended || !this.paused) {
        this.resuming = false;
        return;
      }
      if (n > 0) {
        count.textContent = String(n);
        this.app.click();
        window.setTimeout(tick, 450);
        return;
      }
      this.hideOverlay();
      this.resuming = false;
      this.paused = false;
      if (this.input) this.input.enabled = true;
      this.clock?.resume();
      void this.app.audio()?.resume();
    };
    this.app.click();
    window.setTimeout(tick, 450);
  }

  private showOverlay(content: HTMLElement): void {
    this.hideOverlay();
    this.overlay = h('div', { class: 'overlay' }, content);
    this.el.append(this.overlay);
  }

  private hideOverlay(): void {
    this.overlay?.remove();
    this.overlay = null;
  }

  private end(): void {
    this.ended = true;
    if (this.input) this.input.enabled = false;
    const save = this.app.save.data;
    const song = this.session.song;
    const wasCleared = isCleared(save, song.id);
    const seconds = (performance.now() - this.startedAt) / 1000;
    const result = this.session.result(seconds);
    const isRecord = applyResult(save, result);
    this.app.persist();
    if (this.session.state === 'echoue') {
      this.app.audio()?.stop();
      this.showOverlay(
        h(
          'div',
          { class: 'panel cuir', role: 'dialog', 'aria-label': 'Échec', 'data-test': 'echec' },
          h('div', { class: 'cisele', 'aria-hidden': 'true' }),
          h('h2', {}, FAIL_TITLE),
          h('p', { class: 'why', 'data-test': 'pourquoi' }, failLine(result, this.session.progress())),
          cordeButton(MOTS.reessayer, () => this.app.goPlay(this.index, this.difficulty), { 'data-test': 'reessayer' }),
          noteButton('Activer le mode Aide', () => {
            save.settings.assist = true;
            this.app.persist();
            this.app.goPlay(this.index, this.difficulty);
          }),
          noteButton('Retour au voyage', () => this.app.goMap()),
        ),
      );
      return;
    }
    const firstClear = !wasCleared && result.cleared;
    window.setTimeout(() => this.app.goResults(this.index, result, isRecord, firstClear), this.app.params.rate > 0 ? 200 : 900);
  }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.abort.abort();
    this.observer.disconnect();
    this.input?.dispose();
    this.app.audio()?.stop();
    void this.app.audio()?.resume();
  }
}
