import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    // File generati, cartelle degli strumenti e file statici: fuori dal lint
    ignores: [
      'dist/',
      'dist-anteprima/',
      'node_modules/',
      '.wrangler/',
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
    files: ['src/app/**/*.{ts,tsx}', 'src/quiz/**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser } },
  },
  {
    // service worker generato dal build (vite-plugin-pwa)
    files: ['src/app/pwa/sw.ts'],
    languageOptions: { globals: { ...globals.serviceworker } },
  },
);
