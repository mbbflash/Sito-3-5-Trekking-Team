import { env } from 'cloudflare:workers';
import { beforeAll } from 'vitest';

// Applica schema.sql al database D1 locale dei test (le istruzioni sono idempotenti: CREATE TABLE IF NOT EXISTS).
beforeAll(async () => {
  const istruzioni = env.TEST_SCHEMA.replace(/--.*$/gm, '')
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);
  await env.DB.batch(istruzioni.map((s) => env.DB.prepare(s)));
});
