/** Réglages : volumes, décalage, confort et accessibilité. */
import type { App, Screen } from '../game/app';
import type { Settings } from '../save/schema';
import { h } from './dom';
import { noteButton } from './sable/corde';

export function settingsScreen(app: App): Screen {
  const s = app.save.data.settings;
  const commit = (): void => {
    app.persist();
    app.applyLook();
    app.audio();
  };

  const range = (key: 'music' | 'sfx' | 'approach', label: string, hint: string, min: number, max: number, step: number): HTMLElement => {
    const input = h('input', { type: 'range', min, max, step, value: s[key], id: `r-${key}`, 'aria-label': label });
    input.addEventListener('input', () => {
      s[key] = Number(input.value);
      commit();
    });
    input.addEventListener('change', () => app.click());
    return h('div', { class: 'field' }, h('label', { for: `r-${key}` }, label, h('small', {}, hint)), input);
  };

  const toggle = (key: keyof Pick<Settings, 'assist' | 'haptics' | 'reducedMotion' | 'highContrast'>, label: string, hint: string): HTMLElement => {
    const input = h('input', { type: 'checkbox', id: `t-${key}`, 'data-test': `reglage-${key}` });
    input.checked = s[key];
    input.addEventListener('change', () => {
      s[key] = input.checked;
      app.click();
      commit();
    });
    return h('div', { class: 'field' }, h('label', { for: `t-${key}` }, label, h('small', {}, hint)), input);
  };

  const out = h('output', {}, `${s.offsetMs} ms`);
  const nudge = (d: number): void => {
    s.offsetMs = Math.max(-300, Math.min(300, s.offsetMs + d));
    out.textContent = `${s.offsetMs} ms`;
    app.click();
    commit();
  };
  const offset = h(
    'div',
    { class: 'field' },
    h('label', {}, 'Décalage audio', h('small', {}, 'Positif si tes frappes tombent en retard')),
    h('div', { class: 'stepper' }, noteButton('−', () => nudge(-5), { 'aria-label': 'Diminuer' }, 'nu grande'), out, noteButton('+', () => nudge(5), { 'aria-label': 'Augmenter' }, 'nu grande')),
  );

  let armed = false;
  const reset = noteButton('Effacer la progression', () => {
    if (!armed) {
      armed = true;
      (reset.firstElementChild ?? reset).textContent = 'Toucher encore pour confirmer';
      return;
    }
    app.save.reset();
    app.persist();
    app.applyLook();
    app.goTitle();
  });

  const el = h(
    'section',
    { class: 'screen settings sable', 'aria-label': 'Réglages' },
    h('header', { class: 'sangle cuir layer' }, noteButton('‹', () => app.goTitle(), { 'aria-label': 'Retour' }, 'nu'), h('h2', {}, 'Réglages')),
    h('div', { class: 'cisele sous-sangle', 'aria-hidden': 'true' }),
    h(
      'div',
      { class: 'list' },
      range('music', 'Musique', 'Volume des morceaux', 0, 1, 0.05),
      range('sfx', 'Tambour', 'Volume de tes frappes', 0, 1, 0.05),
      offset,
      noteButton('Étalonner automatiquement', () => app.goCalibrate()),
      range('approach', 'Annonce des signes', 'Plus court = signes visibles plus tard', 0.5, 1, 0.05),
      toggle('assist', 'Mode Aide', 'La caravane ne s’égare jamais (le score reste noté)'),
      toggle('haptics', 'Vibrations', 'Sur les téléphones compatibles'),
      toggle('reducedMotion', 'Animations réduites', 'Moins d’étincelles et de halos'),
      toggle('highContrast', 'Contraste élevé', 'Fonds assombris derrière le cadran'),
      reset,
    ),
  );
  return { el };
}
