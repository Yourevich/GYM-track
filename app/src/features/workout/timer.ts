import { $, must } from '../../lib/dom';
import { duration, minutes } from '../../lib/format';
import { html } from '../../lib/html';
import { beep } from '../../platform/audio';
import { shell } from '../../state/shell';
import { store } from '../../state/store';
import { registerActions } from '../../ui/actions';
import { isUndoShown, toast } from '../../ui/toast';

const box = must('#rest');
let rang: number | null = null;

const panel = (): string => html`
  <div class="rest glass"><i></i><div class="in">
    <span class="n" role="timer" aria-label="Осталось отдыхать"></span><span class="grow"></span>
    <button data-a="rest" data-v="-15">−15 с</button>
    <button data-a="rest" data-v="30">+30 с</button>
    <button data-a="rest" data-v="0">Дальше</button>
  </div></div>`;

function hide(): void {
  if (box.innerHTML) box.innerHTML = '';
}

function finishRest(end: number, late: number): void {
  if (rang !== end) {
    rang = end;
    /* Если вернулись в приложение намного позже, сигналить уже незачем */
    if (late < 4) {
      if (store.data.set.snd) beep();
      if (!isUndoShown()) toast('Отдых окончен, следующий подход');
    }
  }
  hide();
  store.update((d) => void (d.cur && (d.cur.re = null)), { silent: true });
}

/* Дважды в секунду и после каждой отрисовки: длительность, секундомер и отдых */
export function tick(): void {
  const c = store.data.cur;
  if (c?.re) shell.syncSun();
  if (c && !c.edit) {
    const elapsed = $('#el');
    if (elapsed) elapsed.textContent = minutes(Date.now() - c.start);
  }
  const stopwatch = $('#sw');
  if (c?.sw && stopwatch) stopwatch.textContent = duration((Date.now() - c.sw) / 1000);
  if (!c?.re || (store.locked && !store.isDemo)) return hide();
  const left = Math.ceil((c.re - Date.now()) / 1000);
  if (left <= 0) return finishRest(c.re, -left);
  if (!box.innerHTML) box.innerHTML = panel();
  must('#rest .n').textContent = duration(left);
  must('#rest i').style.transform = `scaleX(${Math.min(1, left / (c.rt || left))})`;
}

registerActions({
  rest: (v) => {
    store.update(
      ({ cur: c }) => {
        if (!c?.re) return;
        if (v === '0') {
          c.re = null;
          return;
        }
        c.re += Number(v) * 1000;
        c.rt = Math.max(c.rt ?? 0, (c.re - Date.now()) / 1000);
      },
      { silent: true },
    );
    tick();
  },
});
