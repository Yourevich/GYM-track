import type { RO, Exercise } from '../domain/types';
import type { Tab, UiState } from './ui-state';

/* То, что разделам нужно от приложения и друг от друга. Реализацию подключает app при запуске,
   так разделы не импортируют ни app, ни соседей */
export interface Shell {
  render(toTop?: boolean): void;
  go(tab: Tab, open?: Partial<UiState>): void;
  /* Живой градиент подстраивается под текущий подход без перерисовки экрана */
  syncSun(): void;
  pickExercise(done: (e: RO<Exercise>) => void, title?: string): void;
}

const missing = (): never => {
  throw new Error('shell ещё не подключён');
};
export const shell: Shell = { render: missing, go: missing, syncSun: missing, pickExercise: missing };
export const connectShell = (parts: Partial<Shell>): void => {
  Object.assign(shell, parts);
};
