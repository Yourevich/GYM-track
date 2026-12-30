import { describe, expect, it } from 'vitest';
import { emptyData } from '../../src/domain/defaults';
import { createBackup, mergeBackup, readBackup } from '../../src/storage/backup';
import { toCsv } from '../../src/storage/csv';
import { normalize } from '../../src/storage/normalize';
import { serialize } from '../../src/storage/serialize';
import { parseData } from '../../src/storage/version';
import { allTypes, appData, at, db, item, sets, workout } from '../fixtures/build';

const current = {
  ...workout(at(12, 30), [item('bench', sets([80, 8]))]),
  edit: false,
  xi: 0,
  si: 0,
  re: null,
  rt: null,
  sw: null,
};
const full = () => {
  const program = {
    id: 'p1',
    name: 'П',
    days: [{ id: 'd1', name: 'День', items: [{ ex: 'bench', sets: 3, lo: 6, hi: 8, rest: 120 }] }],
  };
  return appData({ log: allTypes(), body: [{ t: at(12, 1), w: 80 }], cur: current, prog: [program], act: 'p1' });
};

describe('формат записей v:1', () => {
  it('состав полей не меняется', () => {
    expect(Object.keys(emptyData())).toEqual(['v', 'ts', 'ex', 'prog', 'act', 'log', 'cur', 'body', 'set']);
    expect(Object.keys(JSON.parse(serialize(full())) as object)).toEqual(Object.keys(emptyData()));
  });
  it('быстрая запись даёт то же, что обычный JSON', () => {
    const data = full();
    expect(serialize(data)).toBe(JSON.stringify(data));
    const next = { ...data, log: [...data.log, workout(at(12, 5), [])], cur: null };
    expect(serialize(next)).toBe(JSON.stringify(next));
  });
  it('запись и чтение ничего не теряют', () => {
    const data = full();
    expect(normalize(JSON.parse(serialize(data)))).toEqual(data);
  });
});

describe('чтение', () => {
  it('пустое, повреждённое, чужое и более новое', () => {
    expect(parseData(null).status).toBe('empty');
    expect(parseData('{"v":1,"log":[').status).toBe('broken');
    expect(parseData('{"a":1}').status).toBe('broken');
    expect(parseData('[]').status).toBe('broken');
    expect(parseData('{"v":2,"log":[]}').status).toBe('newer');
    expect(parseData('{"log":[]}').status).toBe('ok');
  });
  it('приводит в порядок странные значения', () => {
    const data = normalize({
      log: [
        { start: '5', items: [{ ex: 'bench', plan: { sets: 99 }, sets: [{ w: '80', r: 'x', k: '?', done: 1 }, 3] }] },
        null,
      ],
      ex: [
        { id: 'a', type: 'wr', mus: '?', eq: '?', sec: ['chest', '?'] },
        { id: 'b', type: '?' },
      ],
      prog: [{ id: 'p', days: [{ id: 'd', items: [{ ex: 'bench' }] }] }],
      act: 'нет',
      cur: { items: [], xi: '1' },
      body: [{ t: 1, w: 80 }, { t: 2 }],
      set: { goal: 99, plates: [5, -1, 'x', 20], look: 'x', hue: 'lime', auto: false },
    });
    expect(data.log[0]?.items[0]).toMatchObject({ plan: { sets: 20, lo: 1, hi: 1, rest: 120 } });
    expect(data.log[0]?.items[0]?.sets).toEqual([
      { w: 80, r: null, t: null, d: null, k: 'n', e: null, done: true, at: null },
    ]);
    expect(data.ex).toEqual([
      { id: 'a', name: 'Без названия', type: 'wr', mus: 'chest', eq: 'other', sec: ['chest'], x2: false, step: 2.5 },
    ]);
    expect(data.act).toBe('p');
    expect(data.cur?.xi).toBe(1);
    expect(data.body).toEqual([{ t: 1, w: 80 }]);
    expect(data.set).toMatchObject({ goal: 7, plates: [20, 5], look: 'auto', hue: 'lime', auto: false, snd: true });
    expect(normalize(null)).toEqual(emptyData());
  });
});

describe('копия', () => {
  it('читается обратно', () => {
    const data = full();
    expect(readBackup(createBackup(data))).toEqual({ status: 'ok', data });
  });
  it('добавляется без повторов, своё важнее', () => {
    const own = full();
    const mine = own.log[0];
    const other = workout(at(11, 1), []);
    const copy = appData({
      log: [other, { ...(mine ?? other), name: 'чужое имя' }],
      body: [
        { t: at(12, 1, 20), w: 99 },
        { t: at(11, 1), w: 79 },
      ],
    });
    const merged = mergeBackup(own, copy);
    expect(merged.log).toEqual([other, mine]);
    expect(merged.body.map((b) => b.w)).toEqual([79, 80]);
    expect(merged.prog).toEqual(own.prog);
  });
});

describe('таблица CSV', () => {
  const rows = (text: string) =>
    text
      .slice(1)
      .split('\r\n')
      .map((row) => row.split(';').map((x) => x.slice(1, -1)));
  it('К12: у дистанции есть единица', () => {
    const table = rows(toCsv(db(allTypes())));
    const [distance, unit] = ['Дистанция', 'Единица'].map((name) => table[0]?.indexOf(name) ?? -1);
    const cells = table.slice(1).map((row) => [row[distance ?? 0], row[unit ?? 0]]);
    expect(cells.slice(-2)).toEqual([
      ['5', 'км'],
      ['20', 'м'],
    ]);
    expect(cells[0]).toEqual(['', '']);
  });
  it('не даёт тексту стать формулой', () => {
    const text = toCsv(db([workout(at(12, 1), [item('bench', sets([82.5, 8]))], { name: '=1+1' })]));
    expect(text).toContain(`"'=1+1"`);
    expect(text).toContain('"82,5"');
  });
});
