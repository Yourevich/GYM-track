import type { Tab } from '../state/ui-state';

export const TABS: readonly (readonly [Tab, string])[] = [
  ['train', 'Сегодня'],
  ['programs', 'Программы'],
  ['progress', 'Прогресс'],
  ['history', 'История'],
  ['data', 'Настройки'],
];
