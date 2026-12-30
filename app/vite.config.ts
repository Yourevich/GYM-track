import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { defineConfig } from 'vitest/config';

const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };

/* Две сборки из одного кода: сайт (со своими шрифтами) и страница для claude.ai */
const head = (claude: boolean): Plugin => ({
  name: 'gym-head',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) =>
      html.replace('<!-- head -->', readFileSync(`head/${claude ? 'claude' : 'site'}.html`, 'utf8').trim()),
  },
  load: (id) => (claude && id.endsWith('/styles/fonts.css') ? '' : null),
});

export default defineConfig(({ mode }) => {
  const claude = mode === 'claude';
  return {
    base: './',
    plugins: [head(claude), viteSingleFile({ useRecommendedBuildConfig: true })],
    define: { __CLAUDE__: claude, __VERSION__: JSON.stringify(version) },
    publicDir: claude ? false : 'public',
    build: {
      outDir: claude ? 'dist-claude' : 'dist',
      emptyOutDir: true,
      target: 'es2023',
      cssTarget: ['chrome123', 'safari17.5'],
      modulePreload: { polyfill: false },
    },
    test: {
      include: ['tests/unit/**/*.test.ts'],
      coverage: {
        provider: 'v8',
        include: ['src/domain/**', 'src/lib/**', 'src/storage/**'],
        exclude: ['src/lib/dom.ts', 'src/storage/repository.ts', 'src/domain/types.ts'],
        thresholds: { lines: 90, functions: 90, statements: 90, branches: 85 },
      },
    },
  };
});
