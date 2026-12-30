import { duration, kg, num, tons } from '../lib/format';
import { exerciseOf, memo, type Db } from './db';
import type { Exercise, ExerciseType, RO, Workout, WorkoutItem, WorkoutSet } from './types';

type Sets = readonly RO<WorkoutSet>[];

export const maxOf = <T>(list: readonly T[], value: (x: T) => number | null): number =>
  list.reduce((m, x) => Math.max(m, value(x) || 0), 0);
export const sumOf = <T>(list: readonly T[], value: (x: T) => number | null): number =>
  list.reduce((m, x) => m + (value(x) || 0), 0);

/* Вес тела на дату: последняя запись до неё, а если таких нет, самая первая */
export function bodyWeightAt(db: Db, t: number): number {
  let found: number | null = null;
  for (const b of db.body) {
    if (b.t <= t || found == null) found = b.w;
    else break;
  }
  return found || 0;
}

/* Рабочие подходы: выполненные и не разминка */
export const workingSets = (item: { readonly sets: Sets }): RO<WorkoutSet>[] =>
  item.sets.filter((s) => s.done && s.k !== 'w');

/* Расчётный максимум на один повтор, формула Эпли. После 12 повторов она ненадёжна */
export const oneRepMax = (w: number | null, r: number | null): number =>
  w && r && w > 0 && r > 0 && r <= 12 ? (r === 1 ? w : w * (1 + r / 30)) : 0;

export function setTonnage(db: Db, e: RO<Exercise>, s: RO<WorkoutSet>, t: number): number {
  if (e.type === 'wr') return (s.w || 0) * (s.r || 0) * (e.x2 ? 2 : 1);
  if (e.type === 'bw') return Math.max(0, bodyWeightAt(db, t) + (s.w || 0)) * (s.r || 0);
  return 0;
}

const itemTonnage = (db: Db, item: RO<WorkoutItem>, t: number): number => {
  const e = exerciseOf(db, item.ex);
  return sumOf(workingSets(item), (s) => setTonnage(db, e, s, t));
};
export const workoutTonnage = (db: Db, w: RO<Workout>): number => sumOf(w.items, (i) => itemTonnage(db, i, w.start));
export const setCount = (w: { readonly items: RO<WorkoutItem[]> }): number =>
  sumOf(w.items, (i) => workingSets(i).length);

const pace = (s: RO<WorkoutSet>): number => (s.d && s.t && s.d > 0 && s.t > 0 ? s.t / s.d : 0);

export interface Metric {
  name: string;
  calc: (sets: Sets, e: RO<Exercise>, db: Db, t: number) => number;
  format: (value: number) => string;
  lowerIsBetter?: boolean;
}

const count = (v: number): string => num(v, 0);
const weight = (v: number): string => kg(v, 2);

/* Показатели, которые можно смотреть на графике, по типам упражнений */
export const METRICS: Record<ExerciseType, Record<string, Metric>> = {
  wr: {
    orm: { name: 'Расчётный 1ПМ', calc: (a) => maxOf(a, (s) => oneRepMax(s.w, s.r)), format: (v) => kg(v) },
    w: { name: 'Лучший вес', calc: (a) => maxOf(a, (s) => (s.r ? s.w : 0)), format: weight },
    vol: { name: 'Тоннаж', calc: (a, e, db, t) => sumOf(a, (s) => setTonnage(db, e, s, t)), format: tons },
    r: { name: 'Повторы за тренировку', calc: (a) => sumOf(a, (s) => s.r), format: count },
  },
  bw: {
    r: { name: 'Повторы в подходе', calc: (a) => maxOf(a, (s) => s.r), format: count },
    w: { name: 'Дополнительный вес', calc: (a) => maxOf(a, (s) => (s.r ? s.w : 0)), format: weight },
    sr: { name: 'Повторы за тренировку', calc: (a) => sumOf(a, (s) => s.r), format: count },
  },
  t: {
    t: { name: 'Лучшее время', calc: (a) => maxOf(a, (s) => s.t), format: duration },
    st: { name: 'Время за тренировку', calc: (a) => sumOf(a, (s) => s.t), format: duration },
  },
  wt: {
    w: { name: 'Лучший вес', calc: (a) => maxOf(a, (s) => (s.t ? s.w : 0)), format: weight },
    t: { name: 'Лучшее время', calc: (a) => maxOf(a, (s) => s.t), format: duration },
  },
  dt: {
    d: { name: 'Дистанция', calc: (a) => sumOf(a, (s) => s.d), format: (v) => `${num(v, 2)} км` },
    pace: {
      name: 'Темп',
      calc: (a) => {
        const paces = a.map(pace).filter(Boolean);
        return paces.length ? Math.min(...paces) : 0;
      },
      format: (v) => `${duration(v)} /км`,
      lowerIsBetter: true,
    },
    t: { name: 'Время', calc: (a) => sumOf(a, (s) => s.t), format: duration },
  },
  wd: {
    w: { name: 'Лучший вес', calc: (a) => maxOf(a, (s) => (s.d ? s.w : 0)), format: weight },
    d: { name: 'Дистанция', calc: (a) => sumOf(a, (s) => s.d), format: (v) => `${num(v, 0)} м` },
  },
};

/* Показатели, по которым считаются рекорды. Первый главный */
export const RECORD_METRICS: Record<ExerciseType, readonly [string, ...string[]]> = {
  wr: ['orm', 'w'],
  bw: ['r', 'w'],
  t: ['t'],
  wt: ['w', 't'],
  dt: ['d', 'pace'],
  wd: ['w', 'd'],
};

export function metricOf(type: ExerciseType, key: string): Metric {
  const metric = METRICS[type][key];
  if (!metric) throw new Error(`Нет показателя ${key} для типа ${type}`);
  return metric;
}

export interface Session {
  workout: RO<Workout>;
  t: number;
  sets: RO<WorkoutSet>[];
}

/* Все тренировки с этим упражнением по возрастанию даты */
export const sessions = (db: Db, id: string): Session[] =>
  memo(db, `sessions:${id}`, () =>
    db.log.flatMap((workout) => {
      const sets = workout.items.filter((i) => i.ex === id).flatMap(workingSets);
      return sets.length ? [{ workout, t: workout.start, sets }] : [];
    }),
  );

export function lastSession(db: Db, id: string, before = Infinity, skip?: string): Session | null {
  return sessions(db, id).findLast((s) => s.t < before && s.workout.id !== skip) ?? null;
}

export interface Point {
  t: number;
  v: number;
  workout: RO<Workout>;
}

export const series = (db: Db, id: string, key: string): Point[] =>
  memo(db, `series:${id}:${key}`, () => {
    const e = exerciseOf(db, id);
    const metric = METRICS[e.type][key];
    if (!metric) return [];
    return sessions(db, id)
      .map((s) => ({ t: s.t, v: metric.calc(s.sets, e, db, s.t), workout: s.workout }))
      .filter((p) => p.v);
  });

export function best(db: Db, id: string, key: string, before = Infinity, skip?: string): Point | null {
  const low = metricOf(exerciseOf(db, id).type, key).lowerIsBetter;
  let top: Point | null = null;
  for (const p of series(db, id, key)) {
    if (p.t < before && p.workout.id !== skip && (!top || (low ? p.v < top.v : p.v > top.v))) top = p;
  }
  return top;
}
