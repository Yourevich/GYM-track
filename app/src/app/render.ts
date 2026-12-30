import { historyView } from '../features/history';
import { programsView } from '../features/programs';
import { progressView } from '../features/progress';
import { settingsView } from '../features/settings';
import { todayView } from '../features/today/view';
import { tick, workoutView } from '../features/workout';
import { $, must } from '../lib/dom';
import { html } from '../lib/html';
import { store } from '../state/store';
import { ui, type Tab } from '../state/ui-state';
import { mountCharts, resetCharts } from '../ui/charts/mount';
import { icon } from '../ui/icons';
import { resetReveal, reveal } from '../ui/reveal';
import { setTheme } from '../ui/sun/palettes';
import { sun } from '../ui/sun/sun';
import { hideTip } from '../ui/tooltip';
import { drawBanner } from './banner';
import { syncSun } from './sun-target';
import { TABS } from './tabs';

const VIEWS: Record<Tab, () => string> = {
  train: () => (store.data.cur ? workoutView(store.data.cur) : todayView()),
  programs: programsView,
  progress: progressView,
  history: historyView,
  data: settingsView,
};

function navigation(): string {
  const training = !!store.data.cur;
  return html`
    <div class="logo" aria-hidden="true">GYM</div>${TABS.map(([tab, name]) => {
      const live = tab === 'train' && training;
      return html`
        <button data-a="tab" data-v="${tab}" aria-label="${live ? 'Тренировка идёт' : name}"
          ${' '}class="${live && ui.tab !== 'train' ? 'live' : ''}" ${ui.tab === tab ? 'aria-current="page"' : ''}>
          ${icon[tab]}<span>${live ? 'Зал' : name}</span></button>`;
    })}`;
}

/* По чему найти этот же элемент после перерисовки */
function focusKey(): string | null {
  const active = document.activeElement as HTMLElement | null;
  if (active?.id) return `#${CSS.escape(active.id)}`;
  const { a, v = '', d } = active?.dataset ?? {};
  if (!a) return null;
  return `[data-a="${a}"][data-v="${CSS.escape(v)}"]${d ? `[data-d="${d}"]` : ''}`;
}

/* Рисует экран заново. toTop — открыт другой экран: прокрутка вверх и короткое появление */
export function render(toTop = false): void {
  const focus = focusKey();
  const strip = $('#strip')?.scrollLeft;
  const { look, hue, mov } = store.data.set;
  const root = document.documentElement;
  if (look === 'auto') delete root.dataset.look;
  else root.dataset.look = look;
  root.dataset.hue = hue;
  setTheme(hue, mov);

  hideTip();
  resetCharts();
  resetReveal();
  const main = must('#app');
  main.innerHTML = VIEWS[ui.tab]();
  mountCharts();
  must('#nav').innerHTML = navigation();
  drawBanner();
  syncSun();
  sun.mount($('#app [data-sun]'));
  tick();

  if (toTop) {
    main.classList.remove('in');
    void main.offsetWidth;
    main.classList.add('in');
    scrollTo(0, 0);
    if (ui.tab === 'progress' && ui.sub === 'over') reveal(main);
    return;
  }
  const newStrip = $('#strip');
  if (strip != null && newStrip) newStrip.scrollLeft = strip;
  if (focus && document.activeElement === document.body) $(focus)?.focus({ preventScroll: true });
}
