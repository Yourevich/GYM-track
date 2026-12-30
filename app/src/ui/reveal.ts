import { countUp } from '../lib/count';

/* Появление показателей при входе в «Обзор»: цифры набегают, графики дорисовываются. Каждый блок оживает один раз,
   когда попадает на экран. Чтобы убрать эффект, достаточно удалить вызов reveal() в app/render.ts */

const BLOCKS = '.card,.tile,.multi button';
const NUMBERS = '.n';
const COUNT_MS = 750;

let observer: IntersectionObserver | null = null;
let frames = new Set<number>();

/* Текст перед единицей измерения: в «12<small>т</small>» это «12» */
const numberIn = (element: Element): Text | null =>
  element.firstChild instanceof Text && /\d/.test(element.firstChild.data) ? element.firstChild : null;

function count(node: Text, full: string): void {
  const start = performance.now();
  const step = (now: number): void => {
    const left = 1 - Math.min(1, Math.max(0, now - start) / COUNT_MS);
    node.data = countUp(full, 1 - left ** 3);
    if (left > 0) next(step);
  };
  next(step);
}

function next(step: (now: number) => void): void {
  const id = requestAnimationFrame((now) => {
    frames.delete(id);
    step(now);
  });
  frames.add(id);
}

/* До отрисовки экрана: дальше показывается обычная страница без эффекта */
export function resetReveal(): void {
  observer?.disconnect();
  observer = null;
  frames.forEach(cancelAnimationFrame);
  frames = new Set();
}

export function reveal(root: HTMLElement): void {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const waiting = new Map<Element, () => void>();
  for (const block of root.querySelectorAll<HTMLElement>(BLOCKS)) {
    const numbers = [...block.querySelectorAll<HTMLElement>(NUMBERS)].flatMap((element) => {
      const node = numberIn(element);
      if (!node) return [];
      const full = node.data;
      /* Ширина под итоговое число, чтобы строки не прыгали */
      element.style.minWidth = `${Math.ceil(element.getBoundingClientRect().width)}px`;
      return [{ node, full }];
    });
    numbers.forEach(({ node, full }) => (node.data = countUp(full, 0)));
    block.classList.add('reveal');
    waiting.set(block, () => {
      block.classList.add('play');
      numbers.forEach(({ node, full }) => count(node, full));
    });
  }
  observer = new IntersectionObserver(
    (entries, self) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        self.unobserve(target);
        waiting.get(target)?.();
      }
    },
    { rootMargin: '0px 0px -12% 0px' },
  );
  for (const block of waiting.keys()) observer.observe(block);
}
