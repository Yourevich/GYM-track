import { defineConfig } from '@playwright/test';

const PORT = 4173;

/* Проверяется готовая сборка, поэтому перед запуском нужен npm run build */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? 'github' : 'line',
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 390, height: 844 },
    locale: 'ru-RU',
    timezoneId: 'Europe/Moscow',
    reducedMotion: 'reduce',
    actionTimeout: 6000,
    /* Свой Chrome вместо скачанного: CHROME=/usr/bin/google-chrome npm run test:e2e */
    launchOptions: { executablePath: process.env.CHROME },
  },
  webServer: { command: `npx vite preview --port ${PORT} --strictPort`, port: PORT },
});
