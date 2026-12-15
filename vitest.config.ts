import { cpSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cloudflareTest } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

// Lo schema del database viene passato ai test come binding e applicato in tests/setup.ts.
const SCHEMA = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');
// Le migrazioni D1 in ordine (change migrazioni-database): tests/unit/migrazioni.test.ts le confronta con schema.sql.
const MIGRAZIONI = readdirSync('migrations')
  .filter((f) => f.endsWith('.sql'))
  .sort()
  .map((nome) => ({ nome, sql: readFileSync(join('migrations', nome), 'utf8') }));

// I fogli di stile di src/ (change palette-bordeaux-bosco): nei test Vitest un import di un .css arriva vuoto, quindi
// tests/unit/colori.test.ts li riceve come binding per controllare la palette e i colori scritti a mano.
const FILE_CSS = (readdirSync('src', { recursive: true }) as string[])
  .filter((f) => f.endsWith('.css'))
  .sort()
  .map((f) => ({ nome: join('src', f).replaceAll('\\', '/'), testo: readFileSync(join('src', f), 'utf8') }));

// Gli assets dei test: public/ più la pagina d'ingresso index.html, che nel sito vero arriva dal build.
// Così i test vedono il Worker rispondere con index.html agli indirizzi del frontend.
const ASSETS = mkdtempSync(join(tmpdir(), 'tq-assets-'));
cpSync('public', ASSETS, { recursive: true });
cpSync('index.html', join(ASSETS, 'index.html'));
// pagine del quiz della serata (change quiz-annuale)
cpSync('quiz.html', join(ASSETS, 'quiz.html'));

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: './wrangler.jsonc' },
      miniflare: {
        bindings: {
          TEST_SCHEMA: SCHEMA,
          TEST_MIGRAZIONI: MIGRAZIONI,
          TEST_FILE_CSS: FILE_CSS,
          SETUP_CODE: 'codice-test',
        },
        // secondo database, vuoto, su cui il test applica le migrazioni
        d1Databases: ['DB_MIGRAZIONI'],
        assets: { directory: ASSETS, binding: 'ASSETS' },
      },
    }),
  ],
  test: {
    include: ['tests/api/**/*.test.ts', 'tests/unit/**/*.test.ts'],
    setupFiles: ['./tests/setup.ts'],
  },
});
