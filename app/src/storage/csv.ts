import { SET_KINDS } from '../domain/catalog/muscles';
import { exerciseOf, type Db } from '../domain/db';
import { isoDate } from '../lib/dates';

const HEADER = [
  'Дата',
  'Тренировка',
  'Упражнение',
  'Подход',
  'Тип',
  'Вес, кг',
  'Повторы',
  'Секунды',
  'Дистанция',
  'Единица',
  'RPE',
  'Заметка',
];

function cell(value: string | number): string {
  let text = String(value);
  /* Текст, похожий на формулу, таблица не должна выполнить */
  if (/^[=+@-]/.test(text) && isNaN(Number(text.replace(',', '.')))) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

const decimal = (n: number | null): string => (n == null ? '' : String(n).replace('.', ','));

export function toCsv(db: Db): string {
  const rows: (string | number)[][] = [HEADER];
  for (const w of db.log) {
    for (const item of w.items) {
      const e = exerciseOf(db, item.ex);
      const unit = e.type === 'dt' ? 'км' : e.type === 'wd' ? 'м' : '';
      item.sets.forEach((s, k) =>
        rows.push([
          isoDate(w.start),
          w.name,
          e.name,
          k + 1,
          SET_KINDS[s.k],
          decimal(s.w),
          decimal(s.r),
          decimal(s.t),
          decimal(s.d),
          s.d == null ? '' : unit,
          decimal(s.e),
          item.note,
        ]),
      );
    }
  }
  return `\ufeff${rows.map((row) => row.map(cell).join(';')).join('\r\n')}`;
}
