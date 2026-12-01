/** Écran titre : un seul gros bouton d'action sous le pouce, le reste en boutons discrets. */
import type { App, Screen } from '../game/app';
import { clearedCount, isCleared } from '../meta/progress';
import { SONGS } from '../music/songs';
import { backdrop, button, h } from './dom';

export interface TitleAction {
  label: string;
  sub: string;
  /** Où mène le bouton : première partie (récit d'une page), étape à jouer, ou carte. */
  go: 'premier' | 'etape' | 'carte';
  stage: number;
}

/** Le bouton principal : « Jouer » au premier lancement, puis « Étape N », puis la carte. */
export function titleAction(app: App): TitleAction {
  const save = app.save.data;
  const done = clearedCount(save);
  const next = SONGS.findIndex((s) => !isCleared(save, s.id));
  if (next < 0) return { label: 'Le voyage', sub: `${done}/${SONGS.length} étapes réussies`, go: 'carte', stage: -1 };
  const song = SONGS[next];
  const sub = `Étape ${next + 1} · ${song?.title ?? ''}`;
  if (done === 0) return { label: 'Jouer', sub, go: save.story.seen.includes('intro:puits') ? 'etape' : 'premier', stage: 0 };
  return { label: `Étape ${next + 1}`, sub: song?.title ?? '', go: 'etape', stage: next };
}

export function titleScreen(app: App): Screen {
  const action = titleAction(app);
  const started = app.save.data.story.seen.length > 0 || clearedCount(app.save.data) > 0;
  const play = h(
    'button',
    {
      class: 'btn hero',
      type: 'button',
      'data-test': 'jouer',
      onclick: () => {
        app.click(true);
        if (action.go === 'premier') app.goFirstRun();
        else if (action.go === 'etape') app.goStage(action.stage, app.save.data.lastDifficulty);
        else app.goMap();
      },
    },
    h('span', {}, action.label),
    h('small', {}, action.sub),
  );
  const el = h(
    'section',
    { class: 'screen title', 'aria-label': 'Écran titre' },
    backdrop('titre', '#f2b84b'),
    h('div', { class: 'layer title-head' }, h('div', { class: 'logo' }, 'CADENCE'), h('div', { class: 'tagline' }, 'La caravane des dunes qui chantent')),
    h('div', { class: 'layer hero-slot' }, play),
    h(
      'nav',
      { class: 'layer title-more', 'aria-label': 'Autres choix' },
      started && action.go !== 'carte'
        ? button('Carte', () => {
            app.click();
            app.goMap();
          }, 'btn ghost small', { 'data-test': 'carte' })
        : null,
      button('Étalonner', () => {
        app.click();
        app.goCalibrate();
      }, 'btn ghost small', { 'aria-label': 'Étalonner le son' }),
      button('Réglages', () => {
        app.click();
        app.goSettings();
      }, 'btn ghost small'),
    ),
    h('div', { class: 'version' }, `v${__APP_VERSION__}`),
  );
  return { el };
}
