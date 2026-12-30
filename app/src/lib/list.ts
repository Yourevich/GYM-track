/* Поменять элемент местами с соседом */
export function move<T>(list: T[], index: number, by: number): void {
  const a = list[index];
  const b = list[index + by];
  if (a === undefined || b === undefined) return;
  list[index] = b;
  list[index + by] = a;
}
