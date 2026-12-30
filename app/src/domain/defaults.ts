import type { AppData } from './types';

export const PLATES: readonly number[] = [25, 20, 15, 10, 5, 2.5, 1.25];

export const emptyData = (): AppData => ({
  v: 1,
  ts: 0,
  ex: [],
  prog: [],
  act: null,
  log: [],
  cur: null,
  body: [],
  set: {
    rest: 120,
    auto: true,
    snd: true,
    bar: 20,
    plates: [...PLATES],
    goal: 3,
    backup: 0,
    look: 'auto',
    hue: 'auto',
    mov: 'both',
  },
});
