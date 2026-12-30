import type { CurrentWorkout, PlannedExercise, RO } from '../../domain/types';
import { addDays, HOUR, isoDate, startOfDay } from '../../lib/dates';
import { inputValue } from '../../lib/dom';
import { html } from '../../lib/html';
import { uid } from '../../lib/id';
import { unlockAudio } from '../../platform/audio';
import { keepAwake } from '../../platform/wake-lock';
import { activeProgram, findWorkout, newItem } from '../../state/selectors';
import { begin } from '../../state/session';
import { shell } from '../../state/shell';
import { store } from '../../state/store';
import { registerActions } from '../../ui/actions';
import { menu, type MenuItem } from '../../ui/components';
import { closeSheet, openSheet } from '../../ui/sheet';
import { toast } from '../../ui/toast';

/* Одновременно идёт только одна тренировка, правка записи тоже считается */
function busy(): boolean {
  if (!store.data.cur) return false;
  toast('Сначала заверши текущую тренировку');
  shell.go('train');
  return true;
}

function open(workout: () => Partial<CurrentWorkout>): void {
  if (busy()) return;
  closeSheet();
  begin(workout());
  void keepAwake(!store.data.cur?.edit);
  shell.go('train');
}

const fromPlan = (items: RO<PlannedExercise[]>, before?: number, skip?: string): CurrentWorkout['items'] =>
  items.map((i) => newItem(i.ex, i, before, skip));

function startDay(id: string): void {
  const program = store.data.prog.find((p) => p.days.some((d) => d.id === id));
  const day = program?.days.find((d) => d.id === id);
  if (!program || !day) return;
  closeSheet();
  if (!day.items.length) {
    toast('В этом дне нет упражнений');
    shell.go('programs', { prog: program.id });
    return;
  }
  unlockAudio();
  open(() => ({ name: day.name, prog: program.id, day: day.id, items: fromPlan(day.items) }));
}

function askPast(): void {
  if (busy()) return;
  const yesterday = addDays(startOfDay(Date.now()), -1) + 18 * HOUR;
  const days = (activeProgram()?.days ?? []).map((d): MenuItem => ['past2', d.id, d.name]);
  openSheet(
    'Прошлая тренировка',
    html`
      <label class="l">Дата
        <input class="f" type="date" id="pd" value="${isoDate(yesterday)}" max="${isoDate(Date.now())}"></label>
      <p>Какую тренировку записать?</p>${menu([...days, ['past2', '', 'Пустая, выберу упражнения']])}`,
  );
}

function startPast(dayId: string): void {
  const date = inputValue('#pd');
  const start = Math.min(date ? +new Date(`${date}T18:00`) : Date.now(), Date.now());
  const program = activeProgram();
  const day = program?.days.find((d) => d.id === dayId);
  const id = uid();
  open(() => ({
    id,
    start,
    end: start + HOUR,
    edit: true,
    name: day?.name || 'Тренировка',
    prog: day && program ? program.id : null,
    day: day?.id ?? null,
    items: day ? fromPlan(day.items, start, id) : [],
  }));
}

registerActions({
  start: startDay,
  empty: () => {
    unlockAudio();
    open(() => ({}));
  },
  past: askPast,
  past2: startPast,
  repeat: (id) => {
    const w = findWorkout(id);
    if (!w) return;
    unlockAudio();
    open(() => ({ name: w.name, prog: w.prog, day: w.day, items: w.items.map((i) => newItem(i.ex, i.plan)) }));
  },
  editlog: (id) => {
    const w = findWorkout(id);
    if (w) open(() => ({ ...(structuredClone(w) as CurrentWorkout), xi: 0, si: 0, edit: true }));
  },
});
