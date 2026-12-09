import { expect, test, type Page } from '@playwright/test';

// PWA (spec pwa, change migrazione-stack fase 3): gira sul build di produzione servito da `vite preview`
// (progetto "pwa" in playwright.config.ts), perché `vite dev` non genera il service worker. Solo dati finti.

const PROVA = {
  nome: 'Prova',
  cognome: 'Direttivo',
  email: 'prova.direttivo@example.com',
  password: 'password-di-prova',
};

/** Aspetta che il service worker sia attivo e controlli la pagina. */
async function conServiceWorker(page: Page, indirizzo: string): Promise<void> {
  await page.goto(indirizzo);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
}

const indirizziInCache = (page: Page) =>
  page.evaluate(async () => {
    const tutti: string[] = [];
    for (const nome of await caches.keys())
      for (const r of await (await caches.open(nome)).keys()) tutti.push(new URL(r.url).pathname);
    return tutti;
  });

test('il sito storico è installabile: manifest e service worker', async ({ page }) => {
  await conServiceWorker(page, '/');
  const manifest = await page.evaluate(async () => (await fetch('/manifest.webmanifest')).json());
  expect(manifest.short_name).toBe('3/5 Trekking');
  const cdp = await page.context().newCDPSession(page);
  expect((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors).toEqual([]);
});

test('il nuovo frontend è installabile e si apre senza rete con l avviso offline', async ({ page, context }) => {
  await conServiceWorker(page, '/nuovo/');
  const cdp = await context.newCDPSession(page);
  expect((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors).toEqual([]);
  await page.goto('/nuovo/uscite');
  await expect(page.getByRole('heading', { name: 'Prossime uscite' })).toBeVisible();
  await expect(page.locator('#prossima, .card.evento, .vuoto-msg').first()).toBeVisible();

  await context.setOffline(true);
  await page.goto('/nuovo/uscite');
  await expect(page.getByRole('heading', { name: 'Prossime uscite' })).toBeVisible();
  await expect(page.locator('.avviso-app.offline')).toContainText('Sei offline');
  await page.goto('/');
  await expect(page.locator('#hero h1')).toBeVisible();
  await page.goto('/nuovo/area');
  await expect(page.getByText("L'area soci richiede la connessione a internet.")).toBeVisible();
  await context.setOffline(false);
});

test('area soci e pannello direttivo non finiscono nella copia offline', async ({ page }) => {
  await conServiceWorker(page, '/nuovo/');
  await page.request.post('/api/setup', { data: PROVA });
  await page.goto('/nuovo/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await expect(page.locator('.schede a').first()).toBeVisible();
  for (const scheda of [
    '/nuovo/area/mie',
    '/nuovo/area/profilo',
    '/nuovo/area/direttivo',
    '/nuovo/area/direttivo/soci',
  ]) {
    await page.goto(scheda);
    await expect(page.locator('#corpo')).not.toContainText('Caricamento');
  }
  const salvati = await indirizziInCache(page);
  expect(salvati).toContain('/api/eventi');
  expect(
    salvati.filter((u) => u.startsWith('/api/') && !['/api/eventi', '/api/archivio', '/api/numeri'].includes(u)),
  ).toEqual([]);
});
