import { addWorkouts } from '../../domain/log';
import { findWorkout } from '../../state/selectors';
import { shell } from '../../state/shell';
import { HISTORY_PORTION, ui } from '../../state/ui-state';
import { undoable } from '../../state/undo';
import { registerActions } from '../../ui/actions';
export { historyView } from './view';

registerActions({
  view: (id) => shell.go('history', { view: id }),
  hist: () => shell.go('history'),
  morehist: () => {
    ui.shown += HISTORY_PORTION;
    shell.render();
  },
  dellog: (id) => {
    const removed = findWorkout(id);
    if (!removed) return;
    ui.view = null;
    undoable(
      'Тренировка удалена',
      (d) => void (d.log = d.log.filter((w) => w.id !== id)),
      (d) => void (d.log = addWorkouts(d.log, removed)),
    );
  },
});
