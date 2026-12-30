import { duration, kg } from '../lib/format';
import { TYPES } from './catalog/muscles';
import { exerciseOf, type Db } from './db';
import { lastSession, maxOf } from './metrics';
import type { RO, Workout, WorkoutItem } from './types';

export interface Advice {
  text: string;
  /* Что подставить по кнопке. Нет: подсказка только текстом */
  apply?: { field: 'r' | 't' | 'd'; value: number; weight: number | null };
}

/* Двойная прогрессия: сначала повторы до верхней границы, потом вес */
export function adviceFor(db: Db, item: RO<WorkoutItem>, w: RO<Workout>): Advice | null {
  const e = exerciseOf(db, item.ex);
  const last = lastSession(db, item.ex, w.start, w.id);
  const plan = item.plan;
  if (!last || !plan) return null;
  const { main } = TYPES[e.type];
  const low = Math.min(...last.sets.map((s) => s[main] || 0));
  const show = (v: number): string | number => (main === 't' ? duration(v) : v);
  if (low >= plan.hi && last.sets.length >= plan.sets && ['wr', 'bw', 'wt', 'wd'].includes(e.type)) {
    const weight = maxOf(last.sets, (s) => s.w) + e.step;
    const next = `${e.type === 'bw' ? '+' : ''}${kg(weight, 2)} × ${show(plan.lo)}`;
    return {
      text: `Все подходы на верхней границе. Пора добавить: ${next}`,
      apply: { field: main, value: plan.lo, weight },
    };
  }
  if (low >= plan.hi && e.type === 't') {
    return {
      text: `Цель взята. Попробуй ${duration(low + 5)}`,
      apply: { field: main, value: low + 5, weight: null },
    };
  }
  if (low < plan.lo) return { text: `Сначала доведи все подходы до ${show(plan.lo)}, потом прибавляй` };
  if (main === 'r') return { text: `Прибавь повтор хотя бы в одном подходе, до ${plan.hi} во всех` };
  return null;
}
