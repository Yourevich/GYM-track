import type { Hue, Motion } from '../../domain/types';

interface Palette {
  core: readonly [string, string, string, string];
  halo: readonly [string, string, string];
}

export const PALETTES: Record<Exclude<Hue, 'auto'>, Palette> = {
  sunset: { core: ['#ffc7a0', '#ff9558', '#f76f26', '#f25514'], halo: ['#cfdcff', '#cbb6ff', '#c48dff'] },
  lime: { core: ['#a3b86a', '#a9c43c', '#cbe63f', '#f0ff7d'], halo: ['#cfe6c0', '#b9dc7a', '#cfe84a'] },
  aurora: { core: ['#b5d0ff', '#9aa6ff', '#b77df8', '#ff6fae'], halo: ['#cdeaff', '#bfc4ff', '#ffb3dc'] },
};

/* Движение: дыхание, течение красок, волны */
export const MOTIONS: Record<Motion, readonly [number, number, number]> = {
  both: [1, 1, 0],
  breath: [1.9, 0, 0],
  flow: [0, 1.1, 0],
  wave: [0.6, 0, 1],
};

const theme: { hue: Hue; motion: Motion } = { hue: 'auto', motion: 'both' };
export const setTheme = (hue: Hue, motion: Motion): void => {
  Object.assign(theme, { hue, motion });
};

export function isDark(): boolean {
  const scheme = getComputedStyle(document.documentElement).colorScheme;
  return scheme === 'dark' || (scheme !== 'light' && matchMedia('(prefers-color-scheme:dark)').matches);
}

export const currentMotion = (): readonly [number, number, number] => MOTIONS[theme.motion];
export const currentHue = (): keyof typeof PALETTES =>
  theme.hue === 'auto' ? (isDark() ? 'lime' : 'sunset') : theme.hue;

export type Rgb = [number, number, number];
export const toRgb = (hex: string): Rgb => {
  const part = (i: number): number => parseInt(hex.slice(i, i + 2), 16) / 255;
  return [part(1), part(3), part(5)];
};

/* Цвет на шкале: stops — положения цветов от 0 до 1 */
export function ramp(colors: readonly string[], value: number, stops: readonly number[]): string {
  const k = Math.max(
    1,
    stops.findIndex((s, i) => i > 0 && value <= s),
  );
  const from = stops[k - 1] ?? 0;
  const share = (value - from) / ((stops[k] ?? 1) - from);
  const a = toRgb(colors[k - 1] ?? '#000000');
  const b = toRgb(colors[k] ?? '#000000');
  return `rgb(${a.map((x, i) => Math.round((x + ((b[i] ?? 0) - x) * share) * 255)).join()})`;
}
