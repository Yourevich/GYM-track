/* Кнопки находят своё действие по data-a, поля ввода по data-in. Значение передаётся в data-v */
export type Action = (value: string, element: HTMLElement) => unknown;
export type InputHandler = (element: HTMLInputElement) => void;

const actions = new Map<string, Action>();
const inputs = new Map<string, InputHandler>();
const changes = new Map<string, InputHandler>();

function add<T>(registry: Map<string, T>, items: Record<string, T>): void {
  for (const [name, handler] of Object.entries(items)) {
    if (registry.has(name)) throw new Error(`Имя «${name}» уже занято другим разделом`);
    registry.set(name, handler);
  }
}

export const registerActions = (items: Record<string, Action>): void => add(actions, items);
/* input: на каждый символ. change: когда поле покинули или выбрали значение */
export const registerInputs = (items: Record<string, InputHandler>): void => add(inputs, items);
export const registerChanges = (items: Record<string, InputHandler>): void => add(changes, items);

export const runAction = (name: string, value: string, element: HTMLElement): unknown =>
  actions.get(name)?.(value, element);
export const runInput = (name: string, element: HTMLInputElement): void => inputs.get(name)?.(element);
export const runChange = (name: string, element: HTMLInputElement): void => changes.get(name)?.(element);
