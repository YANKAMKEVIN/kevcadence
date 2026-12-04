/** Chef d'orchestre : écrans, sauvegarde, audio. */
import { AudioEngine } from '../audio/engine';
import type { Difficulty } from '../core/types';
import type { RunResult } from '../meta/progress';
import { SaveStore, type KV } from '../save/save';
import type { Params } from './params';
import { titleScreen } from '../ui/title';
import { mapScreen } from '../ui/map';
import { storyScreen } from '../ui/story';
import { resultsScreen } from '../ui/results';
import { settingsScreen } from '../ui/settings';
import { calibrateScreen } from '../ui/calibrate';
import { PlayScreen } from './play';
import { MOTS } from '../ui/sable/vocabulaire';
import { SONGS } from '../music/songs';
import { EPILOGUE, PROLOGUE, stageFor } from '../story/stages';

export type Screen = { el: HTMLElement; dispose?: () => void };

function storage(): KV | null {
  try {
    const k = '__cadence_test__';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    return localStorage;
  } catch {
    return null;
  }
}

export class App {
  readonly save = new SaveStore(storage());
  private engine: AudioEngine | null = null;
  private current: Screen | null = null;
  screenName = '';

  constructor(
    readonly root: HTMLElement,
    readonly params: Params,
  ) {
    this.applyLook();
  }

  /** Crée (au premier geste) et renvoie le moteur audio. */
  audio(): AudioEngine | null {
    if (this.params.mute) return null;
    if (!this.engine) {
      try {
        this.engine = new AudioEngine();
      } catch {
        return null;
      }
    }
    const s = this.save.data.settings;
    this.engine.setVolumes(s.music, s.sfx);
    void this.engine.unlock();
    return this.engine;
  }

  click(high = false): void {
    this.audio()?.click(high);
  }

  persist(): void {
    this.save.save();
  }

  applyLook(): void {
    document.documentElement.classList.toggle('high-contrast', this.save.data.settings.highContrast);
    document.documentElement.classList.toggle('reduced-motion', this.save.data.settings.reducedMotion);
  }

  /** Écran de jeu en cours, s'il y en a un. */
  get play(): PlayScreen | null {
    return this.current instanceof PlayScreen ? this.current : null;
  }

  show(name: string, screen: Screen): void {
    this.current?.dispose?.();
    this.root.replaceChildren(screen.el);
    this.current = screen;
    this.screenName = name;
    this.root.dataset.screen = name;
  }

  goTitle(): void {
    this.show('titre', titleScreen(this));
  }

  goMap(): void {
    if (!this.save.data.story.seen.includes('prologue')) {
      this.show(
        'recit',
        storyScreen(this, { art: 'titre', accent: '#f2b84b', heading: 'Prologue', sub: 'La caravane' }, PROLOGUE, null, () => {
          this.save.data.story.seen.push('prologue');
          this.persist();
          this.goMap();
        }),
      );
      return;
    }
    this.show('carte', mapScreen(this));
  }

  /**
   * Tout premier voyage : prologue et arrivée au puits sur un seul écran de récit, dont le bouton
   * « Pincer la corde » lance aussitôt la première étape. La frappe s'apprend ensuite en jouant (main fantôme).
   */
  goFirstRun(): void {
    const song = SONGS[0];
    if (!song) return;
    const stage = stageFor(song.id);
    const lines = [...PROLOGUE, ...stage.intro];
    this.show(
      'recit',
      storyScreen(this, { art: 'titre', accent: '#f2b84b', heading: 'Prologue', sub: 'La caravane' }, lines, null, () => {
        const seen = this.save.data.story.seen;
        for (const key of ['prologue', `intro:${song.id}`]) if (!seen.includes(key)) seen.push(key);
        this.persist();
        this.goPlay(0, this.save.data.lastDifficulty);
      }, MOTS.pincer),
    );
  }

  /** Ouvre une étape : récit (première fois), leçon, puis la partie. */
  goStage(index: number, difficulty: Difficulty): void {
    const song = SONGS[index];
    if (!song) return;
    const stage = stageFor(song.id);
    const key = `intro:${song.id}`;
    if (this.save.data.story.seen.includes(key)) {
      this.goPlay(index, difficulty);
      return;
    }
    this.show(
      'recit',
      storyScreen(this, { art: stage.art, accent: stage.accent, heading: song.title, sub: `Étape ${index + 1} · ${song.place}` }, stage.intro, stage.lesson ?? null, () => {
        this.save.data.story.seen.push(key);
        this.persist();
        this.goPlay(index, difficulty);
      }),
    );
  }

  goPlay(index: number, difficulty: Difficulty): void {
    const song = SONGS[index];
    if (!song) return;
    const play = new PlayScreen(this, index, difficulty);
    this.show('jeu', play);
    play.start();
  }

  goResults(index: number, result: RunResult, isRecord: boolean, firstClear: boolean): void {
    this.show('resultats', resultsScreen(this, index, result, isRecord, firstClear));
  }

  goEnding(): void {
    this.show(
      'recit',
      storyScreen(this, { art: 'fin', accent: '#f5c86b', heading: 'Épilogue', sub: 'La cadence retrouvée' }, EPILOGUE, null, () => {
        this.save.data.story.endingSeen = true;
        this.persist();
        this.goMap();
      }),
    );
  }

  goSettings(): void {
    this.show('reglages', settingsScreen(this));
  }

  goCalibrate(): void {
    this.show('etalonnage', calibrateScreen(this));
  }
}
