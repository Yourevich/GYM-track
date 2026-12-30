import { TEMPLATES } from '../../domain/catalog/templates';
import { fromTemplate } from '../../domain/programs';
import type { Program, ProgramDay } from '../../domain/types';
import { uid } from '../../lib/id';
import { findProgram } from '../../state/selectors';
import { shell } from '../../state/shell';
import { store } from '../../state/store';
import { ui } from '../../state/ui-state';
import { insertBack, undoable } from '../../state/undo';
import { registerActions } from '../../ui/actions';
import { menu } from '../../ui/components';
import { closeSheet, openSheet } from '../../ui/sheet';
import { toast } from '../../ui/toast';

function add(program: Program, makeActive: boolean): void {
  store.update(
    (d) => {
      d.prog.push(program);
      if (makeActive || !d.act) d.act = program.id;
    },
    { silent: true },
  );
}

function chooseTemplate(id: string): void {
  const template = TEMPLATES.find((t) => t.id === id);
  if (!template) return;
  const program = fromTemplate(template);
  const days = program.days.length;
  add(program, true);
  /* Программа из одного-двух дней рассчитана на три тренировки в неделю */
  store.update(({ set }) => void (set.goal = Math.min(7, days > 2 ? days : 3)), { silent: true });
  toast(`Программа «${program.name}» стала текущей`);
  if (ui.tab === 'train') shell.render(true);
  else shell.go('programs', { prog: program.id });
}

function openMenu(id: string): void {
  const p = findProgram(id);
  if (!p) return;
  openSheet(
    p.name,
    menu([
      id !== store.data.act && ['actprog', id, 'Сделать текущей'],
      ui.prog !== id && ['editprog', id, 'Изменить'],
      ['dupprog', id, 'Сделать копию'],
      ['delprog', id, 'Удалить программу', 'История тренировок останется'],
    ]),
  );
}

export const copyDay = (day: ProgramDay): ProgramDay => ({ ...structuredClone(day), id: uid() });

function duplicate(id: string): void {
  closeSheet();
  const source = findProgram(id) as Program | undefined;
  if (!source) return;
  const copy = { id: uid(), name: `${source.name}, копия`, days: source.days.map(copyDay) };
  add(copy, false);
  shell.go('programs', { prog: copy.id });
}

function remove(id: string): void {
  closeSheet();
  const index = store.data.prog.findIndex((p) => p.id === id);
  const program = store.data.prog[index];
  if (!program) return;
  const wasActive = store.data.act === id;
  ui.prog = null;
  undoable(
    'Программа удалена',
    (d) => {
      d.prog = d.prog.filter((p) => p.id !== id);
      if (wasActive) d.act = d.prog[0]?.id ?? null;
    },
    (d) => {
      insertBack(d.prog, index, program);
      if (wasActive) d.act = id;
    },
  );
}

registerActions({
  tpl: chooseTemplate,
  newprog: () => {
    const program = { id: uid(), name: 'Моя программа', days: [{ id: uid(), name: 'День 1', items: [] }] };
    add(program, false);
    shell.go('programs', { prog: program.id });
  },
  progs: () => shell.go('programs'),
  editprog: (id) => {
    closeSheet();
    shell.go('programs', { prog: id });
  },
  actprog: (id) => {
    closeSheet();
    store.update((d) => void (d.act = id));
    toast('Программа стала текущей');
  },
  pmenu: openMenu,
  dupprog: duplicate,
  delprog: remove,
});
