/**
 * Écran titre : la partition de sable. La peinture en haut, la feuille de sable dessous, le titre posé
 * sur une portée de dunes où glissent des grains, une seule corde à pincer sous le pouce, et des notes
 * discrètes pour le reste.
 */
import type { App, Screen } from '../game/app';
import { clearedCount, isCleared } from '../meta/progress';
import type { SaveData } from '../save/schema';
import { SONGS } from '../music/songs';
import { backdrop, h } from './dom';
import { cordeButton, noteButton } from './sable/corde';
import { feuille } from './sable/feuille';
import { portee } from './sable/portee';
import { MOTS, titleMenu } from './sable/vocabulaire';

export interface TitleAction {
  label: string;
  sub: string;
  /** Où mène le bouton : première partie (récit d'une page), étape à jouer, ou carte. */
  go: 'premier' | 'etape' | 'carte';
  stage: number;
}

/** Le bouton principal : « Pincer la corde » tant qu'une étape attend, puis « Relire la partition » (la carte). */
export function titleAction(save: SaveData): TitleAction {
  const done = clearedCount(save);
  const next = SONGS.findIndex((s) => !isCleared(save, s.id));
  if (next < 0) return { label: MOTS.relire, sub: `${done}/${SONGS.length} étapes réussies`, go: 'carte', stage: -1 };
  const sub = `Étape ${next + 1} · ${SONGS[next]?.title ?? ''}`;
  if (done === 0) return { label: MOTS.pincer, sub, go: save.story.seen.includes('intro:puits') ? 'etape' : 'premier', stage: 0 };
  return { label: MOTS.pincer, sub, go: 'etape', stage: next };
}

export function titleScreen(app: App): Screen {
  const action = titleAction(app.save.data);
  const started = app.save.data.story.seen.length > 0 || clearedCount(app.save.data) > 0;
  const play = cordeButton(
    action.label,
    () => {
      app.click(true);
      if (action.go === 'premier') app.goFirstRun();
      else if (action.go === 'etape') app.goStage(action.stage, app.save.data.lastDifficulty);
      else app.goMap();
    },
    { 'data-test': 'jouer' },
    action.sub,
    'hero',
  );
  const go: Record<string, () => void> = { carte: () => app.goMap(), etalonner: () => app.goCalibrate(), reglages: () => app.goSettings() };
  const notes = titleMenu(started, action.go === 'carte').map((m) =>
    noteButton(m.label, () => {
      app.click();
      go[m.id]?.();
    }, { 'data-test': m.id, 'aria-label': m.aria }),
  );
  const el = h(
    'section',
    { class: 'screen title', 'aria-label': 'Écran titre' },
    backdrop('titre', '#d99a4e'),
    feuille(),
    h('div', { class: 'layer title-head' }, portee({ grains: 3, ecart: 15, classe: 'titre-portee' }), h('h1', { class: 'logo' }, 'CADENCE'), h('div', { class: 'tagline' }, 'La caravane des dunes qui chantent')),
    h('div', { class: 'layer hero-slot' }, play),
    h('nav', { class: 'layer title-more', 'aria-label': 'Autres choix' }, ...notes),
    h('div', { class: 'version' }, `v${__APP_VERSION__}`),
  );
  return { el };
}
