import { addWorkouts } from '../../domain/log';
import { setCount } from '../../domain/metrics';
import type { CurrentWorkout, RO } from '../../domain/types';
import { DAY, isoDate } from '../../lib/dates';
import { inputValue } from '../../lib/dom';
import { plural, tons } from '../../lib/format';
import { esc, html } from '../../lib/html';
import { parseNumber } from '../../lib/parse';
import { keepAwake } from '../../platform/wake-lock';
import { exercise, recordsOf, tonnage } from '../../state/selectors';
import { toLog } from '../../state/session';
import { shell } from '../../state/shell';
import { store } from '../../state/store';
import { registerActions, registerInputs } from '../../ui/actions';
import { button } from '../../ui/components';
import { closeSheet, openSheet } from '../../ui/sheet';
import { toast } from '../../ui/toast';

/* «, на 5% больше, чем в прошлый раз» — против такого же дня программы */
function comparison(c: RO<CurrentWorkout>): string {
  const same = store.data.log.filter((w) => w.id !== c.id && w.day && w.day === c.day && w.start < c.start).at(-1);
  const before = same ? tonnage(same) : 0;
  const change = before ? Math.round((tonnage(c) / before - 1) * 100) : 0;
  if (!change) return '';
  return `, на ${Math.abs(change)}% ${change > 0 ? 'больше' : 'меньше'}, чем в прошлый раз`;
}

function records(c: RO<CurrentWorkout>): string {
  const list = recordsOf(c);
  if (!list.length) return '';
  return html`
    <div class="hero new-records"><h2>${list.length} ${plural(list.length, 'рекорд', 'рекорда', 'рекордов')}</h2>
      <ul class="plan glass">${list.map(
        (x) => `<li><b>${esc(exercise(x.ex).name)}</b><span>${x.value}</span></li>`,
      )}</ul></div>`;
}

function dateFields(c: RO<CurrentWorkout>): string {
  if (!c.edit) return '';
  const length = c.end && c.end > c.start ? Math.round((c.end - c.start) / 6e4) : 60;
  return html`
    <div class="row">
      <label class="l grow">Дата
        <input class="f" type="date" id="fd" max="${isoDate(Date.now())}" value="${isoDate(c.start)}"></label>
      <label class="l grow">Длительность, мин
        <input class="f" id="fm" inputmode="numeric" value="${length}"></label></div>`;
}

function openFinish(): void {
  const c = store.data.cur;
  if (!c) return;
  const sets = c.items.flatMap((i) => i.sets);
  if (!sets.some((s) => s.done)) {
    openSheet(
      'Нет отмеченных подходов',
      html`<p>Сохранять пока нечего. Отметь хотя бы один подход или закрой тренировку без записи.</p>
        ${button('close', '', 'Продолжить', 'p big')}${button('discard', '', 'Закрыть без записи', 'big')}`,
    );
    return;
  }
  const n = setCount(c);
  const undone = sets.filter((s) => !s.done).length;
  const skipped = plural(
    undone,
    'неотмеченный подход не попадёт',
    'неотмеченных подхода не попадут',
    'неотмеченных подходов не попадут',
  );
  openSheet(
    c.edit ? 'Сохранить запись' : 'Тренировка готова',
    html`
      <div class="row totals">
        <div class="grow"><span class="n">${n}</span>
          ${plural(n, 'рабочий подход', 'рабочих подхода', 'рабочих подходов')}</div>
        <div class="grow"><span class="n">${tons(tonnage(c))}</span>поднято${comparison(c)}</div></div>
      ${records(c)}
      ${undone ? `<p class="mute">${undone} ${skipped} в запись.</p>` : ''}
      <label class="l">Название
        <input class="f" id="fn" data-in="cname" value="${esc(c.name)}" autocomplete="off"></label>
      ${dateFields(c)}
      <label class="l">Заметка<textarea class="f" id="ft" data-in="cnote">${esc(c.note)}</textarea></label>
      ${button('savelog', '', 'Сохранить', 'p big')}`,
  );
}

/* Дата и длительность из окна, время начала остаётся прежним */
function editedTimes(c: RO<CurrentWorkout>): { start: number; end: number } {
  const date = inputValue('#fd');
  let start = c.start;
  if (date) {
    const old = new Date(c.start);
    const day = new Date(`${date}T00:00`);
    day.setHours(old.getHours(), old.getMinutes());
    start = Math.min(+day, Date.now());
  }
  return { start, end: start + Math.max(0, parseNumber(inputValue('#fm')) || 0) * 6e4 };
}

/* Если завершили через полчаса и позже после последнего подхода, концом считается он */
function liveTimes(c: RO<CurrentWorkout>): { start: number; end: number } {
  const last = Math.max(0, ...c.items.flatMap((i) => i.sets.filter((s) => s.done).map((s) => s.at || 0)));
  return { start: c.start, end: last && Date.now() - last > 18e5 ? last : Date.now() };
}

/* Каждые 10 тренировок, если последней копии больше двух недель */
const backupDue = (): boolean => {
  const { log, set } = store.own;
  return !store.isDemo && log.length % 10 === 0 && Date.now() - set.backup > 14 * DAY;
};

function saveWorkout(): void {
  const c = store.data.cur;
  if (!c) return;
  const saved = toLog(c, c.edit ? editedTimes(c) : liveTimes(c));
  store.update(
    (d) => {
      d.log = addWorkouts(d.log, saved);
      d.cur = null;
    },
    { silent: true },
  );
  closeSheet();
  void keepAwake(false);
  shell.go('history', { view: saved.id });
  if (backupDue()) toast('Пора сохранить копию данных, это в настройках');
}

registerActions({ finish: openFinish, savelog: saveWorkout });
registerInputs({
  cname: (input) => store.update(({ cur }) => void (cur && (cur.name = input.value || 'Тренировка')), { silent: true }),
  cnote: (input) => store.update(({ cur }) => void (cur && (cur.note = input.value)), { silent: true }),
});
