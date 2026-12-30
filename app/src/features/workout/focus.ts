import { MUSCLES, SET_KINDS, TYPES } from '../../domain/catalog/muscles';
import { best, RECORD_METRICS, type Session } from '../../domain/metrics';
import { platesHint } from '../../domain/plates';
import type { PersonalRecord } from '../../domain/records';
import { formatGoal, formatSet, heaviest } from '../../domain/sets';
import type { CurrentWorkout, Exercise, Field, RO, WorkoutItem, WorkoutSet } from '../../domain/types';
import { daysBetween, formatDate } from '../../lib/dates';
import { duration, kg, num } from '../../lib/format';
import { esc, html } from '../../lib/html';
import { advice, exercise, lastSession, recordOf } from '../../state/selectors';
import { store } from '../../state/store';
import { button, iconButton } from '../../ui/components';
import { icon } from '../../ui/icons';

export const fieldText = (field: Field, value: number | null | undefined): string =>
  value == null ? '' : field === 't' ? duration(value) : num(value, 2);

/* Поле, которое показано крупно */
const mainField = (e: RO<Exercise>): Field => (e.type === 'bw' ? 'r' : (TYPES[e.type].fields[0] ?? 'w'));

function unitOf(e: RO<Exercise>, field: Field, s: RO<WorkoutSet>): string {
  if (field === 'r') return 'повторы';
  if (field === 't') return 'мин:сек';
  if (field === 'd') return e.type === 'wd' ? 'метры' : 'км';
  if (e.type === 'bw') return (s.w || 0) < 0 ? 'кг поддержки' : 'кг сверху';
  return e.x2 ? 'кг, одна гантель' : 'кг';
}

const bestWeight = (e: RO<Exercise>, c: RO<CurrentWorkout>): number | null =>
  RECORD_METRICS[e.type].includes('w') ? (best(store.db, e.id, 'w', c.start, c.id)?.v ?? null) : null;

/* Подпись под крупной цифрой */
export function mainUnit(e: RO<Exercise>, s: RO<WorkoutSet>, c: RO<CurrentWorkout>): string {
  const unit = unitOf(e, mainField(e), s);
  const record = bestWeight(e, c);
  return e.type !== 'bw' && record != null && s.w && s.w > record ? `${unit}, выше рекорда` : unit;
}

export const setLabel = (e: RO<Exercise>, s: RO<WorkoutSet>, record: PersonalRecord | null): string => html`
  <b>${esc(formatSet(e, s))}</b>
  ${record ? '<span class="pill a">Рекорд</span>' : ''}
  ${s.k !== 'n' ? `<span class="sm mute">${SET_KINDS[s.k]}</span>` : ''}
  ${s.e ? `<span class="sm mute">RPE ${num(s.e)}</span>` : ''}`;

function summary(e: RO<Exercise>, item: RO<WorkoutItem>, last: Session | null, record: number | null): string {
  const { fields, main } = TYPES[e.type];
  const goal = item.plan ? `Цель ${formatGoal(e, item.plan)}` : MUSCLES[e.mus];
  const top = heaviest(last?.sets ?? []);
  if (top) {
    return `${goal}. Прошлый раз ${esc(formatSet(e, top))}${record != null ? `, рекорд ${kg(record, 2)}` : ''}`;
  }
  return fields[0] === 'w' && main === 'r'
    ? `${goal}. Первый раз, подбери вес с запасом в 1–3 повтора`
    : `${goal}. Первый раз, это точка отсчёта`;
}

function inputs(e: RO<Exercise>, s: RO<WorkoutSet>, c: RO<CurrentWorkout>): string {
  const big = mainField(e);
  const { fields } = TYPES[e.type];
  const withPlates = fields[0] === 'w' && e.eq === 'bar';
  const step = (field: Field, direction: 1 | -1): string => html`
    <button class="rb ${field === big ? 'glass' : ''}" data-a="step" data-v="${field}" data-d="${direction}"
      ${' '}aria-label="${direction < 0 ? 'Меньше' : 'Больше'}: ${unitOf(e, field, s)}">
      ${direction < 0 ? '−' : '+'}</button>`;
  const input = (field: Field): string => {
    const value = fieldText(field, s[field]);
    return html`
      <input id="in-${field}" data-in="${field}" inputmode="decimal" autocomplete="off" value="${esc(value)}"
        ${' '}placeholder="0" aria-label="${unitOf(e, field, s)}"
        ${' '}class="${field === big && value.length > 4 ? 'long' : ''}">`;
  };
  return html`
    <div class="orbit">${step(big, -1)}
      <div class="num">${input(big)}<span id="ust">${mainUnit(e, s, c)}</span></div>${step(big, 1)}</div>
    ${withPlates ? `<p class="sm plates" id="pic">${platesHint(e, s.w, store.data.set)}</p>` : ''}
    ${fields
      .filter((f) => f !== big)
      .map(
        (f) => html`
          <div class="reps glass">${step(f, -1)}<label>${input(f)}<span>${unitOf(e, f, s)}</span></label>
            ${step(f, 1)}</div>`,
      )}`;
}

/* Главная кнопка: записать подход, перейти дальше или завершить */
function nextButton(c: RO<CurrentWorkout>, item: RO<WorkoutItem>, s: RO<WorkoutSet>, e: RO<Exercise>): string {
  if (s.done && item.sets.every((x) => x.done)) {
    const next = c.items.findIndex((x, k) => k !== c.xi && x.sets.some((y) => !y.done));
    const nextItem = c.items[next];
    if (nextItem) return button('xi', next, `Дальше: ${esc(exercise(nextItem.ex).name)}`, 'p big');
    return button('finish', '', c.edit ? 'Сохранить' : 'Завершить тренировку', 'p big');
  }
  if (s.done) return button('nextset', '', 'К следующему подходу', 'p big');
  if (TYPES[e.type].main === 't' && !c.edit) {
    const clock = c.sw ? `${icon.stop}Стоп <span id="sw"></span>` : `${icon.play}Засечь`;
    return html`<div class="row">${button('sw', '', clock, 'big grow glass')}
      ${button('done', c.si, `${icon.check}Записать`, 'p big grow')}</div>`;
  }
  const number = item.sets.slice(0, c.si + 1).filter((x) => x.k !== 'w').length || '';
  return button('done', c.si, `${icon.check}Записать подход ${number}`, 'p big');
}

function setRow(c: RO<CurrentWorkout>, item: RO<WorkoutItem>, k: number, last: Session | null): string {
  const s = item.sets[k];
  if (!s) return '';
  const e = exercise(item.ex);
  const number = item.sets.slice(0, k + 1).filter((x) => x.k !== 'w').length;
  const previous = s.k === 'w' ? undefined : last?.sets[number - 1];
  return html`
    <div class="set ${k === c.si ? 'sel' : ''}">
      <button class="k" data-a="smenu" data-v="${k}" aria-label="Подход ${k + 1}, ${SET_KINDS[s.k]}. Изменить">
        ${s.k === 'w' ? 'Р' : number}</button>
      <span class="mute sm">${previous ? esc(formatSet(e, previous)) : ''}</span>
      <button class="v" id="sv${k}" data-a="si" data-v="${k}">${setLabel(e, s, recordOf(c, c.xi, k))}</button>
      ${iconButton('smenu', k, 'more', 'Параметры подхода')}
      <button class="ck ${s.done ? 'd' : ''}" data-a="done" data-v="${k}" aria-pressed="${String(s.done)}"
        ${' '}aria-label="Подход ${k + 1} выполнен">${icon.check}</button>
    </div>`;
}

function previousTitle(c: RO<CurrentWorkout>, last: Session | null): string {
  if (!last) return 'Прошлый';
  const days = daysBetween(c.start, last.t);
  return days > 0 && days < 7 ? `${days} дн. назад` : formatDate(last.t);
}

/* Открытое упражнение: крупный ввод подхода и список всех подходов */
export function focusView(c: RO<CurrentWorkout>, item: RO<WorkoutItem>): string {
  const e = exercise(item.ex);
  const set = item.sets[c.si];
  const last = lastSession(item.ex, c.start, c.id);
  const tip = !c.edit && item.sets.some((s) => !s.done) ? advice(item, c) : null;
  return html`
    <section class="hero focus" data-sun="work">
      <div class="row sp"><div><h2>${esc(e.name)}</h2>
        <p class="sm">${summary(e, item, last, bestWeight(e, c))}</p></div>
        ${iconButton('imenu', c.xi, 'more', 'Действия с упражнением')}</div>
      ${tip?.apply ? `<div class="hint"><button class="b" data-a="adv">${esc(tip.text)}</button></div>` : ''}
      ${set ? inputs(e, set, c) + nextButton(c, item, set, e) : button('addset', '', 'Добавить подход', 'p big')}
    </section>
    <section class="card sets">
      ${tip && !tip.apply ? `<p class="sm">${esc(tip.text)}</p>` : ''}
      <div><div class="set h"><span>№</span><span>${previousTitle(c, last)}</span>
        <span>${c.edit ? 'Запись' : 'Сегодня'}</span><span></span><span></span></div>
        ${item.sets.map((_, k) => setRow(c, item, k, last))}</div>
      <div class="row wrap close">${button('addset', '', `${icon.plus}Подход`)}
        ${button('addwarm', '', 'Разминка')}</div>
      <label class="l">Заметка к упражнению
        <input class="f" id="inote" data-in="inote" value="${esc(item.note)}"
          ${' '}placeholder="Хват, высота скамьи, ощущения" autocomplete="off"></label>
    </section>`;
}
