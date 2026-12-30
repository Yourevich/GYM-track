export interface ProgramTemplate {
  id: string;
  name: string;
  who: string;
  /* [название дня, «упражнение подходы от-до отдых», ...] */
  days: readonly (readonly [string, string])[];
}

export const TEMPLATES: readonly ProgramTemplate[] = [
  {
    id: 'full',
    name: 'Всё тело, 3 дня',
    who: 'Для старта и после перерыва',
    days: [
      ['День А', 'squat 3 6-8 150,bench 3 6-8 150,row 3 8-10 120,lateral 3 12-15 60,plank 3 30-60 60'],
      ['День Б', 'rdl 3 8-10 150,ohp 3 6-8 150,latpull 3 8-12 90,legpress 3 10-12 120,dbcurl 3 10-12 60'],
      ['День В', 'frontsquat 3 6-8 150,incldb 3 8-12 120,cablerow 3 8-12 90,legcurl 3 10-12 90,pushdown 3 10-12 60'],
    ],
  },
  {
    id: 'ul',
    name: 'Верх и низ, 4 дня',
    who: 'Каждая мышца дважды в неделю',
    days: [
      ['Верх, сила', 'bench 4 5-7 180,row 4 6-8 150,ohp 3 6-8 150,pullup 3 6-10 120,dbcurl 3 10-12 60'],
      ['Низ, сила', 'squat 4 5-7 180,rdl 3 6-8 150,legpress 3 8-12 120,calfraise 4 10-15 60,hangleg 3 10-15 60'],
      [
        'Верх, объём',
        'incldb 4 8-12 120,cablerow 4 10-12 90,lateral 4 12-15 60,latpull 3 10-12 90,pushdown 3 10-15 60,hammer 3 10-15 60',
      ],
      ['Низ, объём', 'deadlift 3 4-6 180,bulgarian 3 8-12 120,legcurl 4 10-12 90,legext 3 12-15 60,plank 3 45-90 60'],
    ],
  },
  {
    id: 'ppl',
    name: 'Жим, тяга, ноги',
    who: 'От 3 до 6 тренировок в неделю',
    days: [
      ['Жим', 'bench 4 6-8 150,dbpress 3 8-10 120,incldb 3 8-12 90,lateral 4 12-15 60,pushdown 3 10-12 60'],
      ['Тяга', 'deadlift 3 5-6 180,pullup 4 6-10 120,cablerow 3 8-12 90,facepull 3 12-15 60,curl 3 8-12 60'],
      ['Ноги', 'squat 4 6-8 180,rdl 3 8-10 150,legpress 3 10-12 120,legcurl 3 10-12 90,calfraise 4 12-15 60'],
    ],
  },
  {
    id: 'five',
    name: 'Сила 5×5',
    who: 'Базовые движения, 3 дня',
    days: [
      ['День А', 'squat 5 5-5 180,bench 5 5-5 180,row 5 5-5 150'],
      ['День Б', 'squat 5 5-5 180,ohp 5 5-5 180,deadlift 2 5-5 210'],
    ],
  },
  {
    id: 'home',
    name: 'Дома без железа',
    who: 'Нужен только турник',
    days: [
      ['Верх', 'pushup 4 8-20 90,pullup 4 4-10 120,sideplank 3 30-45 45,deadhang 3 30-60 60'],
      ['Низ и кор', 'bwsquat 4 15-25 60,wallsit 3 40-60 60,hangleg 3 8-15 60,plank 3 45-90 45,rope 5 60-120 45'],
    ],
  },
];
