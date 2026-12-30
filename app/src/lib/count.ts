import { num, pad2 } from './format';

/* Числа в тексте, выросшие от нуля до доли share от 0 до 1: «12,4 т», «1 ч 5 мин», «1:30».
   При share = 1 получается исходный текст */
export function countUp(text: string, share: number): string {
  if (share >= 1) return text;
  return text.replace(/\d+(?:[\u00a0\u202f ]\d{3}(?!\d))*(?:,\d+)?/g, (found, at: number) => {
    const digits = found.split(',')[1]?.length ?? 0;
    const value = Number(found.replace(/[^\d,]/g, '').replace(',', '.')) * share;
    return text[at - 1] === ':' ? pad2(Math.floor(value)) : num(value, digits);
  });
}
