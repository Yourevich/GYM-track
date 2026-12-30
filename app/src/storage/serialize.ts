import type { AppData, RO } from '../domain/types';

/* История и замеры не меняются на месте, поэтому их текст запоминается:
   при каждом касании заново записывается только идущая тренировка */
const known = new WeakMap<object, string>();

function cached(value: object): string {
  let text = known.get(value);
  if (text === undefined) {
    text = JSON.stringify(value);
    known.set(value, text);
  }
  return text;
}

export function serialize(data: RO<AppData>): string {
  const { v, ts, ex, prog, act, log, cur, body, set } = data;
  const head = JSON.stringify({ v, ts, ex, prog, act }).slice(0, -1);
  const current = JSON.stringify(cur);
  const settings = JSON.stringify(set);
  return `${head},"log":${cached(log)},"cur":${current},"body":${cached(body)},"set":${settings}}`;
}
