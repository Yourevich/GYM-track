import { between, comparable, insights, muscleLoad, type Period } from '../../domain/insights';
import { metricOf, RECORD_METRICS, series, setCount, sumOf, workingSets } from '../../domain/metrics';
import type { RO, Workout } from '../../domain/types';
import { addDays, daysBetween, formatDate, HOUR, startOfDay, startOfWeek } from '../../lib/dates';
import { minutes, num, tons, workouts } from '../../lib/format';
import { esc, html } from '../../lib/html';
import { exercise, tonnage } from '../../state/selectors';
import { store } from '../../state/store';
import { columnChart } from '../../ui/charts/columns';
import { heatmap } from '../../ui/charts/heatmap';
import { lineChart } from '../../ui/charts/line';
import { chart } from '../../ui/charts/mount';
import { muscleBars } from '../../ui/charts/muscles';
import { change, details, insightRow, table, withUnit } from '../../ui/components';

type Workouts = readonly RO<Workout>[];

interface Bucket {
  label: string;
  title: string;
  tonnage: number;
  count: number;
}

const bucket = (list: Workouts, label: string, title: string): Bucket => ({
  label,
  title,
  tonnage: sumOf(list, tonnage),
  count: list.length,
});

function byMonth(start: number, { from, to }: Period): Bucket[] {
  const out: Bucket[] = [];
  const first = new Date(start);
  let month = new Date(first.getFullYear(), first.getMonth(), 1);
  while (+month <= to) {
    const next = new Date(month.getFullYear(), month.getMonth() + 1, 1);
    const list = between(store.db, Math.max(+month, from), +next);
    const title = formatDate(+month, { month: 'long', year: 'numeric' });
    out.push(bucket(list, formatDate(+month, { month: 'short' }), title));
    month = next;
  }
  return out;
}

function byWeek(start: number, { from, to }: Period): Bucket[] {
  const out: Bucket[] = [];
  for (let week = startOfWeek(start); week <= to; week = addDays(week, 7)) {
    const list = between(store.db, Math.max(week, from), addDays(week, 7));
    out.push(bucket(list, formatDate(week), `${formatDate(week)} – ${formatDate(addDays(week, 6))}`));
  }
  return out;
}

function tonnageCard(start: number, weeks: number, period: Period): string {
  const monthly = weeks > 60;
  const buckets = monthly ? byMonth(start, period) : byWeek(start, period);
  const title = `Тоннаж по ${monthly ? 'месяцам' : 'неделям'}`;
  const columns = buckets.map((b) => ({
    value: b.tonnage,
    label: b.label,
    tip: `${tons(b.tonnage)}\n${b.title}\n${workouts(b.count)}`,
  }));
  const rows = buckets.toReversed().map((b) => [b.title, tons(b.tonnage), b.count]);
  return html`
    <section class="card"><h2>${title}</h2>${chart(230, columnChart(columns, tons), title)}
      ${details('Таблица', table(['Период', 'Тоннаж', 'Тренировки'], rows))}</section>`;
}

function totals(list: Workouts) {
  const timed = list.filter((w) => w.end && w.end > w.start);
  return {
    count: list.length,
    tonnage: sumOf(list, tonnage),
    sets: sumOf(list, setCount),
    length: timed.length ? sumOf(timed, (w) => (w.end ?? 0) - w.start) / timed.length : 0,
  };
}

function totalTiles(now: Workouts, before: Workouts): string {
  const a = totals(now);
  const b = totals(before);
  const compared = (value: number, was: number): string => {
    if (!was) return '';
    const percent = Math.round((value / was - 1) * 100);
    return percent ? `${change(percent, '')} к прошлому периоду` : 'как в прошлом периоде';
  };
  const tile = (value: string | number, title: string, note: string): string => html`
    <div class="tile"><h3>${title}</h3><div><span class="n">${value}</span><p class="sm mute">${note}</p></div></div>`;
  const lifted = a.tonnage >= 1e4 ? withUnit(num(a.tonnage / 1000), 'т') : withUnit(num(a.tonnage, 0), 'кг');
  const average = a.length >= HOUR ? minutes(a.length) : withUnit(Math.round(a.length / 6e4), 'мин');
  return html`
    <section class="kpi">${tile(a.count, 'Тренировки', compared(a.count, b.count))}
      ${tile(lifted, 'Поднято', compared(a.tonnage, b.tonnage))}
      ${tile(num(a.sets, 0), 'Рабочие подходы', compared(a.sets, b.sets))}
      ${tile(average, 'Средняя длина', compared(a.length, b.length))}</section>`;
}

/* До восьми упражнений: сначала со штангой, потом те, где больше подходов */
function strength(list: Workouts, from: number): string {
  const sets = new Map<string, number>();
  for (const i of list.flatMap((w) => w.items)) {
    if (!['wr', 'bw', 't'].includes(exercise(i.ex).type)) continue;
    sets.set(i.ex, (sets.get(i.ex) ?? 0) + workingSets(i).length);
  }
  const barbell = (id: string): number => Number(exercise(id).eq === 'bar');
  const cards = [...sets.keys()]
    .map((id) => {
      const e = exercise(id);
      const metric = RECORD_METRICS[e.type][0];
      return { id, e, metric, points: series(store.db, id, metric).filter((p) => p.t >= from) };
    })
    .filter((x) => x.points.length > 1)
    .sort((x, y) => barbell(y.id) - barbell(x.id) || (sets.get(y.id) ?? 0) - (sets.get(x.id) ?? 0))
    .slice(0, 8)
    .map(({ id, e, metric, points }) => {
      const { format } = metricOf(e.type, metric);
      const last = points.at(-1)?.v ?? 0;
      const percent = Math.round((last / (points[0]?.v ?? 1) - 1) * 100);
      return html`
        <button data-a="exo" data-v="${esc(id)}"><b>${esc(e.name)}</b>
          <span class="row sp wrap"><span class="n">${format(last)}</span>
            <span class="sm mute">${change(percent, 'ровно')}</span></span>
          ${chart(58, lineChart(points, format, { spark: true }), e.name)}</button>`;
    });
  if (!cards.length) return '';
  return html`
    <div class="group-title"><h2>Сила по упражнениям</h2>
      <p class="mute sm">Расчётный максимум на один повтор, для своего веса повторы, для планки время.</p></div>
    <div class="multi">${cards}</div>`;
}

function regularity(): string {
  const byDay = new Map<number, number>();
  for (const w of store.data.log) {
    const day = startOfDay(w.start);
    byDay.set(day, (byDay.get(day) ?? 0) + setCount(w));
  }
  return html`
    <section class="card"><h2>Регулярность</h2>
      <p class="mute sm">Чем ярче квадрат, тем больше подходов за день.</p>
      ${chart(150, heatmap(byDay, Date.now()), 'Календарь тренировок')}</section>`;
}

export function overview(period: Period): string {
  const { db } = store;
  const { from, to } = period;
  const now = between(db, from, to + 1);
  const before = comparable(db, period) ? between(db, period.prev, from) : [];
  const start = Math.max(from, db.log[0]?.start ?? to);
  const weeks = Math.max(1, (daysBetween(to, start) + 1) / 7);
  const perWeek = Object.fromEntries(Object.entries(muscleLoad(db, now)).map(([m, sets]) => [m, sets / weeks]));
  const tips = insights(db, to);
  return html`
    ${tonnageCard(start, weeks, period)}
    ${totalTiles(now, before)}
    ${strength(now, from)}
    <div class="cols">
      <section class="card"><h2>Подходы на мышцу в неделю</h2>
        <p class="mute sm">Одно деление это один подход. Серая зона 10–20 служит распространённым ориентиром${' '}
          для роста.</p>
        ${muscleBars(perWeek)}</section>
      <div class="stack wide">${regularity()}
        ${
          tips.length
            ? html`<section class="card tint"><h2>На что обратить внимание</h2>
                <ul class="ins">${tips.map(insightRow)}</ul></section>`
            : ''
        }</div>
    </div>`;
}
