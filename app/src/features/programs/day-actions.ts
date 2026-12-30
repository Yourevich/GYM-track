import { plannedExercise } from '../../domain/programs';
import type { PlannedExercise, Program, ProgramDay } from '../../domain/types';
import { must } from '../../lib/dom';
import { uid } from '../../lib/id';
import { move } from '../../lib/list';
import { parseDuration, parseNumber } from '../../lib/parse';
import { exercise, findProgram } from '../../state/selectors';
import { shell } from '../../state/shell';
import { store, type Draft } from '../../state/store';
import { ui } from '../../state/ui-state';
import { insertBack, undoable } from '../../state/undo';
import { registerActions, registerChanges, registerInputs, runAction } from '../../ui/actions';
import { menu } from '../../ui/components';
import { closeSheet, openSheet } from '../../ui/sheet';
import { balance, isTimeField, planInputId, planText, type PlanField } from './editor';
import { copyDay } from './program-actions';

interface DayPlace {
  program: Program;
  day: ProgramDay;
  index: number;
}

function findDay(draft: Draft, id: string): DayPlace | null {
  for (const program of draft.prog) {
    const index = program.days.findIndex((d) => d.id === id);
    const day = program.days[index];
    if (day) return { program, day, index };
  }
  return null;
}

const editDay = (id: string, change: (place: DayPlace) => void, options?: { silent: boolean }): void =>
  store.update((d) => {
    const place = findDay(d, id);
    if (place) change(place);
  }, options);

const editProgram = (change: (program: Program) => void, options?: { silent: boolean }): void =>
  store.update((d) => {
    const program = d.prog.find((p) => p.id === ui.prog);
    if (program) change(program);
  }, options);

function openMenu(id: string): void {
  const days = findProgram(ui.prog)?.days ?? [];
  const index = days.findIndex((d) => d.id === id);
  const day = days[index];
  if (!day) return;
  openSheet(
    day.name,
    menu([
      ['startday', id, 'Начать эту тренировку'],
      index > 0 && ['mvday', `${id}|-1`, 'Переставить раньше'],
      index < days.length - 1 && ['mvday', `${id}|1`, 'Переставить позже'],
      ['dupday', id, 'Сделать копию'],
      ['delday', id, 'Удалить день'],
    ]),
  );
}

function removeDay(id: string): void {
  closeSheet();
  let removed: DayPlace | null = null;
  undoable(
    'День удалён',
    (d) => {
      removed = findDay(d, id);
      removed?.program.days.splice(removed.index, 1);
    },
    (d) => {
      const program = d.prog.find((p) => p.id === removed?.program.id);
      if (removed && program) insertBack(program.days, removed.index, removed.day);
    },
  );
}

function removeExercise(value: string): void {
  const [id = '', n] = value.split('|');
  const index = Number(n);
  let removed: PlannedExercise | undefined;
  undoable(
    'Упражнение убрано',
    (d) => void ([removed] = findDay(d, id)?.day.items.splice(index, 1) ?? []),
    (d) => {
      const day = findDay(d, id)?.day;
      if (day && removed) insertBack(day.items, index, removed);
    },
  );
}

registerActions({
  addday: () => editProgram((p) => p.days.push({ id: uid(), name: `День ${p.days.length + 1}`, items: [] })),
  dmenu: openMenu,
  startday: (id, element) => {
    closeSheet();
    runAction('start', id, element);
  },
  mvday: (v) => {
    const [id = '', by] = v.split('|');
    closeSheet();
    editDay(id, ({ program, index }) => move(program.days, index, Number(by)));
  },
  dupday: (id) => {
    closeSheet();
    editDay(id, ({ program, day, index }) => {
      const copy = copyDay(day);
      copy.name += ', копия';
      program.days.splice(index + 1, 0, copy);
    });
  },
  delday: removeDay,
  imv: (v) => {
    const [id = '', n, by] = v.split('|');
    editDay(id, ({ day }) => move(day.items, Number(n), Number(by)));
  },
  irm: removeExercise,
  pickday: (id) => shell.pickExercise((e) => editDay(id, ({ day }) => day.items.push(plannedExercise(e)))),
});

const planOf = (input: HTMLInputElement) => {
  const { day = '', n, k } = input.dataset;
  const item = findProgram(ui.prog)?.days.find((d) => d.id === day)?.items[Number(n)];
  return item && { day, n: Number(n), field: k as PlanField, item, exercise: exercise(item.ex) };
};

function typePlan(input: HTMLInputElement): void {
  const plan = planOf(input);
  if (!plan) return;
  const { day, n, field } = plan;
  const value = isTimeField(plan.exercise, field) ? parseDuration(input.value) : parseNumber(input.value);
  if (value == null || (field !== 'rest' && value <= 0)) return;
  const next = field === 'sets' ? Math.max(1, Math.min(20, Math.round(value))) : value;
  editDay(day, (place) => void Object.assign(place.day.items[n] ?? {}, { [field]: next }), { silent: true });
  const program = findProgram(ui.prog);
  if (program) must('#bal').innerHTML = balance(program);
}

/* Поле покинули: «от» не может быть больше «до», подправляется второе из них */
function finishPlan(input: HTMLInputElement): void {
  const plan = planOf(input);
  if (!plan) return;
  const { day, n, field, item, exercise: e } = plan;
  if (item.hi < item.lo) {
    editDay(
      day,
      (place) => {
        const target = place.day.items[n];
        if (!target) return;
        if (field === 'lo') target.hi = target.lo;
        else target.lo = target.hi;
      },
      { silent: true },
    );
  }
  for (const key of new Set<PlanField>([field, 'lo', 'hi'])) {
    const element = document.getElementById(planInputId(day, n, key)) as HTMLInputElement | null;
    const value = planOf(input)?.item[key];
    if (element && value != null) element.value = planText(e, key, value);
  }
}

registerInputs({
  pname: (input) => editProgram((p) => void (p.name = input.value || 'Без названия'), { silent: true }),
  dname: (input) =>
    editDay(input.dataset.day ?? '', ({ day }) => void (day.name = input.value || 'День'), { silent: true }),
  pi: typePlan,
});
registerChanges({ pi: finishPlan });
