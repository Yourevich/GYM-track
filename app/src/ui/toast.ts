import { must } from '../lib/dom';

const box = must('#toast');
let timer: ReturnType<typeof setTimeout> | undefined;

export function hideToast(): void {
  clearTimeout(timer);
  box.style.display = 'none';
}

export function toast(text: string, withUndo = false): void {
  clearTimeout(timer);
  box.textContent = text;
  if (withUndo) {
    const button = document.createElement('button');
    button.textContent = 'Вернуть';
    button.dataset.a = 'undo';
    box.append(button);
  }
  box.style.display = 'flex';
  timer = setTimeout(hideToast, withUndo ? 7000 : 3600);
}

/* Пока видна кнопка «Вернуть», второстепенные сообщения её не заменяют */
export const isUndoShown = (): boolean => box.style.display !== 'none' && !!box.querySelector('[data-a=undo]');
