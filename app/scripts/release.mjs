/* Кладёт готовый сайт в корень репозитория, откуда его раздаёт GitHub Pages.
   С ключом --check ничего не меняет, а проверяет, что корень совпадает со сборкой */
import { copyFileSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = '..';
const files = readdirSync('dist');
const differs = files.filter(
  (f) => !existsSync(join(root, f)) || !readFileSync(join('dist', f)).equals(readFileSync(join(root, f))),
);

if (process.argv.includes('--check')) {
  if (differs.length) {
    console.error(`Сайт в корне отличается от сборки: ${differs.join(', ')}. Запусти npm run release.`);
    process.exit(1);
  }
  console.log('Сайт в корне совпадает со сборкой');
} else {
  for (const file of differs) copyFileSync(join('dist', file), join(root, file));
  console.log(differs.length ? `Обновлено: ${differs.join(', ')}` : 'Изменений нет');
}
