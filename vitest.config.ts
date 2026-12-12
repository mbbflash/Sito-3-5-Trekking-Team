import { cpSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cloudflareTest } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

// Lo schema del database viene passato ai test come binding e applicato in tests/setup.ts.
const SCHEMA = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');

// Gli assets dei test: public/ più la pagina d'ingresso index.html, che nel sito vero arriva dal build.
// Così i test vedono il Worker rispondere con index.html agli indirizzi del frontend.
const ASSETS = mkdtempSync(join(tmpdir(), 'tq-assets-'));
cpSync('public', ASSETS, { recursive: true });
cpSync('index.html', join(ASSETS, 'index.html'));
// pagine del quiz della serata (change quiz-annuale)
cpSync('quiz.html', join(ASSETS, 'quiz.html'));
cpSync('quiz-accesso.html', join(ASSETS, 'quiz-accesso.html'));

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: './wrangler.jsonc' },
      miniflare: {
        bindings: { TEST_SCHEMA: SCHEMA, SETUP_CODE: 'codice-test' },
        assets: { directory: ASSETS, binding: 'ASSETS' },
      },
    }),
  ],
  test: {
    include: ['tests/api/**/*.test.ts', 'tests/unit/**/*.test.ts'],
    setupFiles: ['./tests/setup.ts'],
  },
});
