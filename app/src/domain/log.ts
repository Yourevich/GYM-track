import type { RO, Workout } from './types';

type Log = RO<Workout[]>;

/* История всегда отсортирована по дате начала. Запись с тем же id заменяется */
export const addWorkouts = (log: Log, ...added: RO<Workout>[]): Log =>
  [...log.filter((w) => !added.some((a) => a.id === w.id)), ...added].sort((a, b) => a.start - b.start);
