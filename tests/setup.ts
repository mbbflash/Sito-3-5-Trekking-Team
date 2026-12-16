import { env } from 'cloudflare:workers';
import { beforeAll } from 'vitest';
import { istruzioniSql } from './sql';

// Applica schema.sql al database D1 locale dei test (le istruzioni sono idempotenti: CREATE TABLE IF NOT EXISTS),
// divise come fa wrangler (change test-affidabili).
beforeAll(async () => {
  await env.DB.batch(istruzioniSql(env.TEST_SCHEMA).map((s) => env.DB.prepare(s)));
});
