/* Любой текст от человека или из файла вставляется в разметку только через esc() */
export const esc = (value: string | number | null | undefined): string =>
  String(value ?? '').replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

type Part = string | number | false | null | undefined | readonly string[];

const text = (part: Part): string =>
  part === false || part == null ? '' : typeof part === 'object' ? part.join('') : String(part);

/* Шаблон разметки: переносы строк с отступами в самом шаблоне убираются, подставленные значения не меняются */
export const html = (strings: TemplateStringsArray, ...parts: Part[]): string =>
  strings.map((chunk, i) => chunk.replace(/\n\s*/g, '') + (i < parts.length ? text(parts[i]) : '')).join('');
