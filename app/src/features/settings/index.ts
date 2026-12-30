import type { Hue, Look, Motion, Settings } from '../../domain/types';
import { duration, num } from '../../lib/format';
import { parseDuration, parseNumber } from '../../lib/parse';
import { install, onInstallChange } from '../../platform/install';
import { shell } from '../../state/shell';
import { store } from '../../state/store';
import { ui } from '../../state/ui-state';
import { registerActions, registerChanges, registerInputs } from '../../ui/actions';
import { sun } from '../../ui/sun/sun';
import './data-actions';
export { settingsView } from './view';

const edit = (change: (settings: Settings) => void, silent = false): void =>
  store.update(({ set }) => change(set), { silent });

registerActions({
  tog: (v) => edit((s) => void (s[v as 'auto' | 'snd'] = !s[v as 'auto' | 'snd'])),
  plate: (v) =>
    edit((s) => {
      const plate = Number(v);
      const rest = s.plates.filter((p) => p !== plate);
      s.plates = (s.plates.includes(plate) ? rest : [...rest, plate]).sort((a, b) => b - a);
    }),
  look: (v) => edit((s) => void (s.look = v as Look)),
  hue: (v) => edit((s) => void (s.hue = v as Hue)),
  mov: (v) => edit((s) => void (s.mov = v as Motion)),
  pv: () => {
    ui.previewRecord = !ui.previewRecord;
    shell.render();
    sun.hit(1);
  },
  install: () => install().then(() => shell.render()),
});
registerInputs({
  rest: (input) => edit((s) => void (s.rest = parseDuration(input.value) ?? 120), true),
  goal: (input) =>
    edit((s) => void (s.goal = Math.max(1, Math.min(7, Math.round(parseNumber(input.value) || 3)))), true),
  bar: (input) => edit((s) => void (s.bar = Math.max(0, parseNumber(input.value) ?? 20)), true),
});
registerChanges({
  rest: (input) => void (input.value = duration(store.data.set.rest)),
  goal: (input) => void (input.value = String(store.data.set.goal)),
  bar: (input) => void (input.value = num(store.data.set.bar, 2)),
});
onInstallChange(() => {
  if (ui.tab === 'data') shell.render();
});
