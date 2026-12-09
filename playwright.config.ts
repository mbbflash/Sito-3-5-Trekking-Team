import { defineConfig, devices } from '@playwright/test';

// Test end-to-end sul sito servito da `vite dev` con il database D1 locale
// (inizializzato con `npm run db:local`).
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: 'http://localhost:5173', trace: 'off' },
  projects: [
    { name: 'telefono', use: { ...devices['Pixel 7'] } },
    { name: 'computer', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: 'npx vite dev --port 5173 --strictPort',
    url: 'http://localhost:5173/api/eventi',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
