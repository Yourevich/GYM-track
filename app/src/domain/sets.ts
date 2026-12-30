import { duration, kg, num, plural } from '../lib/format';
import { TYPES } from './catalog/muscles';
import { exerciseOf, type Db } from './db';
import { lastSession } from './metrics';
import type { Exercise, Field, Plan, RO, SetKind, WorkoutSet } from './types';

/* «80 × 8», «+10 кг × 6», «1:30», «5 км, 25:00» */
export function formatSet(e: RO<Exercise>, s: RO<WorkoutSet>): string {
  const w = s.w || 0;
  switch (e.type) {
    case 'wr':
      return `${num(w, 2)} × ${s.r || 0}`;
    case 'bw':
      return w
        ? `${w > 0 ? '+' : '−'}${num(Math.abs(w), 2)} кг × ${s.r || 0}`
        : `${s.r || 0} ${plural(s.r || 0, 'раз', 'раза', 'раз')}`;
    case 't':
      return duration(s.t);
    case 'wt':
      return `${kg(w, 2)}, ${duration(s.t)}`;
    case 'dt':
      return `${num(s.d, 2)} км, ${duration(s.t)}`;
    case 'wd':
      return `${kg(w, 2)}, ${num(s.d, 0)} м`;
  }
}

/* Одинаковые веса сворачиваются: «80 × 8, 8, 7» */
export function formatSets(e: RO<Exercise>, sets: readonly RO<WorkoutSet>[]): string {
  if (e.type !== 'wr') return sets.map((s) => formatSet(e, s)).join('; ');
  const groups: { w: number | null; r: (number | null)[] }[] = [];
  for (const s of sets) {
    const group = groups.at(-1);
    if (group?.w === s.w) group.r.push(s.r);
    else groups.push({ w: s.w, r: [s.r] });
  }
  return groups.map((g) => `${num(g.w, 2)} × ${g.r.join(', ')}`).join('; ');
}

/* «3 × 8–12» */
export function formatGoal(e: RO<Exercise>, p: RO<Plan>): string {
  const { main } = TYPES[e.type];
  const format = main === 't' ? duration : (v: number): string => num(v, 2);
  const unit = main !== 'd' ? '' : e.type === 'dt' ? ' км' : ' м';
  return `${p.sets} × ${p.lo === p.hi ? format(p.lo) : `${format(p.lo)}–${format(p.hi)}`}${unit}`;
}

/* Самый тяжёлый подход прошлого раза */
export const heaviest = (sets: readonly RO<WorkoutSet>[]): RO<WorkoutSet> | undefined =>
  sets.length ? sets.reduce((a, s) => ((s.w || 0) > (a.w || 0) ? s : a)) : undefined;

type Values = Pick<WorkoutSet, Field>;
const blank = (values: RO<Values>, k: SetKind): WorkoutSet => ({
  w: values.w,
  r: values.r,
  t: values.t,
  d: values.d,
  k,
  e: null,
  done: false,
  at: null,
});

/* Подходы новой тренировки: значения с прошлого раза, число подходов по плану */
export function buildSets(
  db: Db,
  id: string,
  plan: RO<Plan> | null,
  bar: number,
  before?: number,
  skip?: string,
): WorkoutSet[] {
  const e = exerciseOf(db, id);
  const { main } = TYPES[e.type];
  const done =
    lastSession(db, id, before, skip)
      ?.workout.items.filter((i) => i.ex === id)
      .flatMap((i) => i.sets)
      .filter((s) => s.done) ?? [];
  const warm = done.filter((s) => s.k === 'w');
  const work = done.filter((s) => s.k !== 'w');
  const count = plan ? plan.sets : work.length || (e.type === 'dt' ? 1 : 3);
  const start: Values = { w: e.type === 'bw' ? 0 : e.eq === 'bar' ? bar : null, r: null, t: null, d: null };
  start[main] = plan ? plan.lo : main === 'r' ? 8 : main === 't' ? 30 : e.type === 'dt' ? null : 20;
  return [
    ...warm.map((s) => blank(s, 'w')),
    ...Array.from({ length: count }, (_, i) => {
      const s = work[i] ?? work.at(-1);
      return s ? blank(s, s.k === 'f' ? 'n' : s.k) : blank(start, 'n');
    }),
  ];
}

/* Чего не хватает, чтобы записать подход */
export function missingField(e: RO<Exercise>, s: RO<WorkoutSet>): Field | null {
  if (e.type === 'dt') return (s.d ?? 0) > 0 || (s.t ?? 0) > 0 ? null : 'd';
  return TYPES[e.type].fields.find((k) => !(e.type === 'bw' && k === 'w') && !((s[k] ?? 0) > 0)) ?? null;
}

/* На сколько меняют значение кнопки − и + */
export function stepOf(e: RO<Exercise>, field: Field): number {
  if (field === 'w') return e.step;
  if (field === 'r') return 1;
  if (field === 't') return e.type === 'dt' ? 30 : 5;
  return e.type === 'wd' ? 5 : 0.1;
}
