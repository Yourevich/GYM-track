import { exerciseOf } from '../../domain/db';
import type { CurrentWorkout, RO, WorkoutItem } from '../../domain/types';
import { formatDateLong } from '../../lib/dates';
import { plural } from '../../lib/format';
import { esc, html } from '../../lib/html';
import { store } from '../../state/store';
import { button, iconButton } from '../../ui/components';
import { icon } from '../../ui/icons';
import { focusView } from './focus';
import './workout.css';

function tab(item: RO<WorkoutItem>, index: number, open: boolean): string {
  const done = item.sets.filter((s) => s.done).length;
  return html`
    <button class="xt" id="xt${index}" data-a="xi" data-v="${index}" aria-pressed="${String(open)}">
      <span>${esc(exerciseOf(store.db, item.ex).name)}</span>
      <span class="dots" role="img" aria-label="Сделано ${done} из ${item.sets.length}">
        ${item.sets.map((s) => `<i class="${s.done ? 'd' : ''}"></i>`)}</span></button>`;
}

const noExercises = (): string => html`
  <section class="hero focus first" data-sun="low"><h1>С чего начнём?</h1>
    <p>Добавь упражнение, и подходы заполнятся по прошлой тренировке.</p>
    ${button('additem', '', `${icon.plus}Добавить упражнение`, 'p big')}</section>`;

export function workoutView(c: RO<CurrentWorkout>): string {
  const item = c.items[c.xi];
  const sets = c.items.flatMap((i) => i.sets);
  const done = sets.filter((s) => s.done).length;
  const when = c.edit ? `Запись за ${formatDateLong(c.start)}, ` : '<span id="el"></span>, ';
  const progress = `${done} из ${sets.length} ${plural(sets.length, 'подхода', 'подходов', 'подходов')}`;
  return html`
    <div class="w safe">
      <div class="row sp">
        <div class="workout-title"><h2>${esc(c.name)}</h2><p class="sm mute">${when}${progress}</p></div>
        <div class="row near">${iconButton('wmenu', '', 'more', 'Действия с тренировкой')}
          ${button('finish', '', c.edit ? 'Сохранить' : 'Завершить тренировку', 'p finish')}</div>
      </div>
      <div class="work">
        <div class="strip" id="strip">${c.items.map((i, k) => tab(i, k, k === c.xi))}
          <button class="xt" data-a="additem"><span>+ Упражнение</span></button></div>
        <div class="stack">${item ? focusView(c, item) : noExercises()}</div>
      </div>
    </div>`;
}
