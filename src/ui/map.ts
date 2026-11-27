/** Carte du voyage : les sept étapes, la difficulté, les records. */
import type { App, Screen } from '../game/app';
import { DIFFICULTIES, DIFFICULTY_LABEL, type Difficulty } from '../core/types';
import { MAX_SEALS, isUnlocked, record, seals, totalSeals } from '../meta/progress';
import { SONGS } from '../music/songs';
import { STAGES } from '../story/stages';
import { artUrl, backdrop, button, h } from './dom';

export function mapScreen(app: App): Screen {
  const save = app.save.data;
  let diff: Difficulty = save.lastDifficulty;
  const list = h('div', { class: 'stages layer', role: 'list' });
  const seg = h('div', { class: 'seg layer', role: 'group', 'aria-label': 'Difficulté' });

  const renderSeg = (): void => {
    seg.replaceChildren(
      ...DIFFICULTIES.map((d) =>
        h('button', {
          type: 'button',
          'aria-pressed': String(d === diff),
          'data-diff': d,
          onclick: () => {
            diff = d;
            save.lastDifficulty = d;
            app.click();
            renderSeg();
            renderList();
          },
        }, DIFFICULTY_LABEL[d]),
      ),
    );
  };

  const renderList = (): void => {
    list.replaceChildren(
      ...SONGS.map((song, i) => {
        const stage = STAGES[i];
        const open = app.params.unlockAll || isUnlocked(save, i);
        const rec = record(save, song.id, diff);
        const n = seals(save, song.id);
        const card = h(
          'button',
          {
            class: 'stage',
            type: 'button',
            role: 'listitem',
            'data-stage': i,
            disabled: !open,
            'aria-label': open ? `${song.title}, étape ${i + 1}` : `Étape ${i + 1} verrouillée`,
            onclick: () => {
              app.click(true);
              app.persist();
              app.goStage(i, diff);
            },
          },
          h('div', { class: 'thumb', style: stage ? `background-image:url(${artUrl(stage.art + '-mini')})` : '' }),
          h(
            'div',
            {},
            h('h3', {}, open ? song.title : '???'),
            h('div', { class: 'meta' }, open ? `${song.place} · ${song.bpm} BPM` : 'Réussis l’étape précédente'),
            h(
              'div',
              { class: 'rec' },
              h('span', { class: 'grade' }, rec?.bestGrade ?? '—'),
              h('span', {}, rec?.bestScore ? rec.bestScore.toLocaleString('fr-FR') : ''),
              h('span', { class: 'dots', title: `${n} sceau(x) sur 4` }, '◆'.repeat(n) + '◇'.repeat(4 - n)),
              rec?.allPerfect ? h('span', { class: 'badge or' }, 'TOUT PARFAIT') : rec?.fullCombo ? h('span', { class: 'badge' }, 'SÉRIE COMPLÈTE') : null,
            ),
          ),
          h('span', { class: 'num' }, String(i + 1)),
        );
        return card;
      }),
    );
  };

  renderSeg();
  renderList();
  const el = h(
    'section',
    { class: 'screen map', 'aria-label': 'Carte du voyage' },
    backdrop('titre', '#f2b84b'),
    h(
      'div',
      { class: 'topbar layer' },
      button('‹', () => {
        app.click();
        app.goTitle();
      }, 'btn ghost small', { 'aria-label': 'Retour' }),
      h('h2', {}, 'Le voyage'),
      h('span', { class: 'seals' }, `◆ ${totalSeals(save)}/${MAX_SEALS}`),
      save.story.endingSeen ? button('Épilogue', () => app.goEnding(), 'btn ghost small') : null,
    ),
    seg,
    list,
  );
  el.querySelector('.backdrop')?.classList.add('dim');
  return { el };
}
