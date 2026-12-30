import { createDb } from '../../domain/db';
import { emptyData } from '../../domain/defaults';
import type { AppData } from '../../domain/types';
import { isoDate } from '../../lib/dates';
import { inputValue, must } from '../../lib/dom';
import { plural, workouts } from '../../lib/format';
import { esc, html } from '../../lib/html';
import { copyText, saveFile } from '../../platform/files';
import { store } from '../../state/store';
import { undoableAll } from '../../state/undo';
import { createBackup, mergeBackup, readBackup } from '../../storage/backup';
import { toCsv } from '../../storage/csv';
import { registerActions } from '../../ui/actions';
import { button } from '../../ui/components';
import { closeSheet, openSheet } from '../../ui/sheet';
import { toast } from '../../ui/toast';

const NOT_SAVED = 'Файл не сохранён. Можно скопировать данные текстом.';

async function saveBackup(): Promise<void> {
  const name = `gym-${isoDate(Date.now())}.json`;
  if (!(await saveFile(name, createBackup(store.own), 'application/json'))) {
    toast(NOT_SAVED);
    return;
  }
  store.markBackup();
  toast('Копия сохранена');
}

async function copyBackup(): Promise<void> {
  const text = createBackup(store.own);
  if (await copyText(text)) {
    store.markBackup();
    toast('Данные скопированы. Вставь их в заметку или письмо себе.');
    return;
  }
  openSheet('Скопируй текст', `<textarea class="f copy" id="cpt" readonly>${esc(text)}</textarea>`);
  must<HTMLTextAreaElement>('#cpt').select();
}

async function saveCsv(): Promise<void> {
  const { log, body, ex } = store.own;
  const name = `gym-${isoDate(Date.now())}.csv`;
  if (!(await saveFile(name, toCsv(createDb(log, body, ex)), 'text/csv'))) toast(NOT_SAVED);
}

/* Копия, которую уже прочитали, но ещё не загрузили */
let pending: AppData | null = null;

function offerImport(text: string): void {
  const copy = readBackup(text);
  if (copy.status === 'newer') {
    toast('Копия сделана в более новой версии GYM. Сначала обнови приложение.');
    return;
  }
  if (copy.status !== 'ok') {
    toast('Не похоже на копию GYM. Проверь файл.');
    return;
  }
  pending = copy.data;
  const n = pending.prog.length;
  openSheet(
    'Загрузить копию',
    html`
      <p>В копии ${workouts(pending.log.length)} и ${n} ${plural(n, 'программа', 'программы', 'программ')}.</p>
      ${button('impmerge', '', 'Добавить к моим данным', 'p big')}
      ${button('impall', '', 'Заменить всё копией', 'big')}`,
  );
}

/* Копия загружается в свои данные, поэтому пример сначала закрывается */
function takePending(): AppData | null {
  const copy = pending;
  pending = null;
  closeSheet();
  if (copy) store.closeDemo();
  return copy;
}

registerActions({
  backup: saveBackup,
  copyb: copyBackup,
  csv: saveCsv,
  import: () => must('#file').click(),
  paste: () =>
    openSheet(
      'Вставить копию',
      html`<label class="l">Текст копии<textarea class="f paste" id="ipt"></textarea></label>
        ${button('paste2', '', 'Продолжить', 'p big')}`,
    ),
  paste2: () => offerImport(inputValue('#ipt')),
  impall: () => {
    const copy = takePending();
    if (!copy) return;
    const { ex, prog, act, log, cur, body, set } = copy;
    undoableAll('Данные заменены копией', (d) => Object.assign(d, { ex, prog, act, log, cur, body, set }));
  },
  impmerge: () => {
    const copy = takePending();
    if (!copy) return;
    undoableAll('Копия добавлена', (d) => {
      Object.assign(d, mergeBackup(store.own, copy));
      d.act ??= d.prog[0]?.id ?? null;
    });
  },
  wipe: () => {
    if (store.isDemo) {
      toast('Сейчас открыт пример. Закрой его, чтобы удалить свои данные.');
      return;
    }
    openSheet(
      'Удалить все данные?',
      html`
        <p>Исчезнут тренировки, программы, замеры и свои упражнения. Лучше сначала сохранить копию.</p>
        ${button('backup', '', 'Сохранить копию', 'p big')}${button('wipe2', '', 'Удалить всё', 'big')}`,
    );
  },
  wipe2: () => {
    closeSheet();
    if (store.isDemo) return;
    const { ex, prog, act, log, cur, body, set } = emptyData();
    undoableAll('Все данные удалены', (d) => Object.assign(d, { ex, prog, act, log, cur, body, set }));
  },
});

must<HTMLInputElement>('#file').addEventListener('change', (event) => {
  const input = event.currentTarget as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (file) void file.text().then(offerImport);
});
