import { tick } from '../features/workout';
import { keepAwake } from '../platform/wake-lock';
import { active } from '../state/session';
import { ReadonlyError, store } from '../state/store';
import { runAction, runChange, runInput } from '../ui/actions';
import { sun } from '../ui/sun/sun';
import { toast } from '../ui/toast';
import { render } from './render';

/* Данные только для просмотра: действие отменяется, экран возвращается к сохранённому */
function guard(run: () => void): void {
  try {
    run();
  } catch (error) {
    if (!(error instanceof ReadonlyError)) throw error;
    render();
    toast('Записи сейчас можно только смотреть');
  }
}

const inputs = '.num input,.reps input,.nums input';

/* Один обработчик на страницу: кнопки и поля находят своё действие по data-a и data-in */
export function listen(): void {
  document.addEventListener('click', (event) => {
    const element = (event.target as Element).closest<HTMLButtonElement>('[data-a]');
    if (!element || element.disabled) return;
    guard(() => runAction(element.dataset.a ?? '', element.dataset.v ?? '', element));
  });
  document.addEventListener('input', (event) => {
    const input = event.target as HTMLInputElement;
    if (input.dataset.in) guard(() => runInput(input.dataset.in ?? '', input));
  });
  document.addEventListener('change', (event) => {
    const input = event.target as HTMLInputElement;
    if (input.dataset.in) guard(() => runChange(input.dataset.in ?? '', input));
  });
  /* Касание числа выделяет его, чтобы сразу вводить новое */
  document.addEventListener('focusin', (event) => {
    const input = event.target as HTMLInputElement;
    if (!input.matches(inputs)) return;
    setTimeout(() => {
      if (document.activeElement === input) input.select();
    }, 0);
  });
  /* Enter в поле подхода записывает его */
  document.addEventListener('keydown', (event) => {
    const input = event.target as HTMLInputElement;
    if (event.key !== 'Enter' || !input.matches('.num input,.reps input')) return;
    input.blur();
    const now = active();
    if (now?.set && !now.set.done) guard(() => runAction('done', String(now.workout.si), input));
  });
  document.addEventListener('visibilitychange', () => {
    const { cur } = store.data;
    if (document.visibilityState === 'visible' && cur && !cur.edit) void keepAwake(true);
  });
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => sun.refreshColors());
  setInterval(tick, 500);
}
