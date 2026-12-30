/* Ровные деления шкалы, которые накрывают все значения */
export function ticks(low: number, high: number, count = 4): number[] {
  const range = high - low || Math.abs(high) || 1;
  const power = 10 ** Math.floor(Math.log10(range / count));
  const step = [1, 2, 2.5, 5, 10].map((x) => x * power).find((x) => range / x <= count) ?? power * 10;
  const start = Math.floor(low / step) * step;
  const out: number[] = [];
  for (let v = start; v < high + step * 0.999; v += step) out.push(Number(v.toFixed(6)));
  if (out.length < 2) out.push(start + step);
  return out;
}

/* Примерная ширина подписи в пикселях */
export const textWidth = (text: string | number): number => String(text).length * 7.4;

export type XY = readonly [number, number];

/* Монотонная кривая: не выходит за реальные значения */
export function curve(points: readonly XY[]): string {
  const first = points[0];
  if (!first) return '';
  if (points.length < 2) return `M${first[0]},${first[1]}`;
  const slopes: number[] = [];
  points.forEach((p, i) => {
    const next = points[i + 1];
    if (next) slopes.push((next[1] - p[1]) / (next[0] - p[0] || 1));
  });
  const tangents = points.map((_, i) => {
    const a = slopes[i - 1];
    const b = slopes[i];
    if (a === undefined) return b ?? 0;
    if (b === undefined) return a;
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  const f = (n: number): string => n.toFixed(1);
  let path = `M${f(first[0])} ${f(first[1])}`;
  points.forEach((p, i) => {
    const next = points[i + 1];
    if (!next) return;
    const h = (next[0] - p[0]) / 3;
    const from = `${f(p[0] + h)} ${f(p[1] + (tangents[i] ?? 0) * h)}`;
    const to = `${f(next[0] - h)} ${f(next[1] - (tangents[i + 1] ?? 0) * h)}`;
    path += `C${from} ${to} ${f(next[0])} ${f(next[1])}`;
  });
  return path;
}
