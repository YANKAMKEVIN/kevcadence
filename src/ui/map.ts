/** Carte du voyage : les sept étapes, la difficulté, les records. */
import type { App, Screen } from '../game/app';
import { DIFFICULTIES, DIFFICULTY_LABEL, type Difficulty } from '../core/types';
import { MAX_SEALS, isUnlocked, record, seals, totalSeals } from '../meta/progress';
import { SONGS } from '../music/songs';
import { STAGES } from '../story/stages';
import { artUrl, h } from './dom';
import { fil, noteButton, pluck } from './sable/corde';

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
            const picked = seg.querySelector<HTMLElement>(`[data-diff=${d}]`);
            if (picked) pluck(picked);
          },
        }, h('span', {}, DIFFICULTY_LABEL[d]), h('span', { class: 'fil-seul', 'aria-hidden': 'true' }, fil())),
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
            onpointerdown: (e: Event) => pluck(e.currentTarget as HTMLElement),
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
          h('span', { class: 'num plaque' }, String(i + 1)),
          h('span', { class: 'fil-etape', 'aria-hidden': 'true' }, fil()),
        );
        return card;
      }),
    );
  };

  renderSeg();
  renderList();
  const el = h(
    'section',
    { class: 'screen map sable', 'aria-label': 'Carte du voyage' },
    h(
      'header',
      { class: 'sangle cuir layer' },
      noteButton('‹', () => {
        app.click();
        app.goTitle();
      }, { 'aria-label': 'Retour' }, 'nu'),
      h('h2', {}, 'Le voyage'),
      h('span', { class: 'seals plaque', 'aria-label': `${totalSeals(save)} sceaux sur ${MAX_SEALS}` }, `◆ ${totalSeals(save)}/${MAX_SEALS}`),
      save.story.endingSeen ? noteButton('Épilogue', () => app.goEnding()) : null,
    ),
    h('div', { class: 'cisele sous-sangle', 'aria-hidden': 'true' }),
    seg,
    list,
  );
  return { el };
}
