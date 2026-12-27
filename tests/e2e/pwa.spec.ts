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

test('il sito è installabile e si apre senza rete con l avviso offline', async ({ page, context }) => {
  await conServiceWorker(page, '/');
  const manifest = await page.evaluate(async () => (await fetch('/manifest.webmanifest')).json());
  expect(manifest.short_name).toBe('3/5 Trekking');
  expect(manifest.start_url).toBe('/');
  const cdp = await context.newCDPSession(page);
  expect((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors).toEqual([]);
  await page.goto('/eventi');
  await expect(page.getByRole('heading', { name: 'Prossimi eventi' })).toBeVisible();
  await expect(page.locator('#prossima, .card.evento, .vuoto-msg').first()).toBeVisible();

  await context.setOffline(true);
  await page.goto('/eventi');
  await expect(page.getByRole('heading', { name: 'Prossimi eventi' })).toBeVisible();
  await expect(page.locator('.avviso-app.offline')).toContainText('Sei offline');
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: /Camminiamo insieme dal 2018/ })).toBeVisible();
  // anche un indirizzo mai aperto si apre senza rete: è la stessa pagina del build
  await page.goto('/faq');
  await expect(page.getByRole('heading', { name: 'Domande frequenti' })).toBeVisible();
  await page.goto('/area');
  await expect(page.getByText("L'area soci richiede la connessione a internet.")).toBeVisible();
  await context.setOffline(false);
});

// change telefono-pieno: la copia non salvata non deve nascondere la risposta appena arrivata dalla rete
test('con la memoria del telefono piena le uscite arrivano lo stesso dalla rete', async ({ page, context }) => {
  await conServiceWorker(page, '/');
  expect(context.serviceWorkers()).toHaveLength(1);
  await context.serviceWorkers()[0]?.evaluate(() => {
    Cache.prototype.put = () => Promise.reject(new DOMException('Spazio finito', 'QuotaExceededError'));
  });
  const r = await page.evaluate(async () => {
    const x = await fetch('/api/eventi');
    return { stato: x.status, copia: x.headers.get('x-da-cache') };
  });
  expect(r).toEqual({ stato: 200, copia: null });
});

test('senza rete il quiz non mostra le pagine del sito', async ({ page, context }) => {
  await conServiceWorker(page, '/');
  await context.setOffline(true);
  await expect(page.goto('/quiz')).rejects.toThrow(/ERR_INTERNET_DISCONNECTED/);
  await context.setOffline(false);
});

// change link-server-dalle-pagine: le navigazioni verso /api/ vanno in rete e il rimando del server arriva al browser.
// Qui Google non è configurato, quindi il server rimanda al modulo di adesione con l'esito "non-disponibile".
test("con il service worker l'avvio dell'accesso con Google segue il rimando del server", async ({ page }) => {
  await conServiceWorker(page, '/associazione');
  await page.goto('/api/auth/google?scopo=adesione');
  await expect(page).toHaveURL(/\/associazione\?accesso=non-disponibile$/);
  await expect(page.getByText('Pagina non trovata')).toHaveCount(0);
  expect(await indirizziInCache(page)).not.toContain('/api/auth/google');
});

test('area soci e pannello direttivo non finiscono nella copia offline', async ({ page }) => {
  await conServiceWorker(page, '/');
  await page.request.post('/api/setup', { data: PROVA });
  await page.goto('/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await expect(page.locator('.schede a').first()).toBeVisible();
  for (const scheda of ['/area/mie', '/area/profilo', '/area/direttivo', '/area/direttivo/soci']) {
    await page.goto(scheda);
    await expect(page.locator('#corpo')).not.toContainText('Caricamento');
  }
  const salvati = await indirizziInCache(page);
  expect(salvati).toContain('/api/eventi');
  // oltre alle uscite restano solo le pagine pubbliche del sito e il loro menu (change pagine-modificabili)
  // e i totali del gruppo, solo numeri come /api/numeri (change livelli-badge-sfide)
  const pubbliche = ['/api/eventi', '/api/archivio', '/api/numeri', '/api/menu', '/api/gruppo'];
  expect(
    salvati.filter((u) => u.startsWith('/api/') && !pubbliche.includes(u) && !/^\/api\/pagine\/[a-z0-9-]+$/.test(u)),
  ).toEqual([]);
  // la copia dell'area soci (IndexedDB) contiene solo i dati del socio, nulla del direttivo
  const copie = await page.evaluate(
    () =>
      new Promise<string[]>((ok) => {
        const r = indexedDB.open('tq-soci');
        r.onsuccess = () => {
          const k = r.result.transaction('copie').objectStore('copie').getAllKeys();
          k.onsuccess = () => ok(k.result.map(String));
        };
      }),
  );
  // compagni di viaggio e dati del Profilo del socio (change area-socio-arricchita, spec pwa), badge e punti
  // dati al socio dal direttivo (change livelli-badge-sfide)
  const delSocio = [
    '/api/me',
    '/api/mie',
    '/api/mie/compagni',
    '/api/mie/riconoscimenti',
    '/api/profilo',
    '/api/avvisi',
    '/api/documenti',
    // liste dello zaino (uguali per tutti) e, per il direttivo, i soli nomi delle presenze di oggi, se c'è un'uscita
    // (change uscita-senza-rete, spec gestione-direttivo "Nomi delle presenze sul dispositivo")
    '/api/zaino',
    '/api/admin/presenze-oggi',
  ];
  expect(copie.filter((u) => !delSocio.includes(u))).toEqual([]);
});

async function entra(page: Page): Promise<void> {
  await page.request.post('/api/setup', { data: PROVA });
  await page.goto('/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await expect(page.locator('.schede a').first()).toBeVisible();
}

const ciSonoDatiSoci = (page: Page) =>
  page.evaluate(async () => (await indexedDB.databases()).some((d) => d.name === 'tq-soci'));

test('area soci offline: le mie uscite dalla copia, iscrizione disattivata', async ({ page, context }) => {
  await conServiceWorker(page, '/');
  await entra(page);
  // un'uscita futura tutta sua: il test non dipende dalle date del seed né dai dati creati da altri test
  // (con la CI divisa in parti, change ci-veloce, gli altri test possono girare su un'altra macchina)
  const quando = new Date(Date.now() + 9 * 864e5).toISOString().slice(0, 10);
  const titolo = `Uscita offline ${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  expect((await page.request.post('/api/admin/eventi', { data: { titolo, data: quando } })).ok()).toBe(true);
  await page.goto('/area/mie');
  await expect(page.getByRole('heading', { name: 'Tutte le tue iscrizioni' })).toBeVisible();
  await page.goto('/area/uscite');
  await expect(page.locator('.card.evento').first()).toBeVisible();

  await context.setOffline(true);
  await page.goto('/area/mie');
  await expect(page.getByRole('heading', { name: 'Tutte le tue iscrizioni' })).toBeVisible();
  await expect(page.locator('.avviso-app.offline')).toContainText('Sei offline');
  await page.getByRole('link', { name: 'Eventi', exact: true }).last().click();
  const pulsante = page.locator('.card.evento', { hasText: titolo }).getByRole('button', { name: 'Iscriviti' });
  await expect(pulsante).toBeDisabled();
  await expect(page.getByText('Serve la connessione a internet per iscriversi').first()).toBeVisible();
  await context.setOffline(false);
});

test('telefono condiviso: dopo il logout senza rete non resta nulla del socio', async ({ page, context }) => {
  await conServiceWorker(page, '/');
  await entra(page);
  await page.goto('/area/mie');
  await expect(page.getByRole('heading', { name: 'Tutte le tue iscrizioni' })).toBeVisible();
  expect(await ciSonoDatiSoci(page)).toBe(true);
  await page.getByRole('button', { name: /^Account di / }).click();
  await page.locator('.menu-utente').getByRole('button', { name: 'Esci' }).click();
  await expect(page.getByLabel('Email')).toBeVisible();
  expect(await ciSonoDatiSoci(page)).toBe(false);

  await context.setOffline(true);
  await page.goto('/area/mie');
  await expect(page.getByText("L'area soci richiede la connessione a internet.")).toBeVisible();
  await context.setOffline(false);
});

test('sessione scaduta: con la rete i dati offline spariscono e torna il login', async ({ page, context }) => {
  await conServiceWorker(page, '/');
  await entra(page);
  await page.goto('/area/mie');
  await expect(page.getByRole('heading', { name: 'Tutte le tue iscrizioni' })).toBeVisible();
  expect(await ciSonoDatiSoci(page)).toBe(true);
  await context.clearCookies();
  await page.goto('/area/mie');
  await expect(page.getByLabel('Email')).toBeVisible();
  expect(await ciSonoDatiSoci(page)).toBe(false);
});
