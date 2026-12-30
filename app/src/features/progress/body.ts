import type { Period } from '../../domain/insights';
import { formatDateLong, isoDate } from '../../lib/dates';
import { kg, num } from '../../lib/format';
import { html } from '../../lib/html';
import { store } from '../../state/store';
import { ui } from '../../state/ui-state';
import { lineChart } from '../../ui/charts/line';
import { chart } from '../../ui/charts/mount';
import { button, iconButton } from '../../ui/components';

function graph(from: number): string {
  const points = store.data.body.filter((b) => !ui.per || b.t >= from).map((b) => ({ t: b.t, v: b.w }));
  const first = points[0];
  const last = points.at(-1);
  if (!first || !last) return '';
  const difference = last.v - first.v;
  const text = `${difference > 0 ? '+' : '−'}${num(Math.abs(difference))} кг за период`;
  return html`
    <section class="card">
      <div class="row sp wrap"><span class="n weight">${kg(last.v)}</span>
        ${points.length > 1 ? `<span class="pill">${text}</span>` : ''}</div>
      ${chart(220, lineChart(points, kg), 'Вес тела')}</section>`;
}

function entries(): string {
  const { body } = store.data;
  if (!body.length) return '';
  const rows = body.slice(-60).reverse();
  return html`
    <section class="card all"><h2>Записи</h2><div>${rows.map(
      (b) => html`
        <div class="li"><span class="grow">${formatDateLong(b.t)}</span><span class="n">${kg(b.w)}</span>
          ${iconButton('rmbw', b.t, 'x', 'Удалить запись')}</div>`,
    )}</div></section>`;
}

export function bodyView({ from }: Period): string {
  const last = store.data.body.at(-1);
  return html`
    <div class="cols">
      <section class="card"><h2>Новая запись</h2>
        <div class="row">
          <input class="f grow" id="bw" inputmode="decimal" autocomplete="off"
            ${' '}placeholder="${last ? num(last.w) : 'Вес, кг'}"
            ${' '}aria-label="Вес тела, кг">
          <input class="f grow" type="date" id="bwd" aria-label="Дата" max="${isoDate(Date.now())}"></div>
        ${button('addbw', '', 'Записать вес', 'p')}
        <p class="sm mute">Без даты запишется сегодняшним днём. Вес нужен и для тоннажа${' '}
          в подтягиваниях и отжиманиях.</p></section>
      ${graph(from)}${entries()}</div>`;
}
