import { addWorkouts } from '../domain/log';
import type { AppData, RO } from '../domain/types';
import { startOfDay } from '../lib/dates';
import { serialize } from './serialize';
import { parseData, type Parsed } from './version';

export const createBackup = (data: RO<AppData>): string => serialize(data);
export const readBackup = (text: string): Parsed => parseData(text);

function union<T extends { readonly id: string }>(own: readonly T[], added: readonly T[]): T[] {
  const ids = new Set(own.map((x) => x.id));
  return [...own, ...added.filter((x) => !ids.has(x.id))];
}

/* Добавить копию к своим данным. При совпадении остаётся своё */
export function mergeBackup(own: RO<AppData>, copy: RO<AppData>): Pick<RO<AppData>, 'log' | 'prog' | 'ex' | 'body'> {
  const days = new Set(own.body.map((b) => startOfDay(b.t)));
  const body = [...own.body, ...copy.body.filter((b) => !days.has(startOfDay(b.t)))];
  return {
    log: addWorkouts(union(own.log, copy.log)),
    prog: union(own.prog, copy.prog),
    ex: union(own.ex, copy.ex),
    body: body.sort((a, b) => a.t - b.t),
  };
}
