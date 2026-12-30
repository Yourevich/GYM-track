import { esc, html } from '../lib/html';
import { icon, type IconName } from './icons';

/* Подпись кнопки — готовая разметка, поэтому чужой текст в ней нужно экранировать */
export const button = (action: string, value: string | number, label: string, className = ''): string =>
  `<button class="b ${className}" data-a="${action}" data-v="${esc(value)}">${label}</button>`;

export const goButton = (action: string, value: string, label: string): string =>
  button(action, value, `${label}<i>${icon.play}</i>`, 'p big go');

export const iconButton = (action: string, value: string | number, name: IconName, label: string, extra = ''): string =>
  html`
  <button class="ic ${extra}" data-a="${action}" data-v="${esc(value)}" aria-label="${esc(label)}">
    ${icon[name]}</button>`;

export const moveButton = (value: string, name: 'up' | 'down', enabled: boolean): string => html`
  <button class="ic" data-a="imv" data-v="${esc(value)}" aria-label="${name === 'up' ? 'Выше' : 'Ниже'}"
    ${enabled ? '' : ' disabled'}>${icon[name]}</button>`;

export const avatar = (name: IconName): string => `<span class="av">${icon[name]}</span>`;

export const listButton = (action: string, value: string, name: IconName, title: string, note: string): string => html`
  <button class="li" data-a="${action}" data-v="${esc(value)}">${avatar(name)}
    <span class="grow"><b>${esc(title)}</b><span class="sm mute">${esc(note)}</span></span>
  </button>`;

/* Число и мелкая единица рядом */
export const withUnit = (value: string | number, unit: string): string => `${value}<small>${unit}</small>`;

export type Option<T extends string | number = string> = readonly [T, string];

export const segments = (action: string, current: string | number | null, options: readonly Option[]): string => html`
  <div class="seg">${options.map(
    ([value, label]) =>
      `<button data-a="${action}" data-v="${value}" aria-pressed="${value === String(current)}">${label}</button>`,
  )}</div>`;

export const chip = (action: string, value: string | number, label: string, pressed: boolean): string =>
  `<button class="chip" data-a="${action}" data-v="${value}" aria-pressed="${pressed}">${label}</button>`;

export const selectOptions = (options: readonly Option<string | number>[], current: string | number): string =>
  options
    .map(
      ([value, label]) => `<option value="${esc(value)}" ${value === current ? 'selected' : ''}>${esc(label)}</option>`,
    )
    .join('');

export const table = (head: readonly string[], rows: readonly (readonly (string | number)[])[]): string => html`
  <div class="scroll"><table>
    <thead><tr>${head.map((x) => `<th>${x}</th>`)}</tr></thead>
    <tbody>${rows.map((row) => `<tr>${row.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`)}</tbody>
  </table></div>`;

export const details = (title: string, body: string): string => `<details><summary>${title}</summary>${body}</details>`;

/* Пункты меню в окне: [действие, значение, название, пояснение] */
export type MenuItem = readonly [action: string, value: string | number, title: string, note?: string];
export const menu = (items: readonly (MenuItem | false)[]): string => html`
  <div>${items
    .filter((x) => x !== false)
    .map(
      ([action, value, title, note]) => html`
        <button class="li" data-a="${action}" data-v="${esc(value)}">
          <span class="grow"><b>${esc(title)}</b>${note ? `<span class="sm mute">${esc(note)}</span>` : ''}</span>
        </button>`,
    )}</div>`;

export const insightRow = (x: { text: string; ex?: string }): string => html`
  <li><span>${esc(x.text)}</span>
    ${x.ex ? `<button class="link" data-a="exo" data-v="${esc(x.ex)}">График</button>` : ''}</li>`;

/* «↑ 12%», «↓ 5%» или слово, если не изменилось */
export const change = (percent: number, same: string): string =>
  percent > 0 ? `↑ ${percent}%` : percent < 0 ? `↓ ${-percent}%` : same;
