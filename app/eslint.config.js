import tseslint from 'typescript-eslint';

/* Кто кого может импортировать. Слои идут снизу вверх, нижний не знает о верхних */
const LAYERS = ['lib', 'domain', 'storage', 'platform', 'state', 'ui', 'features', 'app'];
const ALLOWED = {
  lib: [],
  domain: ['lib'],
  storage: ['lib', 'domain'],
  platform: ['lib'],
  state: ['lib', 'domain', 'storage'],
  ui: ['lib', 'domain'],
  features: ['lib', 'domain', 'storage', 'platform', 'state', 'ui'],
  app: LAYERS,
};

const layerRules = LAYERS.map((layer) => {
  const banned = LAYERS.filter((x) => x !== layer && !ALLOWED[layer].includes(x));
  return {
    files: [`src/${layer}/**/*.ts`],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: banned.map((x) => ({
            regex: `^(\\.\\./)+${x}(/|$)`,
            message: `Слой ${layer} не должен зависеть от ${x}, см. README.`,
          })),
        },
      ],
    },
  };
});

export default tseslint.config(
  {
    ignores: [
      'dist',
      'dist-claude',
      'coverage',
      'node_modules',
      'test-results',
      'playwright-report',
      'scripts/sw-template.js',
    ],
  },
  { files: ['**/*.ts'], extends: [tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked] },
  {
    files: ['**/*.ts'],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    rules: {
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-console': 'error',
      complexity: ['error', 18],
      /* Короткие записи вида «() => void (x = 1)» здесь обычны */
      '@typescript-eslint/no-confusing-void-expression': 'off',
      '@typescript-eslint/no-meaningless-void-operator': 'off',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/no-unnecessary-condition': 'off',
      '@typescript-eslint/prefer-nullish-coalescing': 'off',
      '@typescript-eslint/no-unnecessary-type-parameters': 'off',
    },
  },
  ...layerRules,
  /* Функции расчётов не обращаются к странице и к часам: дата приходит аргументом */
  {
    files: ['src/domain/**/*.ts'],
    rules: {
      'no-restricted-globals': ['error', 'document', 'window', 'localStorage', 'navigator', 'location'],
      'no-restricted-syntax': [
        'error',
        { selector: "MemberExpression[object.name='Date'][property.name='now']", message: 'Передай время аргументом.' },
      ],
    },
  },
);
