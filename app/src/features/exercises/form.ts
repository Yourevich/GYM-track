import { EQUIPMENT, MUSCLES, TYPES } from '../../domain/catalog/muscles';
import type { Equipment, Exercise, ExerciseType, Muscle, RO } from '../../domain/types';
import { $, inputValue } from '../../lib/dom';
import { num } from '../../lib/format';
import { esc, html } from '../../lib/html';
import { uid } from '../../lib/id';
import { parseNumber } from '../../lib/parse';
import { shell } from '../../state/shell';
import { store } from '../../state/store';
import { ui } from '../../state/ui-state';
import { undoable } from '../../state/undo';
import { registerActions } from '../../ui/actions';
import { button, selectOptions } from '../../ui/components';
import { closeSheet, isSheetOpen, openSheet } from '../../ui/sheet';
import { toast } from '../../ui/toast';
import { takeWaiting } from './picker';

const find = (id: string): RO<Exercise> | undefined => store.data.ex.find((e) => e.id === id);

const isRecorded = (id: string): boolean =>
  [...store.data.log, ...(store.data.cur ? [store.data.cur] : [])].some((w) => w.items.some((i) => i.ex === id));
const isPlanned = (id: string): boolean =>
  store.data.prog.some((p) => p.days.some((d) => d.items.some((i) => i.ex === id)));

/* Тип записанного упражнения не меняется: иначе старые подходы потеряли бы смысл */
function openForm(e?: RO<Exercise>): void {
  const types = Object.entries(TYPES).map(([id, t]) => [id, t.name] as const);
  openSheet(
    e ? 'Упражнение' : 'Своё упражнение',
    html`
      <label class="l">Название
        <input class="f" id="xn" value="${esc(e?.name ?? ui.q)}" autocomplete="off"></label>
      <label class="l">Что записываем
        <select class="f" id="xt" ${e && isRecorded(e.id) ? 'disabled' : ''}>
          ${selectOptions(types, e?.type ?? 'wr')}</select></label>
      <label class="l">Основная мышца
        <select class="f" id="xm">${selectOptions(Object.entries(MUSCLES), e?.mus ?? ui.mus)}</select></label>
      <label class="l">Снаряд
        <select class="f" id="xe">${selectOptions(Object.entries(EQUIPMENT), e?.eq ?? 'mach')}</select></label>
      <label class="l">Шаг веса, кг
        <input class="f" id="xs" inputmode="decimal" value="${num(e?.step ?? 2.5, 2)}"></label>
      ${button('saveex', e?.id ?? '', 'Сохранить', 'p big')}
      ${e ? `<button class="link" data-a="delex" data-v="${esc(e.id)}">Удалить упражнение</button>` : ''}`,
  );
}

function save(id: string): void {
  const name = inputValue('#xn').trim();
  if (!name) {
    $('#xn')?.focus();
    toast('Нужно название');
    return;
  }
  const old = find(id);
  const eq = inputValue('#xe') as Equipment;
  const saved: Exercise = {
    id: id || uid(),
    name,
    type: inputValue('#xt') as ExerciseType,
    mus: inputValue('#xm') as Muscle,
    sec: [...(old?.sec ?? [])],
    eq,
    x2: eq === 'db',
    step: Math.abs(parseNumber(inputValue('#xs')) ?? 0) || 2.5,
  };
  store.update((d) => void (d.ex = old ? d.ex.map((e) => (e.id === id ? saved : e)) : [...d.ex, saved]), {
    silent: true,
  });
  const done = takeWaiting();
  closeSheet();
  if (done && !old) done(saved);
  else shell.render();
}

function remove(id: string): void {
  if (isRecorded(id) || isPlanned(id)) {
    toast('Упражнение уже используется, поэтому удалить его нельзя');
    return;
  }
  const index = store.data.ex.findIndex((e) => e.id === id);
  const removed = store.data.ex[index];
  closeSheet();
  if (!removed) return;
  undoable(
    'Упражнение удалено',
    (d) => void (d.ex = d.ex.filter((e) => e.id !== id)),
    (d) => void (d.ex = d.ex.toSpliced(index, 0, removed)),
  );
}

registerActions({
  newex: () => {
    if (!isSheetOpen()) takeWaiting();
    openForm();
  },
  editex: (id) => openForm(find(id)),
  saveex: save,
  delex: remove,
});
