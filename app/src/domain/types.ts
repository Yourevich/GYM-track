export type Muscle =
  'chest' | 'back' | 'shoulders' | 'biceps' | 'triceps' | 'quads' | 'hams' | 'glutes' | 'calves' | 'abs' | 'cardio';
export type Equipment = 'bar' | 'db' | 'mach' | 'cable' | 'body' | 'other';
export type ExerciseType = 'wr' | 'bw' | 't' | 'wt' | 'dt' | 'wd';
/* Поля подхода: вес, повторы, секунды, дистанция */
export type Field = 'w' | 'r' | 't' | 'd';
/* n рабочий, w разминка, d дропсет, f до отказа */
export type SetKind = 'n' | 'w' | 'd' | 'f';

/* Короткие имена полей ниже — это формат сохранённых записей v:1. Переименовывать их нельзя. */

export interface Exercise {
  id: string;
  name: string;
  mus: Muscle;
  sec: Muscle[];
  type: ExerciseType;
  eq: Equipment;
  /* Две гантели: в тоннаже вес удваивается */
  x2: boolean;
  step: number;
}

export interface WorkoutSet {
  w: number | null;
  r: number | null;
  t: number | null;
  d: number | null;
  k: SetKind;
  /* RPE, тяжесть подхода */
  e: number | null;
  done: boolean;
  at: number | null;
}

export interface Plan {
  sets: number;
  lo: number;
  hi: number;
  rest: number;
}

export interface WorkoutItem {
  ex: string;
  note: string;
  plan: Plan | null;
  sets: WorkoutSet[];
}

export interface Workout {
  id: string;
  start: number;
  end: number | null;
  name: string;
  prog: string | null;
  day: string | null;
  note: string;
  items: WorkoutItem[];
}

export interface CurrentWorkout extends Workout {
  /* true: правка записи или тренировка задним числом, без таймеров */
  edit?: boolean;
  /* Открытое упражнение и подход */
  xi: number;
  si: number;
  /* Когда кончится отдых и сколько он длится, секунды */
  re?: number | null;
  rt?: number | null;
  /* Когда запущен секундомер */
  sw?: number | null;
}

export interface PlannedExercise extends Plan {
  ex: string;
}

export interface ProgramDay {
  id: string;
  name: string;
  items: PlannedExercise[];
}

export interface Program {
  id: string;
  name: string;
  days: ProgramDay[];
}

export interface BodyWeight {
  t: number;
  w: number;
}

export type Look = 'auto' | 'light' | 'dark';
export type Hue = 'auto' | 'sunset' | 'lime' | 'aurora';
export type Motion = 'both' | 'breath' | 'flow' | 'wave';

export interface Settings {
  rest: number;
  auto: boolean;
  snd: boolean;
  bar: number;
  plates: number[];
  goal: number;
  backup: number;
  look: Look;
  hue: Hue;
  mov: Motion;
}

export interface AppData {
  v: number;
  ts: number;
  ex: Exercise[];
  prog: Program[];
  act: string | null;
  log: Workout[];
  cur: CurrentWorkout | null;
  body: BodyWeight[];
  set: Settings;
}

/* Данные только для чтения на всю глубину: так компилятор не даёт менять записи в обход state */
export type RO<T> = T extends readonly (infer U)[]
  ? readonly RO<U>[]
  : T extends object
    ? { readonly [K in keyof T]: RO<T[K]> }
    : T;
