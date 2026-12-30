import { describe, expect, it } from 'vitest';
import { adviceFor } from '../../src/domain/advice';
import { exerciseOf } from '../../src/domain/db';
import { cursorHeat, setHeat, workoutHeat } from '../../src/domain/heat';
import { platesHint, splitPlates } from '../../src/domain/plates';
import { buildSets, formatGoal, formatSet, formatSets, heaviest, missingField, stepOf } from '../../src/domain/sets';
import { allTypes, at, db, item, NOW, set, sets, workout } from '../fixtures/build';

const empty = db([]);
const e = (id: string) => exerciseOf(empty, id);
const plan = { sets: 3, lo: 6, hi: 8, rest: 120 };

describe('автозаполнение', () => {
  const last = workout(at(12, 1), [
    item('bench', [set({ w: 40, r: 8, k: 'w' }), ...sets([80, 8], [80, 7]), set({ w: 60, r: 12, k: 'f' })]),
  ]);
  it('берёт прошлые значения, разминку и число подходов по плану', () => {
    const next = buildSets(db([last]), 'bench', { ...plan, sets: 4 }, 20);
    expect(next.map((s) => [s.k, s.w, s.r, s.done])).toEqual([
      ['w', 40, 8, false],
      ['n', 80, 8, false],
      ['n', 80, 7, false],
      ['n', 60, 12, false],
      ['n', 60, 12, false],
    ]);
  });
  it('без плана столько же подходов, сколько было', () => {
    expect(buildSets(db([last]), 'bench', null, 20)).toHaveLength(4);
  });
  it('первый раз: штанга начинается с грифа, остальное пустое', () => {
    expect(buildSets(empty, 'bench', plan, 20).map((s) => [s.w, s.r])).toEqual([
      [20, 6],
      [20, 6],
      [20, 6],
    ]);
    expect(buildSets(empty, 'pullup', null, 20)[0]).toMatchObject({ w: 0, r: 8 });
    expect(buildSets(empty, 'plank', null, 20)[0]).toMatchObject({ t: 30 });
    expect(buildSets(empty, 'run', null, 20)).toHaveLength(1);
    expect(buildSets(empty, 'farmer', null, 20)[0]).toMatchObject({ w: null, d: 20 });
  });
});

describe('подсказка о прибавке', () => {
  const now = workout(NOW, []);
  const text = (...pairs: [number, number][]) =>
    adviceFor(db([workout(at(12, 1), [item('bench', sets(...pairs))])]), item('bench', [], plan), now);
  it('все подходы на верхней границе — прибавить вес', () => {
    expect(text([80, 8], [80, 8], [80, 8])?.apply).toEqual({ field: 'r', value: 6, weight: 82.5 });
  });
  it('внутри границ — прибавить повтор', () => {
    expect(text([80, 8], [80, 7], [80, 7])?.text).toContain('Прибавь повтор');
  });
  it('ниже границы — сначала дойти до неё', () => {
    expect(text([80, 5])?.text).toContain('Сначала доведи');
  });
  it('без плана или истории молчит', () => {
    expect(adviceFor(empty, item('bench', [], plan), now)).toBeNull();
    expect(adviceFor(db(allTypes()), item('bench', []), now)).toBeNull();
  });
  it('планка растёт по времени, у бега подсказки нет', () => {
    const d = db(allTypes());
    const time = { sets: 1, lo: 30, hi: 60, rest: 60 };
    expect(adviceFor(d, item('plank', [], time), now)?.apply).toEqual({ field: 't', value: 95, weight: null });
    expect(adviceFor(d, item('run', [], { sets: 1, lo: 3, hi: 5, rest: 0 }), now)).toBeNull();
  });
});

describe('подходы словами', () => {
  it('каждый тип', () => {
    const list = allTypes()[0]?.items.map((i) => formatSets(e(i.ex), i.sets));
    expect(list).toEqual(['80 × 8, 7', '+10 кг × 6', '1:30', '10 кг, 1:00', '5 км, 25:00', '30 кг, 20 м']);
    expect(formatSet(e('pullup'), set({ w: -10, r: 3 }))).toBe('−10 кг × 3');
    expect(formatSet(e('pullup'), set({ w: 0, r: 3 }))).toBe('3 раза');
    expect(formatSets(e('bench'), sets([80, 8], [70, 10]))).toBe('80 × 8; 70 × 10');
  });
  it('цель', () => {
    expect(formatGoal(e('bench'), plan)).toBe('3 × 6–8');
    expect(formatGoal(e('plank'), { ...plan, lo: 60, hi: 60 })).toBe('3 × 1:00');
    expect(formatGoal(e('run'), { ...plan, sets: 1, lo: 3, hi: 5 })).toBe('1 × 3–5 км');
    expect(formatGoal(e('farmer'), { ...plan, lo: 20, hi: 40 })).toBe('3 × 20–40 м');
  });
  it('самый тяжёлый', () => {
    expect(heaviest(sets([80, 8], [90, 3], [85, 5]))?.w).toBe(90);
    expect(heaviest([])).toBeUndefined();
  });
  it('чего не хватает', () => {
    expect(missingField(e('bench'), set({ r: 5 }))).toBe('w');
    expect(missingField(e('bench'), set({ w: 80 }))).toBe('r');
    expect(missingField(e('pullup'), set({ w: 0, r: 5 }))).toBeNull();
    expect(missingField(e('run'), set())).toBe('d');
    expect(missingField(e('run'), set({ t: 600 }))).toBeNull();
  });
  it('шаг кнопок', () => {
    expect([stepOf(e('bench'), 'w'), stepOf(e('bench'), 'r'), stepOf(e('plank'), 't')]).toEqual([2.5, 1, 5]);
    expect([stepOf(e('run'), 't'), stepOf(e('run'), 'd'), stepOf(e('farmer'), 'd')]).toEqual([30, 0.1, 5]);
  });
});

describe('блины', () => {
  const gym = { bar: 20, plates: [25, 20, 15, 10, 5, 2.5, 1.25] };
  it('раскладывает на сторону', () => {
    expect(splitPlates(100, gym)).toEqual({ plates: [25, 15], rest: 0, tooLight: false });
    expect(platesHint(e('bench'), 142.5, gym)).toBe('На сторону: 2 × 25 + 10 + 1,25');
  });
  it('пустой гриф, легче грифа и нехватка блинов', () => {
    expect(platesHint(e('bench'), 20, gym)).toBe('Пустой гриф');
    expect(platesHint(e('bench'), 15, gym)).toBe('Гриф весит 20 кг');
    expect(platesHint(e('bench'), 61, { bar: 20, plates: [20] })).toBe('На сторону: 20. Не хватает 1 кг');
    expect(platesHint(e('legpress'), 100, gym)).toBe('');
  });
});

describe('насыщенность градиента', () => {
  const log = [workout(at(12, 1), [item('bench', sets([90, 5]))]), workout(at(12, 8), [item('bench', sets([80, 5]))])];
  const d = db(log);
  const heat = (w: number, r = 5): number => setHeat(d, e('bench'), set({ w, r }), sets([80, 5]), 20);
  it('как в прошлый раз 0,35, выше рекорда 1, легче — меньше', () => {
    expect(heat(80)).toBeCloseTo(0.35);
    expect(heat(92.5)).toBeCloseTo(1);
    expect(heat(70)).toBeLessThan(0.35);
    expect(heat(85, 6)).toBeGreaterThan(heat(85));
  });
  it('в первый раз растёт с весом', () => {
    const first = (w: number): number => setHeat(empty, e('bench'), set({ w, r: 5 }), null, 20);
    expect(first(60)).toBeGreaterThan(first(20));
  });
  it('все типы остаются от 0,04 до 1', () => {
    for (const i of allTypes()[0]?.items ?? []) {
      for (const s of [...i.sets, set(), set({ w: 500, r: 99, t: 9999, d: 99 })]) {
        const value = setHeat(db(allTypes()), e(i.ex), s, i.sets, 20);
        expect(value).toBeGreaterThanOrEqual(0.04);
        expect(value).toBeLessThanOrEqual(1);
      }
    }
  });
  it('открытый подход и вся тренировка', () => {
    const now = { ...workout(NOW, [item('bench', sets([80, 5]))]), xi: 0, si: 0 };
    expect(cursorHeat(d, now, 20)).toBeCloseTo(0.35);
    expect(cursorHeat(d, { ...now, items: [] }, 20)).toBe(0.3);
    const heavy = workout(at(12, 20), [item('bench', sets([95, 5], [95, 5]))]);
    const d2 = db([...log, heavy]);
    expect(workoutHeat(d2, heavy)).toBe(1);
    expect(workoutHeat(d2, log[0] ?? heavy)).toBeCloseTo(0.35);
  });
});
