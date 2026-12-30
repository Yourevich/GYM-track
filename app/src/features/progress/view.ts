import { headline, periodOf, type Period } from '../../domain/insights';
import { html } from '../../lib/html';
import { store } from '../../state/store';
import { ui, type ProgressTab } from '../../state/ui-state';
import { button, segments, selectOptions } from '../../ui/components';
import { bodyView } from './body';
import { exerciseView } from './exercise';
import { overview } from './overview';
import './progress.css';
import { recordsView } from './records';

const PERIODS = [
  [28, '4 недели'],
  [91, '3 месяца'],
  [182, 'Полгода'],
  [365, 'Год'],
  [0, 'Всё время'],
] as const;

const TABS: Record<ProgressTab, { name: string; view: (period: Period) => string }> = {
  over: { name: 'Обзор', view: overview },
  ex: { name: 'Упражнения', view: exerciseView },
  rec: { name: 'Рекорды', view: recordsView },
  body: { name: 'Вес тела', view: bodyView },
};

const nothingYet = (): string => html`
  <section class="hero"><h2>Пока нечего считать</h2>
    <p class="hint-text">Графики появятся после первой записанной тренировки. Можно внести прошлые вручную${' '}
      или посмотреть, как всё выглядит на примере.</p>
    <div class="row wrap">${button('past', '', 'Записать прошлую', 'p')}
      ${button('demo', '', 'Посмотреть пример')}</div></section>`;

const periodSelect = (): string => html`
  <select class="f top-f period" id="per" data-in="per" aria-label="Период">${selectOptions(PERIODS, ui.per)}</select>`;

export function progressView(): string {
  const tab = ui.sub;
  const period = periodOf(store.db, ui.per, Date.now());
  const hasLog = store.data.log.length > 0;
  const title = tab === 'over' && hasLog ? headline(store.db, period) : 'Прогресс';
  const tabs = Object.entries(TABS).map(([id, { name }]) => [id, name] as const);
  return html`
    <div class="w gap safe">
      <div class="row sp progress-title"><h1>${title}</h1></div>
      <div class="row wrap progress-tabs">${segments('sub', tab, tabs)}${tab !== 'rec' ? periodSelect() : ''}</div>
      ${hasLog || tab === 'body' ? TABS[tab].view(period) : nothingYet()}</div>`;
}
