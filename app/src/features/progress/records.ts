import { MUSCLE_IDS, MUSCLES } from '../../domain/catalog/muscles';
import { best, metricOf, RECORD_METRICS } from '../../domain/metrics';
import type { Exercise, RO } from '../../domain/types';
import { daysBetween, formatDate } from '../../lib/dates';
import { esc, html } from '../../lib/html';
import { exercise } from '../../state/selectors';
import { store } from '../../state/store';

interface Best {
  name: string;
  value: string;
  t: number;
}
interface Row {
  e: RO<Exercise>;
  top: Best;
  others: Best[];
  latest: number;
}

function rowOf(id: string): Row[] {
  const e = exercise(id);
  const found = RECORD_METRICS[e.type].flatMap((key) => {
    const metric = metricOf(e.type, key);
    const point = best(store.db, id, key);
    return point ? [{ name: metric.name.toLowerCase(), value: metric.format(point.v), t: point.t }] : [];
  });
  const [top, ...others] = found;
  return top ? [{ e, top, others, latest: Math.max(...found.map((x) => x.t)) }] : [];
}

const recordRow = ({ e, top, others, latest }: Row): string => html`
  <button class="li record" data-a="exo" data-v="${esc(e.id)}">
    <span class="grow"><b>${esc(e.name)}</b>
      <span class="sm mute">${others.map((x) => `${x.name} ${x.value}`).join(', ') || top.name}</span>
      ${daysBetween(Date.now(), latest) < 14 ? '<span class="pill a">Новый</span>' : ''}</span>
    <span class="value"><span class="n">${top.value}</span><span class="sm mute">${formatDate(top.t)}</span></span>
  </button>`;

export function recordsView(): string {
  const ids = new Set(store.data.log.flatMap((w) => w.items.map((i) => i.ex)));
  const rows = [...ids].flatMap(rowOf).sort((a, b) => b.latest - a.latest);
  const groups = MUSCLE_IDS.map((m) => [m, rows.filter((r) => r.e.mus === m)] as const);
  return html`<div class="cols">${groups.map(([m, list]) =>
    list.length ? html`<section class="card"><h2>${MUSCLES[m]}</h2><div>${list.map(recordRow)}</div></section>` : '',
  )}</div>`;
}
