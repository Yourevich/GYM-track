/* Склонение: plural(2, 'день', 'дня', 'дней') */
export function plural(n: number, one: string, few: string, many: string): string {
  const x = Math.abs(Math.trunc(n)) % 100;
  const y = x % 10;
  if (x > 10 && x < 20) return many;
  if (y === 1) return one;
  return y > 1 && y < 5 ? few : many;
}

export const num = (n: number | null | undefined, digits = 1): string =>
  (Number(n) || 0).toLocaleString('ru-RU', { maximumFractionDigits: digits });

export const pad2 = (n: number): string => String(n).padStart(2, '0');

/* Секунды как 1:30 или 1:05:00 */
export function duration(value: number | null | undefined): string {
  const s = Math.max(0, Math.round(value || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${pad2(m)}:${pad2(s % 60)}` : `${m}:${pad2(s % 60)}`;
}

export function minutes(ms: number): string {
  const m = Math.round(ms / 6e4);
  return m < 60 ? `${m} мин` : `${Math.floor(m / 60)} ч ${m % 60 ? `${m % 60} мин` : ''}`;
}

export const kg = (n: number | null | undefined, digits?: number): string => `${num(n, digits)} кг`;
export const tons = (n: number): string => (n >= 10000 ? `${num(n / 1000, 1)} т` : `${num(n, 0)} кг`);

export const workouts = (n: number): string => `${n} ${plural(n, 'тренировка', 'тренировки', 'тренировок')}`;
export const setsWord = (n: number): string => `${n} ${plural(n, 'подход', 'подхода', 'подходов')}`;
export const capitalize = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
