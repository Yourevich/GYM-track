import { between, insights, streak } from '../../domain/insights';
import { sumOf, setCount } from '../../domain/metrics';
import { estimateMinutes } from '../../domain/programs';
import { formatGoal, formatSet, heaviest } from '../../domain/sets';
import type { PlannedExercise, Program, ProgramDay, RO, Workout } from '../../domain/types';
import { addDays, ago, formatDate, startOfDay, startOfWeek } from '../../lib/dates';
import { num, plural, setsWord, tons } from '../../lib/format';
import { esc, html } from '../../lib/html';
import { activeProgram, exercise, heatOf, lastSession, recordsOf, tonnage, upcomingDay } from '../../state/selectors';
import { store } from '../../state/store';
import { button, goButton, insightRow, listButton, withUnit } from '../../ui/components';
import { sunPrint } from '../../ui/sun/print';
import { templateCards } from '../../ui/templates';
import './today.css';

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

const welcome = (): string => html`
  <div class="w gap safe">
    <section class="hero two first" data-sun="low">
      <div class="stack"><h1>Собери первую тренировку</h1>
        <p>Выбери программу, и подходы заполнятся сами. Дальше останется отмечать сделанное:${' '}
          вес и повторы подставляются с прошлого раза.</p></div>
      <div class="row wrap">${button('empty', '', 'Без программы', 'p')}
        ${button('demo', '', 'Посмотреть пример', 'glass')}</div>
    </section>
    <h2 class="group-title">Готовые программы</h2>${templateCards()}
  </div>`;

function weekStrip(monday: number, done: ReadonlySet<number>): string {
  const today = startOfDay(Date.now());
  return html`<div class="days">${WEEKDAYS.map((name, i) => {
    const day = addDays(monday, i);
    const trained = done.has(day);
    return html`
      <div class="${trained ? 'on' : ''} ${day === today ? 'now' : ''}">${name}<b>${new Date(day).getDate()}</b>
        <i role="img" aria-label="${trained ? 'Была тренировка' : 'Без тренировки'}"></i></div>`;
  })}</div>`;
}

function planRow(planned: RO<PlannedExercise>): string {
  const e = exercise(planned.ex);
  const top = heaviest(lastSession(planned.ex)?.sets ?? []);
  return `<li><b>${esc(e.name)}</b><span>${top ? esc(formatSet(e, top)) : formatGoal(e, planned)}</span></li>`;
}

function hero(program: RO<Program> | null, day: RO<ProgramDay> | null): string {
  if (!program || !day) {
    return html`
      <section class="hero two" data-sun="today"><div class="stack"><h1>Свободная тренировка</h1>
        <p>Добавляй упражнения по ходу или собери программу.</p>${goButton('empty', '', 'Начать')}</div></section>`;
  }
  const n = day.items.length;
  const size = `${n} ${plural(n, 'упражнение', 'упражнения', 'упражнений')}, около ${estimateMinutes(day)} мин`;
  return html`
    <section class="hero two" data-sun="today">
      <div class="stack"><p>${esc(program.name)}</p><h1>${esc(day.name)}</h1><p>${size}</p>
        ${goButton('start', day.id, 'Начать тренировку')}</div>
      <ul class="plan glass">${day.items.slice(0, 6).map(planRow)}</ul>
    </section>`;
}

/* Тоннаж последних шести недель, текущая справа */
function weekBars(monday: number): string {
  const weeks = [5, 4, 3, 2, 1, 0].map((k) =>
    sumOf(between(store.db, addDays(monday, -7 * k), addDays(monday, 7 - 7 * k)), tonnage),
  );
  const top = Math.max(1, ...weeks);
  return html`<span class="bars" aria-hidden="true">${weeks.map(
    (v) => `<i style="height:${Math.max(9, (v / top) * 38)}px"></i>`,
  )}</span>`;
}

function tiles(monday: number, week: readonly RO<Workout>[]): string {
  const { goal } = store.data.set;
  const weight = store.data.body.at(-1);
  const lifted = sumOf(week, tonnage);
  const total = lifted >= 1e4 ? withUnit(num(lifted / 1000), 'т') : withUnit(num(lifted, 0), 'кг');
  const record = store.data.log
    .slice(-12)
    .reverse()
    .map((w) => recordsOf(w).find((x) => x.metric === 'orm') ?? recordsOf(w)[0])
    .find(Boolean);
  const weeks = streak(store.db, Date.now());
  const recordTile = record
    ? html`
        <button class="tile" data-a="exo" data-v="${esc(record.ex)}">
          <span class="stack tight"><h3>Рекорд</h3><span class="sm mute">${esc(exercise(record.ex).name)}</span></span>
          <span class="n record">${record.value.replace(' кг', '<small>кг</small>')}</span></button>`
    : html`<div class="tile"><h3>Подряд</h3>
        <span class="n">${withUnit(weeks, plural(weeks, 'неделя', 'недели', 'недель'))}</span></div>`;
  return html`
    <section class="bento">
      <div class="tile" style="--y:${Math.min(1.6, (week.length / goal) * 1.6)}"><i class="orb"></i>
        <h3>Цель недели</h3>
        <span class="goal"><span class="n">${week.length}<small>из ${goal}</small></span></span></div>
      <button class="tile" data-a="sub" data-v="over"><h3>За неделю</h3>
        <span class="row sp end"><span class="n">${total}</span></span>${weekBars(monday)}</button>
      ${recordTile}
      <button class="tile" data-a="sub" data-v="body"><h3>Вес тела</h3>
        <span class="n">${weight ? withUnit(num(weight.w), 'кг') : 'Записать'}</span></button>
    </section>`;
}

function otherWorkouts(program: RO<Program> | null, next: RO<ProgramDay> | null): string {
  const days = program?.days.filter((d) => d !== next) ?? [];
  const names = (d: RO<ProgramDay>): string =>
    d.items
      .slice(0, 3)
      .map((i) => exercise(i.ex).name)
      .join(', ');
  return html`
    <section class="card tint"><h2>Другая тренировка</h2>
      <div>${days.map((d) => listButton('start', d.id, 'train', d.name, names(d)))}
        ${listButton('empty', '', 'plus', 'Без программы', 'Упражнения по ходу')}
        ${listButton('past', '', 'history', 'Записать прошлую', 'Задним числом, с любой датой')}</div>
    </section>`;
}

function lastWorkout(last: RO<Workout> | undefined): string {
  const tips = insights(store.db, Date.now()).slice(0, 2);
  const lifted = last ? tonnage(last) : 0;
  const summary = last
    ? html`
        <button class="li" data-a="view" data-v="${esc(last.id)}">${sunPrint(heatOf(last))}
          <span class="grow"><b>${esc(last.name)}</b>
            <span class="sm mute">${esc(ago(last.start))}, ${setsWord(setCount(last))}</span></span>
          <span class="n">${lifted ? tons(lifted) : ''}</span></button>`
    : '<p>После первой тренировки здесь появится её итог, а в разделе «Прогресс» графики.</p>';
  return html`
    <section class="card"><h2>${last ? 'Последняя' : 'Что дальше'}</h2>${summary}
      ${tips.length ? `<ul class="ins">${tips.map(insightRow).join('')}</ul>` : ''}</section>`;
}

export function todayView(): string {
  const { log, prog } = store.data;
  if (!log.length && !prog.length) return welcome();
  const program = activeProgram();
  const next = upcomingDay();
  const monday = startOfWeek(Date.now());
  const week = log.filter((w) => w.start >= monday);
  const today = formatDate(Date.now(), { weekday: 'short', day: 'numeric', month: 'long' });
  return html`
    <div class="w gap safe">
      <div class="row sp screen-title"><h1>Сегодня</h1><span class="pill glass">${today}</span></div>
      ${weekStrip(monday, new Set(week.map((w) => startOfDay(w.start))))}
      ${hero(program, next)}
      ${tiles(monday, week)}
      <div class="cols">${otherWorkouts(program, next)}${lastWorkout(log.at(-1))}</div>
    </div>`;
}
