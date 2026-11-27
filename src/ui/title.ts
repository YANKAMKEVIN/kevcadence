import type { App, Screen } from '../game/app';
import { clearedCount } from '../meta/progress';
import { backdrop, button, h } from './dom';


export function titleScreen(app: App): Screen {
  const started = app.save.data.story.seen.length > 0;
  const done = clearedCount(app.save.data);
  const el = h(
    'section',
    { class: 'screen title', 'aria-label': 'Écran titre' },
    backdrop('titre', '#f2b84b'),
    h('div', { class: 'layer logo' }, 'CADENCE'),
    h('div', { class: 'layer tagline' }, 'La caravane des dunes qui chantent'),
    h(
      'nav',
      { class: 'layer menu' },
      button(started ? (done > 0 ? `Reprendre le voyage · ${done}/7` : 'Reprendre le voyage') : 'Partir en voyage', () => {
        app.click(true);
        app.goMap();
      }, 'btn', { 'data-test': 'jouer' }),
      button('Étalonner le son', () => {
        app.click();
        app.goCalibrate();
      }, 'btn ghost'),
      button('Réglages', () => {
        app.click();
        app.goSettings();
      }, 'btn ghost'),
    ),
    h('div', { class: 'version' }, `v${__APP_VERSION__}`),
  );
  return { el };
}
