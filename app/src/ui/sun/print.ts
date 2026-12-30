import { currentHue, PALETTES, ramp } from './palettes';

/* Застывший отпечаток тренировки для истории: heat от 0 до 1 */
export function sunPrint(heat: number): string {
  const { core, halo } = PALETTES[currentHue()];
  const h = Math.max(0, Math.min(1, heat));
  const r = 30 + h * 14;
  const inner = `${ramp(core, h, [0, 0.35, 0.7, 1])} 0 ${r}%`;
  const outer = `${ramp(halo, h, [0, 0.5, 1])} ${r + 24 - h * 8}%`;
  const background = `radial-gradient(circle at 50% 56%,${inner},${outer},transparent 74%)`;
  return `<span class="print" style="background:${background}" aria-hidden="true"></span>`;
}
