import { MUSCLE_IDS, MUSCLES } from '../../domain/catalog/muscles';
import type { MuscleLoad } from '../../domain/insights';
import { num } from '../../lib/format';
import { esc, html } from '../../lib/html';

/* Одно деление — один подход, деления 11–20 выделены как ориентир */
export function muscleBars(load: MuscleLoad): string {
  const rows = MUSCLE_IDS.filter((m) => m !== 'cardio')
    .map((m) => ({ name: MUSCLES[m], value: load[m] ?? 0 }))
    .sort((a, b) => b.value - a.value);
  const max = Math.max(22, ...rows.map((r) => Math.ceil(r.value)));
  const cell = (i: number, value: number): string => (i < Math.round(value) ? 'o' : i >= 10 && i < 20 ? 'z' : '');
  return html`<div>${rows.map(
    ({ name, value }) => html`
      <div class="mb" data-tip="${esc(`${name}\n${num(value)} подх. в неделю`)}"><span>${name}</span>
        <span class="tr">${Array.from({ length: max }, (_, i) => `<i class="${cell(i, value)}"></i>`)}</span>
        <span class="n">${num(value, 1)}</span>
      </div>`,
  )}</div>`;
}
