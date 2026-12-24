// Binding aggiunti solo nei test (vedi vitest.config.ts).
declare namespace Cloudflare {
  interface Env {
    TEST_SCHEMA: string;
    TEST_MIGRAZIONI: { nome: string; sql: string }[];
    /** Testo di wrangler.jsonc: tests/unit/anteprima-separata.test.ts controlla che l'anteprima non usi la produzione. */
    TEST_WRANGLER: string;
    /** Testo di public/_headers (change file-statici-diretti). */
    TEST_INTESTAZIONI_FILE: string;
    /** Fogli di stile di src/ per percorso: tests/unit/stili-vivi.test.ts cerca le regole morte. */
    TEST_FOGLI_STILE: Record<string, string>;
    /** SHA-256 dei file di src/worker/pdf/risorse/: tests/unit/pdf.test.ts controlla il modulo generato. */
    TEST_RISORSE_PDF: Record<string, string>;
    DB_MIGRAZIONI: D1Database;
    /** Bucket vuoto per provare il passaggio dell'archivio (change archivio-in-ue). */
    ARCHIVIO_DI_PRIMA: R2Bucket;
  }
}
