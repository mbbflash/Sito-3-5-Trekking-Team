import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    // Codice storico (src/index.js, src/pagina.html, anteprima/) e file generati: fuori dal lint
    // finché non vengono riscritti nelle fasi successive della migrazione.
    ignores: [
      'dist/',
      'node_modules/',
      '.wrangler/',
      'src/index.js',
      'anteprima/',
      'public/',
      'src/worker/worker-configuration.d.ts',
      '.agents/',
      '.claude/',
      'test-results/',
      'playwright-report/',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    languageOptions: { globals: { ...globals.node } },
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
);
