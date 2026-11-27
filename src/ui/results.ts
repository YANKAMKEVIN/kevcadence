/** Résultats d'une partie. */
import type { App, Screen } from '../game/app';
import { DIFFICULTY_LABEL } from '../core/types';
import type { RunResult } from '../meta/progress';
import { SONGS } from '../music/songs';
import { stageFor } from '../story/stages';
import { backdrop, button, h } from './dom';

export function resultsScreen(app: App, index: number, r: RunResult, isRecord: boolean, firstClear: boolean): Screen {
  const song = SONGS[index];
  if (!song) throw new Error('étape inconnue');
  const stage = stageFor(song.id);
  const last = index === SONGS.length - 1;
  const goNext = (): void => {
    app.click(true);
    if (last && firstClear && !app.save.data.story.endingSeen) app.goEnding();
    else if (!last && firstClear) app.goStage(index + 1, r.difficulty);
    else app.goMap();
  };
  const el = h(
    'section',
    { class: 'screen results', 'aria-label': 'Résultats', 'data-test': 'resultats' },
    backdrop(stage.art, stage.accent),
    h(
      'div',
      { class: 'panel layer' },
      h('div', { class: 'hint' }, `${song.title} · ${DIFFICULTY_LABEL[r.difficulty]}`),
      h('div', { class: 'big-grade', 'data-test': 'note' }, r.grade),
      h('div', { class: 'big-score' }, r.score.toLocaleString('fr-FR')),
      h(
        'div',
        { class: 'badges' },
        isRecord ? h('span', { class: 'badge or' }, 'NOUVEAU RECORD') : null,
        r.allPerfect ? h('span', { class: 'badge or' }, 'TOUT PARFAIT') : r.fullCombo ? h('span', { class: 'badge' }, 'SÉRIE COMPLÈTE') : null,
        firstClear ? h('span', { class: 'badge' }, 'ÉTAPE RÉUSSIE') : null,
        app.save.data.settings.assist ? h('span', { class: 'badge rouge' }, 'MODE AIDE') : null,
      ),
      h('div', { class: 'stats' }, stat('Parfait', r.counts.parfait), stat('Bien', r.counts.bien), stat('Juste', r.counts.juste), stat('Raté', r.counts.rate)),
      h('div', { class: 'hint' }, `Série max ${r.maxCombo} · ${r.early} en avance · ${r.late} en retard${tip(r.early, r.late)}`),
      firstClear ? h('p', { class: 'quote' }, `${stage.outro.who} : « ${stage.outro.text} »`) : null,
      h(
        'div',
        { class: 'row' },
        button('Rejouer', () => {
          app.click();
          app.goPlay(index, r.difficulty);
        }, 'btn ghost'),
        button(firstClear && !last ? 'Étape suivante' : 'Continuer', goNext, 'btn', { 'data-test': 'continuer' }),
      ),
    ),
  );
  el.querySelector('.backdrop')?.classList.add('dim');
  return { el };
}

function stat(label: string, value: string | number): HTMLElement {
  return h('div', {}, h('b', {}, String(value)), h('span', {}, label));
}

/** Conseil d'étalonnage quand les écarts penchent nettement d'un côté. */
function tip(early: number, late: number): string {
  const n = early + late;
  if (n < 10) return '';
  if (late > early * 2.5) return ' · Pense à étalonner le son';
  if (early > late * 2.5) return ' · Pense à étalonner le son';
  return '';
}
