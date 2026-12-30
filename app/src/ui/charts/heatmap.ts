import { addDays, formatDate, formatDateLong, startOfWeek } from '../../lib/dates';
import { setsWord } from '../../lib/format';
import { esc } from '../../lib/html';
import type { Draw } from './mount';

const CELL = 15;
const PITCH = CELL + 3;
const LEFT = 28;

/* Календарь тренировок: чем ярче квадрат, тем больше подходов. byDay — начало дня → подходы */
export function heatmap(byDay: ReadonlyMap<number, number>, now: number): Draw {
  return (element, width, height) => {
    const weeks = Math.min(53, Math.floor((width - LEFT) / PITCH));
    const start = addDays(startOfWeek(now), -7 * (weeks - 1));
    const top = Math.max(1, ...byDay.values());
    let svg = '';
    ['Пн', '', 'Ср', '', 'Пт', '', 'Вс'].forEach((name, i) => {
      if (name) svg += `<text x="0" y="${34 + i * PITCH}">${name}</text>`;
    });
    let month = -1;
    let labelX = -99;
    for (let week = 0; week < weeks; week++) {
      const monday = addDays(start, week * 7);
      const x = LEFT + week * PITCH;
      const m = new Date(monday).getMonth();
      if (m !== month && x - labelX > 34 && x < width - 28) {
        svg += `<text x="${x}" y="13">${formatDate(monday, { month: 'short' }).replace('.', '')}</text>`;
        labelX = x;
      }
      month = m;
      for (let d = 0; d < 7; d++) {
        const day = addDays(start, week * 7 + d);
        if (day > now) continue;
        const n = byDay.get(day) ?? 0;
        const fill = n ? `var(--h${Math.ceil((n / top) * 4)})` : 'var(--soft)';
        const tip = `${formatDateLong(day)}\n${n ? setsWord(n) : 'отдых'}`;
        svg += `<rect x="${x}" y="${22 + d * PITCH}" width="${CELL}" height="${CELL}" rx="5"`;
        svg += ` fill="${fill}" data-tip="${esc(tip)}"/>`;
      }
    }
    element.innerHTML = `<svg width="${width}" height="${height}">${svg}</svg>`;
  };
}
