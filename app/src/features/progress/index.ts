import type { BodyWeight, RO } from '../../domain/types';
import { startOfDay } from '../../lib/dates';
import { $, inputValue } from '../../lib/dom';
import { parseNumber } from '../../lib/parse';
import { shell } from '../../state/shell';
import { store } from '../../state/store';
import { ui, type ProgressTab } from '../../state/ui-state';
import { undoable } from '../../state/undo';
import { registerActions, registerChanges } from '../../ui/actions';
import { closeSheet } from '../../ui/sheet';
import { toast } from '../../ui/toast';
export { progressView } from './view';

/* Замеры по дате, на один день один замер */
const withWeight = (body: RO<BodyWeight[]>, added: RO<BodyWeight>): RO<BodyWeight[]> =>
  [...body.filter((b) => startOfDay(b.t) !== startOfDay(added.t)), added].sort((a, b) => a.t - b.t);

function addWeight(): void {
  const w = parseNumber(inputValue('#bw'));
  if (w == null || w <= 20 || w >= 400) {
    $('#bw')?.focus();
    toast('Введи вес в килограммах');
    return;
  }
  const date = inputValue('#bwd');
  const t = date ? +new Date(`${date}T12:00`) : Date.now();
  store.update((d) => void (d.body = withWeight(d.body, { t, w })));
  toast('Вес записан');
}

function removeWeight(t: number): void {
  const removed = store.data.body.find((b) => b.t === t);
  if (!removed) return;
  undoable(
    'Запись удалена',
    (d) => void (d.body = d.body.filter((b) => b.t !== t)),
    (d) => void (d.body = withWeight(d.body, removed)),
  );
}

registerActions({
  exo: (id) => {
    closeSheet();
    shell.go('progress', { sub: 'ex', ex: id, met: null });
  },
  sub: (v) => {
    if (ui.tab !== 'progress') {
      shell.go('progress', { sub: v as ProgressTab });
      return;
    }
    ui.sub = v as ProgressTab;
    shell.render();
  },
  met: (v) => {
    ui.met = v;
    shell.render();
  },
  addbw: addWeight,
  rmbw: (v) => removeWeight(Number(v)),
});
registerChanges({
  per: (select) => {
    ui.per = Number(select.value);
    shell.render();
  },
  ex: (select) => {
    ui.ex = select.value;
    ui.met = null;
    shell.render();
  },
});
