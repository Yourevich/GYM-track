import type { AppData, RO } from '../domain/types';
import { store, subscribe, type Draft } from './store';

type Restore = (draft: Draft) => void;

let restore: Restore | null = null;
let notify: (text: string) => void = () => undefined;

/* Кто покажет сообщение с кнопкой «Вернуть» */
export const setUndoNotifier = (show: (text: string) => void): void => {
  notify = show;
};

/* Удаление без лишних вопросов. back возвращает только то, что убрало это действие,
   поэтому изменения, сделанные после него, не пропадают */
export function undoable(text: string, change: (draft: Draft) => void, back: Restore): void {
  store.update(change);
  restore = back;
  notify(text);
}

/* Для действий, которые меняют сразу всё: загрузка копии и удаление всех данных */
export function undoableAll(text: string, change: (draft: Draft) => void): void {
  const before = structuredClone(store.data) as AppData;
  undoable(text, change, (d) => {
    const { log, body, ex, prog, act, cur, set } = before;
    Object.assign(d, { log, body, ex, prog, act, cur, set });
  });
}

export const canUndo = (): boolean => restore !== null;
export const forgetUndo = (): void => {
  restore = null;
};

export function undo(): void {
  const back = restore;
  restore = null;
  if (back) store.update(back);
}

/* Вернуть элемент туда, где он был, даже если список с тех пор стал короче */
export function insertBack<T>(list: T[], index: number, item: RO<T> | T): void {
  list.splice(Math.min(index, list.length), 0, item as T);
}

subscribe('external', forgetUndo);
