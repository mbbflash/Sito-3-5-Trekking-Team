// Binding aggiunti solo nei test (vedi vitest.config.ts).
declare namespace Cloudflare {
  interface Env {
    TEST_SCHEMA: string;
    TEST_MIGRAZIONI: { nome: string; sql: string }[];
    TEST_FILE_CSS: { nome: string; testo: string }[];
    DB_MIGRAZIONI: D1Database;
  }
}
