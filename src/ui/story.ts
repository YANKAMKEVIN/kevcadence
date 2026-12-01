/** Scènes de récit : dialogues sur fond peint, puis éventuelle leçon de mécanique. */
import type { App, Screen } from '../game/app';
import type { Line, Stage } from '../story/stages';
import { backdrop, button, h } from './dom';

export interface StoryHeader {
  art: string;
  accent: string;
  heading: string;
  sub: string;
}

/**
 * `playLabel` : le bouton de gauche ne « passe » plus, il lance la partie (bouton d'action doré) ;
 * « Suite » devient discret. Sert au tout premier voyage, pour jouer en deux touchers.
 */
export function storyScreen(app: App, head: StoryHeader, lines: readonly Line[], lesson: Stage['lesson'] | null, done: () => void, playLabel?: string): Screen {
  let i = 0;
  const who = h('div', { class: 'who' });
  const text = h('div', { class: 'line', 'aria-live': 'polite' });
  const next = button('Suite', () => advance(), playLabel ? 'btn ghost small' : 'btn small', { 'data-test': 'suite' });
  const skipNow = (): void => (lesson && !card.classList.contains('lesson') ? showLesson() : finish());
  const skip = playLabel ? button(playLabel, skipNow, 'btn small', { 'data-test': 'jouer-recit' }) : button('Passer', skipNow, 'btn ghost small');
  const card = h('div', { class: 'card', style: `--accent:${head.accent}` }, who, text, h('div', { class: 'actions' }, ...(playLabel ? [next, skip] : [skip, next])));
  const el = h(
    'section',
    { class: 'screen story', 'aria-label': head.heading },
    backdrop(head.art, head.accent),
    h('div', { class: 'stage-title' }, h('small', {}, head.sub), h('h2', {}, head.heading)),
    card,
  );

  const render = (): void => {
    const l = lines[i];
    if (!l) return;
    who.textContent = l.who;
    text.textContent = l.text;
  };

  const showLesson = (): void => {
    if (!lesson) return finish();
    card.classList.add('lesson');
    card.replaceChildren(
      h('h3', {}, `Nouveau : ${lesson.title}`),
      h('div', { class: 'line' }, lesson.text),
      h('div', { class: 'actions' }, h('span', { class: 'hint' }, 'Prête ?'), button('Jouer', () => finish(), 'btn small', { 'data-test': 'suite' })),
    );
  };

  let finished = false;
  function finish(): void {
    if (finished) return;
    finished = true;
    app.click(true);
    done();
  }

  function advance(): void {
    app.click();
    i++;
    if (i < lines.length) render();
    else if (lesson && !card.classList.contains('lesson')) showLesson();
    else finish();
  }

  render();
  return { el };
}
