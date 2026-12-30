import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addDays, ago, daysBetween, formatDate, formatDateLong, isoDate, startOfWeek } from '../../src/lib/dates';
import { countUp } from '../../src/lib/count';
import { capitalize, duration, kg, minutes, num, plural, setsWord, tons, workouts } from '../../src/lib/format';
import { esc, html } from '../../src/lib/html';
import { uid } from '../../src/lib/id';
import { move } from '../../src/lib/list';
import { parseDuration, parseNumber } from '../../src/lib/parse';
import { at, NOW } from '../fixtures/build';

describe('разбор ввода', () => {
  it.each([
    ['82,5', 82.5],
    ['1 200', 1200],
    ['−10', -10],
    ['abc', null],
    ['', null],
    [7, 7],
  ])('число %j', (text, value) => {
    expect(parseNumber(text)).toBe(value);
  });
  it.each([
    ['90', 90],
    ['130', 90],
    ['1:30', 90],
    ['25.30', 1530],
    ['10500', 3900],
    ['1:05:00', 3900],
    ['5', 5],
    ['', null],
    ['мин', null],
  ])('время %j', (text, value) => {
    expect(parseDuration(text)).toBe(value);
  });
});

describe('формат', () => {
  it('склоняет', () => {
    const word = (n: number): string => plural(n, 'день', 'дня', 'дней');
    expect([1, 2, 5, 11, 12, 21, 22, 25, 111].map(word)).toEqual([
      'день',
      'дня',
      'дней',
      'дней',
      'дней',
      'день',
      'дня',
      'дней',
      'дней',
    ]);
    expect(workouts(3)).toBe('3 тренировки');
    expect(setsWord(1)).toBe('1 подход');
  });
  it('числа и единицы', () => {
    expect(num(82.55)).toBe('82,6');
    expect(num(null)).toBe('0');
    expect(kg(82.25, 2)).toBe('82,25 кг');
    expect(tons(9999)).toMatch(/^9\s999 кг$/);
    expect(tons(12340)).toBe('12,3 т');
    expect(capitalize('декабрь')).toBe('Декабрь');
  });
  it('время', () => {
    expect(duration(65)).toBe('1:05');
    expect(duration(3905)).toBe('1:05:05');
    expect(duration(null)).toBe('0:00');
    expect(minutes(45 * 6e4)).toBe('45 мин');
    expect(minutes(65 * 6e4)).toBe('1 ч 5 мин');
  });
});

describe('даты', () => {
  beforeEach(() => void vi.useFakeTimers({ now: NOW }));
  afterEach(() => void vi.useRealTimers());
  it('неделя начинается с понедельника', () => {
    expect(startOfWeek(NOW)).toBe(at(12, 28, 0));
    expect(startOfWeek(at(12, 27))).toBe(at(12, 21, 0));
  });
  it('сдвиг и разница в днях', () => {
    expect(addDays(at(12, 31), 1)).toBe(+new Date(2027, 0, 1, 12));
    expect(daysBetween(at(12, 30, 1), at(12, 29, 23))).toBe(1);
  });
  it('слова', () => {
    expect(ago(NOW)).toBe('сегодня');
    expect(ago(at(12, 29))).toBe('вчера');
    expect(ago(at(12, 25))).toBe('5 дней назад');
    expect(ago(at(12, 1))).toBe('1 декабря');
    expect(formatDate(at(12, 1))).toBe('1 дек.');
    expect(formatDateLong(+new Date(2025, 4, 9))).toBe('9 мая 2025');
    expect(isoDate(at(1, 5))).toBe('2026-01-05');
  });
});

describe('разметка', () => {
  it('экранирует чужой текст', () => {
    expect(esc('<b>"\'&')).toBe('&#60;b&#62;&#34;&#39;&#38;');
    expect(esc(null)).toBe('');
  });
  it('убирает отступы шаблона, но не трогает значения', () => {
    expect(html`
      <p>${'a\n  b'}</p>
      ${[1, 2].map((x) => `<i>${x}</i>`)}${null}${false}`).toBe('<p>a\n  b</p><i>1</i><i>2</i>');
  });
});

it('move меняет соседей и не выходит за край', () => {
  const list = [1, 2, 3];
  move(list, 0, 1);
  move(list, 2, 1);
  move(list, 0, -1);
  expect(list).toEqual([2, 1, 3]);
});
it('uid не повторяется', () => {
  expect(new Set(Array.from({ length: 200 }, uid)).size).toBe(200);
});

describe('countUp', () => {
  it('в конце даёт исходный текст', () => {
    for (const text of ['1\u00a0234', '12,4 т', '1 ч 5 мин', '1:05']) expect(countUp(text, 1)).toBe(text);
  });
  it('по пути сохраняет вид числа', () => {
    expect(countUp('12,4 т', 0)).toBe('0 т');
    expect(countUp('12,4 т', 0.5)).toBe('6,2 т');
    expect(countUp(num(12000), 0.5)).toBe(num(6000));
    expect(countUp('1 ч 40 мин', 0.5)).toBe('1 ч 20 мин');
    expect(countUp('2:10', 0.5)).toBe('1:05');
  });
});
