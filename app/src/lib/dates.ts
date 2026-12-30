import { pad2, plural } from './format';

export const DAY = 864e5;
export const HOUR = 36e5;

export function startOfDay(t: number): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return +d;
}

/* Через календарь, а не через миллисекунды: в день перевода часов не 24 часа */
export function addDays(t: number, n: number): number {
  const d = new Date(t);
  d.setDate(d.getDate() + n);
  return +d;
}

export function startOfWeek(t: number): number {
  const d = new Date(startOfDay(t));
  return addDays(+d, -((d.getDay() + 6) % 7));
}

export const daysBetween = (a: number, b: number): number => Math.round((startOfDay(a) - startOfDay(b)) / DAY);

const SHORT: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' };
export const SHORT_YEAR: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: '2-digit' };

export const formatDate = (t: number, options: Intl.DateTimeFormatOptions = SHORT): string =>
  new Date(t).toLocaleDateString('ru-RU', options).replace(/ г\.$/, '');

export function formatDateLong(t: number): string {
  const sameYear = new Date(t).getFullYear() === new Date().getFullYear();
  return formatDate(t, { day: 'numeric', month: 'long', ...(sameYear ? {} : { year: 'numeric' }) });
}

/* 2026-12-30 по местному времени */
export function isoDate(t: number): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function ago(t: number): string {
  const n = daysBetween(Date.now(), t);
  if (n <= 0) return 'сегодня';
  if (n === 1) return 'вчера';
  return n < 7 ? `${n} ${plural(n, 'день', 'дня', 'дней')} назад` : formatDateLong(t);
}
