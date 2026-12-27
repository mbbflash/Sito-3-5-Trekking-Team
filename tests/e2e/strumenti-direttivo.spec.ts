import { expect, test } from '@playwright/test';
import { accettaConferme } from './conferma';
import { apriImpostazione, apriVoceDirettivo } from './menu-direttivo';

// Strumenti del direttivo sull'elenco soci (change strumenti-direttivo, gruppo 2). Solo dati finti.
const PROVA = {
  nome: 'Prova',
  cognome: 'Direttivo',
  email: 'prova.direttivo@example.com',
  password: 'password-di-prova',
};

test.beforeEach(async ({ request }) => {
  await request.post('/api/setup', { data: PROVA });
});

test('cruscotto, filtri, scheda socio, nota e sollecito', async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await page.goto('/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await page.goto('/area/direttivo/soci');
  await page.locator('details.strumenti-soci summary').click();

  // un socio nuovo, aggiunto a mano: quota dell'anno, scadenza provvisoria
  const email = `strumenti.${Date.now()}@example.com`;
  await page.getByLabel('Nome', { exact: true }).fill('Rosa');
  await page.getByLabel('Cognome', { exact: true }).fill('Sentiero');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByRole('button', { name: 'Crea credenziali' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();

  const cruscotto = page.getByTestId('cruscotto-soci');
  await expect(cruscotto).toBeVisible();
  await expect(page.getByTestId('senza-scadenza')).toBeVisible();

  await page.getByLabel('Cerca socio').fill(email);
  const riga = page.locator('tr', { hasText: email });
  await expect(riga).toHaveCount(1);
  await expect(riga).toContainText('provvisoria');

  // scheda del socio: nota e sollecito "a voce"
  await riga.getByRole('button', { name: 'Sentiero Rosa', exact: true }).click();
  const scheda = page.getByTestId('scheda-socio');
  await expect(scheda).toBeVisible();
  await scheda.getByLabel('Nota del direttivo').fill('Tessera da ritirare in sede');
  await scheda.getByRole('button', { name: 'Salva nota' }).click();
  await expect(scheda).toContainText('Nota salvata.');
  // il pannello è aperto da solo per le tessere in scadenza o scadute: lo apriamo comunque
  await scheda.locator('details.pannello-sollecito').evaluate((d) => {
    (d as HTMLDetailsElement).open = true;
  });
  await scheda.getByRole('button', { name: 'Segna come sollecitato' }).click();
  await expect(scheda.getByTestId('ultimo-sollecito')).toContainText('di persona o al telefono');
  await scheda.getByLabel('Consegnata').check();
  await expect(scheda.getByLabel('Preparata')).toBeChecked();
  await page.keyboard.press('Escape');
  await expect(scheda).toBeHidden();
  await expect(riga).toContainText('cartacea: consegnata');
  await expect(riga).toContainText('nota');

  // filtro tessera cartacea e reset
  await page.getByLabel('Tessera cartacea').selectOption('da_preparare');
  await expect(riga).toHaveCount(0);
  await page.getByRole('button', { name: 'Reset filtri' }).click();
  await expect(page.getByLabel('Cerca socio')).toHaveValue('');
  expect(errori).toEqual([]);
});

test('tema scuro, scorciatoia, registro e campanella con permesso simulato', async ({ page, context }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  // notifiche finte: si registrano invece di comparire
  await context.grantPermissions(['notifications']);
  await page.addInitScript(() => {
    const w = window as unknown as { notifiche: string[] };
    w.notifiche = [];
    const Finta = Object.assign(
      function (titolo: string, o?: NotificationOptions) {
        w.notifiche.push(`${titolo} | ${o?.body ?? ''}`);
      },
      { permission: 'granted', requestPermission: () => Promise.resolve('granted') },
    );
    Object.defineProperty(window, 'Notification', { value: Finta, configurable: true });
    if ('serviceWorker' in navigator)
      Object.defineProperty(navigator.serviceWorker, 'getRegistration', {
        value: () => Promise.resolve(undefined),
        configurable: true,
      });
  });

  await page.goto('/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await expect(page.getByRole('button', { name: 'Direttivo' })).toBeVisible();

  // tema: automatico, chiaro, scuro; resta dopo il ricaricamento
  const menu = page.getByRole('button', { name: /Account di/ });
  await menu.click();
  await page
    .locator('.menu-utente')
    .getByRole('button', { name: /cambia tema/ })
    .click();
  await page
    .locator('.menu-utente')
    .getByRole('button', { name: /cambia tema/ })
    .click();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'scuro');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'scuro');

  // una novità arrivata "a sito chiuso": iscrizione a un'uscita nuova
  await page.evaluate(() =>
    localStorage.setItem('tq-novita-dal', new Date(Date.now() - 60_000).toISOString().slice(0, 19).replace('T', ' ')),
  );
  const titolo = `Campanella ${Date.now()}`;
  const quando = new Date(Date.now() + 9 * 864e5).toISOString().slice(0, 10);
  expect((await page.request.post('/api/admin/eventi', { data: { titolo, data: quando } })).ok()).toBe(true);
  const ev = ((await (await page.request.get('/api/eventi')).json()) as { id: number; titolo: string }[]).find(
    (x) => x.titolo === titolo,
  );
  expect((await page.request.post(`/api/eventi/${ev?.id}/iscrivi`, { data: {} })).ok()).toBe(true);

  await page.goto('/area/direttivo/soci');
  await expect(page.getByTestId('campanella')).toHaveAttribute('aria-label', /attive/);
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { notifiche: string[] }).notifiche.join('\n')))
    .toContain(titolo);

  // "/" porta nella ricerca dei soci
  // clic sul titolo dell'area (ora h1, change rifiniture-grafiche-2) per togliere il focus dai campi
  await page.locator('h1.area-saluto').click();
  await page.keyboard.press('/');
  await expect(page.getByPlaceholder('Cerca nome, tessera, email, telefono…')).toBeFocused();

  // registro: la scheda si apre e mostra le voci
  await apriVoceDirettivo(page, 'Registro');
  await expect(page.getByRole('heading', { name: 'Registro delle modifiche' })).toBeVisible();

  // all'uscita resta solo il tema; l'ora dell'ultimo controllo sparisce
  await menu.click();
  await page.locator('.menu-utente').getByRole('button', { name: 'Esci' }).click();
  await expect(page.getByRole('button', { name: 'Entra' })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('tq-novita-dal'))).toBeNull();
  expect(errori).toEqual([]);
});

// l'interruttore del pulsante Quiz si spegne davvero e resta spento anche ricaricando, nonostante la cache di 60
// secondi di /api/impostazioni (prima tornava acceso subito dopo il clic)
test('interruttore del pulsante Quiz: spento resta spento', async ({ page }) => {
  await page.request.post('/api/login', { data: { email: PROVA.email, password: PROVA.password } });
  await page.request.put('/api/admin/impostazioni/quiz', { data: { acceso: true } });
  // sta in Gestione › Impostazioni (change direttivo-snello)
  await apriImpostazione(page, 'Quiz della serata');
  const interruttore = page.getByRole('switch', { name: 'Mostra il pulsante Quiz nel sito' });
  await expect(interruttore).toBeChecked();
  await interruttore.click();
  await expect(interruttore).not.toBeChecked();
  await page.reload();
  await page.locator('details.impostazione summary', { hasText: 'Quiz della serata' }).click();
  await expect(interruttore).not.toBeChecked();
  await interruttore.click();
  await expect(interruttore).toBeChecked();
});

test('Statistiche: una differenza del foglio Wrapped da rifare tiene la sua scelta (change errori-chiari)', async ({
  page,
}) => {
  await page.request.post('/api/setup', { data: PROVA });
  await page.request.post('/api/login', { data: { email: PROVA.email, password: PROVA.password } });
  const diff = (chiave: string, campo: string) => ({
    chiave,
    tipo: 'numeri',
    data: '2026-03-16',
    titolo: 'Monte di Prova',
    evento_id: 1,
    campo,
    foglio: 7,
    sito: 5,
  });
  const [a, b] = [diff('a', 'ore'), diff('b', 'km')];
  // il foglio Google in locale non c'è: si finge la risposta, con una scelta applicata e una saltata
  await page.route('**/api/admin/wrapped/differenze*', (r) =>
    r.fulfill({
      json:
        r.request().method() === 'POST'
          ? { attivo: true, differenze: [b], applicate: 1, ignorate: 0, saltate: 1 }
          : { attivo: true, differenze: [a, b] },
    }),
  );
  await accettaConferme(page);
  await page.goto('/area/direttivo/statistiche');
  const card = page.getByTestId('differenze-wrapped');
  await expect(card.getByRole('combobox')).toHaveCount(2);
  for (const s of await card.getByRole('combobox').all()) await s.selectOption({ label: 'Aggiorna l’evento' });
  await card.getByRole('button', { name: /^Applica/ }).click();
  await expect(card).toContainText('1 da rifare');
  await expect(card.getByRole('combobox')).toHaveCount(1);
  await expect(card.getByRole('combobox')).toHaveValue('aggiorna_evento');
  await expect(card.getByRole('button', { name: /^Applica/ })).toBeEnabled();
});
