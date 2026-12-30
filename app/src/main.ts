import './styles/tokens.css';
import './styles/fonts.css';
import './styles/base.css';
import './styles/components.css';
import './styles/controls.css';
import './styles/navigation.css';
import './features/today/today.css';
import './features/workout/workout.css';
import './ui/sun/sun.css';
import './features/settings/settings.css';
import './features/progress/progress.css';
import './ui/charts/charts.css';
import './ui/reveal.css';
import './features/history/history.css';
import './features/programs/programs.css';
import './styles/overlays.css';

import './app/actions';
import { checkBroken, drawBanner } from './app/banner';
import { listen } from './app/events';
import { render } from './app/render';
import { go, tabFromHash } from './app/router';
import { syncSun } from './app/sun-target';
import { pickExercise } from './features/exercises';
import * as claude from './platform/claude';
import { keepAwake } from './platform/wake-lock';
import { connectShell } from './state/shell';
import { store, subscribe } from './state/store';
import { ui } from './state/ui-state';
import { setUndoNotifier } from './state/undo';
import { hideToast, toast, isUndoShown } from './ui/toast';

connectShell({ render, go, syncSun, pickExercise });
setUndoNotifier((text) => toast(text, true));
subscribe('change', () => render());
subscribe('status', drawBanner);
/* Данные заменены из другой вкладки: возвращать удалённое уже нельзя */
subscribe('external', () => {
  if (isUndoShown()) hideToast();
});

async function boot(open?: { ui?: object; demo?: boolean }): Promise<void> {
  await store.load();
  await checkBroken();
  if (open?.ui) Object.assign(ui, open.ui);
  else ui.tab = tabFromHash() ?? ui.tab;
  if (open?.demo) store.openDemo();
  listen();
  render();
  const { cur } = store.data;
  if (cur && !cur.edit) void keepAwake(true);
}

claude.start(
  (data) => void boot(data),
  () => ({ ui: { ...ui }, demo: store.isDemo }),
);
if (!__CLAUDE__ && 'serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('sw.js').catch(() => undefined);
}
