import { TYPES } from '../../domain/catalog/muscles';
import { sessions } from '../../domain/metrics';
import { programFromWorkout } from '../../domain/programs';
import type { CurrentWorkout } from '../../domain/types';
import { $ } from '../../lib/dom';
import { keepAwake } from '../../platform/wake-lock';
import { exercise, newItem } from '../../state/selectors';
import { firstUndone } from '../../state/session';
import { shell } from '../../state/shell';
import { store } from '../../state/store';
import { insertBack, undoable } from '../../state/undo';
import { move } from '../../lib/list';
import { registerActions } from '../../ui/actions';
import { menu } from '../../ui/components';
import { closeSheet, openSheet } from '../../ui/sheet';
import { toast } from '../../ui/toast';

function openExercise(index: number): void {
  store.update(({ cur: c }) => {
    const item = c?.items[index];
    if (!c || !item) return;
    c.xi = index;
    c.sw = null;
    c.si = Math.max(0, firstUndone(item));
  });
  const tab = $(`#xt${index}`);
  const strip = $('#strip');
  if (tab && strip && strip.scrollWidth > strip.clientWidth) {
    strip.scrollTo({ left: tab.offsetLeft - strip.offsetLeft - 20 });
  }
  $('.focus')?.scrollIntoView({ block: 'nearest' });
}

function openItemMenu(index: number): void {
  const c = store.data.cur;
  const item = c?.items[index];
  if (!c || !item) return;
  openSheet(
    exercise(item.ex).name,
    menu([
      ['swap', index, 'Заменить упражнение', 'Подходы заполнятся заново'],
      index > 0 && ['wmv', `${index}|-1`, 'Переставить раньше'],
      index < c.items.length - 1 && ['wmv', `${index}|1`, 'Переставить позже'],
      sessions(store.db, item.ex).length > 0 && ['exo', item.ex, 'Посмотреть график'],
      ['rmitem', index, 'Убрать из тренировки'],
    ]),
  );
}

/* План остаётся, если цель нового упражнения измеряется в том же */
function swap(index: number): void {
  shell.pickExercise((next) => {
    store.update(({ cur: c }) => {
      const old = c?.items[index];
      if (!c || !old) return;
      const was = exercise(old.ex);
      const same = TYPES[was.type].main === TYPES[next.type].main && was.type !== 'dt' && next.type !== 'dt';
      c.items[index] = newItem(next.id, same ? old.plan : null, c.start, c.id);
      c.si = 0;
    });
  }, 'Заменить на');
}

function removeItem(index: number): void {
  closeSheet();
  const c = store.data.cur;
  const removed = c?.items[index];
  if (!c || !removed) return;
  const { id, xi, si } = c;
  undoable(
    'Упражнение убрано',
    ({ cur }) => {
      cur?.items.splice(index, 1);
      if (cur) cur.si = 0;
    },
    ({ cur }) => {
      if (cur?.id !== id) return;
      insertBack(cur.items, index, removed);
      Object.assign(cur, { xi, si });
    },
  );
}

function discard(): void {
  const c = store.data.cur;
  closeSheet();
  void keepAwake(false);
  if (!c) return;
  undoable(
    c.edit ? 'Изменения не сохранены' : 'Тренировка отменена',
    (d) => void (d.cur = null),
    /* Если уже начата другая тренировка, её не затираем */
    (d) => void (d.cur ??= c as CurrentWorkout),
  );
}

registerActions({
  xi: (v) => openExercise(Number(v)),
  imenu: (v) => openItemMenu(Number(v)),
  swap: (v) => swap(Number(v)),
  wmv: (v) => {
    const [index = 0, by = 0] = v.split('|').map(Number);
    closeSheet();
    store.update(({ cur: c }) => {
      if (!c) return;
      move(c.items, index, by);
      c.xi = index + by;
    });
  },
  rmitem: (v) => removeItem(Number(v)),
  additem: () =>
    shell.pickExercise((e) =>
      store.update(({ cur: c }) => {
        if (!c) return;
        c.items.push(newItem(e.id, null, c.start, c.id));
        c.xi = c.items.length - 1;
        c.si = 0;
      }),
    ),
  wmenu: () => {
    const c = store.data.cur;
    if (!c) return;
    openSheet(
      c.name,
      menu([
        !c.prog && c.items.length > 0 && ['toprog', '', 'Сохранить как программу'],
        c.edit
          ? ['discard', '', 'Закрыть без изменений']
          : ['discard', '', 'Отменить тренировку', 'Отмеченные подходы не сохранятся'],
      ]),
    );
  },
  discard,
  toprog: () => {
    const c = store.data.cur;
    if (!c) return;
    const program = programFromWorkout(store.db, c, store.data.set.rest);
    store.update(
      (d) => {
        d.prog.push(program);
        d.act ??= program.id;
      },
      { silent: true },
    );
    closeSheet();
    toast('Программа создана');
  },
});
