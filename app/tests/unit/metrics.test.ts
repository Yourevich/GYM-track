import { describe, expect, it } from 'vitest';
import {
  best,
  bodyWeightAt,
  lastSession,
  METRICS,
  metricOf,
  oneRepMax,
  series,
  sessions,
  setCount,
  workoutTonnage,
} from '../../src/domain/metrics';
import { recordOf, recordsOf, savedRecordsOf } from '../../src/domain/records';
import { exerciseOf } from '../../src/domain/db';
import { allTypes, at, db, item, set, sets, workout } from '../fixtures/build';

describe('расчётный максимум', () => {
  it('один повтор — это сам вес', () => expect(oneRepMax(100, 1)).toBe(100));
  it('формула Эпли', () => expect(oneRepMax(90, 10)).toBeCloseTo(120));
  it('после 12 повторов не считается', () => expect(oneRepMax(60, 13)).toBe(0));
  it('без веса или повторов ноль', () => expect([oneRepMax(null, 5), oneRepMax(50, null)]).toEqual([0, 0]));
});

describe('тоннаж', () => {
  const body = [
    { t: at(12, 1), w: 80 },
    { t: at(12, 10), w: 82 },
  ];
  it('вес тела на дату', () => {
    const d = db([], body);
    expect([bodyWeightAt(d, at(11, 1)), bodyWeightAt(d, at(12, 5)), bodyWeightAt(d, at(12, 20))]).toEqual([80, 80, 82]);
    expect(bodyWeightAt(db([]), at(12, 5))).toBe(0);
  });
  it('разминка и несделанные подходы не считаются', () => {
    const w = workout(at(12, 5), [
      item('bench', [set({ w: 40, r: 10, k: 'w' }), ...sets([80, 5]), set({ w: 80, r: 5, done: false })]),
    ]);
    expect(workoutTonnage(db([w]), w)).toBe(400);
    expect(setCount(w)).toBe(1);
  });
  it('две гантели считаются дважды, к своему весу прибавляется тело', () => {
    const w = workout(at(12, 5), [item('dbbench', sets([20, 10])), item('pullup', [set({ w: 10, r: 5 })])]);
    expect(workoutTonnage(db([w], body), w)).toBe(400 + 450);
  });
  it('поддержка больше веса тела не даёт минус', () => {
    const w = workout(at(12, 5), [item('pullup', [set({ w: -30, r: 5 })])]);
    expect(workoutTonnage(db([w]), w)).toBe(0);
  });
});

describe('история упражнения', () => {
  const log = [
    workout(at(12, 1), [item('bench', sets([80, 5]))]),
    workout(at(12, 5), [item('squat', sets([100, 5]))]),
    workout(at(12, 8), [item('bench', sets([85, 5])), item('bench', sets([70, 10]))]),
  ];
  const d = db(log);
  it('собирает все подходы дня', () => {
    expect(sessions(d, 'bench').map((s) => s.sets.length)).toEqual([1, 2]);
  });
  it('последняя тренировка до даты и кроме указанной', () => {
    expect(lastSession(d, 'bench')?.t).toBe(at(12, 8));
    expect(lastSession(d, 'bench', at(12, 8))?.t).toBe(at(12, 1));
    expect(lastSession(d, 'bench', undefined, log[2]?.id)?.t).toBe(at(12, 1));
    expect(lastSession(d, 'row')).toBeNull();
  });
  it('лучший результат', () => {
    expect(best(d, 'bench', 'w')?.v).toBe(85);
    expect(best(d, 'bench', 'w', at(12, 8))?.v).toBe(80);
  });
  it('каждый показатель каждого типа считается и подписан', () => {
    const all = db(allTypes(), [{ t: at(1, 1), w: 80 }]);
    const text = ['bench', 'pullup', 'plank', 'wplank', 'run', 'farmer'].map((id) =>
      Object.keys(METRICS[exerciseOf(all, id).type]).map((key) => {
        const value = series(all, id, key)[0]?.v ?? 0;
        return metricOf(exerciseOf(all, id).type, key).format(value).replace(/\s/g, ' ');
      }),
    );
    expect(text).toEqual([
      ['101,3 кг', '80 кг', '1 200 кг', '15'],
      ['6', '10 кг', '6'],
      ['1:30', '1:30'],
      ['10 кг', '1:00'],
      ['5 км', '5:00 /км', '25:00'],
      ['30 кг', '20 м'],
    ]);
  });
  it('неизвестный показатель', () => {
    expect(series(d, 'bench', 'нет')).toEqual([]);
    expect(() => metricOf('wr', 'нет')).toThrow();
  });
});

describe('рекорды', () => {
  const old = workout(at(12, 1), [item('bench', sets([80, 5]))]);
  it('первая тренировка рекордом не считается', () => {
    expect(recordsOf(db([old]), old)).toEqual([]);
  });
  it('новый максимум и новый вес', () => {
    const w = workout(at(12, 8), [item('bench', sets([82.5, 5], [90, 1]))]);
    const d = db([old, w]);
    expect(recordOf(d, w, 0, 0)).toMatchObject({ metric: 'orm', was: '93,3 кг' });
    expect(recordOf(d, w, 0, 1)).toMatchObject({ metric: 'w', value: '90 кг', was: '80 кг' });
    expect(savedRecordsOf(d, w).map((r) => r.metric)).toEqual(['orm', 'w']);
  });
  it('повтор своего же рекорда в этой тренировке не считается', () => {
    const w = workout(at(12, 8), [item('bench', sets([85, 5], [85, 5]))]);
    expect(recordOf(db([old, w]), w, 0, 1)).toBeNull();
  });
  it('разминка и несделанный подход не бывают рекордом', () => {
    const w = workout(at(12, 8), [item('bench', [set({ w: 100, r: 5, k: 'w' }), set({ w: 100, r: 5, done: false })])]);
    const d = db([old]);
    expect([recordOf(d, w, 0, 0), recordOf(d, w, 0, 1), recordOf(d, w, 5, 0)]).toEqual([null, null, null]);
  });
  it('в темпе бега лучше меньшее', () => {
    const slow = workout(at(12, 1), [item('run', [set({ d: 5, t: 1800 })])]);
    const fast = workout(at(12, 8), [item('run', [set({ d: 4, t: 1200 })])]);
    expect(recordsOf(db([slow, fast]), fast)).toMatchObject([{ metric: 'pace', value: '5:00 /км', was: '6:00 /км' }]);
  });
});
