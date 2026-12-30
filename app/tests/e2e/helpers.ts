import { expect, test as base, type Page } from '@playwright/test';
import { emptyData } from '../../src/domain/defaults';
import { KEY } from '../../src/storage/repository';
import type { AppData } from '../../src/domain/types';

/* Любая ошибка на странице или запрос наружу проваливает тест */
export const test = base.extend<{ app: Page }>({
  app: async ({ page, baseURL }, use) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('request', (request) => {
      if (/^https?:/.test(request.url()) && !request.url().startsWith(baseURL ?? '')) problems.push(request.url());
    });
    await open(page);
    await use(page);
    expect(problems).toEqual([]);
  },
});
export { expect };

export async function open(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page.locator('.nav button').first()).toBeVisible();
}

export const action = (name: string, value?: string): string =>
  `[data-a="${name}"]${value === undefined ? '' : `[data-v="${value}"]`}`;
export const tab = (page: Page, name: string): Promise<void> => page.click(`.nav [data-v=${name}]`);

export const saved = (page: Page): Promise<AppData> =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null') as never, KEY);

/* Записать текст в обе копии и открыть приложение заново */
export async function restart(page: Page, text: string): Promise<void> {
  await page.evaluate(
    async ([key = '', value = '']) => {
      localStorage.setItem(key, value);
      await new Promise<void>((resolve) => {
        const request = indexedDB.open(key, 1);
        request.onsuccess = () => {
          const transaction = request.result.transaction('s', 'readwrite');
          transaction.objectStore('s').put(value, 'S');
          transaction.oncomplete = () => {
            request.result.close();
            resolve();
          };
        };
      });
    },
    [KEY, text],
  );
  await open(page);
}

const DAY = 864e5;
const done = { t: null, d: null, k: 'n', e: null, done: true, at: null };
/* Верх и низ, по 4 подхода на упражнение, каждые два дня до вчера */
export function history(count: number): string {
  const log = Array.from({ length: count }, (_, i) => {
    const start = Date.now() - (count - i) * 2 * DAY;
    const items = ['bench', 'row', 'squat', 'pullup', 'dbcurl'].map((ex) => ({
      ex,
      note: '',
      plan: { sets: 4, lo: 6, hi: 8, rest: 120 },
      sets: Array.from({ length: 4 }, (_, k) => ({ ...done, w: 60 + (i % 40), r: 8 - (k % 2) })),
    }));
    return { id: `h${i}`, start, end: start + 4e6, name: 'Тренировка', prog: null, day: null, note: '', items };
  });
  return JSON.stringify({
    v: 1,
    ts: Date.now(),
    ex: [],
    prog: [],
    act: null,
    log,
    cur: null,
    body: [],
    set: emptyData().set,
  });
}
