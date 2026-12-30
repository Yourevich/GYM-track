import { must } from '../lib/dom';
import { esc, html } from '../lib/html';
import { iconButton } from './components';

const dialog = must<HTMLDialogElement>('#dlg');

/* Окно поверх экрана. body — готовая разметка */
export function openSheet(title: string, body: string): void {
  dialog.innerHTML = html`
    <div class="dh"><h2 id="dlgt">${esc(title)}</h2>${iconButton('close', '', 'x', 'Закрыть')}</div>
    <div class="db">${body}</div>`;
  if (!dialog.open) dialog.showModal();
}

export function closeSheet(): void {
  if (dialog.open) dialog.close();
}
export const isSheetOpen = (): boolean => dialog.open;

dialog.addEventListener('click', (event) => {
  if (event.target === dialog) closeSheet();
});
