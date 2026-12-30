import type { AppData } from '../domain/types';
import { normalize } from './normalize';

/* Версия формата записей. Меняется только вместе с новым шагом в MIGRATIONS */
export const DATA_VERSION = 1;

type Step = (data: Record<string, unknown>) => Record<string, unknown>;
/* Ключ — версия, с которой переводит шаг. Например, 1: (data) => ({ ...data, v: 2, ... }) */
const MIGRATIONS: Record<number, Step> = {};

export type Parsed =
  | { status: 'empty' }
  | { status: 'broken' }
  /* newer: записано более новым приложением, сохранять поверх нельзя */
  | { status: 'ok' | 'newer'; data: AppData };

export function parseData(text: string | null | undefined): Parsed {
  if (!text) return { status: 'empty' };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { status: 'broken' };
  }
  if (!raw || typeof raw !== 'object' || !('log' in raw) || !Array.isArray(raw.log)) return { status: 'broken' };
  let data = raw as Record<string, unknown>;
  let version = Number(data.v) || 1;
  if (version > DATA_VERSION) return { status: 'newer', data: normalize(data) };
  for (; version < DATA_VERSION; version++) data = MIGRATIONS[version]?.(data) ?? data;
  return { status: 'ok', data: normalize(data) };
}
