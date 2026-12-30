import { must } from '../lib/dom';
import { html } from '../lib/html';
import { store } from '../state/store';
import { brokenText } from '../storage/repository';

/* Есть ли отложенные повреждённые данные, которые ещё не забрали */
let hasBroken = false;
export async function checkBroken(): Promise<void> {
  hasBroken = !!(await brokenText());
}
export const hideBroken = (): void => {
  hasBroken = false;
};

type Link = readonly [action: string, label: string];

function content(): { text: string; links: Link[] } | null {
  if (store.isDemo) {
    return {
      text: 'Это пример с выдуманными данными. Твои записи не затронуты.',
      links: [['undemo', 'Закрыть пример']],
    };
  }
  if (store.locked === 'newer') {
    return {
      text: 'Записи сделаны в более новой версии GYM. Здесь их можно только смотреть, пока приложение не обновится.',
      links: [['reload', 'Обновить']],
    };
  }
  if (store.locked === 'broken' || hasBroken) {
    const links: Link[] = [['savebroken', 'Скачать их']];
    if (!store.locked) links.push(['dropbroken', 'Больше не нужны']);
    return { text: 'Прежние записи не удалось прочитать. Они отложены, а не удалены.', links };
  }
  if (store.unsaved) {
    return {
      text: 'Браузер не даёт сохранять данные. Сохрани копию, прежде чем закрыть страницу.',
      links: [['backup', 'Сохранить копию']],
    };
  }
  return null;
}

export function drawBanner(): void {
  const shown = content();
  must('#demo').innerHTML = shown
    ? html`<div class="demo"><div class="in"><span>${shown.text}</span>
        ${shown.links.map(([a, label]) => `<button class="link" data-a="${a}">${label}</button>`)}</div></div>`
    : '';
}
