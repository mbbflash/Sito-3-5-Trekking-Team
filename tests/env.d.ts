// Binding aggiunti solo nei test (vedi vitest.config.ts).
declare namespace Cloudflare {
  interface Env {
    TEST_SCHEMA: string;
    TEST_MIGRAZIONI: { nome: string; sql: string }[];
    /** Testo di wrangler.jsonc: tests/unit/anteprima-separata.test.ts controlla che l'anteprima non usi la produzione. */
    TEST_WRANGLER: string;
    DB_MIGRAZIONI: D1Database;
  }
}
