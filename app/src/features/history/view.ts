import { SET_KINDS } from '../../domain/catalog/muscles';
import { setCount } from '../../domain/metrics';
import type { ExerciseRecord } from '../../domain/records';
import { formatSet } from '../../domain/sets';
import type { Exercise, RO, Workout, WorkoutItem, WorkoutSet } from '../../domain/types';
import { formatDate } from '../../lib/dates';
import { capitalize, minutes, num, plural, setsWord, tons, workouts } from '../../lib/format';
import { esc, html } from '../../lib/html';
import { exercise, findWorkout, heatOf, recordOf, recordsOf, tonnage } from '../../state/selectors';
import { store } from '../../state/store';
import { ui } from '../../state/ui-state';
import { button } from '../../ui/components';
import { icon } from '../../ui/icons';
import { sunPrint } from '../../ui/sun/print';
import './history.css';

const length = (w: RO<Workout>): string => (w.end && w.end > w.start ? minutes(w.end - w.start) : '');

function row(w: RO<Workout>): string {
  const records = recordsOf(w).length;
  const lifted = tonnage(w);
  return html`
    <button class="tl" data-a="view" data-v="${esc(w.id)}">
      <span><b>${new Date(w.start).getDate()}</b>${formatDate(w.start, { weekday: 'short' })}</span>
      <span class="card">
        <span class="row sp"><span class="row">${sunPrint(heatOf(w))}<b>${esc(w.name)}</b></span>
          <span class="n">${lifted ? tons(lifted) : ''}</span></span>
        <span class="row wrap"><span class="pill">${setsWord(setCount(w))}</span>
          ${length(w) ? `<span class="pill">${length(w)}</span>` : ''}
          ${records ? `<span class="pill a">${records} ${plural(records, 'рекорд', 'рекорда', 'рекордов')}</span>` : ''}
        </span></span></button>`;
}

const monthOf = (w: RO<Workout>): string => formatDate(w.start, { month: 'long', year: 'numeric' });

/* Последние месяцы целиком: столько, чтобы набралось ui.shown тренировок. Вся история сразу рисуется слишком долго */
function months(): { groups: [string, RO<Workout>[]][]; hidden: number } {
  const groups = new Map<string, RO<Workout>[]>();
  let count = 0;
  for (const w of store.data.log.toReversed()) {
    const month = monthOf(w);
    const group = groups.get(month);
    if (group) group.push(w);
    else if (count >= ui.shown) break;
    else groups.set(month, [w]);
    count++;
  }
  return { groups: [...groups], hidden: store.data.log.length - count };
}

function list(): string {
  const { groups, hidden } = months();
  return html`
    <div class="cols">${groups.map(
      ([month, items]) => html`
        <section class="stack month"><div class="row sp"><h2>${capitalize(month)}</h2>
          <span class="mute sm">${workouts(items.length)}</span></div>${items.map(row)}</section>`,
    )}</div>
    ${hidden ? button('morehist', '', `Показать ещё, осталось ${hidden}`, 'big') : ''}`;
}

const empty = (): string => html`
  <section class="hero"><h2>Пока пусто</h2>
    <p class="hint-text">Здесь появятся все записанные тренировки. Старые можно внести задним числом.</p></section>`;

export function historyView(): string {
  const open = findWorkout(ui.view);
  if (open) return details(open);
  return html`
    <div class="w gap safe">
      <div class="row sp history-title"><h1>История</h1>
        <button class="b p" data-a="past">${icon.plus}Прошлая</button></div>
      ${store.data.log.length ? list() : empty()}</div>`;
}

const recordRow = (x: ExerciseRecord): string => html`
  <li><span class="what"><b>${esc(exercise(x.ex).name)}</b><br>
    <span class="sm">${x.name.toLowerCase()}, было ${x.was}</span></span><span class="n">${x.value}</span></li>`;

function setRow(e: RO<Exercise>, s: RO<WorkoutSet>, isRecord: boolean): string {
  const notes = [s.k !== 'n' ? SET_KINDS[s.k] : '', s.e ? `RPE ${num(s.e)}` : ''].filter(Boolean);
  return html`
    <div class="li"><span class="n grow">${esc(formatSet(e, s))}</span><span class="sm mute">${notes.join(', ')}</span>
      ${isRecord ? '<span class="pill a">Рекорд</span>' : ''}</div>`;
}

function itemCard(w: RO<Workout>, item: RO<WorkoutItem>, index: number): string {
  const e = exercise(item.ex);
  const sets = item.sets.map((s, k) => (s.done ? setRow(e, s, recordOf(w, index, k) !== null) : ''));
  return html`
    <section class="card done"><div class="row sp"><h2>${esc(e.name)}</h2>
      <button class="link sm" data-a="exo" data-v="${esc(item.ex)}">График</button></div>
      <div>${sets}</div>${item.note ? `<p class="sm mute">${esc(item.note)}</p>` : ''}</section>`;
}

function details(w: RO<Workout>): string {
  const records = recordsOf(w);
  const lifted = tonnage(w);
  const summary = [setsWord(setCount(w)), lifted ? tons(lifted) : '', length(w)].filter(Boolean).join(', ');
  const date = formatDate(w.start, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return html`
    <div class="w gap safe">
      <div class="row sp"><button class="ic glass" data-a="hist" aria-label="К истории">${icon.back}</button></div>
      <section class="hero ${records.length ? 'two' : ''}">
        <div class="stack"><p>${date}</p><h1>${esc(w.name)}</h1><p>${summary}</p>
          ${w.note ? `<p>${esc(w.note)}</p>` : ''}
          <div class="row wrap close">${button('repeat', w.id, 'Повторить', 'p')}
            ${button('editlog', w.id, 'Изменить', 'glass')}${button('dellog', w.id, 'Удалить', 'glass')}</div></div>
        ${records.length ? html`<ul class="plan glass records">${records.map(recordRow)}</ul>` : ''}</section>
      <div class="cols">${w.items.map((item, i) => itemCard(w, item, i))}</div>
    </div>`;
}
