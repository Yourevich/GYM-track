import { currentHue, currentMotion, isDark, PALETTES, toRgb } from './palettes';
import { FRAGMENT, VERTEX } from './shader';

/* Живой градиент. Одно солнце на всё приложение: холст переезжает в текущий блок [data-sun],
   поэтому перерисовка экрана не сбивает движение. */

const UNIFORMS = [
  ...['R', 'C', 'Z', 'T', 'I', 'A', 'K', 'S', 'E', 'M', 'B'],
  ...['c0', 'c1', 'c2', 'c3', 'h0', 'h1', 'h2'],
] as const;

const canvas = document.createElement('canvas');
canvas.className = 'sun';
canvas.setAttribute('aria-hidden', 'true');
const still = matchMedia('(prefers-reduced-motion:reduce)');

let gl: WebGLRenderingContext | null = null;
let tried = false;
let uniforms: Record<string, WebGLUniformLocation | null> = {};
let host: HTMLElement | null = null;

/* Насыщенность 0…1, к которой солнце плавно идёт, и скорость течения */
let target = 0.3;
let speed = 1;
/* Текущая насыщенность и как быстро она меняется */
let heat = 0.3;
let velocity = 0;
let time = Math.random() * 40;
/* Волна от касания: возраст и сила */
let waveAge = 9;
let waveForce = 0;
let motion: number[] | null = null;

let visible = true;
let dirty = true;
let previous = 0;
let frame = 0;
let palette = '';

function compile(context: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = context.createShader(type);
  if (!shader) return null;
  context.shaderSource(shader, source);
  context.compileShader(shader);
  return shader;
}

function init(): void {
  tried = true;
  gl = null;
  let context: WebGLRenderingContext | null = null;
  try {
    context = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  } catch {
    /* Без WebGL останется градиент из CSS */
  }
  if (!context) return;
  const vertex = compile(context, context.VERTEX_SHADER, VERTEX);
  const fragment = compile(context, context.FRAGMENT_SHADER, FRAGMENT);
  const program = context.createProgram();
  if (!vertex || !fragment || !program) return;
  context.attachShader(program, vertex);
  context.attachShader(program, fragment);
  context.bindAttribLocation(program, 0, 'a');
  context.linkProgram(program);
  if (!context.getProgramParameter(program, context.LINK_STATUS)) return;
  context.useProgram(program);
  context.bindBuffer(context.ARRAY_BUFFER, context.createBuffer());
  context.bufferData(context.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), context.STATIC_DRAW);
  context.enableVertexAttribArray(0);
  context.vertexAttribPointer(0, 2, context.FLOAT, false, 0, 0);
  uniforms = Object.fromEntries(UNIFORMS.map((name) => [name, context.getUniformLocation(program, name)]));
  gl = context;
  palette = '';
  dirty = true;
}

canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  gl = null;
  host?.classList.remove('live');
});
canvas.addEventListener('webglcontextrestored', () => {
  init();
  if (gl) host?.classList.add('live');
});
new IntersectionObserver((entries) => {
  visible = entries.at(-1)?.isIntersecting ?? true;
}).observe(canvas);

function setColors(context: WebGLRenderingContext): void {
  const dark = isDark();
  const hue = currentHue();
  if (`${hue}${dark}` === palette) return;
  palette = `${hue}${dark}`;
  dirty = true;
  const { core, halo } = PALETTES[hue];
  const send = (name: string, color: number[]): void => context.uniform3fv(uniforms[name] ?? null, color);
  core.forEach((hex, i) => send(`c${i}`, toRgb(hex)));
  /* В тёмной теме ореол приглушён */
  const dim = hue === 'lime' ? [0.5, 0.6, 0.24] : [0.6, 0.6, 0.6];
  halo.forEach((hex, i) => send(`h${i}`, dark ? toRgb(hex).map((v, k) => v * (dim[k] ?? 1)) : toRgb(hex)));
  send('B', toRgb(dark ? '#121814' : '#f5f0fb'));
}

/* Экран перед стартом: солнце движется заметнее, чтобы звать на тренировку. На самой тренировке движение
   спокойнее и отвечает на вес */
const LIVELY = new Set(['today', 'low']);
const LIVELY_PACE = 1.7;
const lively = (): boolean => LIVELY.has(host?.dataset.sun ?? '');

/* Насыщенность движется как на пружине */
function advance(dt: number): void {
  const wanted = currentMotion();
  if (still.matches) {
    if (Math.abs(target - heat) > 0.002) dirty = true;
    heat = target;
    waveAge = 9;
    if (motion && wanted.some((x, i) => x !== motion?.[i])) dirty = true;
    motion = [...wanted];
    return;
  }
  velocity += ((target - heat) * 38 - velocity * 8.5) * dt;
  heat += velocity * dt;
  time += dt * (0.75 + Math.max(0, heat) * 1.05) * speed * (lively() ? LIVELY_PACE : 1);
  waveAge += dt;
  motion = motion ? motion.map((x, i) => x + ((wanted[i] ?? 0) - x) * Math.min(1, dt * 3.5)) : [...wanted];
}

interface Place {
  x: number;
  y: number;
  size: number;
  scale: number;
}

/* Где солнце в блоке: под крупной цифрой, по центру примера или справа внизу */
function placeIn(block: HTMLElement, width: number, height: number): Place {
  const orbit = block.querySelector('.orbit');
  const wide = width > 620;
  if (orbit) {
    const a = canvas.getBoundingClientRect();
    const b = orbit.getBoundingClientRect();
    return { x: 0.5, y: (b.top + b.height / 2 - a.top) / a.height, size: Math.min(width, 430), scale: 1 };
  }
  if (block.dataset.sun === 'pv') return { x: 0.5, y: 0.5, size: height * 1.22, scale: 1 };
  const y = wide ? 0.6 : block.dataset.sun === 'low' ? 0.7 : 0.58;
  const size = Math.min(width, wide ? 640 : 430);
  /* Солнце плывёт по неровной петле и больше уходит вниз, чтобы не светить под текстом */
  const drift = lively() ? size * 0.11 : 0;
  const x = (wide ? 0.75 : 0.64) + (drift * Math.sin(time * 0.31)) / width;
  return { x, y: y + (drift * (0.7 + 0.5 * Math.sin(time * 0.43 + 1))) / height, size, scale: 1.1 };
}

function draw(dt: number): void {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!gl || !host || !width || !height) return;
  const ratio = Math.min(0.75, 640 / width);
  const w = Math.round(width * ratio);
  const h = Math.round(height * ratio);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
    dirty = true;
  }
  advance(dt);
  if (still.matches && !dirty) return;
  dirty = false;
  const place = placeIn(host, width, height);
  const set = (name: string, value: number): void => gl?.uniform1f(uniforms[name] ?? null, value);
  gl.viewport(0, 0, w, h);
  gl.uniform2f(uniforms.R ?? null, w, h);
  gl.uniform2f(uniforms.C ?? null, w * place.x, h * (1 - place.y));
  set('Z', place.size * ratio);
  set('T', time);
  set('I', Math.max(0, Math.min(1, heat)));
  set('A', waveAge);
  set('K', waveForce);
  set('S', place.scale);
  set('E', lively() ? 1 : 0);
  gl.uniform3fv(uniforms.M ?? null, motion ?? [1, 1, 0]);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

function loop(now: number): void {
  frame = 0;
  if (!host || (!gl && !canvas.isConnected)) return;
  frame = requestAnimationFrame(loop);
  const dt = (now - previous) / 1000;
  /* В покое 30 кадров в секунду, при касании 60 */
  if (dt < (waveAge < 1.4 || Math.abs(velocity) > 0.04 ? 0.014 : 0.03)) return;
  previous = now;
  if (gl && visible && !document.hidden) draw(Math.min(0.05, dt));
}

export const sun = {
  aim(to: number, flow = 1): void {
    target = to;
    speed = flow;
  },
  /* Волна от касания */
  hit(force: number): void {
    waveAge = 0;
    waveForce = force;
    dirty = true;
  },
  /* Чем ближе к рекорду, тем сильнее волна от прибавки */
  hitByStep(up: boolean): void {
    sun.hit(up ? 0.5 + target * 0.65 : 0.15);
  },
  /* Вызывается после каждой отрисовки экрана */
  mount(block: HTMLElement | null): void {
    if (!block) {
      host = null;
      return;
    }
    if (!gl && !tried) init();
    const moved = host?.dataset.sun !== block.dataset.sun;
    host = block;
    if (!gl) return;
    block.prepend(canvas);
    block.classList.add('live');
    visible = true;
    setColors(gl);
    dirty = true;
    if (moved && still.matches) heat = target;
    draw(0.001);
    if (!frame) frame = requestAnimationFrame(loop);
  },
  /* Сменилась тема системы */
  refreshColors(): void {
    if (gl && host) setColors(gl);
  },
};
