import { EQUIPMENT, MUSCLE_IDS, MUSCLES } from '../../domain/catalog/muscles';
import type { Exercise, Muscle, RO } from '../../domain/types';
import { must } from '../../lib/dom';
import { esc, html } from '../../lib/html';
import { exercise } from '../../state/selectors';
import { store } from '../../state/store';
import { ui } from '../../state/ui-state';
import { registerActions, registerInputs } from '../../ui/actions';
import { button, chip } from '../../ui/components';
import { closeSheet, openSheet } from '../../ui/sheet';

type Done = (e: RO<Exercise>) => void;
let waiting: Done | null = null;

/* Кто ждёт выбранное упражнение. Забирается один раз */
export function takeWaiting(): Done | null {
  const done = waiting;
  waiting = null;
  return done;
}

const plain = (text: string): string => text.toLowerCase().replaceAll('ё', 'е');

/* Сначала те, что чаще встречались в последних 40 тренировках */
function find(): RO<Exercise>[] {
  const used = new Map<string, number>();
  for (const w of store.data.log.slice(-40)) for (const i of w.items) used.set(i.ex, (used.get(i.ex) ?? 0) + 1);
  const words = plain(ui.q).trim().split(/\s+/);
  return [...store.db.exercises.values()]
    .filter((e) => !ui.mus || e.mus === ui.mus)
    .filter((e) => {
      const text = plain(`${e.name} ${MUSCLES[e.mus]} ${EQUIPMENT[e.eq]}`);
      return words.every((word) => text.includes(word));
    })
    .sort((a, b) => (used.get(b.id) ?? 0) - (used.get(a.id) ?? 0));
}

const row = (e: RO<Exercise>): string => html`
  <button class="li" data-a="picked" data-v="${esc(e.id)}"><span class="grow"><b>${esc(e.name)}</b>
    <span class="sm mute">${MUSCLES[e.mus]}, ${EQUIPMENT[e.eq].toLowerCase()}</span></span></button>`;

function draw(): void {
  must('#pm').innerHTML = MUSCLE_IDS.map((m) => chip('pmus', m, MUSCLES[m], ui.mus === m)).join('');
  must('#pl').innerHTML = find().map(row).join('') || '<p>Ничего не нашлось. Создай своё упражнение ниже.</p>';
}

export function pickExercise(done: Done, title = 'Выбери упражнение'): void {
  waiting = done;
  ui.q = '';
  ui.mus = '';
  openSheet(
    title,
    html`
      <input class="f" id="pq" data-in="pq" type="search" placeholder="Найти упражнение"
        ${' '}aria-label="Найти упражнение" autocomplete="off">
      <div class="chips" id="pm"></div><div id="pl"></div>${button('newex', '', 'Создать своё упражнение')}`,
  );
  draw();
}

registerActions({
  pmus: (v) => {
    ui.mus = ui.mus === v ? '' : (v as Muscle);
    draw();
  },
  picked: (id) => {
    const done = takeWaiting();
    closeSheet();
    done?.(exercise(id));
  },
});
registerInputs({
  pq: (input) => {
    ui.q = input.value;
    draw();
  },
});
