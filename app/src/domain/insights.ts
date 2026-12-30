import { addDays, daysBetween, startOfDay, startOfWeek } from '../lib/dates';
import { num, plural, tons, workouts } from '../lib/format';
import { MUSCLE_IDS, MUSCLES } from './catalog/muscles';
import { exerciseOf, type Db } from './db';
import { best, RECORD_METRICS, series, sumOf, workingSets, workoutTonnage } from './metrics';
import type { Muscle, RO, Workout } from './types';

export type MuscleLoad = Partial<Record<Muscle, number>>;

export const between = (db: Db, from: number, to: number): RO<Workout>[] =>
  db.log.filter((w) => w.start >= from && w.start < to);

/* Вспомогательная работа считается за половину подхода */
export function addLoad(load: MuscleLoad, e: { mus: Muscle; sec: readonly Muscle[] }, sets: number): void {
  load[e.mus] = (load[e.mus] ?? 0) + sets;
  for (const m of e.sec) load[m] = (load[m] ?? 0) + sets / 2;
}

export function muscleLoad(db: Db, list: readonly RO<Workout>[]): MuscleLoad {
  const load: MuscleLoad = {};
  for (const w of list) for (const i of w.items) addLoad(load, exerciseOf(db, i.ex), workingSets(i).length);
  return load;
}

export interface Period {
  from: number;
  to: number;
  /* Начало такого же прошлого периода, null для «Всё время» */
  prev: number | null;
}

export function periodOf(db: Db, days: number, now: number): Period {
  if (!days) return { from: db.log[0]?.start || now, to: now, prev: null };
  const from = addDays(startOfDay(now), 1 - days);
  return { from, to: now, prev: addDays(from, -days) };
}

/* Прошлый период можно сравнивать, только если записи велись почти с его начала */
export const comparable = (db: Db, p: Period): p is Period & { prev: number } =>
  p.prev != null && (db.log[0]?.start ?? Infinity) <= addDays(p.prev, 7);

export function headline(db: Db, p: Period): string {
  const now = between(db, p.from, Infinity);
  const before = p.prev ? between(db, p.prev, p.from) : [];
  const a = sumOf(now, (w) => workoutTonnage(db, w));
  const b = sumOf(before, (w) => workoutTonnage(db, w));
  if (!now.length) return 'За этот период тренировок нет';
  if (b && comparable(db, p)) {
    const change = Math.round((a / b - 1) * 100);
    if (change > 2) return `Объём вырос на ${change}%`;
    return change < -2 ? `Объём ниже на ${-change}%` : 'Объём держится ровно';
  }
  return a ? `Поднято ${tons(a)}` : workouts(now.length);
}

/* Недель подряд с тренировками. Текущая неделя ещё может быть пустой */
export function streak(db: Db, now: number): number {
  const weeks = new Set(db.log.map((w) => startOfWeek(w.start)));
  let week = startOfWeek(now);
  let n = 0;
  if (!weeks.has(week)) week = addDays(week, -7);
  while (weeks.has(week)) {
    n++;
    week = addDays(week, -7);
  }
  return n;
}

export interface Insight {
  priority: number;
  text: string;
  ex?: string;
}

export function insights(db: Db, now: number): Insight[] {
  const out: Insight[] = [];
  const since60 = addDays(now, -60);
  const recent = new Set(db.log.filter((w) => w.start > since60).flatMap((w) => w.items.map((i) => i.ex)));
  const growth: { id: string; name: string; percent: number }[] = [];
  for (const id of recent) {
    const e = exerciseOf(db, id);
    const points = series(db, id, RECORD_METRICS[e.type][0]);
    if (points.length < 5 || e.type === 'dt') continue;
    const lastRecord = Math.max(...RECORD_METRICS[e.type].map((k) => best(db, id, k)?.t || 0));
    const without = points.filter((p) => p.t > lastRecord).length;
    if (without >= 5) {
      const n = `${without} ${plural(without, 'тренировка', 'тренировки', 'тренировок')}`;
      out.push({
        priority: 2 + without / 10,
        text: `${e.name}: ${n} без нового рекорда. Помогает лёгкая неделя или другой диапазон повторов.`,
        ex: id,
      });
    }
    const values = points.filter((p) => p.t > since60).map((p) => p.v);
    if (values.length > 3) {
      const mean = (pair: number[]): number => pair.reduce((a, v) => a + v, 0) / pair.length;
      growth.push({ id, name: e.name, percent: (mean(values.slice(-2)) / mean(values.slice(0, 2)) - 1) * 100 });
    }
  }
  const top = growth.sort((a, b) => b.percent - a.percent)[0];
  if (top && top.percent > 2) {
    out.push({
      priority: 9,
      text: `${top.name} растёт быстрее всего: +${num(top.percent, 0)}% за два месяца.`,
      ex: top.id,
    });
  }
  const first = db.log[0];
  if (first && daysBetween(now, first.start) >= 21) {
    const load = muscleLoad(db, between(db, addDays(startOfDay(now), -27), now + 1));
    const weak = MUSCLE_IDS.filter((m) => !['cardio', 'abs', 'calves'].includes(m))
      .map((m) => ({ m, perWeek: (load[m] ?? 0) / 4 }))
      .filter((x) => x.perWeek < 6)
      .sort((a, b) => a.perWeek - b.perWeek)
      .slice(0, 3)
      .map((x) => `${MUSCLES[x.m].toLowerCase()} (${num(x.perWeek)} подх./нед.)`);
    if (weak.length) out.push({ priority: 3, text: `Мало нагрузки за 4 недели: ${weak.join(', ')}.` });
  }
  return out.sort((a, b) => b.priority - a.priority).slice(0, 4);
}
