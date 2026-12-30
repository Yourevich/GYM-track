import { uid } from '../lib/id';
import { TYPES } from './catalog/muscles';
import type { ProgramTemplate } from './catalog/templates';
import { exerciseOf, type Db } from './db';
import { addLoad, type MuscleLoad } from './insights';
import type { CurrentWorkout, Exercise, PlannedExercise, Program, ProgramDay, RO, Workout } from './types';

export const fromTemplate = (template: ProgramTemplate): Program => ({
  id: uid(),
  name: template.name,
  days: template.days.map(([name, source]) => ({
    id: uid(),
    name,
    items: source.split(',').map((part) => {
      const [ex = '', sets, range = '', rest] = part.split(' ');
      const [lo, hi] = range.split('-').map(Number);
      return { ex, sets: Number(sets), lo: lo ?? 1, hi: hi ?? lo ?? 1, rest: Number(rest) };
    }),
  })),
});

/* День после последнего пройденного по этой программе */
export function nextDay(program: RO<Program> | null, log: RO<Workout[]>): RO<ProgramDay> | null {
  if (!program?.days.length) return null;
  for (const w of log.toReversed()) {
    if (w.prog !== program.id) continue;
    const k = program.days.findIndex((d) => d.id === w.day);
    if (k >= 0) return program.days[(k + 1) % program.days.length] ?? null;
  }
  return program.days[0] ?? null;
}

/* Примерное время дня, минуты с точностью до пяти */
export const estimateMinutes = (day: RO<ProgramDay>): number =>
  Math.round(day.items.reduce((a, i) => a + i.sets * ((i.rest || 60) + 40), 0) / 60 / 5) * 5;

export function programLoad(db: Db, program: RO<Program>): MuscleLoad {
  const load: MuscleLoad = {};
  for (const day of program.days) for (const i of day.items) addLoad(load, exerciseOf(db, i.ex), i.sets);
  return load;
}

/* С чего начинается упражнение, добавленное в программу */
export function plannedExercise(e: RO<Exercise>): PlannedExercise {
  const { main } = TYPES[e.type];
  const run = e.type === 'dt';
  const range = main === 'r' ? [8, 12] : main === 't' ? [30, 60] : run ? [3, 5] : [20, 40];
  return { ex: e.id, sets: run ? 1 : 3, lo: range[0] ?? 1, hi: range[1] ?? 1, rest: e.eq === 'bar' ? 150 : 90 };
}

/* Программа из одного дня по идущей тренировке */
export const programFromWorkout = (db: Db, w: RO<CurrentWorkout>, rest: number): Program => ({
  id: uid(),
  name: w.name,
  days: [
    {
      id: uid(),
      name: 'День 1',
      items: w.items.map((i) => {
        const { main } = TYPES[exerciseOf(db, i.ex).type];
        const top = Math.max(1, ...i.sets.map((s) => s[main] || 0));
        const sets = Math.max(1, i.sets.filter((s) => s.k !== 'w').length);
        return { ex: i.ex, sets, lo: top, hi: main === 'r' ? top + 2 : top, rest };
      }),
    },
  ],
});
