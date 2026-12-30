import { MUSCLES, TYPES } from '../../domain/catalog/muscles';
import { estimateMinutes, programLoad } from '../../domain/programs';
import type { Exercise, Plan, PlannedExercise, Program, ProgramDay, RO } from '../../domain/types';
import { duration, num } from '../../lib/format';
import { esc, html } from '../../lib/html';
import { exercise } from '../../state/selectors';
import { store } from '../../state/store';
import { muscleBars } from '../../ui/charts/muscles';
import { button, iconButton, moveButton } from '../../ui/components';
import { icon } from '../../ui/icons';

/* Поля цели: подходы, повторы (время, дистанция) от и до, отдых */
export type PlanField = keyof Plan;

/* Вводится ли поле как мин:сек */
export const isTimeField = (e: RO<Exercise>, field: PlanField): boolean =>
  field === 'rest' || (field !== 'sets' && TYPES[e.type].main === 't');
export const planText = (e: RO<Exercise>, field: PlanField, value: number): string =>
  isTimeField(e, field) ? duration(value) : num(value, 2);
export const planInputId = (dayId: string, index: number, field: PlanField): string => `pi-${dayId}-${index}-${field}`;

const unit = (e: RO<Exercise>): string => {
  const { main } = TYPES[e.type];
  if (main === 'd') return e.type === 'wd' ? 'Метры' : 'Км';
  return main === 'r' ? 'Повторы' : 'Время';
};

export const balance = (program: RO<Program>): string => html`
  <h2>Нагрузка за круг</h2>
  <p class="sm mute">Сколько подходов получит мышца, если пройти все дни один раз. Тёмные деления, 10–20 подходов,${' '}
    служат ориентиром на неделю. Вспомогательная работа считается за половину.</p>
  ${muscleBars(programLoad(store.db, program))}`;

function planned(day: RO<ProgramDay>, item: RO<PlannedExercise>, index: number): string {
  const e = exercise(item.ex);
  const field = (key: PlanField, label: string): string => html`
    <label class="l">${label}
      <input class="f" id="${esc(planInputId(day.id, index, key))}" data-in="pi" data-day="${esc(day.id)}"
        ${' '}data-n="${index}" data-k="${key}" inputmode="decimal" autocomplete="off"
        ${' '}value="${esc(key === 'sets' ? item.sets : planText(e, key, item[key]))}"></label>`;
  return html`
    <div class="it">
      <div class="row head"><div class="grow"><h3>${esc(e.name)}</h3><p class="sm mute">${MUSCLES[e.mus]}</p></div>
        ${moveButton(`${day.id}|${index}|-1`, 'up', index > 0)}
        ${moveButton(`${day.id}|${index}|1`, 'down', index < day.items.length - 1)}
        ${iconButton('irm', `${day.id}|${index}`, 'x', 'Убрать упражнение')}</div>
      <div class="nums">${field('sets', 'Подходы')}${field('lo', `${unit(e)} от`)}
        ${field('hi', 'до')}${field('rest', 'Отдых')}</div>
    </div>`;
}

const dayCard = (day: RO<ProgramDay>): string => html`
  <section class="card day">
    <div class="row">
      <input class="title" id="dn-${esc(day.id)}" data-in="dname" data-day="${esc(day.id)}" value="${esc(day.name)}"
        ${' '}aria-label="Название дня" autocomplete="off">
      ${iconButton('dmenu', day.id, 'more', 'Действия с днём')}</div>
    ${day.items.map((item, n) => planned(day, item, n))}
    <div class="row wrap foot">${button('pickday', day.id, `${icon.plus}Упражнение`)}
      <span class="sm mute">${day.items.length ? `около ${estimateMinutes(day)} мин` : ''}</span></div>
  </section>`;

export const editorView = (p: RO<Program>): string => html`
  <div class="w gap safe">
    <div class="row sp"><button class="ic glass" data-a="progs" aria-label="К программам">${icon.back}</button>
      ${iconButton('pmenu', p.id, 'more', 'Действия с программой')}</div>
    <input class="title xl" id="pname" data-in="pname" value="${esc(p.name)}" aria-label="Название программы"
      ${' '}autocomplete="off">
    <div class="ed">
      <div class="stack">${p.days.map(dayCard)}
        <button class="dash" data-a="addday">${icon.plus}Добавить день</button></div>
      <aside class="card tint" id="bal">${balance(p)}</aside>
    </div>
  </div>`;
