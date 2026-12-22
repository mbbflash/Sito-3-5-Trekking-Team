import { expect, test, type Page } from '@playwright/test';

/** Il profilo è a sezioni chiuse (change area-soci-compatta): nei test si aprono tutte. */
async function apriProfilo(page: Page) {
  await page.locator('details.profilo-sezione').first().waitFor();
  await page.$$eval('details.profilo-sezione', (ds) => ds.forEach((d) => ((d as HTMLDetailsElement).open = true)));
}

// Accesso con Google sul frontend React (change accesso-google). Google è simulato: le risposte di /api/me e dei
// dati per il modulo vengono sostituite nel browser, così il test non dipende da un client OAuth reale.

const PROVA = {
  nome: 'Prova',
  cognome: 'Direttivo',
  email: 'prova.direttivo@example.com',
  password: 'password-di-prova',
};

test.beforeEach(async ({ request }) => {
  await request.post('/api/setup', { data: PROVA });
});
// le risposte sostituite ancora in corso a fine test non sono errori
test.afterEach(async ({ page }) => {
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

/** Fa credere al frontend che Google sia configurato, lasciando al server il resto della risposta. */
async function googleAttivo(page: Page, accesso?: { password: boolean; google: string | null }) {
  await page.route('**/api/me', async (route) => {
    const r = await route.fetch();
    const d = (await r.json()) as { utente: unknown; accesso: unknown };
    await route.fulfill({ json: { ...d, google: true, accesso: d.utente ? (accesso ?? d.accesso) : null } });
  });
}

test('login: pulsante "Continua con Google" accanto a email e password e messaggi di esito', async ({ page }) => {
  await googleAttivo(page);
  await page.goto('/area');
  const pulsante = page.getByRole('link', { name: 'Continua con Google' });
  await expect(pulsante).toBeVisible();
  await expect(pulsante).toHaveAttribute('href', '/api/auth/google?scopo=login');
  await expect(page.getByLabel('Email')).toBeVisible();

  await page.goto('/area?accesso=in-attesa');
  await expect(page.locator('.msg.err')).toContainText('in attesa di approvazione del direttivo');
  await page.goto('/area?accesso=errore');
  await expect(page.locator('.msg.err')).toContainText('Accesso con Google non riuscito');
});

test('senza configurazione Google il pulsante non compare', async ({ page }) => {
  await page.goto('/area');
  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Continua con Google' })).toHaveCount(0);
});

test('non socio: modulo di adesione precompilato con email non modificabile', async ({ page }) => {
  await googleAttivo(page);
  await page.route('**/api/auth/google/adesione', (route) =>
    route.fulfill({ json: { dati: { nome: 'Lucia', cognome: 'Prova', email: 'lucia.prova@example.com' } } }),
  );
  await page.goto('/associazione?accesso=non-socio#adesione');
  await expect(page.locator('.modulo-isc')).toContainText('Non risulta un socio con questo account Google');
  const email = page.locator('#i-email');
  await expect(email).toHaveValue('lucia.prova@example.com');
  await expect(email).toHaveAttribute('readonly', '');
  await expect(page.locator('#i-nome')).toHaveValue('Lucia');
  await expect(page.locator('#i-cognome')).toHaveValue('Prova');
  await expect(page.locator('.modulo-isc')).toContainText("Stai usando l'account Google lucia.prova@example.com");
});

// Dispositivo condiviso: i dati di Google di chi l'ha usato prima si tolgono dal modulo (change limiti-moduli-pubblici)
test('adesione: "Non sono io" svuota i dati di Google e libera l\'email', async ({ page }) => {
  await googleAttivo(page);
  let tolto = false;
  await page.route('**/api/auth/google/adesione', (route) => {
    if (route.request().method() === 'DELETE') tolto = true;
    return route.fulfill({
      json: tolto ? { ok: true } : { dati: { nome: 'Lucia', cognome: 'Prova', email: 'lucia.prova@example.com' } },
    });
  });
  await page.goto('/associazione?accesso=non-socio#adesione');
  const email = page.locator('#i-email');
  await expect(email).toHaveValue('lucia.prova@example.com');
  // il nome sta nel secondo passaggio: "Non sono io" riporta al primo, dove c'è l'email
  await page.locator('[name=maggiorenne]').check();
  await page.getByRole('button', { name: 'Avanti' }).click();
  await page.locator('#i-nome').fill('Marta');
  await page.getByRole('button', { name: 'Non sono io, compilo a mano' }).click();
  await expect(email).toHaveValue('');
  await expect(email).toBeFocused();
  await expect(email).toBeEditable();
  // quello scritto a mano resta
  await expect(page.locator('#i-nome')).toHaveValue('Marta');
  await expect(page.locator('#i-cognome')).toHaveValue('');
  await expect(page.locator('input[name="con_google"]')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Compila con Google' })).toBeVisible();
  expect(tolto).toBe(true);
});

// Il modulo sta dentro una pagina del sito, dove i link di testo si aprono senza ricaricare: il pulsante Google deve
// invece arrivare al server (change link-server-dalle-pagine). Qui il server è sostituito da una pagina finta.
test('adesione: "Compila con Google" carica l\'avvio dell\'accesso dal server', async ({ page }) => {
  await googleAttivo(page);
  await page.route(/\/api\/auth\/google\?scopo=adesione$/, (route) =>
    route.fulfill({ contentType: 'text/html', body: '<h1>Google simulato</h1>' }),
  );
  await page.goto('/associazione#adesione');
  await page.getByRole('link', { name: 'Compila con Google' }).click();
  await expect(page).toHaveURL(/\/api\/auth\/google\?scopo=adesione$/);
  await expect(page.getByRole('heading', { name: 'Google simulato' })).toBeVisible();
  await expect(page.getByText('Pagina non trovata')).toHaveCount(0);
});

test("i link di testo verso le pagine restano dentro l'app", async ({ page }) => {
  await page.goto('/associazione');
  await page.evaluate(() => Object.assign(window, { stessaPagina: true }));
  await page.getByRole('link', { name: 'domande frequenti' }).click();
  await expect(page).toHaveURL(/\/faq$/);
  expect(await page.evaluate(() => (window as unknown as { stessaPagina?: boolean }).stessaPagina)).toBe(true);
});

test('Profilo: metodi di accesso con "Collega Google" e "Imposta una password"', async ({ page }) => {
  await googleAttivo(page);
  await page.goto('/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  // chi è nel direttivo ed è entrato con la password vede il consiglio di usare Google (change sessioni-protette)
  const consiglio = page.getByTestId('avviso-google');
  await expect(consiglio).toContainText('verifica in due passaggi');
  await expect(consiglio.getByRole('link', { name: 'Collega Google dal Profilo' })).toHaveAttribute(
    'href',
    '/area/profilo',
  );
  await page.getByRole('button', { name: /^Account di / }).click();
  await page.locator('.menu-utente').getByRole('link', { name: 'Profilo' }).click();
  await apriProfilo(page);
  await expect(page.getByRole('heading', { name: 'Metodi di accesso' })).toBeVisible();
  // nel Profilo il consiglio non si ripete: c'è già la card con "Collega Google"
  await expect(consiglio).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Collega Google' })).toHaveAttribute(
    'href',
    '/api/auth/google?scopo=collega',
  );

  // socio solo Google: niente "Password attuale", compare "Imposta una password" e "Scollega"
  await page.unrouteAll({ behavior: 'wait' });
  await googleAttivo(page, { password: false, google: 'prova@gmail.com' });
  await page.reload();
  await apriProfilo(page);
  await expect(page.getByRole('heading', { name: 'Imposta una password' })).toBeVisible();
  await expect(page.getByLabel('Password attuale')).toHaveCount(0);
  await expect(page.getByText('prova@gmail.com')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Scollega' })).toBeVisible();
});
