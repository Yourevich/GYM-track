import { MUSCLES, TYPES } from '../../domain/catalog/muscles';
import type { Program, RO } from '../../domain/types';
import { plural } from '../../lib/format';
import { esc, html } from '../../lib/html';
import { findProgram } from '../../state/selectors';
import { store } from '../../state/store';
import { ui } from '../../state/ui-state';
import { button, iconButton, listButton } from '../../ui/components';
import { templateCards } from '../../ui/templates';
import { editorView } from './editor';
import './programs.css';

const programCard = (p: RO<Program>): string => html`
  <div class="card">
    <div class="row"><div class="grow"><h2>${esc(p.name)}</h2></div>
      ${iconButton('pmenu', p.id, 'more', 'Действия с программой')}</div>
    <p class="sm mute">${p.days.length} ${plural(p.days.length, 'день', 'дня', 'дней')}:${' '}
      ${esc(p.days.map((d) => d.name).join(', '))}</p>
    <div class="row wrap close">${button('editprog', p.id, 'Изменить')}
      ${
        p.id === store.data.act
          ? '<span class="pill a">Текущая</span>'
          : button('actprog', p.id, 'Сделать текущей', 'p')
      }</div>
  </div>`;

function exercisesCard(): string {
  const total = store.db.exercises.size;
  const own = store.data.ex;
  return html`
    <section class="card tint"><div class="row sp wrap"><h2>Упражнения</h2>${button('newex', '', 'Создать своё')}</div>
      <p>В базе ${total} ${plural(total, 'упражнение', 'упражнения', 'упражнений')}.${' '}
        Своё может считать вес, повторы, время или дистанцию.</p>
      ${
        own.length
          ? html`<div>${own.map((e) =>
              listButton('editex', e.id, 'train', e.name, `${MUSCLES[e.mus]}, ${TYPES[e.type].name.toLowerCase()}`),
            )}</div>`
          : ''
      }</section>`;
}

export function programsView(): string {
  const open = findProgram(ui.prog);
  if (open) return editorView(open);
  const { prog } = store.data;
  return html`
    <div class="w gap safe"><h1 class="screen-title">Программы</h1>
      ${prog.length ? html`<section class="tpl">${prog.map(programCard)}</section>` : ''}
      <h2 class="group-title">Добавить программу</h2>${templateCards()}
      ${exercisesCard()}</div>`;
}
