import { SET_KINDS } from '../../domain/catalog/muscles';
import { platesHint } from '../../domain/plates';
import { missingField, stepOf } from '../../domain/sets';
import type { Field, SetKind } from '../../domain/types';
import { $, must } from '../../lib/dom';
import { num } from '../../lib/format';
import { html } from '../../lib/html';
import { parseDuration, parseNumber } from '../../lib/parse';
import { unlockAudio } from '../../platform/audio';
import { advice, newSets, recordOf } from '../../state/selectors';
import { active, editItem, firstUndone, setValue, warmupSet } from '../../state/session';
import { shell } from '../../state/shell';
import { store } from '../../state/store';
import { touch } from '../../state/ui-state';
import { insertBack, undoable } from '../../state/undo';
import { registerActions, registerChanges, registerInputs } from '../../ui/actions';
import { button, chip } from '../../ui/components';
import { icon } from '../../ui/icons';
import { closeSheet, openSheet } from '../../ui/sheet';
import { sun } from '../../ui/sun/sun';
import { toast } from '../../ui/toast';
import { fieldText, mainUnit, setLabel } from './focus';

const MISSING: Record<Field, string> = {
  w: 'Укажи вес',
  r: 'Укажи повторы',
  t: 'Укажи время',
  d: 'Укажи дистанцию',
};
const RPE = [6, 7, 7.5, 8, 8.5, 9, 9.5, 10];

export function completeSet(index: number): void {
  unlockAudio();
  const now = active();
  const set = now?.item.sets[index];
  if (!now || !set) return;
  if (set.done) {
    editItem((item, c) => {
      Object.assign(item.sets[index] ?? {}, { done: false, at: null });
      c.si = index;
    });
    return;
  }
  const missing = missingField(now.exercise, set);
  if (missing) {
    if (now.workout.si !== index) editItem((_, c) => void (c.si = index));
    toast(MISSING[missing]);
    const input = $<HTMLInputElement>(`#in-${missing}`);
    input?.focus();
    input?.select();
    return;
  }
  editItem(
    (item, c, { set: settings }) => {
      Object.assign(item.sets[index] ?? {}, { done: true, at: Date.now() });
      c.sw = null;
      const after = item.sets.findIndex((s, k) => k > index && !s.done);
      const next = after >= 0 ? after : firstUndone(item);
      c.si = next >= 0 ? next : index;
      if (!settings.auto || c.edit || !c.items.some((i) => i.sets.some((s) => !s.done))) return;
      const rest = item.plan?.rest ?? settings.rest;
      c.rt = set.k === 'w' ? Math.min(60, rest) : rest;
      c.re = c.rt > 0 ? Date.now() + c.rt * 1000 : null;
    },
    { silent: true },
  );
  const record = store.data.cur ? recordOf(store.data.cur, now.workout.xi, index) : null;
  touch(record ? 0 : 2400);
  shell.render();
  sun.hit(record ? 2 : 1.1);
  if (record) toast(`Рекорд! ${record.name}: ${record.value}, было ${record.was}`);
}

function openSetMenu(index: number): void {
  const set = active()?.item.sets[index];
  if (!set) return;
  const kinds = (Object.keys(SET_KINDS) as SetKind[]).map((k) =>
    chip('kind', `${index}|${k}`, SET_KINDS[k], set.k === k),
  );
  openSheet(
    `Подход ${index + 1}`,
    html`
      <div class="stack options"><span class="sm">Тип</span><div class="chips">${kinds}</div></div>
      <div class="stack options">
        <span class="sm">Тяжесть по RPE. 10 значит без запаса, 8 значит осталось два повтора</span>
        <div class="chips">${RPE.map((r) => chip('rpe', `${index}|${r}`, num(r), set.e === r))}</div></div>
      ${button('rmset', index, `${icon.trash}Удалить подход`, 'big')}`,
  );
}

function removeSet(index: number): void {
  const now = active();
  const removed = now?.item.sets[index];
  closeSheet();
  if (!now || !removed) return;
  const { workout, item } = now;
  const [id, xi, ex, si] = [workout.id, workout.xi, item.ex, workout.si];
  undoable(
    'Подход удалён',
    (d) => void d.cur?.items[xi]?.sets.splice(index, 1),
    (d) => {
      const target = d.cur?.id === id ? (d.cur.items[xi]?.ex === ex ? d.cur.items[xi] : undefined) : undefined;
      if (!target || !d.cur) return;
      insertBack(target.sets, index, removed);
      if (d.cur.xi === xi) d.cur.si = si;
    },
  );
}

/* Разобрать введённое: лишнее отбрасывается, минус допустим только у веса своего тела */
function parseField(field: Field, text: string, signed: boolean): number | null {
  const value = field === 't' ? parseDuration(text) : parseNumber(text);
  if (value == null) return null;
  if (field === 'r') return Math.max(0, Math.round(value));
  return signed ? value : Math.max(0, value);
}

/* Данные меняются сразу, а экран правится точечно, чтобы не сбить курсор */
function typeValue(field: Field, input: HTMLInputElement): void {
  const now = active();
  if (!now?.set) return;
  const { exercise: e } = now;
  const value = parseField(field, input.value, field === 'w' && e.type === 'bw');
  editItem((item, c) => setValue(item, c.si, field, value), { silent: true });
  touch();
  const next = active();
  if (!next?.set) return;
  const { workout, item, set } = next;
  if (field === 'w') {
    const hint = $('#pic');
    if (hint) hint.textContent = platesHint(e, set.w, store.data.set);
    if (e.type !== 'bw') must('#ust').textContent = mainUnit(e, set, workout);
  }
  input.classList.toggle('long', !!input.closest('.num') && input.value.length > 4);
  shell.syncSun();
  item.sets.forEach((s, k) => {
    const row = $(`#sv${k}`);
    if (row) row.innerHTML = setLabel(e, s, recordOf(workout, workout.xi, k));
  });
}

registerActions({
  si: (v) => editItem((_, c) => void (c.si = Number(v))),
  nextset: () =>
    editItem((item, c) => {
      const next = firstUndone(item);
      if (next >= 0) c.si = next;
    }),
  step: (v, element) => {
    const field = v as Field;
    const now = active();
    if (!now?.set) return;
    const e = now.exercise;
    const up = Number(element.dataset.d) > 0;
    const raw = (now.set[field] || 0) + (up ? 1 : -1) * stepOf(e, field);
    const rounded = Math.round(raw * 100) / 100;
    const value = field === 'w' && e.type === 'bw' ? rounded : Math.max(0, rounded);
    touch();
    editItem((item, c) => setValue(item, c.si, field, value));
    sun.hitByStep(up);
  },
  adv: () => {
    const now = active();
    const apply = now && advice(now.item, now.workout)?.apply;
    if (!apply) return;
    touch();
    editItem((item) => {
      for (const s of item.sets) {
        if (s.done || s.k === 'w') continue;
        if (apply.weight != null) s.w = apply.weight;
        s[apply.field] = apply.value;
      }
    });
    sun.hit(1);
  },
  done: (v) => completeSet(Number(v)),
  sw: () => {
    unlockAudio();
    editItem((item, c) => {
      if (c.sw) {
        setValue(item, c.si, 't', Math.round((Date.now() - c.sw) / 1000));
        c.sw = null;
      } else {
        c.sw = Date.now();
        c.re = null;
      }
    });
  },
  addset: () =>
    editItem((item, c) => {
      const like = item.sets.at(-1) ?? newSets(item.ex, null)[0];
      if (!like) return;
      item.sets.push({ ...like, k: like.k === 'w' ? 'n' : like.k, done: false, at: null, e: null });
      c.si = firstUndone(item);
    }),
  addwarm: () =>
    editItem((item, c, { set }) => {
      const n = item.sets.filter((s) => s.k === 'w').length;
      item.sets.splice(n, 0, warmupSet(item, set.bar));
      c.si = n;
    }),
  smenu: (v) => openSetMenu(Number(v)),
  kind: (v) => {
    const [i, k] = v.split('|');
    editItem((item) => void Object.assign(item.sets[Number(i)] ?? {}, { k }));
    openSetMenu(Number(i));
  },
  rpe: (v) => {
    const [i, rpe] = v.split('|').map(Number);
    editItem((item) => {
      const s = item.sets[i ?? 0];
      if (s) s.e = s.e === rpe ? null : (rpe ?? null);
    });
    openSetMenu(i ?? 0);
  },
  rmset: (v) => removeSet(Number(v)),
});

const fields: readonly Field[] = ['w', 'r', 't', 'd'];
registerInputs({
  ...Object.fromEntries(fields.map((f) => [f, (input: HTMLInputElement) => typeValue(f, input)])),
  inote: (input) => editItem((item) => void (item.note = input.value), { silent: true }),
});
registerChanges(
  Object.fromEntries(
    fields.map((f) => [f, (input: HTMLInputElement) => void (input.value = fieldText(f, active()?.set?.[f]))]),
  ),
);
