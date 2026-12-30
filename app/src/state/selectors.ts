import { adviceFor, type Advice } from '../domain/advice';
import { exerciseOf } from '../domain/db';
import { workoutHeat } from '../domain/heat';
import * as metrics from '../domain/metrics';
import { nextDay } from '../domain/programs';
import * as records from '../domain/records';
import { buildSets } from '../domain/sets';
import type { Exercise, Plan, Program, ProgramDay, RO, Workout, WorkoutItem, WorkoutSet } from '../domain/types';
import { store } from './store';

/* Расчёты из domain, уже привязанные к текущим данным */
export const exercise = (id: string): RO<Exercise> => exerciseOf(store.db, id);
export const tonnage = (w: RO<Workout>): number => metrics.workoutTonnage(store.db, w);
export const lastSession = (id: string, before?: number, skip?: string): metrics.Session | null =>
  metrics.lastSession(store.db, id, before, skip);
export const heatOf = (w: RO<Workout>): number => workoutHeat(store.db, w);
export const recordsOf = (w: RO<Workout>): records.ExerciseRecord[] =>
  w === store.data.cur ? records.recordsOf(store.db, w) : records.savedRecordsOf(store.db, w);
export const recordOf = (w: RO<Workout>, item: number, set: number): records.PersonalRecord | null =>
  records.recordOf(store.db, w, item, set);
export const advice = (item: RO<WorkoutItem>, w: RO<Workout>): Advice | null => adviceFor(store.db, item, w);

export const findWorkout = (id: string | null): RO<Workout> | undefined => store.data.log.find((w) => w.id === id);
export const findProgram = (id: string | null): RO<Program> | undefined => store.data.prog.find((p) => p.id === id);
export const activeProgram = (): RO<Program> | null => findProgram(store.data.act) ?? null;
export const upcomingDay = (): RO<ProgramDay> | null => nextDay(activeProgram(), store.data.log);

export const newSets = (id: string, plan: RO<Plan> | null, before?: number, skip?: string): WorkoutSet[] =>
  buildSets(store.db, id, plan, store.data.set.bar, before, skip);
export const newItem = (id: string, plan: RO<Plan> | null = null, before?: number, skip?: string): WorkoutItem => ({
  ex: id,
  note: '',
  plan: plan ? { sets: plan.sets, lo: plan.lo, hi: plan.hi, rest: plan.rest } : null,
  sets: newSets(id, plan, before, skip),
});
