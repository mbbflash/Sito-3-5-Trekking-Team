import { expect, test, type Page } from '@playwright/test';

// Dati sul dispositivo di chi è entrato (change dispositivo-pulito, spec pwa e interfaccia). Solo dati finti.

const PROVA = {
  nome: 'Prova',
  cognome: 'Direttivo',
  email: 'prova.direttivo@example.com',
  password: 'password-di-prova',
};

test.beforeEach(async ({ request }) => {
  await request.post('/api/setup', { data: PROVA });
});

async function entra(page: Page): Promise<void> {
  await page.goto('/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await expect(page.locator('.schede a').first()).toBeVisible();
}

const esci = async (page: Page) => {
  await page.getByRole('button', { name: /^Account di / }).click();
  await page.locator('.menu-utente').getByRole('button', { name: 'Esci' }).click();
};

const mioId = async (page: Page) =>
  ((await (await page.request.get('/api/me')).json()) as { utente: { id: number } | null }).utente?.id ?? null;

/** Dati della persona e una preferenza, come li lascia l'uso normale del sito. */
const riempi = (page: Page) =>
  page.evaluate(() => {
    localStorage.setItem('zaino:123', '["scarponi"]');
    localStorage.setItem('pronta:123', '1');
    localStorage.setItem('tq-gradimento-non-ora', '[123]');
    localStorage.setItem('tq-badge-visti:9', '["a"]');
    localStorage.setItem('tq-novita-dal', '2026-01-01 00:00:00');
    localStorage.setItem('tq-tema', 'scuro');
    sessionStorage.setItem('tq_avviso_google_chiuso', '1');
  });

const DELLA_PERSONA = /^(zaino:|pronta:|tq-gradimento|tq-badge|tq-novita|tq-bozza:|tq-nuova-uscita)/;
const restano = (page: Page) => page.evaluate(() => Object.keys(localStorage));
const copie = (page: Page) =>
  page.evaluate(async () => {
    if (!(await indexedDB.databases()).some((d) => d.name === 'tq-soci')) return 0;
    const db = await new Promise<IDBDatabase>((ok) => {
      const r = indexedDB.open('tq-soci');
      r.onsuccess = () => ok(r.result);
    });
    const n = await new Promise<number>((ok) => {
      const r = db.transaction('copie').objectStore('copie').count();
      r.onsuccess = () => ok(r.result);
    });
    db.close();
    return n;
  });

/** Un'uscita lasciata a metà da `utente`. */
const lavoroDi = (page: Page, utente: number | null) =>
  page.evaluate(
    (u) =>
      localStorage.setItem(
        'tq-nuova-uscita',
        JSON.stringify({ partenza: 'zero', titolo: 'Uscita a metà', passo: 2, utente: u, quando: Date.now() }),
      ),
    utente,
  );

test('Esci toglie tutti i dati della persona e lascia il tema', async ({ page }) => {
  await entra(page);
  await riempi(page);
  await esci(page);
  await expect(page.getByLabel('Email')).toBeVisible();
  const chiavi = await restano(page);
  expect(chiavi.filter((k) => DELLA_PERSONA.test(k))).toEqual([]);
  expect(chiavi).toContain('tq-tema');
  expect(await page.evaluate(() => sessionStorage.getItem('tq_avviso_google_chiuso'))).toBeNull();
  expect(await copie(page)).toBe(0);
});

test('Esci dalla gestione del quiz pulisce come quello dell’area soci', async ({ page }) => {
  await entra(page);
  await riempi(page);
  expect(await copie(page)).toBeGreaterThan(0);
  await page.goto('/quiz/admin');
  await page.getByRole('button', { name: /^Esci/ }).click();
  await expect(page.getByLabel('Email')).toBeVisible();
  expect((await restano(page)).filter((k) => DELLA_PERSONA.test(k))).toEqual([]);
  expect(await copie(page)).toBe(0);
  expect(await mioId(page)).toBeNull();
});

test('uscita non arrivata al sito: si chiude alla riapertura, e prima l’area soci non si vede', async ({
  page,
  context,
}) => {
  await entra(page);
  await context.route('**/api/logout', (r) => r.fulfill({ status: 500, json: { errore: 'prova' } }));
  await esci(page);
  await expect(page.getByText('Sei uscito da questo dispositivo.')).toBeVisible();
  await expect(page.getByText('Non riusciamo ancora a chiudere')).toBeVisible();
  expect(await mioId(page)).not.toBeNull();
  await page.close();

  // un'altra pagina, più tardi: finché il sito non risponde la persona di prima non ricompare
  const dopo = await context.newPage();
  await dopo.goto('/area');
  await expect(dopo.getByText('Non riusciamo ancora a chiudere')).toBeVisible();
  await expect(dopo.getByRole('button', { name: /^Account di / })).toHaveCount(0);
  await context.unroute('**/api/logout');
  await dopo.getByRole('button', { name: 'Riprova' }).click();
  await expect(dopo.getByLabel('Email')).toBeVisible();
  expect(await mioId(dopo)).toBeNull();

  // il nuovo accesso resta aperto anche ricaricando
  await entra(dopo);
  await dopo.reload();
  await expect(dopo.locator('.schede a').first()).toBeVisible();
});

test('due schede: Esci in una porta anche l’altra al modulo di accesso', async ({ page, context }) => {
  await entra(page);
  const altra = await context.newPage();
  await altra.goto('/area/direttivo/soci');
  await expect(altra.getByRole('button', { name: /^Account di / })).toBeVisible();
  await esci(page);
  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(altra.getByLabel('Email')).toBeVisible();
  await expect(altra).toHaveURL(/\/area$/);
  expect(await copie(altra)).toBe(0);
});

test('il lavoro lasciato a metà lo ritrova solo chi l’ha scritto', async ({ page }) => {
  await entra(page);
  const io = await mioId(page);
  await lavoroDi(page, io);
  await page.goto('/area/direttivo/uscite/nuova');
  await expect(page.getByText("Riprendi l'uscita che stavi preparando?")).toBeVisible();

  for (const altro of [(io ?? 0) + 1000, null]) {
    await lavoroDi(page, altro);
    await page.goto('/area/direttivo/uscite/nuova');
    await expect(page.getByRole('heading', { name: 'Da dove parti' })).toBeVisible();
    await expect(page.getByText("Riprendi l'uscita che stavi preparando?")).toHaveCount(0);
    expect(await restano(page)).not.toContain('tq-nuova-uscita');
  }
});

test('Esci con un lavoro a metà chiede conferma', async ({ page }) => {
  await entra(page);
  await lavoroDi(page, await mioId(page));
  await esci(page);
  const finestra = page.getByRole('dialog', { name: 'Uscire senza salvare?' });
  await expect(finestra).toContainText('C’è un lavoro lasciato a metà');
  await finestra.getByRole('button', { name: 'Annulla' }).click();
  expect(await mioId(page)).not.toBeNull();
  expect(await restano(page)).toContain('tq-nuova-uscita');
  await esci(page);
  await finestra.getByRole('button', { name: 'Esci lo stesso' }).click();
  await expect(page.getByLabel('Email')).toBeVisible();
  expect(await restano(page)).not.toContain('tq-nuova-uscita');
});

test('un 401 con la sessione valida non cancella niente, a sessione finita sì', async ({ page, context }) => {
  await entra(page);
  await riempi(page);
  await lavoroDi(page, await mioId(page));
  await context.route('**/api/mie', (r) => r.fulfill({ status: 401, json: { errore: 'prova' } }));
  const risposta = page.waitForResponse('**/api/mie');
  await page.goto('/area/mie');
  await risposta;
  await expect(page.locator('.schede a').first()).toBeVisible();
  expect(await restano(page)).toContain('tq-badge-visti:9');
  expect(await copie(page)).toBeGreaterThan(0);

  await context.unroute('**/api/mie');
  // la sessione finisce sul sito, non solo nel browser: una risposta di /api/me ancora in viaggio rimetterebbe il cookie
  await page.request.post('/api/logout');
  await page.goto('/area/mie');
  await expect(page.getByLabel('Email')).toBeVisible();
  expect(await restano(page)).not.toContain('tq-badge-visti:9');
  // il lavoro a metà aspetta la persona che l'ha scritto
  expect(await restano(page)).toContain('tq-nuova-uscita');
  expect(await copie(page)).toBe(0);
});

test('la copia senza rete del direttivo vale 7 giorni', async ({ page, context }) => {
  await entra(page);
  await expect.poll(() => copie(page)).toBeGreaterThan(0);
  await context.route('**/api/**', (r) => r.abort());
  const invecchia = (giorni: number) =>
    page.evaluate(async (g) => {
      const db = await new Promise<IDBDatabase>((ok) => {
        const r = indexedDB.open('tq-soci');
        r.onsuccess = () => ok(r.result);
      });
      await new Promise<void>((ok) => {
        const t = db.transaction('copie', 'readwrite');
        const s = t.objectStore('copie');
        const r = s.get('/api/me');
        r.onsuccess = () =>
          s.put({ ...(r.result as object), salvato: new Date(Date.now() - g * 864e5).toISOString() }, '/api/me');
        t.oncomplete = () => ok();
      });
      db.close();
    }, giorni);
  await invecchia(6);
  await page.goto('/area');
  await expect(page.locator('.schede a').first()).toBeVisible();
  await invecchia(8);
  await page.goto('/area');
  await expect(page.getByText("L'area soci richiede la connessione a internet.")).toBeVisible();
  expect(await copie(page)).toBe(0);
});

test('la pagina di un evento accetta solo un numero nell’indirizzo', async ({ page }) => {
  const chiamate: string[] = [];
  page.on('request', (r) => chiamate.push(new URL(r.url()).pathname));
  await page.goto('/eventi/1%2F..%2F..%2Fquiz%2Fpartite%2F1%2Fws%3F');
  await expect(page.getByRole('heading', { name: 'Pagina non trovata' })).toBeVisible();
  expect(chiamate.filter((u) => u.includes('/pagina') || u.startsWith('/api/quiz'))).toEqual([]);
});
