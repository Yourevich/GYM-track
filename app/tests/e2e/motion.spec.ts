import { action, expect, tab, test } from './helpers';

test.use({ reducedMotion: 'no-preference' });

test('«Обзор»: показатели появляются при входе и приходят к точным числам', async ({ app }) => {
  await app.click(action('demo'));
  const texts = () => app.locator('#app .n').allTextContents();
  const waiting = app.locator('.reveal:not(.play)');
  /* Блоки ниже экрана ждут, пока до них долистают */
  await expect(waiting.first()).toBeAttached();
  await expect(async () => {
    await app.evaluate(() => scrollBy(0, 300));
    expect(await waiting.count()).toBe(0);
  }).toPass({ intervals: [60] });
  await app.waitForTimeout(1000);
  const shown = await texts();

  /* Перерисовка внутри раздела показывает числа сразу */
  await app.click(action('sub', 'rec'));
  await app.click(action('sub', 'over'));
  await expect(app.locator('.reveal')).toHaveCount(0);
  expect(shown).toEqual(await texts());

  /* Уход посреди анимации ничего не ломает, возврат запускает её заново */
  await tab(app, 'history');
  await tab(app, 'progress');
  await expect(app.locator('.reveal').first()).toBeAttached();
  await app.selectOption('#per', '0');
  await expect(app.locator('.reveal')).toHaveCount(0);
});
