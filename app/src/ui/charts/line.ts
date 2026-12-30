import { formatDate } from '../../lib/dates';
import { esc, html } from '../../lib/html';
import { hideTip, showTip } from '../tooltip';
import type { Draw } from './mount';
import { curve, textWidth, ticks } from './scale';

export interface LinePoint {
  t: number;
  v: number;
  /* Вторая строка подсказки */
  note?: string;
}
interface Options {
  /* Маленький график без шкалы и подсказок */
  spark?: boolean;
  lowerIsBetter?: boolean;
}
type Format = (v: number) => string;

const clamp = (x: number, min: number, max: number): number => Math.max(min, Math.min(max, x));
const FULL_DATE: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' };

const gradient = (id: string): string => html`
  <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="var(--ac)" stop-opacity=".42"/>
    <stop offset=".55" stop-color="var(--halo)" stop-opacity=".2"/>
    <stop offset="1" stop-color="var(--halo)" stop-opacity="0"/>
  </linearGradient></defs>`;

/* Подписи дат под графиком, от 2 до 6. Если день один, подпись одна по центру */
function dates(from: number, to: number, fit: number, at: (t: number) => { x: number; y: number }): string {
  const text = (t: number, anchor: string): string =>
    `<text x="${at(t).x}" y="${at(t).y}" text-anchor="${anchor}">${esc(formatDate(t))}</text>`;
  if (from === to) return text(from, 'middle');
  const n = clamp(fit, 1, 5);
  return Array.from({ length: n + 1 }, (_, i) =>
    text(from + ((to - from) * i) / n, i === 0 ? 'start' : i === n ? 'end' : 'middle'),
  ).join('');
}

export function lineChart(points: readonly LinePoint[], format: Format, options: Options = {}): Draw {
  return (element, width, height) => {
    const first = points[0];
    const last = points.at(-1);
    if (!first || !last) return;
    const { spark } = options;
    const values = points.map((p) => p.v);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const scale = spark ? [min * 0.98, max * 1.02 || 1] : ticks(min, max);
    const low = scale[0] ?? 0;
    const high = scale.at(-1) ?? 1;
    const left = spark ? 6 : Math.max(...scale.map((t) => textWidth(format(t)))) + 12;
    const right = spark ? 8 : 16;
    const bottom = height - (spark ? 6 : 26);
    const upper = spark ? 10 : 26;
    const single = last.t === first.t;
    const x = (t: number): number =>
      single ? (left + width - right) / 2 : left + ((t - first.t) / (last.t - first.t)) * (width - left - right);
    const y = (v: number): number => upper + (1 - (v - low) / (high - low || 1)) * (bottom - upper);

    let svg = '';
    if (!spark) {
      for (const t of scale) {
        svg += `<path d="M${left} ${y(t)}H${width}" stroke="var(--line)"/>`;
        svg += `<text x="${left - 10}" y="${y(t) + 4}" text-anchor="end">${esc(format(t))}</text>`;
      }
      svg += dates(first.t, last.t, Math.floor((width - left) / 90), (t) => ({ x: x(t), y: height - 5 }));
    }
    const path = curve(points.map((p) => [x(p.t), y(p.v)]));
    const fill = `${element.id}g`;
    svg += `<path d="${path}L${x(last.t)} ${bottom}L${x(first.t)} ${bottom}Z" fill="url(#${fill})"/>${gradient(fill)}`;
    svg += `<path d="${path}" fill="none" stroke="var(--ac)" stroke-width="2.5"`;
    svg += ' stroke-linejoin="round" stroke-linecap="round"/>';

    const best = points.reduce((a, p) => ((options.lowerIsBetter ? p.v < a.v : p.v > a.v) ? p : a), first);
    for (const p of new Set(spark ? [last] : [best, last])) {
      svg += `<circle cx="${x(p.t)}" cy="${y(p.v)}" r="5" fill="var(--ac)" stroke="var(--solid)" stroke-width="2"/>`;
    }
    if (spark) {
      element.innerHTML = `<svg width="${width}" height="${height}" aria-hidden="true">${svg}</svg>`;
      return;
    }
    const label = (options.lowerIsBetter ? 'Лучший: ' : 'Рекорд: ') + format(best.v);
    const half = textWidth(label) / 2;
    svg += html`
      <text class="v" text-anchor="middle" x="${clamp(x(best.t), left + half, width - half)}"
        ${' '}y="${Math.max(13, y(best.v) - 12)}">${esc(label)}</text>
      <g class="cr" display="none"><path stroke="var(--ink)"/>
        <circle r="5" fill="var(--ink)" stroke="var(--solid)" stroke-width="2"/></g>`;
    element.innerHTML = `<svg width="${width}" height="${height}" tabindex="0">${svg}</svg>`;
    addCursor(element, points, { x, y, upper, bottom, format });
  };
}

interface Geometry {
  x: (t: number) => number;
  y: (v: number) => number;
  upper: number;
  bottom: number;
  format: Format;
}

/* Подсказка ведётся пальцем, мышью или стрелками */
function addCursor(element: HTMLElement, points: readonly LinePoint[], g: Geometry): void {
  const svg = element.querySelector('svg');
  const cursor = element.querySelector('.cr');
  const line = cursor?.querySelector('path');
  const dot = cursor?.querySelector('circle');
  if (!svg || !cursor || !line || !dot) return;
  let index = points.length - 1;
  const show = (i: number): void => {
    const p = points[i];
    if (!p) return;
    index = i;
    const px = g.x(p.t);
    const box = svg.getBoundingClientRect();
    cursor.removeAttribute('display');
    line.setAttribute('d', `M${px} ${g.upper}V${g.bottom}`);
    dot.setAttribute('cx', String(px));
    dot.setAttribute('cy', String(g.y(p.v)));
    const text = [g.format(p.v), formatDate(p.t, FULL_DATE), p.note].filter(Boolean).join('\n');
    showTip(text, box.left + px, box.top + g.y(p.v) - 14);
  };
  const hide = (): void => {
    cursor.setAttribute('display', 'none');
    hideTip();
  };
  const follow = (event: PointerEvent): void => {
    const px = event.clientX - svg.getBoundingClientRect().left;
    const distance = points.map((p) => Math.abs(g.x(p.t) - px));
    show(distance.indexOf(Math.min(...distance)));
  };
  svg.onpointermove = svg.onpointerdown = follow;
  svg.onpointerleave = svg.onblur = hide;
  svg.onfocus = () => {
    if (svg.matches(':focus-visible')) show(index);
  };
  svg.onkeydown = (event) => {
    const step = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
    if (!step) return;
    event.preventDefault();
    show(clamp(index + step, 0, points.length - 1));
  };
}
