/* Рисует иконки приложения в public/. Нужно запускать, только если меняется рисунок: npm run icons */
import { chromium } from '@playwright/test';

/* Имя, размер и масштаб штанги: у icon-mask запас по краям, потому что Android обрезает её по кругу */
const ICONS = [
  ['icon-512', 512, 1],
  ['icon-192', 192, 1],
  ['icon-180', 180, 1],
  ['icon-mask', 512, 0.78],
];

const drawing = (size, scale) => `
  <body style="margin:0"><svg width="${size}" height="${size}" viewBox="0 0 100 100">
    <defs><radialGradient id="g" cx=".5" cy=".62" r=".62">
      <stop offset="0" stop-color="#f2611d"/><stop offset=".42" stop-color="#f2611d"/>
      <stop offset=".66" stop-color="#d9a0c4"/><stop offset=".85" stop-color="#d6c6ff"/>
      <stop offset="1" stop-color="#eee8fb"/>
    </radialGradient></defs>
    <rect width="100" height="100" fill="url(#g)"/>
    <g transform="translate(50 50) scale(${scale})" fill="#0f1011">
      <rect x="-36" y="-3.5" width="72" height="7" rx="3.5"/>
      <rect x="-26" y="-21" width="10" height="42" rx="5"/>
      <rect x="16" y="-21" width="10" height="42" rx="5"/>
    </g></svg>`;

const browser = await chromium.launch({ executablePath: process.env.CHROME });
const page = await browser.newPage();
for (const [name, size, scale] of ICONS) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(drawing(size, scale));
  await page.screenshot({ path: `public/${name}.png` });
}
await browser.close();
