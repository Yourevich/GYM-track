import { addDays, HOUR, startOfDay, startOfWeek } from '../lib/dates';
import { BASE_EXERCISES } from './catalog/exercises';
import { TEMPLATES } from './catalog/templates';
import { emptyData } from './defaults';
import { fromTemplate } from './programs';
import type { AppData, WorkoutItem } from './types';

const WEEKS = 26;
/* Стартовый вес и прибавка за неделю */
const START: Record<string, readonly [number, number]> = {
  bench: [70, 0.62],
  row: [60, 0.55],
  ohp: [42.5, 0.28],
  squat: [85, 0.95],
  rdl: [75, 0.8],
  legpress: [140, 2.6],
  calfraise: [70, 0.8],
  incldb: [22, 0.22],
  cablerow: [55, 0.5],
  lateral: [8, 0.1],
  latpull: [55, 0.45],
  pushdown: [25, 0.25],
  hammer: [12, 0.1],
  deadlift: [110, 1.15],
  bulgarian: [12, 0.24],
  legcurl: [35, 0.35],
  legext: [45, 0.5],
  dbcurl: [12, 0.12],
  pullup: [0, 0.25],
};

/* Выдуманные полгода тренировок для «Посмотреть пример». Числа каждый раз одинаковые */
export function demoData(now: number): AppData {
  const data = emptyData();
  const template = TEMPLATES[1];
  if (!template) return data;
  const program = fromTemplate(template);
  data.prog = [program];
  data.act = program.id;
  data.set.goal = 4;

  let seed = 7;
  const random = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const monday = (week: number): number => addDays(startOfWeek(now), -7 * (WEEKS - 1 - week));

  for (let week = 0; week < WEEKS; week++) {
    program.days.forEach((day, d) => {
      const date = addDays(startOfWeek(now), -7 * (WEEKS - 1 - week) + ([0, 1, 3, 4][d] ?? 0));
      if (startOfDay(date) >= startOfDay(now) || random() < 0.1 || week === 13) return;
      const start = date + (18 * 60 + random() * 70) * 6e4;
      let clock = start;
      const items = day.items.map((plan): WorkoutItem => {
        const e = BASE_EXERCISES.find((x) => x.id === plan.ex);
        const from = START[plan.ex];
        const step = e?.step ?? 2.5;
        /* Жим стоя застревает на 17-й неделе, чтобы было видно подсказку о застое */
        const grown = plan.ex === 'ohp' && week > 17 ? 17 : week;
        const w = from ? Math.round((from[0] + from[1] * grown) / step) * step : null;
        const { ex, sets, lo, hi, rest } = plan;
        return {
          ex,
          note: '',
          plan: { sets, lo, hi, rest },
          sets: Array.from({ length: sets }, (_, k) => {
            clock += (rest + 45) * 1000;
            const r = Math.max(1, Math.round(hi - k * 0.7 - random() * 1.4));
            const timed = e?.type === 't';
            const t = timed ? Math.round((lo + week * 1.2 - k * 4) / 5) * 5 : null;
            return { w, r: timed ? null : r, t, d: null, k: 'n', e: null, done: true, at: clock };
          }),
        };
      });
      data.log.push({
        id: `d${week}${d}`,
        start,
        end: clock,
        name: day.name,
        prog: program.id,
        day: day.id,
        note: '',
        items,
      });
    });
  }
  for (let week = 0; week < WEEKS; week++) {
    data.body.push({ t: monday(week) + 8 * HOUR, w: Math.round((79 + week * 0.11 + random() * 0.9) * 10) / 10 });
  }
  data.log.sort((a, b) => a.start - b.start);
  return data;
}
