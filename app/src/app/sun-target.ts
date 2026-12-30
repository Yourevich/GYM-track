import { cursorHeat } from '../domain/heat';
import { startOfWeek } from '../lib/dates';
import { store } from '../state/store';
import { touchedRecently, ui } from '../state/ui-state';
import { sun } from '../ui/sun/sun';

/* Что показывает солнце: на тренировке нагрузку подхода, в остальных разделах — выполненную цель недели */
export function syncSun(): void {
  const { cur: c, set, log } = store.data;
  if (ui.tab === 'data') return sun.aim(ui.previewRecord ? 1 : 0.35);
  if (ui.tab === 'train' && c?.items.length) {
    const heat = cursorHeat(store.db, c, set.bar);
    if (!c.re || touchedRecently()) return sun.aim(heat);
    /* Отдых: солнце остывает и постепенно набирает силу к следующему подходу */
    const left = Math.max(0, Math.min(1, (c.re - Date.now()) / ((c.rt || 60) * 1000)));
    const ready = 1 - left;
    return sun.aim(0.05 + (heat - 0.05) * ready ** 3, 0.5 + 0.5 * ready);
  }
  const week = log.filter((w) => w.start >= startOfWeek(Date.now())).length;
  sun.aim(log.length ? 0.14 + 0.86 * Math.min(1, week / set.goal) ** 1.15 : 0.4);
}
