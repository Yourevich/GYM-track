import { emptyData } from '../domain/defaults';
import type { AppData, RO } from '../domain/types';
import { serialize } from './serialize';
import { parseData } from './version';

/* Ключ и имя базы нельзя менять: по ним лежат записи на телефонах */
export const KEY = 'podhod.v1';
const BROKEN_KEY = `${KEY}.broken`;
const STORE = 's';
const RECORD = 'S';
const BROKEN_RECORD = 'broken';

let db: IDBDatabase | null = null;

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(KEY, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      setTimeout(() => resolve(null), 1500);
    } catch {
      resolve(null);
    }
  });
}

function readDb(record: string): Promise<string | null> {
  return new Promise((resolve) => {
    if (!db) return resolve(null);
    try {
      const request = db.transaction(STORE).objectStore(STORE).get(record) as IDBRequest<unknown>;
      request.onsuccess = () => resolve(typeof request.result === 'string' ? request.result : null);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

/* true, только когда запись действительно закончена, а не просто начата */
function writeDb(record: string, text: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (!db) return resolve(false);
    try {
      const transaction = db.transaction(STORE, 'readwrite');
      transaction.oncomplete = () => resolve(true);
      transaction.onerror = transaction.onabort = () => resolve(false);
      transaction.objectStore(STORE).put(text, record);
    } catch {
      resolve(false);
    }
  });
}

function readLocal(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLocal(key: string, text: string): boolean {
  try {
    localStorage.setItem(key, text);
    return true;
  } catch {
    return false;
  }
}

export interface Loaded {
  data: AppData;
  /* newer: данные от более новой версии. broken: обе копии повреждены, а отложить их не удалось */
  readonly: 'newer' | 'broken' | null;
}

/* Из двух копий берётся более свежая. Повреждённый текст откладывается, а не затирается */
export async function load(): Promise<Loaded> {
  db = await openDb();
  /* Страницу закрывают или сворачивают: вторая копия не ждёт */
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flush();
  });
  const texts = [readLocal(KEY), await readDb(RECORD)];
  const parsed = texts.map(parseData);
  const good = parsed.filter((p) => 'data' in p).sort((a, b) => b.data.ts - a.data.ts);
  const newer = good.find((p) => p.status === 'newer');
  if (newer) return { data: newer.data, readonly: 'newer' };
  if (good[0]) return { data: good[0].data, readonly: null };
  const broken = texts.filter((t, i): t is string => !!t && parsed[i]?.status === 'broken');
  if (!broken.length) return { data: emptyData(), readonly: null };
  const text = [...new Set(broken)].join('\n\n');
  const saved = [writeLocal(BROKEN_KEY, text), await writeDb(BROKEN_RECORD, text)];
  return { data: emptyData(), readonly: saved.some(Boolean) ? null : 'broken' };
}

/* Просит браузер не удалять данные при нехватке места */
export function askPersistence(): void {
  try {
    navigator.storage?.persist?.().catch(() => undefined);
  } catch {
    /* Старый браузер: останется обычное хранение */
  }
}

/* Самое новое, что ещё не записано во вторую копию */
let waiting: string | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

function flush(): void {
  clearTimeout(timer);
  timer = undefined;
  const text = waiting;
  waiting = null;
  if (text !== null) void writeDb(RECORD, text);
}

let writes = 0;

/* Первая копия пишется сразу, вторая чуть позже, чтобы не задерживать отклик на касание.
   Если первая не записалась, вторая пишется немедленно. onResult(false): данные не сохранились нигде */
export function save(data: RO<AppData>, onResult: (saved: boolean) => void): void {
  const text = serialize(data);
  const id = ++writes;
  if (writeLocal(KEY, text)) {
    onResult(true);
    waiting = text;
    timer ??= setTimeout(flush, 100);
    return;
  }
  waiting = null;
  void writeDb(RECORD, text).then((saved) => {
    if (id === writes) onResult(saved);
  });
}

/* Другая вкладка сохранила свои изменения */
export function onExternalChange(handler: (text: string) => void): void {
  addEventListener('storage', (event) => {
    if (event.key === KEY && event.newValue) handler(event.newValue);
  });
}

export const brokenText = async (): Promise<string | null> => readLocal(BROKEN_KEY) ?? (await readDb(BROKEN_RECORD));

export function dropBroken(): void {
  try {
    localStorage.removeItem(BROKEN_KEY);
  } catch {
    /* Хранилище закрыто, удалять нечего */
  }
  if (db) {
    try {
      db.transaction(STORE, 'readwrite').objectStore(STORE).delete(BROKEN_RECORD);
    } catch {
      /* База закрылась: отложенный текст просто останется */
    }
  }
}
