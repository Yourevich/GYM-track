import { TEMPLATES } from '../domain/catalog/templates';
import { html } from '../lib/html';
import { avatar, button } from './components';
import { icon } from './icons';

/* Готовые программы: на первом экране и в разделе «Программы» */
export const templateCards = (): string => html`
  <div class="tpl">
    ${TEMPLATES.map(
      (t) => html`
        <div class="card">
          <div class="row">${avatar('train')}<div><h3>${t.name}</h3><p class="sm mute">${t.who}</p></div></div>
          <p class="sm mute">${t.days.map((d) => d[0]).join(', ')}</p>${button('tpl', t.id, 'Выбрать')}
        </div>`,
    )}
    <button class="dash tall" data-a="newprog">${icon.plus}Своя программа</button>
  </div>`;
