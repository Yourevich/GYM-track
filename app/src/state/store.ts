import { createDb, type Db } from '../domain/db';
import { emptyData } from '../domain/defaults';
import { demoData } from '../domain/demo';
import type { AppData, CurrentWorkout, Program, RO, Settings } from '../domain/types';
import * as repository from '../storage/repository';
import { parseData } from '../storage/version';

/* Что можно менять внутри update(). История, замеры и свои упражнения заменяются целиком (см. domain/db.ts),
   остальное можно править на месте */
export interface Draft {
  log: RO<AppData['log']>;
  body: RO<AppData['body']>;
  ex: RO<AppData['ex']>;
  prog: Program[];
  act: string | null;
  cur: CurrentWorkout | null;
  set: Settings;
}

export class ReadonlyError extends Error {}

let own = emptyData();
let example: AppData | null = null;
let locked: repository.Loaded['readonly'] = null;
let unsaved = false;

type Listener = () => void;
const listeners = { change: [] as Listener[], status: [] as Listener[], external: [] as Listener[] };
const emit = (kind: keyof typeof listeners): void => listeners[kind].forEach((f) => f());
export const subscribe = (kind: keyof typeof listeners, listener: Listener): void => {
  listeners[kind].push(listener);
};

function persist(): void {
  own.ts = Date.now();
  repository.save(own, (saved) => {
    if (unsaved === !saved) return;
    unsaved = !saved;
    emit('status');
  });
}

/* После удалений открытое упражнение и подход могли исчезнуть */
function clampCursor(c: CurrentWorkout | null): void {
  if (!c) return;
  c.xi = Math.max(0, Math.min(c.items.length - 1, c.xi));
  const sets = c.items[c.xi]?.sets.length ?? 0;
  c.si = Math.max(0, Math.min(sets - 1, c.si));
}

let currentDb: Db | null = null;
let source: RO<AppData>[keyof AppData][] = [];

export const store = {
  /* То, что сейчас на экране: свои данные или пример */
  get data(): RO<AppData> {
    return example ?? own;
  },
  /* Всегда свои данные, даже когда открыт пример. Только их можно копировать и заменять */
  get own(): RO<AppData> {
    return own;
  },
  get isDemo(): boolean {
    return example !== null;
  },
  get locked() {
    return locked;
  },
  get unsaved(): boolean {
    return unsaved;
  },
  /* Данные для расчётов. Кеш живёт, пока не изменились история, замеры или упражнения */
  get db(): Db {
    const { log, body, ex } = store.data;
    if (!currentDb || source[0] !== log || source[1] !== body || source[2] !== ex) {
      source = [log, body, ex];
      currentDb = createDb(log, body, ex);
    }
    return currentDb;
  },

  /* Единственный способ изменить данные: меняет, сохраняет и перерисовывает экран.
     silent — без перерисовки, чтобы не сбить курсор при вводе */
  update(change: (draft: Draft) => void, options: { silent?: boolean } = {}): void {
    if (locked && !example) throw new ReadonlyError();
    const data = example ?? own;
    change(data);
    clampCursor(data.cur);
    if (!example) persist();
    if (!options.silent) emit('change');
  },

  /* Отметка о копии ставится своим данным, даже если открыт пример */
  markBackup(): void {
    if (locked) return;
    own.set.backup = Date.now();
    persist();
    emit('change');
  },

  openDemo(): void {
    const { look, hue, mov } = store.data.set;
    example = demoData(Date.now());
    Object.assign(example.set, { look, hue, mov });
  },
  closeDemo(): void {
    example = null;
  },

  async load(): Promise<void> {
    const loaded = await repository.load();
    own = loaded.data;
    locked = loaded.readonly;
    clampCursor(own.cur);
    repository.askPersistence();
    repository.onExternalChange((text) => {
      const parsed = parseData(text);
      if (parsed.status !== 'ok' && parsed.status !== 'newer') return;
      own = parsed.data;
      if (parsed.status === 'newer') locked = 'newer';
      clampCursor(own.cur);
      emit('external');
      if (!example) emit('change');
    });
  },
};
