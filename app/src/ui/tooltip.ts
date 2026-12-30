import { must } from '../lib/dom';

const box = must('#tip');

export function hideTip(): void {
  box.style.opacity = '0';
}

export function showTip(text: string, x: number, y: number): void {
  box.textContent = text;
  box.style.opacity = '1';
  const { offsetWidth: w, offsetHeight: h } = box;
  box.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, x - w / 2))}px`;
  box.style.top = `${y - h < 8 ? y + 30 : y - h}px`;
}

/* Подсказка у любого элемента с data-tip */
function follow(event: PointerEvent): void {
  if (!(event.target instanceof Element)) return;
  const target = event.target.closest<HTMLElement | SVGElement>('[data-tip]');
  if (target) {
    const box = target.getBoundingClientRect();
    showTip(target.dataset.tip ?? '', event.clientX || box.left + box.width / 2, (event.clientY || box.top) - 12);
  } else if (!event.target.closest('.chart svg')) hideTip();
}

document.addEventListener('pointermove', follow);
document.addEventListener('pointerdown', follow);
addEventListener('scroll', hideTip, { passive: true });
