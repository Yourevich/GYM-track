import type { Muscle } from '../domain/types';

export type Tab = 'train' | 'programs' | 'progress' | 'history' | 'data';
export type ProgressTab = 'over' | 'ex' | 'rec' | 'body';

export interface UiState {
  tab: Tab;
  /* Прогресс: период в днях (0 — всё время), вкладка, упражнение и показатель */
  per: number;
  sub: ProgressTab;
  ex: string | null;
  met: string | null;
  /* Открытая программа и запись истории */
  prog: string | null;
  view: string | null;
  /* Поиск упражнения */
  q: string;
  mus: Muscle | '';
  /* Сколько тренировок истории показано и показан ли в настройках вид рекорда */
  shown: number;
  previewRecord: boolean;
}

export const HISTORY_PORTION = 40;

/* Что открыто на экране. Не сохраняется */
export const ui: UiState = {
  tab: 'train',
  per: 91,
  sub: 'over',
  ex: null,
  met: null,
  prog: null,
  view: null,
  q: '',
  mus: '',
  shown: HISTORY_PORTION,
  previewRecord: false,
};

/* Когда человек последний раз менял подход: после этого градиент ещё пару секунд показывает вес, а не отдых */
let touchedAt = 0;
export const touch = (ago = 0): void => {
  touchedAt = Date.now() - ago;
};
export const touchedRecently = (): boolean => Date.now() - touchedAt <= 4000;
