import { createDb, type Db } from '../../src/domain/db';
import { emptyData } from '../../src/domain/defaults';
import type { AppData, BodyWeight, Exercise, Plan, Workout, WorkoutItem, WorkoutSet } from '../../src/domain/types';

/* Среда, 30 декабря 2026, полдень по местному времени */
export const NOW = +new Date(2026, 11, 30, 12);
export const at = (month: number, day: number, hour = 12): number => +new Date(2026, month - 1, day, hour);

export const set = (values: Partial<WorkoutSet> = {}): WorkoutSet => ({
  w: null,
  r: null,
  t: null,
  d: null,
  k: 'n',
  e: null,
  done: true,
  at: null,
  ...values,
});
/* [вес, повторы] → выполненные рабочие подходы */
export const sets = (...pairs: [number, number][]): WorkoutSet[] => pairs.map(([w, r]) => set({ w, r }));

export const item = (ex: string, list: WorkoutSet[], plan: Plan | null = null): WorkoutItem => ({
  ex,
  note: '',
  plan,
  sets: list,
});
let ids = 0;
export const workout = (start: number, items: WorkoutItem[], values: Partial<Workout> = {}): Workout => ({
  id: `w${++ids}`,
  start,
  end: start + 36e5,
  name: 'Тренировка',
  prog: null,
  day: null,
  note: '',
  items,
  ...values,
});
export const db = (log: Workout[], body: BodyWeight[] = [], own: Exercise[] = []): Db => createDb(log, body, own);
export const appData = (values: Partial<AppData> = {}): AppData => ({ ...emptyData(), ts: 1, ...values });

/* По одной тренировке на каждый тип упражнений */
export const allTypes = (): Workout[] => [
  workout(at(12, 1), [
    item('bench', sets([80, 8], [80, 7])),
    item('pullup', [set({ w: 10, r: 6 })]),
    item('plank', [set({ t: 90 })]),
    item('wplank', [set({ w: 10, t: 60 })]),
    item('run', [set({ d: 5, t: 1500 })]),
    item('farmer', [set({ w: 30, d: 20 })]),
  ]),
];
