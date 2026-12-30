import { action, expect, history, open, restart, saved, tab, test } from './helpers';

test('каждый раздел открывается и помещается на экран', async ({ app }) => {
  for (const [width, height] of [
    [360, 640],
    [1280, 800],
  ] as const) {
    await app.setViewportSize({ width, height });
    await tab(app, 'data');
    await app.click(action('demo'));
    for (const name of ['train', 'programs', 'progress', 'history', 'data']) {
      await tab(app, name);
      await expect(app.locator('h1').first()).toBeVisible();
      expect(await app.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    }
    await app.click(action('undemo'));
  }
});

test('графики, рекорды и периоды', async ({ app }) => {
  await app.click(action('demo'));
  await expect(app.locator('.chart svg').first()).toBeVisible();
  await app.selectOption('#per', '0');
  await app.click(action('sub', 'ex'));
  await app.selectOption('#exs', 'bench');
  await expect(app.locator(action('met'))).toHaveCount(4);
  const chart = app.locator('.chart svg');
  await chart.hover();
  await expect(app.locator('#tip')).toContainText('кг');
  await app.click(action('sub', 'rec'));
  await expect(app.locator('.li.record').first()).toBeVisible();
  await app.click(action('undemo'));
  await expect(app.locator('h1')).toHaveText('Собери первую тренировку');
});

test('конструктор программ', async ({ app }) => {
  await app.click(action('newprog'));
  await app.fill('#pname', 'Моя');
  await app.click(action('pickday'));
  await app.fill('#pq', 'жим лёжа');
  await app.click(action('picked', 'bench'));
  await app.locator('.nums input').nth(1).fill('15');
  await app.locator('.nums input').nth(1).press('Tab');
  await expect(app.locator('.nums input').nth(2)).toHaveValue('15');
  await app.click(action('dmenu'));
  await app.click(action('dupday'));
  const { prog, act } = await saved(app);
  expect(prog[0]).toMatchObject({
    id: act,
    name: 'Моя',
    days: [{ items: [{ lo: 15, hi: 15 }] }, { name: 'День 1, копия' }],
  });
});

test('история показывается порциями', async ({ app }) => {
  await restart(app, history(150));
  await tab(app, 'history');
  const rows = app.locator(action('view'));
  const first = await rows.count();
  expect(first).toBeGreaterThanOrEqual(40);
  expect(first).toBeLessThan(80);
  await app.click(action('morehist'));
  expect(await rows.count()).toBeGreaterThan(first);
  while (await app.locator(action('morehist')).count()) await app.click(action('morehist'));
  await expect(rows).toHaveCount(150);
});

test('настройки сохраняются', async ({ app }) => {
  await tab(app, 'data');
  await app.click(action('look', 'dark'));
  await expect(app.locator('html')).toHaveAttribute('data-look', 'dark');
  await app.click(action('hue', 'aurora'));
  await app.fill('#s-goal', '4');
  await app.fill('#s-rest', '230');
  await app.press('#s-rest', 'Tab');
  await expect(app.locator('#s-rest')).toHaveValue('2:30');
  await expect(app.getByText(/^Версия \d+\.\d+\.\d+$/)).toBeVisible();
  await open(app);
  expect((await saved(app)).set).toMatchObject({ look: 'dark', hue: 'aurora', goal: 4, rest: 150 });
  await app.goBack().catch(() => null);
});

test('без интернета открывается то же приложение', async ({ app }) => {
  await app.click(action('tpl', 'ul'));
  await app.evaluate(() => navigator.serviceWorker.ready);
  await app.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await app.context().setOffline(true);
  await app.reload();
  await expect(app.locator(`${action('start')}.big`)).toBeVisible();
  await app.context().setOffline(false);
});
