import { cpSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cloudflareTest } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';
import { impronte } from './scripts/caratteri-pdf.mjs';

// Lo schema del database viene passato ai test come binding e applicato in tests/setup.ts.
const SCHEMA = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');
// Le migrazioni D1 in ordine (change migrazioni-database): tests/unit/migrazioni.test.ts le confronta con schema.sql.
const MIGRAZIONI = readdirSync('migrations')
  .filter((f) => f.endsWith('.sql'))
  .sort()
  .map((nome) => ({ nome, sql: readFileSync(join('migrations', nome), 'utf8') }));

// Le intestazioni dei file serviti senza il Worker (change file-statici-diretti): devono essere quelle del Worker.
const INTESTAZIONI_FILE = readFileSync(new URL('./public/_headers', import.meta.url), 'utf8');

// La configurazione del Worker (change pubblicazione-protetta): l'anteprima non deve puntare ai dati di produzione.
const WRANGLER = readFileSync(new URL('./wrangler.jsonc', import.meta.url), 'utf8');

// I fogli di stile del frontend (change un-solo-foglio-di-stile): tests/unit/stili-vivi.test.ts cerca regole per classi
// che nessun componente usa più. Passano come binding perché nei test un import di un .css arriva vuoto.
const FOGLI_STILE = Object.fromEntries(
  readdirSync('src', { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.css'))
    .map((f) => ['src/' + f.replaceAll('\\', '/'), readFileSync(join('src', f), 'utf8')]),
);

// Impronte dei caratteri e della fascia del PDF delle ricevute (change ricevute-direttivo): tests/unit/pdf.test.ts
// controlla che src/worker/pdf/risorse.ts sia stato rigenerato dopo ogni cambio dei file.
const RISORSE_PDF = impronte();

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
          TEST_WRANGLER: WRANGLER,
          TEST_INTESTAZIONI_FILE: INTESTAZIONI_FILE,
          TEST_FOGLI_STILE: FOGLI_STILE,
          TEST_RISORSE_PDF: RISORSE_PDF,
          SETUP_CODE: 'codice-test',
        },
        // secondo database, vuoto, su cui il test applica le migrazioni
        d1Databases: ['DB_MIGRAZIONI'],
        // in locale i due bucket di produzione hanno lo stesso nome e quindi gli stessi file: per provare il passaggio
        // serve un bucket a parte (change archivio-in-ue)
        r2Buckets: ['ARCHIVIO_DI_PRIMA'],
        assets: { directory: ASSETS, binding: 'ASSETS' },
      },
    }),
  ],
  test: {
    include: ['tests/api/**/*.test.ts', 'tests/unit/**/*.test.ts'],
    setupFiles: ['./tests/setup.ts'],
    // il primo test di ogni file carica tutto il Worker: da solo ci mette circa 3 secondi, su un computer occupato
    // superava i 5 concessi di norma e risultava rosso senza un difetto
    testTimeout: 15_000,
  },
});
