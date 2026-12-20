import { expect, test, type Page } from '@playwright/test';
import { apriVoceDirettivo } from './menu-direttivo';
import { accettaConferme } from './conferma';

/** Il profilo è a sezioni chiuse (change area-soci-compatta): nei test si aprono tutte. */
async function apriProfilo(page: Page) {
  await page.locator('details.profilo-sezione').first().waitFor();
  await page.$$eval('details.profilo-sezione', (ds) => ds.forEach((d) => ((d as HTMLDetailsElement).open = true)));
}

// Area soci del frontend React su /area (change migrazione-stack). Solo dati finti.
const PROVA = {
  nome: 'Prova',
  cognome: 'Direttivo',
  email: 'prova.direttivo@example.com',
  password: 'password-di-prova',
};

test.beforeEach(async ({ request }) => {
  // Crea il primo account del direttivo se il database locale è vuoto; altrimenti risponde 403 e va bene così.
  await request.post('/api/setup', { data: PROVA });
});

test(
  'accesso, schede dei soci, iscrizione con auto e interruttore del direttivo',
  { tag: '@telefono' },
  async ({ page }) => {
    const errori: string[] = [];
    page.on('pageerror', (e) => errori.push(e.message));
    await page.goto('/area');
    await page.getByLabel('Email').fill(PROVA.email);
    await page.getByLabel('Password').fill('sbagliata-di-sicuro');
    await page.getByRole('button', { name: 'Entra' }).click();
    await expect(page.locator('.msg.err')).toBeVisible();
    await page.getByLabel('Password').fill(PROVA.password);
    await page.getByRole('button', { name: 'Entra' }).click();

    const schede = page.locator('.schede a');
    await expect(schede).toHaveText(['Bacheca', 'Eventi', 'I miei eventi', 'Traguardi']);
    await expect(page.locator('#corpo')).toContainText('Documenti');

    await schede.filter({ hasText: 'Eventi' }).first().click();
    await expect(page).toHaveURL(/\/area\/uscite$/);
    const cena = page.locator('.card.evento', { hasText: 'Cena di fine anno' });
    const iscriviti = cena.getByRole('button', { name: /Iscriviti|Modifica/ });
    if (await iscriviti.isVisible()) {
      await iscriviti.click();
      await page.getByLabel(/Vengo con la mia auto/).check();
      await page.getByLabel(/Posti liberi in auto/).fill('2');
      await page.getByRole('button', { name: 'Conferma' }).click();
      await expect(cena).toContainText("porti l'auto (2 posti liberi)");
    }

    await page.getByRole('link', { name: 'Traguardi' }).click();
    await expect(page.getByRole('heading', { name: 'Riepilogo' })).toBeVisible();

    await page
      .getByRole('navigation', { name: 'Sezione' })
      .getByRole('link', { name: /Direttivo/ })
      .click();
    await expect(page.getByRole('navigation', { name: 'Gruppi del direttivo' }).getByRole('link')).toHaveText([
      'Uscite',
      /Soci/,
      'Sito',
      'Gestione',
    ]);
    // si entra sulle uscite (change direttivo-snello)
    await expect(schede).toHaveText(['Uscite']);
    await apriVoceDirettivo(page, 'Richieste');
    await expect(page.locator('#corpo')).toContainText('Richieste di iscrizione');

    // in locale i secret delle analitiche non ci sono: la scheda spiega come collegarla (change controllo-consumi)
    await apriVoceDirettivo(page, 'Consumi');
    await expect(page).toHaveURL(/\/area\/direttivo\/consumi$/);
    await expect(page.locator('#corpo')).toContainText('non è ancora collegata a Cloudflare');
    await expect(page.locator('#corpo')).toContainText('non è ancora collegata a GitHub');
    expect(errori).toEqual([]);
  },
);

test('profilo e proposta raggiungibili dal loro indirizzo', async ({ page }) => {
  await page.goto('/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await expect(page.locator('.schede a')).toHaveCount(4);
  await page.goto('/area/profilo');
  await apriProfilo(page);
  await expect(page.getByRole('heading', { name: 'Cambia password' })).toBeVisible();
  // dispositivi collegati (change sessioni-protette): almeno questo, segnato, e il minimo del direttivo
  const dispositivi = page.getByTestId('dispositivi');
  await expect(dispositivi.getByRole('heading', { name: 'Dispositivi collegati' })).toBeVisible();
  await expect(dispositivi).toContainText('Questo dispositivo');
  await expect(page.getByLabel(/Nuova password \(min\. 14 caratteri\)/)).toBeVisible();
  await page.goto('/area/proponi');
  await page.getByLabel('Dove / che cosa *').fill('Anello di prova');
  await page.getByLabel('Descrizione *').fill('Percorso inventato per il test.');
  await page.getByRole('button', { name: 'Invia proposta' }).click();
  await expect(page.locator('.msg.ok')).toContainText('Proposta inviata');
});

test('il direttivo approva una richiesta e vede le credenziali, poi crea e trova una nuova uscita', async ({
  page,
  request,
}) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  const domande: string[] = [];
  page.on('dialog', (d) => {
    domande.push(d.message());
    void d.accept();
  });
  await accettaConferme(page, domande);
  const email = `richiesta-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const r = await request.post('/api/richiesta', {
    multipart: {
      email,
      tessera: 'partecipante',
      maggiorenne: 'on',
      nome: 'Lucia',
      cognome: 'Verdi',
      luogo_nascita: 'Pisa',
      data_nascita: '1990-05-04',
      indirizzo: 'Via Inventata 3',
      cap: '56100',
      comune: 'Pisa',
      provincia: 'PI',
      codice_fiscale: 'RSSMRA85T10A562S',
      telefono: '3330000000',
      accetta_condizioni: 'on',
      foto_riprese: 'si',
      pubblicazione: 'no',
      bonifico_confermato: 'on',
    },
  });
  expect(r.ok()).toBe(true);

  await page.goto('/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await page
    .getByRole('navigation', { name: 'Sezione' })
    .getByRole('link', { name: /Direttivo/ })
    .click();
  await apriVoceDirettivo(page, 'Richieste');
  const riga = page.locator('tr', { hasText: email });
  await riga.getByRole('button', { name: 'Approva' }).click();
  await expect(page.getByRole('heading', { name: 'Credenziali create' })).toBeVisible();
  // prima di approvare si conferma il pagamento ricevuto (change libro-soci-dal-sito)
  expect(domande.join('\n')).toMatch(/ricevuto il pagamento della quota/);
  await expect(page.locator('.pw')).not.toBeEmpty();
  await page.getByRole('button', { name: 'Chiudi' }).click();
  await expect(riga).toContainText('approvata');

  await apriVoceDirettivo(page, 'Soci');
  await page.getByLabel('Cerca socio').fill(email);
  await expect(page.locator('tbody tr')).toHaveCount(1);

  await apriVoceDirettivo(page, 'Uscite e pagine');
  await page.getByRole('link', { name: '+ Nuova uscita' }).click();
  await page.getByRole('radio', { name: /Da zero/ }).click();
  await page.getByRole('button', { name: /^Avanti/ }).click();
  const titolo = `Uscita di prova ${Date.now()}`;
  await page.getByLabel('Titolo *').fill(titolo);
  await page.getByLabel('Data *').fill('2030-06-15');
  await page.getByRole('button', { name: /^Avanti/ }).click();
  await page.getByRole('button', { name: /^Avanti/ }).click();
  await page.getByRole('button', { name: "Pubblica l'uscita" }).click();
  await expect(page.locator('.card.evento', { hasText: titolo })).toBeVisible();
  expect(errori).toEqual([]);
});

test('scheda Foglio soci: senza foglio collegato spiega cosa serve', async ({ page }) => {
  await page.goto('/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await expect(page.locator('.schede a').first()).toBeVisible();
  await page.goto('/area/direttivo/foglio-soci');
  await expect(page.locator('.schede a', { hasText: 'Foglio soci' })).toHaveClass(/attivo/);
  await expect(page.locator('#corpo')).toContainText('non è ancora collegato al foglio Google dei soci');
  await expect(page.getByTestId('copia-fogli')).toContainText('La copia è spenta');
});

test(
  'pulsante profilo in alto a destra: Accedi, poi iniziali con Profilo ed Esci',
  { tag: '@telefono' },
  async ({ page }) => {
    // change menu-utente
    await page.goto('/');
    const avatar = page.getByRole('button', { name: 'Accedi' });
    await expect(avatar).toBeVisible();
    await avatar.click();
    await page.locator('.menu-utente').getByRole('link', { name: 'Accedi' }).click();
    await expect(page).toHaveURL(/\/area$/);
    await page.getByLabel('Email').fill(PROVA.email);
    await page.getByLabel('Password').fill(PROVA.password);
    await page.getByRole('button', { name: 'Entra' }).click();

    const io = page.getByRole('button', { name: /^Account di / });
    await expect(io).toHaveText(/^[A-Z]{1,2}$/);
    await expect(page.locator('.area-testa').getByRole('button', { name: 'Esci' })).toHaveCount(0);
    await io.click();
    const menu = page.locator('.menu-utente');
    await expect(menu).toContainText(PROVA.email);
    await expect(menu).toContainText(/quota (✓|in scadenza|da rinnovare)/);
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(io).toBeFocused();

    await io.click();
    await page.locator('.menu-utente').getByRole('link', { name: 'Profilo' }).click();
    await apriProfilo(page);
    await expect(page).toHaveURL(/\/area\/profilo$/);
    await io.click();
    await page.locator('.menu-utente').getByRole('button', { name: 'Esci' }).click();
    await expect(page.getByLabel('Email')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Accedi' })).toBeVisible();
  },
);

test(
  'da telefono ogni richiesta di iscrizione è una scheda leggibile (change rifiniture-grafiche)',
  { tag: '@telefono' },
  async ({ page, request }, info) => {
    test.skip(info.project.name !== 'telefono', 'controlla solo lo schermo stretto');
    const email = `scheda-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const r = await request.post('/api/richiesta', {
      multipart: {
        email,
        tessera: 'partecipante',
        maggiorenne: 'on',
        nome: 'Anna',
        cognome: 'Schedina',
        luogo_nascita: 'Lucca',
        data_nascita: '1991-03-02',
        indirizzo: 'Via Inventata 5',
        cap: '55100',
        comune: 'Lucca',
        provincia: 'LU',
        codice_fiscale: 'RSSMRA85T10A562S',
        telefono: '3330000001',
        accetta_condizioni: 'on',
        foto_riprese: 'si',
        pubblicazione: 'no',
        bonifico_confermato: 'on',
      },
    });
    expect(r.ok()).toBe(true);

    await page.goto('/area');
    await page.getByLabel('Email').fill(PROVA.email);
    await page.getByLabel('Password').fill(PROVA.password);
    await page.getByRole('button', { name: 'Entra' }).click();
    await page
      .getByRole('navigation', { name: 'Sezione' })
      .getByRole('link', { name: /Direttivo/ })
      .click();
    await apriVoceDirettivo(page, 'Richieste');
    const riga = page.locator('tr', { hasText: email });
    await expect(riga.locator('td[data-etichetta="Contatti"]')).toContainText(email);
    // la riga sta nello schermo e il pulsante non va a capo lettera per lettera
    const larghezza = page.viewportSize()?.width ?? 0;
    const box = await riga.boundingBox();
    const approva = await riga.getByRole('button', { name: 'Approva' }).boundingBox();
    expect(box && approva).toBeTruthy();
    if (!box || !approva) return;
    expect(box.x + box.width).toBeLessThanOrEqual(larghezza);
    expect(approva.width).toBeGreaterThan(approva.height);
  },
);

// change iscrizione-diretta: "Iscriviti" della pagina dell'uscita apre il modulo, anche per il direttivo e con
// l'accesso in mezzo
test(
  'dal pulsante della pagina di un uscita al modulo di iscrizione aperto',
  { tag: '@telefono' },
  async ({ page }) => {
    const titolo = `Iscrizione diretta ${Date.now()}`;
    const quando = new Date(Date.now() + 11 * 864e5).toISOString().slice(0, 10);
    await page.request.post('/api/login', { data: { email: PROVA.email, password: PROVA.password } });
    const r = await page.request.post('/api/admin/eventi', {
      data: { titolo, tipo: 'escursione', data: quando, pagina: [{ tipo: 'testo', testo: 'Percorso ad anello.' }] },
    });
    const { id } = (await r.json()) as { id: number };
    await page.request.post('/api/logout');

    await page.goto(`/eventi/${id}`);
    await page.getByRole('link', { name: 'Entra e iscriviti' }).click();
    await expect(page).toHaveURL(new RegExp(`/area/uscite\\?iscrivi=${id}$`));
    await page.getByLabel('Email').fill(PROVA.email);
    await page.getByLabel('Password').fill(PROVA.password);
    await page.getByRole('button', { name: 'Entra' }).click();

    const modulo = page.getByRole('dialog');
    await expect(modulo.getByRole('heading', { name: titolo })).toBeVisible();
    await expect(page).toHaveURL(/\/area\/uscite$/);
    await modulo.getByRole('button', { name: 'Conferma' }).click();
    await expect(page.locator(`#uscita-${id}`)).toContainText('sei iscritto');

    // nell'elenco pubblico chi è iscritto lo vede, con "Modifica" al posto di "Iscriviti" (change iscrizioni-rifiniture)
    await page.goto('/eventi');
    const card = page.locator('.card.evento', { hasText: titolo });
    await expect(card).toContainText('sei iscritto');
    await expect(card.getByRole('link', { name: 'Modifica' })).toBeVisible();

    // già entrato e iscritto: dalla pagina pubblica "Modifica iscrizione" riapre il modulo, mai quello per gli ospiti
    await page.goto(`/eventi/${id}`);
    await page.locator('.hero').getByRole('link', { name: 'Modifica iscrizione' }).click();
    await expect(modulo.getByRole('heading', { name: titolo })).toBeVisible();
  },
);

// change iscritto-in-home: il cartello della home dice a chi è iscritto che lo è, come elenco e pagina dell'evento
test('nel cartello della home chi è iscritto vede "sei iscritto" e "Modifica iscrizione"', async ({ page }) => {
  // visitatore: il pulsante porta al calendario
  await page.goto('/');
  const cartello = page.locator('.cartello');
  await expect(cartello).toContainText('Cena di fine anno');
  await expect(cartello.getByRole('link', { name: /iscriviti/i })).toHaveAttribute('href', '/eventi');

  await page.goto('/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await expect(page.locator('.schede a').first()).toBeVisible();
  const eventi = (await (await page.request.get('/api/eventi')).json()) as { id: number; titolo: string }[];
  const cena = eventi.find((e) => e.titolo === 'Cena di fine anno');
  if (!cena) throw new Error('cena del seed non trovata');
  const r = await page.request.post(`/api/eventi/${cena.id}/iscrivi`, {
    data: { auto: false, posti_auto: 0, note: '' },
  });
  expect(r.ok()).toBe(true);

  await page.goto('/');
  await expect(cartello).toContainText('sei iscritto');
  await expect(cartello.getByRole('link', { name: 'Modifica iscrizione' })).toHaveAttribute(
    'href',
    `/area/uscite?iscrivi=${cena.id}`,
  );
});
