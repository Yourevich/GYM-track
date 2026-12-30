import { TYPES } from './catalog/muscles';
import { exerciseOf, memo, type Db } from './db';
import { lastSession, maxOf, sessions, setCount, workoutTonnage } from './metrics';
import { savedRecordsOf } from './records';
import type { CurrentWorkout, Exercise, Field, RO, Workout, WorkoutSet } from './types';

const clamp = (x: number, min: number, max: number): number => Math.max(min, Math.min(max, x));

/* Насыщенность подхода для живого градиента: 0,35 — как в прошлый раз, 1 — новый рекорд */
export function setHeat(
  db: Db,
  e: RO<Exercise>,
  s: RO<WorkoutSet>,
  last: readonly RO<WorkoutSet>[] | null,
  bar: number,
): number {
  const { fields, main } = TYPES[e.type];
  const steps: Record<Field, number> = {
    w: e.step,
    r: 1,
    t: e.type === 'dt' ? 60 : 10,
    d: e.type === 'wd' ? 5 : 0.5,
  };
  const part = (k: Field): number => {
    const x = s[k] || 0;
    const step = steps[k];
    if (!last)
      return 0.35 + 0.45 * (1 - Math.exp(-Math.max(0, x - (k === 'w' && e.eq === 'bar' ? bar : 0)) / (20 * step)));
    const prev = maxOf(last, (y) => y[k]);
    const record = memo(db, `top:${e.id}:${k}`, () => maxOf(sessions(db, e.id), (z) => maxOf(z.sets, (y) => y[k])));
    const span = Math.max(record + step - prev, 4 * step);
    if (x >= prev) return 0.35 + (0.65 * (x - prev)) / span;
    return 0.35 - (0.35 * (prev - x)) / Math.max(prev * 0.3, step * 4);
  };
  const fit = (x: number): number => clamp(x, 0.04, 1);
  if (fields[0] === 'w' && e.type !== 'bw') {
    const lastMain = last ? Math.min(...last.map((y) => y[main] || 0)) : s[main] || 0;
    const extra = last ? clamp(((s[main] || 0) - lastMain) * (main === 'r' ? 0.02 : 0.002), -0.08, 0.12) : 0;
    return fit(part('w') + extra);
  }
  if (e.type === 'bw') {
    const reps = part('r');
    const weight = part('w');
    const loaded = (s.w || 0) > 0 || (last && maxOf(last, (y) => y.w) > 0);
    return fit(loaded ? 0.35 + (reps - 0.35) * 0.6 + (weight - 0.35) : reps);
  }
  return fit(part(main));
}

export function cursorHeat(db: Db, w: RO<CurrentWorkout>, bar: number): number {
  const item = w.items[w.xi];
  const set = item?.sets[w.si];
  if (!item || !set) return 0.3;
  const last = lastSession(db, item.ex, w.start, w.id);
  return setHeat(db, exerciseOf(db, item.ex), set, last?.sets ?? null, bar);
}

/* Насыщенность целой тренировки: объём к среднему пяти таких же до неё, плюс рекорды */
export const workoutHeat = (db: Db, w: RO<Workout>): number =>
  memo(db, `heat:${w.id}`, () => {
    const volume = (x: RO<Workout>): number => workoutTonnage(db, x) || setCount(x);
    const same = db.log.filter((x) => x.start < w.start && (w.day ? x.day === w.day : x.name === w.name)).slice(-5);
    const mean = same.length ? same.reduce((a, x) => a + volume(x), 0) / same.length : 0;
    const base = mean ? 0.35 + (volume(w) / mean - 1) * 1.8 : 0.35;
    return clamp(base + Math.min(0.25, savedRecordsOf(db, w).length * 0.06), 0.05, 1);
  });
