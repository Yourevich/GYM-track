import { describe, expect, it } from 'vitest';
import { BASE_EXERCISES } from '../../src/domain/catalog/exercises';
import { TEMPLATES } from '../../src/domain/catalog/templates';
import { exerciseOf } from '../../src/domain/db';
import { demoData } from '../../src/domain/demo';
import { between, comparable, headline, insights, muscleLoad, periodOf, streak } from '../../src/domain/insights';
import {
  estimateMinutes,
  fromTemplate,
  nextDay,
  plannedExercise,
  programFromWorkout,
  programLoad,
} from '../../src/domain/programs';
import { addDays } from '../../src/lib/dates';
import { allTypes, at, db, item, NOW, sets, workout } from '../fixtures/build';

describe('программы', () => {
  const ids = new Set(BASE_EXERCISES.map((e) => e.id));
  it.each(TEMPLATES.map((t) => [t.name, t] as const))('шаблон «%s» собирается целиком', (_, template) => {
    const program = fromTemplate(template);
    expect(program.days.length).toBeGreaterThan(0);
    for (const i of program.days.flatMap((d) => d.items)) {
      expect(ids).toContain(i.ex);
      expect(i.sets).toBeGreaterThan(0);
      expect(i.hi).toBeGreaterThanOrEqual(i.lo);
      expect(Number.isFinite(i.rest)).toBe(true);
    }
    for (const day of program.days) expect(estimateMinutes(day) % 5).toBe(0);
  });
  it('следующий день идёт по кругу', () => {
    const p = { id: 'p', name: 'П', days: ['a', 'b'].map((id) => ({ id, name: id, items: [] })) };
    const done = (day: string) => [workout(at(12, 1), [], { prog: 'p', day }), workout(at(12, 2), [], { prog: 'x' })];
    expect(nextDay(p, [])?.id).toBe('a');
    expect(nextDay(p, done('a'))?.id).toBe('b');
    expect(nextDay(p, done('b'))?.id).toBe('a');
    expect(nextDay(p, done('удалён'))?.id).toBe('a');
    expect(nextDay(null, [])).toBeNull();
  });
  it('цель нового упражнения зависит от типа', () => {
    const start = (id: string) => plannedExercise(exerciseOf(db([]), id));
    expect(start('bench')).toMatchObject({ sets: 3, lo: 8, hi: 12, rest: 150 });
    expect(start('plank')).toMatchObject({ lo: 30, hi: 60, rest: 90 });
    expect(start('run')).toMatchObject({ sets: 1, lo: 3, hi: 5 });
    expect(start('farmer')).toMatchObject({ lo: 20, hi: 40 });
  });
  it('нагрузка: вспомогательные мышцы за половину', () => {
    const p = {
      id: 'p',
      name: '',
      days: [{ id: 'd', name: '', items: [{ ex: 'bench', sets: 4, lo: 1, hi: 1, rest: 0 }] }],
    };
    const load = programLoad(db([]), p);
    expect(load.chest).toBe(4);
    expect(load.triceps).toBe(2);
  });
  it('программа из идущей тренировки', () => {
    const now = { ...workout(NOW, [item('bench', sets([80, 8], [80, 6]))]), xi: 0, si: 0 };
    expect(programFromWorkout(db([]), now, 90).days[0]?.items).toEqual([
      { ex: 'bench', sets: 2, lo: 8, hi: 10, rest: 90 },
    ]);
  });
});

describe('итоги', () => {
  const week = (n: number, kg: number) => workout(addDays(NOW, -7 * n), [item('bench', sets([kg, 10]))]);
  it('недели подряд: текущая может быть пустой', () => {
    expect(streak(db([week(3, 80), week(2, 80), week(1, 80)]), NOW)).toBe(3);
    expect(streak(db([week(3, 80), week(1, 80), week(0, 80)]), NOW)).toBe(2);
    expect(streak(db([]), NOW)).toBe(0);
  });
  it('период и заголовок', () => {
    const log = Array.from({ length: 9 }, (_, i) => week(8 - i, i < 5 ? 80 : 100));
    const d = db(log);
    const p = periodOf(d, 28, NOW);
    expect(comparable(d, p)).toBe(true);
    expect(between(d, p.from, p.to + 1)).toHaveLength(4);
    expect(headline(d, p)).toBe('Объём вырос на 25%');
    expect(headline(db(log.slice(-2)), p)).toBe('Поднято 2\u00a0000 кг');
    expect(headline(db([]), p)).toBe('За этот период тренировок нет');
    expect(periodOf(d, 0, NOW)).toMatchObject({ from: log[0]?.start, prev: null });
  });
  it('подсказки: застой, рост и слабые мышцы', () => {
    const grow = Array.from({ length: 6 }, (_, i) =>
      workout(addDays(NOW, i * 7 - 42), [
        item('squat', sets([100 + i * 5, 5])),
        item('bench', sets([i ? 80 : 100, 5])),
      ]),
    );
    const texts = insights(db(grow), NOW).map((x) => x.text);
    expect(texts.join('\n')).toMatch(/растёт быстрее всего/);
    expect(texts.join('\n')).toMatch(/5 тренировок без нового рекорда/);
    expect(texts.join('\n')).toMatch(/Мало нагрузки за 4 недели/);
    expect(insights(db(allTypes()), NOW)).toHaveLength(1);
  });
  it('нагрузка по мышцам', () => {
    expect(muscleLoad(db(allTypes()), allTypes())).toMatchObject({ chest: 2, cardio: 1 });
  });
  it('пример строится от текущей даты и всегда одинаков', () => {
    const a = demoData(NOW);
    expect(a.log.length).toBeGreaterThan(30);
    expect(a.log.every((w) => w.start < NOW)).toBe(true);
    expect(JSON.stringify(a.log.map((w) => w.items))).toBe(JSON.stringify(demoData(NOW).log.map((w) => w.items)));
  });
});
