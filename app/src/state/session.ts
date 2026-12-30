import { TYPES } from '../domain/catalog/muscles';
import type { CurrentWorkout, Exercise, Field, RO, Workout, WorkoutItem, WorkoutSet } from '../domain/types';
import { uid } from '../lib/id';
import { exercise } from './selectors';
import { store, type Draft } from './store';

/* Идущая или редактируемая тренировка */

export interface Active {
  workout: RO<CurrentWorkout>;
  item: RO<WorkoutItem>;
  set: RO<WorkoutSet> | undefined;
  exercise: RO<Exercise>;
}

export function active(): Active | null {
  const workout = store.data.cur;
  const item = workout?.items[workout.xi];
  return workout && item ? { workout, item, set: item.sets[workout.si], exercise: exercise(item.ex) } : null;
}

export function begin(start: Partial<CurrentWorkout>): void {
  store.update(
    (d) => {
      d.cur = {
        id: uid(),
        start: Date.now(),
        end: null,
        name: 'Тренировка',
        prog: null,
        day: null,
        note: '',
        items: [],
        xi: 0,
        si: 0,
        ...start,
      };
    },
    { silent: true },
  );
}

/* Изменить открытое упражнение: change получает тренировку и упражнение */
export function editItem(
  change: (item: WorkoutItem, workout: CurrentWorkout, draft: Draft) => void,
  options?: { silent?: boolean },
): void {
  store.update((d) => {
    const item = d.cur?.items[d.cur.xi];
    if (d.cur && item) change(item, d.cur, d);
  }, options);
}

/* Значение подхода. Ещё не сделанные подходы ниже с тем же значением меняются вместе с ним */
export function setValue(item: WorkoutItem, index: number, field: Field, value: number | null): void {
  const set = item.sets[index];
  if (!set) return;
  const before = set[field];
  set[field] = value;
  if (set.done || set.k === 'w') return;
  for (const next of item.sets.slice(index + 1)) {
    if (!next.done && next.k === set.k && next[field] === before) next[field] = value;
  }
}

export const firstUndone = (item: RO<WorkoutItem>): number => item.sets.findIndex((s) => !s.done);

/* Прибавка веса для разминки: половина, 70% и 85% рабочего */
export function warmupSet(item: RO<WorkoutItem>, bar: number): WorkoutSet {
  const e = exercise(item.ex);
  const step = Math.min(item.sets.filter((s) => s.k === 'w').length, 2);
  const work = item.sets.find((s) => s.k !== 'w');
  const share = [0.5, 0.7, 0.85][step] ?? 0.5;
  const light = work?.w && work.w > 0 ? Math.round((work.w * share) / e.step) * e.step : null;
  return {
    w: light == null ? (work?.w ?? null) : Math.max(e.eq === 'bar' ? bar : 0, light),
    r: TYPES[e.type].fields.includes('r') ? ([8, 5, 3][step] ?? 8) : null,
    t: work?.t ? Math.round(work.t / 2) : null,
    d: work?.d ? work.d / 2 : null,
    k: 'w',
    e: null,
    done: false,
    at: null,
  };
}

/* Запись для истории: только сделанные подходы, без полей экрана */
export function toLog(c: RO<CurrentWorkout>, times: { start: number; end: number }): RO<Workout> {
  const { id, name, prog, day, note } = c;
  const items = c.items.map((i) => ({ ...i, sets: i.sets.filter((s) => s.done) })).filter((i) => i.sets.length);
  return { id, ...times, name, prog, day, note, items };
}
