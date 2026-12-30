/* Проверяет то, чего не видит линтер: размер файлов, кольцевые импорты и связи между разделами */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

const MAX_LINES = 300;
/* Стили после форматирования занимают больше строк */
const MAX_CSS_LINES = 350;
const MAX_WIDTH = 120;
/* Списки данных и код видеокарты длиннее обычного */
const LONG_ALLOWED = ['src/domain/catalog/exercises.ts', 'src/domain/catalog/templates.ts', 'src/ui/sun/shader.ts'];

const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).map((f) => join('src', f));
const sources = files.filter((f) => f.endsWith('.ts') || f.endsWith('.css'));
const problems = [];
const imports = new Map();

for (const file of sources) {
  const text = readFileSync(file, 'utf8');
  const lines = text.split('\n');
  if (!LONG_ALLOWED.includes(file)) {
    const max = file.endsWith('.css') ? MAX_CSS_LINES : MAX_LINES;
    if (lines.length > max) problems.push(`${file}: ${lines.length} строк, предел ${max}`);
    lines.forEach((line, i) => {
      if ([...line].length > MAX_WIDTH && file.endsWith('.ts')) problems.push(`${file}:${i + 1}: длиннее ${MAX_WIDTH}`);
    });
  }
  if (!file.endsWith('.ts')) continue;
  if (/ style="(?![^"]*\$\{)/.test(text)) problems.push(`${file}: постоянный стиль в разметке, вынеси его в CSS`);
  /* Импорты типов при сборке исчезают и колец не создают */
  const links = [...text.matchAll(/^(?:import|export)(?! type)[^;]*?from '(\.[^']+)'|^import '(\.[^']+)'/gm)]
    .map((m) => join(dirname(file), m[1] ?? m[2]))
    .map((target) => [`${target}.ts`, join(target, 'index.ts')].find((x) => sources.includes(x)))
    .filter(Boolean);
  imports.set(file, links);
  const feature = file.match(/^src\/features\/([^/]+)/)?.[1];
  for (const m of text.matchAll(/from '(\.[^']+)'/g)) {
    const other = relative('src/features', join(dirname(file), m[1])).split('/')[0];
    if (feature && other !== '..' && other !== feature) {
      problems.push(`${file}: раздел ${feature} не должен импортировать раздел ${other}`);
    }
  }
}

const done = new Set();
function visit(file, path) {
  if (path.includes(file)) {
    problems.push(`Кольцо: ${[...path.slice(path.indexOf(file)), file].join(' → ')}`);
    return;
  }
  if (done.has(file)) return;
  for (const next of imports.get(file) ?? []) visit(next, [...path, file]);
  done.add(file);
}
for (const file of imports.keys()) visit(file, []);

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`Архитектура в порядке, файлов: ${sources.length}`);
