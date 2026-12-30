import { readFileSync } from 'node:fs';
import { action, expect, history, open, restart, saved, tab, test } from './helpers';

/* По одному тесту на каждую ошибку Д1–Д7 из аудита */

test('Д1: копия, загруженная при открытом примере, попадает в свои данные', async ({ app }) => {
  await app.click(action('demo'));
  await tab(app, 'data');
  await app.click(action('paste'));
  await app.fill('#ipt', history(3));
  await app.click(action('paste2'));
  await app.click(action('impall'));
  await expect(app.locator('#demo')).toBeEmpty();
  expect((await saved(app)).log).toHaveLength(3);
  await open(app);
  expect((await saved(app)).log).toHaveLength(3);
});

test('Д2: при открытом примере копируются свои данные', async ({ app }) => {
  await restart(app, history(3));
  await tab(app, 'data');
  await app.click(action('demo'));
  await tab(app, 'data');
  await expect(app.getByText('Записано тренировок: 3.')).toBeVisible();
  const [file] = await Promise.all([app.waitForEvent('download'), app.click(action('backup'))]);
  const copy = JSON.parse(readFileSync(await file.path(), 'utf8')) as { log: { id: string }[] };
  expect(copy.log.map((w) => w.id)).toEqual(['h0', 'h1', 'h2']);
  const [table] = await Promise.all([app.waitForEvent('download'), app.click(action('csv'))]);
  expect(readFileSync(await table.path(), 'utf8').split('\r\n')).toHaveLength(1 + 3 * 5 * 4);
  await app.click(action('wipe'));
  await expect(app.locator('#toast')).toContainText('открыт пример');
  expect((await saved(app)).log).toHaveLength(3);
});

test('Д3: повреждённые данные откладываются, о них сказано, их можно скачать', async ({ app }) => {
  await restart(app, '{"v":1,"log":[{"id":"x"');
  await expect(app.locator('#demo')).toContainText('не удалось прочитать');
  await app.click(action('tpl', 'ul'));
  await open(app);
  const [file] = await Promise.all([app.waitForEvent('download'), app.click(action('savebroken'))]);
  expect(readFileSync(await file.path(), 'utf8')).toBe('{"v":1,"log":[{"id":"x"');
  await app.click(action('dropbroken'));
  await expect(app.locator('#demo')).toBeEmpty();
  await open(app);
  await expect(app.locator('#demo')).toBeEmpty();
  expect((await saved(app)).prog).toHaveLength(1);
});

test('Д3: если испорчена одна копия, берётся вторая', async ({ app }) => {
  await restart(app, history(3));
  await app.evaluate(() => localStorage.setItem('podhod.v1', '{"v":1,'));
  await open(app);
  await expect(app.locator('#demo')).toBeEmpty();
  await tab(app, 'history');
  await expect(app.locator(action('view'))).toHaveCount(3);
});

test('Д4: данные более новой версии открываются только для просмотра', async ({ app }) => {
  const text = JSON.stringify({ ...(JSON.parse(history(2)) as object), v: 2, cycles: [1] });
  await restart(app, text);
  await expect(app.locator('#demo')).toContainText('более новой версии');
  await tab(app, 'data');
  await app.click(action('tog', 'snd'));
  await expect(app.locator('#toast')).toContainText('только смотреть');
  await tab(app, 'train');
  await app.locator(action('empty')).first().click();
  expect(await app.evaluate(() => localStorage.getItem('podhod.v1'))).toBe(text);
  await tab(app, 'data');
  await app.click(action('paste'));
  await app.fill('#ipt', text);
  await app.click(action('paste2'));
  await expect(app.locator('#toast')).toContainText('более новой версии');
});

test('Д5: «Вернуть» работает после других изменений и не отменяет их', async ({ app }) => {
  await app.click(action('tpl', 'ul'));
  await app.click(`${action('start')}.big`);
  await app.click(`.focus ${action('done')}`);
  const before = (await saved(app)).cur;
  await app
    .locator(`${action('smenu')}.ic`)
    .nth(1)
    .click();
  await app.click(action('rmset'));
  await app.click(action('rest', '30'));
  await app.fill('#in-w', '77');
  await app.click(`#toast ${action('undo')}`);
  const after = (await saved(app)).cur;
  expect(after?.items[0]?.sets).toHaveLength(before?.items[0]?.sets.length ?? 0);
  expect(after?.items[0]?.sets[2]?.w).toBe(77);
  expect(after?.re).toBeGreaterThan(before?.re ?? 0);
});

test('Д5: конец отдыха не убирает кнопку «Вернуть»', async ({ app }) => {
  await app.click(action('tpl', 'ul'));
  await app.click(`${action('start')}.big`);
  await app.click(`.focus ${action('done')}`);
  for (let i = 0; i < 20 && (await app.locator('#rest .rest').count()); i++) {
    const left = await app.locator('#rest .n').textContent();
    if (left && /^0:[01]\d$/.test(left)) break;
    await app.click(action('rest', '-15'));
  }
  await app
    .locator(`${action('smenu')}.ic`)
    .nth(1)
    .click();
  await app.click(action('rmset'));
  if (await app.locator('#rest .rest').count()) await app.click(action('rest', '-15'));
  await expect(app.locator('#rest')).toBeEmpty();
  await expect(app.locator(`#toast ${action('undo')}`)).toBeVisible();
});

test('Д6: «Вернуть» не стирает сделанное в другой вкладке', async ({ app }) => {
  await app.click(action('tpl', 'ul'));
  const other = await app.context().newPage();
  await open(other);
  await tab(app, 'programs');
  await app.click(action('pmenu'));
  await app.click(action('delprog'));
  await expect(app.locator(`#toast ${action('undo')}`)).toBeVisible();
  await other.locator(action('empty')).first().click();
  await expect(app.locator(`#toast ${action('undo')}`)).toBeHidden();
  expect((await saved(app)).cur).not.toBeNull();
});

test('Д7: если не сохранилось нигде, об этом сказано, а копию можно сделать', async ({ app }) => {
  await app.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('нет места', 'QuotaExceededError');
    };
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const put = IDBObjectStore.prototype.put;
    /* Запись начинается успешно, но обрывается позже */
    IDBObjectStore.prototype.put = function (...args) {
      const request = put.apply(this, args);
      this.transaction.abort();
      return request;
    };
  });
  await app.click(action('tpl', 'ul'));
  await expect(app.locator('#demo')).toContainText('не даёт сохранять');
  const [file] = await Promise.all([app.waitForEvent('download'), app.click(`#demo ${action('backup')}`)]);
  expect((JSON.parse(readFileSync(await file.path(), 'utf8')) as { prog: unknown[] }).prog).toHaveLength(1);
});

test('каждое удаление можно вернуть', async ({ app }) => {
  await restart(app, history(3));
  const undo = async (): Promise<void> => app.click(`#toast ${action('undo')}`);
  const same = async (change: () => Promise<void>): Promise<void> => {
    const strip = async () => ({ ...(await saved(app)), ts: 0 });
    const before = await strip();
    await change();
    expect(await strip()).not.toEqual(before);
    await undo();
    expect(await strip()).toEqual(before);
  };
  await tab(app, 'history');
  await app.locator(action('view')).nth(1).click();
  await same(() => app.click(action('dellog')));
  await tab(app, 'programs');
  await app.click(action('tpl', 'ul'));
  await same(() => app.locator(action('irm')).nth(1).click());
  await same(async () => {
    await app.locator(action('dmenu')).nth(1).click();
    await app.click(action('delday'));
  });
  await same(async () => {
    await app.click(action('pmenu'));
    await app.click(action('delprog'));
  });
  await app.click(action('newex'));
  await app.fill('#xn', 'Своё');
  await app.click(action('saveex'));
  await tab(app, 'programs');
  await same(async () => {
    await app.click(action('editex'));
    await app.click(action('delex'));
  });
  await tab(app, 'progress');
  await app.click(action('sub', 'body'));
  await app.fill('#bw', '81,5');
  await app.click(action('addbw'));
  await same(() => app.click(action('rmbw')));
  await tab(app, 'train');
  await app.click(`${action('start')}.big`);
  await same(async () => {
    await app.click(action('imenu'));
    await app.click(action('rmitem'));
  });
  await same(async () => {
    await app.dispatchEvent(action('wmenu'), 'click');
    await app.click(action('discard'));
  });
  await tab(app, 'data');
  await same(async () => {
    await app.click(action('wipe'));
    await app.click(action('wipe2'));
  });
});
