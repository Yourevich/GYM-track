import { action, expect, history, open, restart, saved, tab, test } from './helpers';

test('тренировка по программе: запись, подсказки, итог, правка', async ({ app }) => {
  await app.click(action('tpl', 'ul'));
  await app.click(`${action('start')}.big`);
  await app.fill('#in-w', '80');
  await app.fill('#in-r', '8');
  await app.press('#in-r', 'Enter');
  await expect(app.locator('#rest .rest')).toBeVisible();
  const { cur } = await saved(app);
  expect(cur?.items[0]?.sets.map((s) => s.w)).toEqual(cur?.items[0]?.sets.map(() => 80));
  expect(cur?.si).toBe(1);

  /* Перезагрузка посреди тренировки ничего не теряет */
  await open(app);
  await expect(app.locator('#in-w')).toHaveValue('80');
  await expect(app.locator('#rest .rest')).toBeVisible();
  await app.click(`.focus ${action('step', 'w')}[data-d="1"]`);
  await expect(app.locator('#in-w')).toHaveValue('82,5');
  await app.click(`.focus ${action('done')}`);

  await app.click(action('finish'));
  await app.fill('#fn', 'Верх <b>');
  await app.click(action('savelog'));
  await expect(app.locator('h1')).toHaveText('Верх <b>');
  const { log, cur: closed } = await saved(app);
  expect(closed).toBeNull();
  expect(log[0]?.items[0]?.sets.map((s) => [s.w, s.r])).toEqual([
    [80, 8],
    [82.5, 8],
  ]);
  expect(Object.keys(log[0] ?? {})).not.toContain('xi');

  await app.click(action('editlog'));
  await app.fill('#in-r', '9');
  await app.click(action('finish'));
  await app.fill('#fm', '75');
  await app.click(action('savelog'));
  const edited = (await saved(app)).log[0];
  expect(edited?.items[0]?.sets[0]?.r).toBe(9);
  expect((edited?.end ?? 0) - (edited?.start ?? 0)).toBe(75 * 6e4);
});

test('рекорд показывается в тренировке и в истории', async ({ app }) => {
  await restart(app, history(3));
  await app.locator(action('empty')).first().click();
  await app.locator(action('additem')).last().click();
  await app.click(action('picked', 'bench'));
  await app.fill('#in-w', '100');
  await app.click(`.focus ${action('done')}`);
  await expect(app.locator('#toast')).toContainText('Рекорд!');
  await app.click(action('finish'));
  await app.click(action('savelog'));
  await expect(app.locator('.records')).toContainText('расчётный 1пм, было 78,5 кг');
});

test('каждый тип упражнений записывается', async ({ app }) => {
  await app.locator(action('empty')).click();
  const values = { bench: 'wr', pullup: 'r', plank: 't', wplank: 'wt', run: 'dt', farmer: 'wd' };
  for (const [id, fields] of Object.entries(values)) {
    await app.locator(action('additem')).last().click();
    await app.click(action('picked', id));
    for (const field of fields) await app.fill(`#in-${field}`, field === 't' ? '130' : '12');
    await app.click(`.focus ${action('done')}`);
  }
  await expect(app.locator('.xt .d')).toHaveCount(6);
  /* Без повторов подход не записывается */
  await app.click('#xt0');
  await app.fill('#in-r', '');
  await app.click(`.focus ${action('done')}`);
  await expect(app.locator('#toast')).toHaveText('Укажи повторы');
  await expect(app.locator('#in-r')).toBeFocused();
});

test('прошлая тренировка записывается задним числом', async ({ app }) => {
  await restart(app, history(2));
  await tab(app, 'history');
  await app.click(action('past'));
  await app.fill('#pd', '2025-05-09');
  await app.click(action('past2', ''));
  await app.locator(action('additem')).last().click();
  await app.click(action('picked', 'bench'));
  await app.fill('#in-w', '50');
  await app.click(`.focus ${action('done')}`);
  await expect(app.locator('#rest')).toBeEmpty();
  await app.click(action('finish'));
  await app.click(action('savelog'));
  await expect(app.locator('.hero')).toContainText('9 мая 2025');
  expect((await saved(app)).log[0]?.items[0]?.ex).toBe('bench');
});
