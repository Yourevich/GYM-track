import type { Period } from '../../domain/insights';
import { best, METRICS, series, sessions, workingSets, type Metric, type Session } from '../../domain/metrics';
import { formatSets } from '../../domain/sets';
import { formatDate, SHORT_YEAR } from '../../lib/dates';
import { kg } from '../../lib/format';
import { html } from '../../lib/html';
import { exercise } from '../../state/selectors';
import { store } from '../../state/store';
import { ui } from '../../state/ui-state';
import { lineChart } from '../../ui/charts/line';
import { chart } from '../../ui/charts/mount';
import { segments, selectOptions, table } from '../../ui/components';

/* Упражнения с выполненными подходами, частые сначала */
function trained(): string[] {
  const count = new Map<string, number>();
  for (const i of store.data.log.flatMap((w) => w.items)) {
    if (workingSets(i).length) count.set(i.ex, (count.get(i.ex) ?? 0) + 1);
  }
  return [...count.keys()].sort((a, b) => (count.get(b) ?? 0) - (count.get(a) ?? 0));
}

/* Расчётный и сделанный вес на 1–12 повторов */
function maximums(id: string): string {
  const top = best(store.db, id, 'orm');
  if (!top) return '';
  const rows = Array.from({ length: 12 }, (_, i) => i + 1).map((reps) => {
    let done = 0;
    let when = 0;
    for (const { sets, t } of sessions(store.db, id)) {
      for (const s of sets) {
        if ((s.r ?? 0) < reps || (s.w ?? 0) <= done) continue;
        done = s.w ?? 0;
        when = t;
      }
    }
    const estimate = reps === 1 ? top.v : top.v / (1 + reps / 30);
    return [reps, kg(estimate), done ? kg(done, 2) : '', when ? formatDate(when, SHORT_YEAR) : ''];
  });
  return html`
    <section class="card"><h2>Максимумы на повторы</h2>
      <p class="sm mute">Расчёт по формуле Эпли от лучшего результата и то, что уже сделано.</p>
      ${table(['Повт.', 'Расчёт', 'Сделано', 'Когда'], rows)}</section>`;
}

function graph(id: string, key: string, metric: Metric, from: number): string {
  const e = exercise(id);
  const setsOf = new Map<string, Session['sets']>(sessions(store.db, id).map((s) => [s.workout.id, s.sets]));
  const points = series(store.db, id, key)
    .filter((p) => p.t >= from)
    .map((p) => ({ t: p.t, v: p.v, note: formatSets(e, setsOf.get(p.workout.id) ?? []) }));
  const first = points[0];
  const last = points.at(-1);
  if (!first || !last) return '<p>За этот период данных нет. Выбери период подлиннее.</p>';
  const percent = points.length > 1 ? Math.round((last.v / first.v - 1) * 100) : 0;
  const better = metric.lowerIsBetter ? percent < 0 : percent > 0;
  const text = percent ? `${percent > 0 ? '↑' : '↓'} ${Math.abs(percent)}% за период` : 'без изменений';
  return html`
    <div class="row sp wrap"><div><h3>${metric.name}</h3><span class="n result">${metric.format(last.v)}</span></div>
      ${points.length > 1 ? `<span class="pill ${better ? 'a' : ''}">${text}</span>` : ''}</div>
    ${chart(260, lineChart(points, metric.format, metric), `${metric.name}, ${e.name}`)}`;
}

function sessionsTable(id: string, metric: Metric, from: number): string {
  const e = exercise(id);
  const rows = sessions(store.db, id)
    .filter((s) => s.t >= from)
    .slice(-40)
    .reverse()
    .map((s) => {
      const value = metric.calc(s.sets, e, store.db, s.t);
      return [formatDate(s.t, SHORT_YEAR), formatSets(e, s.sets), value ? metric.format(value) : ''];
    });
  return table(['Дата', 'Подходы', metric.name], rows);
}

export function exerciseView({ from }: Period): string {
  const ids = trained();
  const id = ui.ex && ids.includes(ui.ex) ? ui.ex : ids[0];
  if (!id) return '<p>Нет выполненных подходов.</p>';
  const e = exercise(id);
  const metrics = Object.entries(METRICS[e.type]);
  const [key, metric] = metrics.find(([k]) => k === ui.met) ?? metrics[0] ?? [];
  if (!key || !metric) return '';
  return html`
    <select class="f top-f exercise" id="exs" data-in="ex" aria-label="Упражнение">
      ${selectOptions(
        ids.map((x) => [x, exercise(x).name] as const),
        id,
      )}</select>
    ${segments(
      'met',
      key,
      metrics.map(([k, m]) => [k, m.name] as const),
    )}
    <section class="card">${graph(id, key, metric, from)}</section>
    <div class="cols">${e.type === 'wr' ? maximums(id) : ''}
      <section class="card"><h2>Тренировки</h2>${sessionsTable(id, metric, from)}</section></div>`;
}
