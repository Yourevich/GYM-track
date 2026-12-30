import { esc } from '../../lib/html';

export type Draw = (element: HTMLElement, width: number, height: number) => void;

interface Mounted {
  id: string;
  height: number;
  draw: Draw;
  width?: number;
}
let mounted: Mounted[] = [];

/* Место под график. Рисуется после вставки в страницу, когда известна ширина */
export function chart(height: 58 | 150 | 220 | 230 | 260, draw: Draw, label: string): string {
  const id = `c${mounted.length}`;
  mounted.push({ id, height, draw });
  return `<div class="chart h${height}" id="${id}" role="img" aria-label="${esc(label)}"></div>`;
}

const observer = new ResizeObserver((entries) => {
  for (const { target, contentRect } of entries) {
    const item = mounted.find((c) => c.id === target.id);
    if (!item || !contentRect.width || item.width === contentRect.width) continue;
    item.width = contentRect.width;
    item.draw(target as HTMLElement, item.width, item.height);
  }
});

/* До отрисовки экрана */
export function resetCharts(): void {
  observer.disconnect();
  mounted = [];
}
/* После неё */
export function mountCharts(): void {
  for (const { id } of mounted) {
    const element = document.getElementById(id);
    if (element) observer.observe(element);
  }
}
