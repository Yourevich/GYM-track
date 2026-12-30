import { BASE_EXERCISES } from './catalog/exercises';
import type { BodyWeight, Exercise, RO, Workout } from './types';

/* Всё, от чего зависят расчёты по истории. Новый Db создаётся, когда меняется хотя бы одна из трёх частей,
   поэтому кеш внутри него никогда не устаревает. */
export interface Db {
  readonly log: RO<Workout[]>;
  readonly body: RO<BodyWeight[]>;
  readonly exercises: ReadonlyMap<string, RO<Exercise>>;
  readonly cache: Map<string, unknown>;
}

export const createDb = (log: RO<Workout[]>, body: RO<BodyWeight[]>, own: RO<Exercise[]>): Db => ({
  log,
  body,
  exercises: new Map<string, RO<Exercise>>([...BASE_EXERCISES, ...own].map((e) => [e.id, e])),
  cache: new Map(),
});

export function memo<T>(db: Db, key: string, compute: () => T): T {
  if (!db.cache.has(key)) db.cache.set(key, compute());
  return db.cache.get(key) as T;
}

export const exerciseOf = (db: Db, id: string): RO<Exercise> =>
  db.exercises.get(id) ?? {
    id,
    name: 'Удалённое упражнение',
    mus: 'chest',
    sec: [],
    type: 'wr',
    eq: 'other',
    x2: false,
    step: 2.5,
  };
