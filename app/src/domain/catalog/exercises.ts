import type { Equipment, Exercise, ExerciseType, Muscle } from '../types';

/* id | название | основная мышца | помогают | тип записи | снаряд.
   Снаряд one: одна гантель, вес не удваивается в тоннаже. id менять нельзя: по нему находятся записи. */
const SOURCE = `bench|Жим штанги лёжа|chest|triceps,shoulders|wr|bar
inclbench|Жим штанги на наклонной|chest|triceps,shoulders|wr|bar
dbbench|Жим гантелей лёжа|chest|triceps,shoulders|wr|db
incldb|Жим гантелей на наклонной|chest|triceps,shoulders|wr|db
fly|Разведение гантелей лёжа|chest||wr|db
crossover|Сведение в кроссовере|chest||wr|cable
pecdeck|Сведение в тренажёре «бабочка»|chest||wr|mach
dips|Отжимания на брусьях|chest|triceps|bw|body
pushup|Отжимания от пола|chest|triceps|bw|body
deadlift|Становая тяга|back|hams,glutes|wr|bar
pullup|Подтягивания|back|biceps|bw|body
latpull|Тяга верхнего блока|back|biceps|wr|cable
row|Тяга штанги в наклоне|back|biceps|wr|bar
dbrow|Тяга гантели одной рукой|back|biceps|wr|one
cablerow|Тяга нижнего блока|back|biceps|wr|cable
hyper|Гиперэкстензия|back|glutes,hams|bw|body
shrug|Шраги с гантелями|back||wr|db
ohp|Жим штанги стоя|shoulders|triceps|wr|bar
dbpress|Жим гантелей сидя|shoulders|triceps|wr|db
lateral|Махи гантелями в стороны|shoulders||wr|db
reardelt|Обратная «бабочка»|shoulders|back|wr|mach
facepull|Тяга каната к лицу|shoulders|back|wr|cable
curl|Подъём штанги на бицепс|biceps||wr|bar
dbcurl|Подъём гантелей на бицепс|biceps||wr|db
hammer|Молотки|biceps||wr|db
preacher|Сгибания на скамье Скотта|biceps||wr|mach
closebench|Жим узким хватом|triceps|chest|wr|bar
french|Французский жим|triceps||wr|bar
pushdown|Разгибания на блоке|triceps||wr|cable
squat|Приседания со штангой|quads|glutes|wr|bar
frontsquat|Фронтальные приседания|quads|glutes|wr|bar
legpress|Жим ногами|quads|glutes|wr|mach
legext|Разгибания ног|quads||wr|mach
bulgarian|Болгарские выпады|quads|glutes|wr|db
lunge|Выпады с гантелями|quads|glutes|wr|db
bwsquat|Приседания без веса|quads|glutes|bw|body
rdl|Румынская тяга|hams|glutes,back|wr|bar
legcurl|Сгибания ног лёжа|hams||wr|mach
hipthrust|Ягодичный мост со штангой|glutes|hams|wr|bar
kbswing|Махи гирей|glutes|hams|wr|other
calfraise|Подъёмы на носки стоя|calves||wr|mach
seatedcalf|Подъёмы на носки сидя|calves||wr|mach
plank|Планка|abs||t|body
sideplank|Боковая планка|abs||t|body
hangleg|Подъёмы ног в висе|abs||bw|body
crunch|Скручивания на блоке|abs||wr|cable
abwheel|Ролик для пресса|abs||bw|body
deadhang|Вис на турнике|back||t|body
wplank|Планка с весом|abs||wt|other
wallsit|Стульчик у стены|quads||t|body
farmer|Прогулка фермера|back|abs|wd|db
sled|Толкание саней|quads|glutes|wd|other
run|Бег|cardio||dt|other
rower|Гребной тренажёр|cardio|back|dt|mach
bike|Велотренажёр|cardio||dt|mach
ski|Эллипс|cardio||dt|mach
rope|Скакалка|cardio|calves|t|other`;

const stepFor = (equipment: Equipment): number => (equipment === 'db' ? 2 : equipment === 'mach' ? 5 : 2.5);

function parse(line: string): Exercise {
  const [id = '', name = '', mus = '', sec = '', type = '', gear = ''] = line.split('|');
  const eq = (gear === 'one' ? 'db' : gear) as Equipment;
  return {
    id,
    name,
    mus: mus as Muscle,
    sec: sec ? (sec.split(',') as Muscle[]) : [],
    type: type as ExerciseType,
    eq,
    x2: gear === 'db',
    step: stepFor(eq),
  };
}

export const BASE_EXERCISES: readonly Exercise[] = SOURCE.split('\n').map(parse);
