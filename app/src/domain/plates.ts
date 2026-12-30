import { kg, num } from '../lib/format';
import type { Exercise, RO, Settings } from './types';

type Gym = Pick<RO<Settings>, 'bar' | 'plates'>;

/* Какие блины повесить на одну сторону. rest — сколько не добрать до нужного веса */
export function splitPlates(weight: number, gym: Gym): { plates: number[]; rest: number; tooLight: boolean } {
  let side = (weight - gym.bar) / 2;
  const plates: number[] = [];
  if (side < 0) return { plates, rest: 0, tooLight: true };
  for (const p of gym.plates) {
    while (side >= p - 1e-6 && plates.length < 12) {
      plates.push(p);
      side -= p;
    }
  }
  return { plates, rest: Math.round(side * 200) / 100, tooLight: false };
}

export function platesHint(e: RO<Exercise>, weight: number | null, gym: Gym): string {
  if (e.eq !== 'bar' || weight == null) return '';
  const { plates, rest, tooLight } = splitPlates(weight, gym);
  if (tooLight) return `Гриф весит ${kg(gym.bar, 2)}`;
  if (!plates.length) return 'Пустой гриф';
  const parts = [...new Set(plates)].map((x) => {
    const n = plates.filter((y) => y === x).length;
    return (n > 1 ? `${n} × ` : '') + num(x, 2);
  });
  return `На сторону: ${parts.join(' + ')}${rest > 0 ? `. Не хватает ${kg(rest, 2)}` : ''}`;
}
