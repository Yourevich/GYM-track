/* Создаёт dist/sw.js: офлайн-режим. Имя кеша зависит от содержимого страницы, поэтому обновляется вместе с ней */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const page = readFileSync('dist/index.html');
const version = createHash('sha256').update(page).digest('hex').slice(0, 8);
const files = [
  './',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'icon-180.png',
  'inter-tight-cyrillic-wght-normal.woff2',
  'inter-tight-latin-wght-normal.woff2',
];
const source = readFileSync('scripts/sw-template.js', 'utf8');
writeFileSync(
  'dist/sw.js',
  source.replace('__CACHE__', `gym-${version}`).replace("['__FILES__']", JSON.stringify(files)),
);
console.log(`dist/sw.js: кеш gym-${version}`);
