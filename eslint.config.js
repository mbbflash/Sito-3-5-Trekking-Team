import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    // Codice storico (src/pagina.html, anteprima/) e file generati: fuori dal lint
    // finché non vengono riscritti nelle fasi successive della migrazione.
    ignores: [
      'dist/',
      'dist-anteprima/',
      'node_modules/',
      '.wrangler/',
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
  {
    // nuovo frontend React: gira nel browser
    files: ['src/app/**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser } },
  },
  {
    // service worker generato dal build (vite-plugin-pwa)
    files: ['src/app/pwa/sw.ts'],
    languageOptions: { globals: { ...globals.serviceworker } },
  },
);
