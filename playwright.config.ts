import { defineConfig, devices } from '@playwright/test';

// Test end-to-end sul sito servito da `vite dev` con il database D1 locale
// (inizializzato con `npm run db:local`). I test della PWA (tests/e2e/pwa.spec.ts) girano invece sul build di
// produzione servito da `vite preview`, perché solo il build genera il service worker.
// Tutti i test girano su computer; su telefono girano solo quelli con il tag `@telefono` (menu, layout delle pagine
// principali, modulo d'iscrizione, area soci), perché il resto non cambia con lo schermo e raddoppierebbe i tempi.
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  // il sito si usa dall'Italia: con il fuso della CI (UTC), dopo mezzanotte "oggi" nelle pagine era ancora ieri
  use: { baseURL: 'http://localhost:5173', trace: 'off', timezoneId: 'Europe/Rome' },
  projects: [
    { name: 'telefono', use: { ...devices['Pixel 7'] }, testIgnore: /pwa\.spec\.ts/, grep: /@telefono/ },
    { name: 'computer', use: { ...devices['Desktop Chrome'] }, testIgnore: /pwa\.spec\.ts/ },
    {
      name: 'pwa',
      use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:4173' },
      testMatch: /pwa\.spec\.ts/,
    },
  ],
  webServer: [
    {
      command: 'npx vite dev --port 5173 --strictPort',
      url: 'http://localhost:5173/api/eventi',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: 'npx vite build && npx vite preview --port 4173 --strictPort',
      url: 'http://localhost:4173/api/eventi',
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
  ],
});
