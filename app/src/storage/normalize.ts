import { EQUIPMENT, MUSCLES, SET_KINDS, TYPES } from '../domain/catalog/muscles';
import { emptyData } from '../domain/defaults';
import type {
  AppData,
  CurrentWorkout,
  Equipment,
  Exercise,
  ExerciseType,
  Hue,
  Look,
  Motion,
  Muscle,
  Plan,
  Program,
  SetKind,
  Settings,
  Workout,
} from '../domain/types';
import { uid } from '../lib/id';

type Raw = Record<string, unknown>;

const isRaw = (x: unknown): x is Raw => !!x && typeof x === 'object';
const list = (x: unknown): Raw[] => (Array.isArray(x) ? x.filter(isRaw) : []);
const str = (x: unknown, fallback = ''): string =>
  typeof x === 'string' ? x : typeof x === 'number' ? String(x) : fallback;
const number = (x: unknown): number | null => (x == null || x === '' || !isFinite(Number(x)) ? null : Number(x));
const oneOf = <T extends string>(x: unknown, dictionary: Record<T, unknown>): x is T =>
  typeof x === 'string' && Object.hasOwn(dictionary, x);
const pick = <T extends string>(x: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.find((v) => v === x) ?? fallback;

const planOf = (p: Raw): Plan => ({
  sets: Math.max(1, Math.min(20, number(p.sets) || 3)),
  lo: number(p.lo) || 1,
  hi: number(p.hi) || number(p.lo) || 1,
  rest: number(p.rest) ?? 120,
});

const exerciseOf = (e: Raw): Exercise => ({
  id: str(e.id),
  name: str(e.name, 'Без названия'),
  mus: oneOf<Muscle>(e.mus, MUSCLES) ? e.mus : 'chest',
  sec: (Array.isArray(e.sec) ? e.sec : []).filter((m) => oneOf<Muscle>(m, MUSCLES)),
  type: e.type as ExerciseType,
  eq: oneOf<Equipment>(e.eq, EQUIPMENT) ? e.eq : 'other',
  x2: !!e.x2,
  step: number(e.step) || 2.5,
});

const programOf = (p: Raw): Program => ({
  id: str(p.id),
  name: str(p.name),
  days: list(p.days).map((d) => ({
    id: str(d.id),
    name: str(d.name),
    items: list(d.items).map((i) => ({ ex: str(i.ex), ...planOf(i) })),
  })),
});

const workoutOf = (w: Raw): Workout => ({
  id: str(w.id) || uid(),
  start: number(w.start) || Date.now(),
  end: number(w.end),
  name: str(w.name, 'Тренировка'),
  prog: w.prog ? str(w.prog) : null,
  day: w.day ? str(w.day) : null,
  note: str(w.note),
  items: list(w.items).map((i) => ({
    ex: str(i.ex),
    note: str(i.note),
    plan: isRaw(i.plan) ? planOf(i.plan) : null,
    sets: list(i.sets).map((s) => ({
      w: number(s.w),
      r: number(s.r),
      t: number(s.t),
      d: number(s.d),
      k: oneOf<SetKind>(s.k, SET_KINDS) ? s.k : 'n',
      e: number(s.e),
      done: !!s.done,
      at: number(s.at),
    })),
  })),
});

const currentOf = (c: Raw): CurrentWorkout => ({
  ...workoutOf(c),
  edit: !!c.edit,
  xi: number(c.xi) || 0,
  si: number(c.si) || 0,
  re: number(c.re),
  rt: number(c.rt),
  sw: number(c.sw),
});

function settingsOf(s: Raw, defaults: Settings): Settings {
  const plates = Array.isArray(s.plates)
    ? s.plates.map(number).filter((x): x is number => x != null && x > 0)
    : defaults.plates;
  return {
    rest: number(s.rest) ?? 120,
    auto: s.auto !== false,
    snd: s.snd !== false,
    bar: number(s.bar) ?? 20,
    goal: Math.max(1, Math.min(7, number(s.goal) || 3)),
    backup: number(s.backup) || 0,
    look: pick<Look>(s.look, ['light', 'dark'], 'auto'),
    hue: pick<Hue>(s.hue, ['sunset', 'lime', 'aurora'], 'auto'),
    mov: pick<Motion>(s.mov, ['breath', 'flow', 'wave'], 'both'),
    plates: plates.sort((a, b) => b - a),
  };
}

/* Приводит любые внешние данные к формату v:1. Всё незнакомое отбрасывается, поэтому сначала проверь версию */
export function normalize(input: unknown): AppData {
  const data = emptyData();
  if (!isRaw(input)) return data;
  data.ts = number(input.ts) || 0;
  data.ex = list(input.ex)
    .filter((e) => oneOf<ExerciseType>(e.type, TYPES))
    .map(exerciseOf);
  data.prog = list(input.prog).map(programOf);
  data.log = list(input.log)
    .map(workoutOf)
    .sort((a, b) => a.start - b.start);
  if (isRaw(input.cur) && input.cur.items) data.cur = currentOf(input.cur);
  data.act = data.prog.find((p) => p.id === input.act)?.id ?? data.prog[0]?.id ?? null;
  data.body = list(input.body)
    .flatMap((b) => {
      const t = number(b.t);
      const w = number(b.w);
      return t && w ? [{ t, w }] : [];
    })
    .sort((a, b) => a.t - b.t);
  data.set = settingsOf(isRaw(input.set) ? input.set : {}, data.set);
  return data;
}
