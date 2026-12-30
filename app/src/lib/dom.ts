export const $ = <T extends HTMLElement = HTMLElement>(selector: string): T | null =>
  document.querySelector<T>(selector);

/* Элемент, который есть в index.html всегда */
export function must<T extends HTMLElement = HTMLElement>(selector: string): T {
  const element = $<T>(selector);
  if (!element) throw new Error(`Нет элемента ${selector}`);
  return element;
}

export const inputValue = (selector: string): string =>
  $<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(selector)?.value ?? '';
