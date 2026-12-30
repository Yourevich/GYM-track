import type { Equipment, ExerciseType, Field, Muscle, SetKind } from '../types';

export const MUSCLES: Record<Muscle, string> = {
  chest: 'Грудь',
  back: 'Спина',
  shoulders: 'Плечи',
  biceps: 'Бицепс',
  triceps: 'Трицепс',
  quads: 'Квадрицепс',
  hams: 'Бицепс бедра',
  glutes: 'Ягодицы',
  calves: 'Икры',
  abs: 'Пресс и кор',
  cardio: 'Кардио',
};
export const MUSCLE_IDS = Object.keys(MUSCLES) as Muscle[];

export const EQUIPMENT: Record<Equipment, string> = {
  bar: 'Штанга',
  db: 'Гантели',
  mach: 'Тренажёр',
  cable: 'Блок',
  body: 'Своё тело',
  other: 'Другое',
};

export interface TypeInfo {
  name: string;
  fields: readonly Field[];
  /* Поле, по которому ставится цель в программе */
  main: 'r' | 't' | 'd';
}

/* Тип задаёт, какие поля вводятся в подходе */
export const TYPES: Record<ExerciseType, TypeInfo> = {
  wr: { name: 'Вес и повторы', fields: ['w', 'r'], main: 'r' },
  bw: { name: 'Своё тело и повторы', fields: ['w', 'r'], main: 'r' },
  t: { name: 'Время', fields: ['t'], main: 't' },
  wt: { name: 'Вес и время', fields: ['w', 't'], main: 't' },
  dt: { name: 'Дистанция и время', fields: ['d', 't'], main: 'd' },
  wd: { name: 'Вес и дистанция', fields: ['w', 'd'], main: 'd' },
};

export const SET_KINDS: Record<SetKind, string> = { n: 'Рабочий', w: 'Разминка', d: 'Дропсет', f: 'До отказа' };
