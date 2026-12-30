import { exerciseOf, memo, type Db } from './db';
import { best, metricOf, RECORD_METRICS, workingSets } from './metrics';
import type { RO, Workout } from './types';

export interface PersonalRecord {
  metric: string;
  name: string;
  value: string;
  was: string;
}
export interface ExerciseRecord extends PersonalRecord {
  ex: string;
}

/* Рекорд ли подход: сравнение с историей и более ранними подходами этой же тренировки */
export function recordOf(db: Db, w: RO<Workout>, itemIndex: number, setIndex: number): PersonalRecord | null {
  const item = w.items[itemIndex];
  const set = item?.sets[setIndex];
  if (!item || !set?.done || set.k === 'w') return null;
  const e = exerciseOf(db, item.ex);
  for (const key of RECORD_METRICS[e.type]) {
    const metric = metricOf(e.type, key);
    const value = metric.calc([set], e, db, w.start);
    if (!value) continue;
    const before = best(db, item.ex, key, w.start, w.id);
    if (!before) continue;
    const earlier = w.items
      .slice(0, itemIndex + 1)
      .flatMap((other, k) => {
        if (other.ex !== item.ex) return [];
        return workingSets({ sets: k < itemIndex ? other.sets : other.sets.slice(0, setIndex) });
      })
      .map((s) => metric.calc([s], e, db, w.start))
      .filter(Boolean);
    const low = metric.lowerIsBetter;
    const top = low ? Math.min(before.v, ...earlier) : Math.max(before.v, ...earlier);
    if (low ? value < top - 0.01 : value > top + 0.01) {
      return { metric: key, name: metric.name, value: metric.format(value), was: metric.format(before.v) };
    }
  }
  return null;
}

/* Рекорды тренировки: по одному, лучшему, на упражнение и показатель */
export function recordsOf(db: Db, w: RO<Workout>): ExerciseRecord[] {
  const found = new Map<string, ExerciseRecord>();
  w.items.forEach((item, i) =>
    item.sets.forEach((_, k) => {
      const record = recordOf(db, w, i, k);
      if (record) found.set(item.ex + record.metric, { ex: item.ex, ...record });
    }),
  );
  return [...found.values()];
}

/* Только для тренировок из истории: идущая меняется при каждом подходе, её запоминать нельзя */
export const savedRecordsOf = (db: Db, w: RO<Workout>): ExerciseRecord[] =>
  memo(db, `records:${w.id}`, () => recordsOf(db, w));
