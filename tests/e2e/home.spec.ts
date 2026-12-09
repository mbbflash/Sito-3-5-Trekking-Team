import { expect, test } from '@playwright/test';

test('la home si apre e mostra la prossima uscita o il messaggio di calendario vuoto', async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await page.goto('/');
  await expect(page).toHaveTitle('Tre Quinti Trekking');
  await expect(page.locator('#hero h1')).toBeVisible();
  await expect(page.locator('#prossima')).not.toContainText('Caricamento');
  expect(errori).toEqual([]);
});

test('il menu porta al calendario delle uscite', async ({ page, isMobile }) => {
  await page.goto('/');
  if (isMobile) await page.locator('#menuBtn').click();
  await page.locator('nav button[data-vai="uscite"]').click();
  await expect(page).toHaveURL(/#uscite$/);
  await expect(page.getByRole('heading', { name: 'Prossime uscite' })).toBeVisible();
});

test('il sito è installabile: manifest e service worker', async ({ page }) => {
  await page.goto('/');
  const manifest = await page.evaluate(async () => (await fetch('/manifest.webmanifest')).json());
  expect(manifest.short_name).toBe('3/5 Trekking');
  const attivo = await page.evaluate(async () => !!(await navigator.serviceWorker.ready).active);
  expect(attivo).toBe(true);
});

test('fasce fotografiche in home e intestazione con foto in Convenzioni', async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await page.goto('/');
  await expect(page.locator('#app .fascia')).toHaveCount(2);
  await expect(page.locator('#app .fascia img').first()).toHaveAttribute('srcset', /fascia-valle-800\.jpg 800w/);
  await page.goto('/#convenzioni');
  await expect(page.locator('#heroSez.hero-corto h1')).toHaveText('Convenzioni');
  await expect(page.locator('#heroSez')).toHaveClass(/foto/);
  expect(errori).toEqual([]);
});
