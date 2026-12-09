import { readFileSync } from 'node:fs';
import { cloudflareTest } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

// Lo schema del database viene passato ai test come binding e applicato in tests/setup.ts.
const SCHEMA = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: './wrangler.jsonc' },
      miniflare: { bindings: { TEST_SCHEMA: SCHEMA, SETUP_CODE: 'codice-test' } },
    }),
  ],
  test: {
    include: ['tests/api/**/*.test.ts', 'tests/unit/**/*.test.ts'],
    setupFiles: ['./tests/setup.ts'],
  },
});
