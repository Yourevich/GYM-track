import { num } from '../../lib/format';
import { esc } from '../../lib/html';
import type { Draw } from './mount';
import { textWidth, ticks } from './scale';

export interface Column {
  value: number;
  label: string;
  tip: string;
}

export function columnChart(columns: readonly Column[], format: (v: number) => string): Draw {
  return (element, width, height) => {
    const scale = ticks(0, Math.max(1, ...columns.map((c) => c.value)));
    const high = scale.at(-1) ?? 1;
    const axis = (t: number): string => (!t ? '0' : high >= 1e4 ? `${num(t / 1000)} т` : format(t));
    const left = Math.max(...scale.map((t) => textWidth(axis(t)))) + 12;
    const bottom = height - 26;
    const upper = 22;
    const step = (width - left) / columns.length;
    const bar = Math.min(46, Math.max(2, step - (step > 16 ? 6 : 2)));
    const y = (v: number): number => upper + (1 - v / high) * (bottom - upper);

    let svg = '';
    for (const t of scale) {
      svg += `<path d="M${left} ${y(t)}H${width}" stroke="var(--line)"/>`;
      svg += `<text x="${left - 10}" y="${y(t) + 4}" text-anchor="end">${esc(axis(t))}</text>`;
    }
    const every = Math.ceil(62 / step);
    let best = 0;
    columns.forEach((c, i) => {
      if (c.value > (columns[best]?.value ?? 0)) best = i;
      const x = left + step * i + (step - bar) / 2;
      const h = bottom - y(c.value);
      const last = i === columns.length - 1;
      if (c.value > 0) {
        const fill = last ? 'var(--ac)' : 'var(--pale)';
        svg += `<rect class="bar" style="--i:${i / columns.length}"`;
        svg += ` x="${x}" y="${y(c.value)}" width="${bar}" height="${h}"`;
        svg += ` rx="${Math.min(bar, h) / 2}" fill="${fill}"/>`;
      }
      const half = textWidth(c.label) / 2;
      if ((columns.length - 1 - i) % every === 0 && x + bar / 2 - half >= left - 8) {
        const labelX = Math.min(width - half, x + bar / 2);
        svg += `<text x="${labelX}" y="${height - 5}" text-anchor="middle">${esc(c.label)}</text>`;
      }
      svg += `<rect x="${left + step * i}" y="${upper}" width="${step}" height="${bottom - upper}"`;
      svg += ` fill="transparent" data-tip="${esc(c.tip)}"/>`;
    });
    const top = columns[best];
    if (top?.value) {
      const half = textWidth(format(top.value)) / 2;
      const x = Math.max(left + half, Math.min(width - half, left + step * (best + 0.5)));
      svg += `<text class="v" text-anchor="middle" x="${x}" y="${y(top.value) - 7}">${esc(format(top.value))}</text>`;
    }
    element.innerHTML = `<svg width="${width}" height="${height}">${svg}</svg>`;
  };
}
