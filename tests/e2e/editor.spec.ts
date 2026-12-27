import { expect, test, type Page } from '@playwright/test';
import { accettaConferme } from './conferma';

// Editor delle pagine (change pagine-modificabili, spec editor-pagine, pagine-sito, pagine-uscite). Solo dati finti.
const PROVA = {
  nome: 'Prova',
  cognome: 'Direttivo',
  email: 'prova.direttivo@example.com',
  password: 'password-di-prova',
};
// PNG 1x1 per provare il caricamento delle foto
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);
const unico = () => `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

test.beforeEach(async ({ request }) => {
  await request.post('/api/setup', { data: PROVA });
});

async function entra(page: Page) {
  await page.goto('/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await expect(
    page.getByRole('navigation', { name: 'Sezione' }).getByRole('link', { name: 'Direttivo' }),
  ).toBeVisible();
}

/** Uscita nuova creata dalle API, così il test non dipende dalla finestra "Nuova uscita". */
async function nuovaUscita(page: Page): Promise<{ id: number; titolo: string }> {
  const titolo = `Pagina di prova ${unico()}`;
  const r = await page.request.post('/api/admin/eventi', { data: { titolo, tipo: 'escursione', data: '2030-07-20' } });
  expect(r.ok()).toBe(true);
  const eventi = (await (await page.request.get('/api/admin/eventi?passate=1')).json()) as {
    id: number;
    titolo: string;
  }[];
  const e = eventi.find((x) => x.titolo === titolo);
  if (!e) throw new Error('uscita di prova non trovata');
  return { id: e.id, titolo };
}

const salvato = (page: Page) => expect(page.locator('.ed-salvataggio')).toContainText('Bozza salvata alle');

test('il direttivo crea la pagina di un’uscita dal modello, la modifica e la pubblica', async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  page.on('dialog', (d) => void d.accept());
  await accettaConferme(page);
  await entra(page);
  const { id } = await nuovaUscita(page);

  // si parte dal modello dell'escursione, salvato subito come bozza
  await page.goto(`/area/direttivo/uscite/${id}/pagina`);
  await expect(page.locator('.ed-avviso')).toContainText('Modello pronto');
  await expect(page.locator('.ed-stato')).toHaveText('Bozza');
  await expect(page.locator('.ed-b')).toHaveCount(16);
  await expect(page.locator('.ed-pagina h2', { hasText: 'Necessario' })).toBeVisible();
  await salvato(page);

  // nuovo blocco di testo in fondo, con una parola in grassetto
  await page.getByRole('button', { name: '+ Aggiungi un blocco' }).click();
  await page.locator('.ed-sinistra').getByRole('button', { name: 'Testo', exact: true }).click();
  await expect(page.locator('.ed-b')).toHaveCount(17);
  const nuovo = page.locator('.ed-b').last().locator('[contenteditable]');
  await nuovo.click();
  await page.keyboard.type('Ritrovo alla piazza della chiesa');
  await page.keyboard.press('Shift+Home');
  await page.locator('.ve-formato').getByRole('button', { name: 'Grassetto' }).click();
  await expect(nuovo.locator('b, strong')).toHaveText('Ritrovo alla piazza della chiesa');

  // annulla e ripeti
  await page.getByRole('button', { name: 'Annulla', exact: true }).click();
  await expect(nuovo.locator('b, strong')).toHaveCount(0);
  await page.getByRole('button', { name: 'Ripeti', exact: true }).click();
  await expect(page.locator('.ed-b').last().locator('[contenteditable] :is(b, strong)')).toHaveText(
    'Ritrovo alla piazza della chiesa',
  );

  // un blocco eliminato per sbaglio torna con Annulla
  await page.locator('.ed-b.scelto').getByRole('button', { name: 'Elimina' }).click();
  await expect(page.locator('.ed-b')).toHaveCount(16);
  await page.keyboard.press('Control+z');
  await expect(page.locator('.ed-b')).toHaveCount(17);
  await page.locator('.ed-b').last().click();

  // lo sposto su di un posto e cambio l'icona del primo titolo
  await page.locator('.ed-b.scelto').getByRole('button', { name: 'Sposta su' }).click();
  await expect(page.locator('.ed-b').nth(15).locator('[contenteditable]')).toContainText('Ritrovo alla piazza');
  const primoTitolo = page.locator('.ed-b[data-tipo="titolo"]').first();
  await primoTitolo.click();
  await primoTitolo.getByRole('button', { name: "Scegli un'icona" }).click();
  await page.locator('.ve-picker').getByRole('button', { name: 'montagna' }).click();
  await expect(page.locator('.ve-picker')).toHaveCount(0);

  // foto di copertina (senza bucket R2 in locale arriva il messaggio d'errore)
  const copertina = page.locator('.ed-b').first();
  await copertina.click();
  await copertina.locator('input[type=file]').setInputFiles({ name: 'prova.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.locator('.ed-avviso')).toContainText(/Foto caricate|bucket R2/);
  await salvato(page);

  // la bozza non è ancora sul sito
  expect((await page.request.get(`/api/eventi/${id}/pagina`)).status()).toBe(200);
  const prima = (await (await page.request.get(`/api/eventi/${id}/pagina`)).json()) as { blocchi: unknown[] };
  expect(JSON.stringify(prima.blocchi)).not.toContain('Ritrovo alla piazza');

  await page.locator('.ed-barra').getByRole('button', { name: 'Pubblica' }).click();
  await expect(page.getByRole('heading', { name: 'Pubblica la pagina' })).toBeVisible();
  // il pulsante della traccia del modello non ha ancora il link: si pubblica solo dopo averlo sistemato
  const errore = page.locator('.msg.err li', { hasText: 'senza link' });
  await expect(page.getByRole('button', { name: 'Pubblica ora' })).toBeDisabled();
  await errore.getByRole('button', { name: 'Vai al blocco' }).click();
  await page.locator('.ed-b.scelto').getByLabel('Link del pulsante').fill('https://example.com/traccia');
  await page.locator('.ed-barra').getByRole('button', { name: 'Pubblica' }).click();
  await expect(page.locator('.msg.err')).toHaveCount(0);
  await page.getByRole('button', { name: 'Pubblica ora' }).click();
  await expect(page.locator('.ed-avviso')).toContainText('Pubblicata');
  await expect(page.locator('.ed-stato')).toHaveText('Pubblicata');

  // la pagina pubblica mostra il testo nuovo in grassetto e il titolo con l'icona scelta
  await page.goto(`/eventi/${id}`);
  await expect(page.locator('strong, b', { hasText: 'Ritrovo alla piazza della chiesa' })).toBeVisible();
  await expect(page.locator('h2', { hasText: 'Difficoltà lungo il sentiero' }).locator('svg.ico')).toBeVisible();

  // riaprendo l'editor ritrovo il contenuto pubblicato
  await page.goto(`/area/direttivo/uscite/${id}/pagina`);
  await expect(page.locator('.ed-stato')).toHaveText('Pubblicata');
  await expect(page.locator('.ed-b')).toHaveCount(17);
  expect(errori).toEqual([]);
});

test('uscendo dall’editor la bozza viene salvata', async ({ page }) => {
  await entra(page);
  const { id } = await nuovaUscita(page);
  await page.goto(`/area/direttivo/uscite/${id}/pagina`);
  await salvato(page);
  const testo = page.locator('.ed-b[data-tipo="testo"] [contenteditable]').first();
  await testo.click();
  await page.keyboard.press('End');
  await page.keyboard.type(' parola-da-ritrovare');
  // esco subito, prima del salvataggio automatico
  await page
    .locator('.ed-barra')
    .getByRole('link', { name: /Uscite/ })
    .click();
  await expect(page).toHaveURL(/\/area\/direttivo\/uscite$/);
  await page.goto(`/area/direttivo/uscite/${id}/pagina`);
  await expect(page.locator('.ed-pagina')).toContainText('parola-da-ritrovare');
});

test('il direttivo crea una pagina nuova del sito, la vede in anteprima e la pubblica nel menu', async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await entra(page);
  await page.goto('/area/direttivo/pagine');
  await expect(page.locator('.pagina-riga', { hasText: 'Domande frequenti' })).toBeVisible();

  const n = unico();
  const titolo = `Corso di prova ${n}`;
  await page.getByRole('button', { name: '+ Nuova pagina' }).click();
  await page.getByLabel('Titolo *').fill(titolo);
  const indirizzo = `corso-di-prova-${n}`.slice(0, 40).replace(/-+$/, '');
  await expect(page.getByLabel('Indirizzo')).toHaveValue(indirizzo);
  await page.getByRole('button', { name: 'Crea e modifica' }).click();
  await expect(page).toHaveURL(new RegExp(`/area/direttivo/pagine/${indirizzo}$`));
  await expect(page.locator('.ed-stato')).toHaveText('Bozza');

  // prima della pubblicazione la pagina non esiste per i visitatori
  expect((await page.request.get(`/api/pagine/${indirizzo}`)).status()).toBe(404);

  await page.locator('.ed-b[data-tipo="testo"] [contenteditable]').first().click();
  await page.keyboard.type('Iscrizioni aperte a tutti i soci.');
  await salvato(page);

  await page.locator('.ed-barra').getByRole('button', { name: 'Anteprima' }).click();
  const anteprima = page.getByRole('dialog', { name: 'Anteprima' });
  await expect(anteprima).toContainText('Anteprima: non ancora pubblicata');
  await expect(anteprima.locator('h1')).toHaveText(titolo);
  await expect(anteprima).toContainText('Iscrizioni aperte a tutti i soci.');
  await anteprima.getByRole('button', { name: 'Pubblica' }).click();
  await expect(page.getByText('È la prima pubblicazione')).toBeVisible();
  await page.getByRole('button', { name: 'Pubblica ora' }).click();
  await expect(page.locator('.ed-stato')).toHaveText('Pubblicata');

  // la pagina è sul sito e nel menu
  await page.goto(`/${indirizzo}`);
  await expect(page.locator('h1')).toHaveText(titolo);
  await expect(page.getByText('Iscrizioni aperte a tutti i soci.')).toBeVisible();
  await expect(page.locator('nav').getByRole('link', { name: titolo })).toBeVisible();

  // e si può togliere
  page.on('dialog', (d) => void d.accept());
  await accettaConferme(page);
  await page.goto('/area/direttivo/pagine');
  await page.locator('.pagina-riga', { hasText: titolo }).getByRole('button', { name: 'Elimina' }).click();
  await expect(page.locator('.pagina-riga', { hasText: titolo })).toHaveCount(0);
  expect((await page.request.get(`/api/pagine/${indirizzo}`)).status()).toBe(404);
  expect(errori).toEqual([]);
});

test('le modifiche a una pagina di base restano in bozza finché non si pubblica', async ({ page }) => {
  page.on('dialog', (d) => void d.accept());
  await accettaConferme(page);
  await entra(page);
  await page.goto('/area/direttivo/pagine');
  await page.locator('.pagina-riga', { hasText: 'Domande frequenti' }).getByRole('link', { name: 'Modifica' }).click();
  await expect(page).toHaveURL(/\/area\/direttivo\/pagine\/faq$/);

  const frase = `Frase in bozza ${unico()}`;
  await page.getByRole('button', { name: '+ Aggiungi un blocco' }).click();
  await page.locator('.ed-sinistra').getByRole('button', { name: 'Testo', exact: true }).click();
  await page.locator('.ed-b').last().locator('[contenteditable]').click();
  await page.keyboard.type(frase);
  await salvato(page);
  await expect(page.locator('.ed-stato')).toHaveText('Modifiche non pubblicate');

  // i visitatori vedono ancora la versione pubblicata
  const pubblica = await (await page.request.get('/api/pagine/faq')).text();
  expect(pubblica).not.toContain(frase);

  // scartando si torna alla versione pubblicata
  await page.locator('.ed-barra').getByRole('button', { name: 'Altro' }).click();
  await page.locator('.ed-menu').getByRole('button', { name: 'Scarta le modifiche' }).click();
  await expect(page.locator('.ed-stato')).toHaveText('Pubblicata');
  await expect(page.locator('.ed-pagina')).not.toContainText(frase);
});

test('dal telefono le impostazioni del blocco si aprono in un foglio dal basso', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await entra(page);
  await page.goto('/area/direttivo/pagine/faq');
  const domande = page.locator('.ed-b[data-tipo="domande"]').first();
  await domande.scrollIntoViewIfNeeded();
  await domande.click({ position: { x: 40, y: 20 } });
  await domande.getByRole('button', { name: 'Modifica' }).click();
  const foglio = page.locator('.ed-destra-pannello.aperto');
  await expect(foglio).toBeVisible();
  await expect(foglio.getByRole('heading', { name: 'Domande' })).toBeVisible();
  await foglio.getByRole('button', { name: 'Chiudi' }).click();
  await expect(page.locator('.ed-destra-pannello.aperto')).toHaveCount(0);
});

// Storico delle versioni (change storico-pagine, spec pagine-sito "Storico delle versioni", "Confronto e ripristino")
test('ogni pubblicazione resta nello storico e una versione vecchia si rimette nella bozza', async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  page.on('dialog', (d) => void d.accept());
  await accettaConferme(page);
  await entra(page);
  const n = unico();
  const indirizzo = `storico-${n}`.slice(0, 40).replace(/-+$/, '');
  const r = await page.request.post('/api/admin/pagine-sito', { data: { titolo: `Storico ${n}`, slug: indirizzo } });
  expect(r.ok()).toBe(true);
  await page.goto(`/area/direttivo/pagine/${indirizzo}`);

  const testo = page.locator('.ed-b[data-tipo="testo"] [contenteditable]').first();
  const pubblica = async (nota: string, riepilogo?: string) => {
    await page.locator('.ed-barra').getByRole('button', { name: 'Pubblica' }).click();
    if (riepilogo) await expect(page.locator('.ed-differenze summary')).toHaveText(riepilogo);
    await page.getByLabel('Nota per lo storico (facoltativa)').fill(nota);
    await page.getByRole('button', { name: 'Pubblica ora' }).click();
    await expect(page.locator('.ed-stato')).toHaveText('Pubblicata');
  };
  await testo.click();
  await page.keyboard.type('Ritrovo in piazza alle 8.');
  await salvato(page);
  await pubblica('Prima versione');

  await testo.click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type('Ritrovo alla chiesa alle 9.');
  await salvato(page);
  await pubblica('Orario cambiato', 'Cosa cambia: 1 blocco modificato.');

  await page.locator('.ed-barra').getByRole('button', { name: 'Storico' }).click();
  const storico = page.getByRole('dialog', { name: 'Storico delle versioni' });
  const versioni = storico.getByRole('list', { name: 'Versioni pubblicate' }).getByRole('button');
  await expect(versioni).toHaveCount(2);
  await expect(versioni.first()).toContainText('Orario cambiato');
  await expect(versioni.first()).toContainText('Prova Direttivo');
  await expect(storico).toContainText('Questa versione è uguale a quella online ora.');
  // la versione online non si ripristina: il pulsante è spento e lo dice
  await expect(storico.getByRole('button', { name: 'È la versione online' })).toBeDisabled();

  // la versione precedente: il testo è segnato come cambiato, con prima e dopo
  await versioni.nth(1).click();
  const cambio = storico.locator('.ed-cf-cambiato');
  await expect(cambio.locator('del')).toHaveText('in piazza alle 8.');
  await expect(cambio.locator('ins')).toHaveText('alla chiesa alle 9.');
  await expect(cambio.locator('.ed-cf-riga').first()).toHaveText('In questa versione Ritrovo in piazza alle 8.');
  await storico.getByRole('button', { name: 'Pagina intera' }).click();
  await expect(storico.locator('.ed-storico-pagina')).toContainText('Ritrovo in piazza alle 8.');

  await storico.getByRole('button', { name: 'Ripristina questa versione' }).click();
  await expect(storico).toHaveCount(0);
  await expect(page.locator('.ed-stato')).toHaveText('Modifiche non pubblicate');
  await expect(testo).toHaveText('Ritrovo in piazza alle 8.');
  // il sito non cambia finché non si pubblica
  const sito = await (await page.request.get(`/api/pagine/${indirizzo}`)).text();
  expect(sito).toContain('Ritrovo alla chiesa alle 9.');
  // e la bozza ripristinata resta dopo aver ricaricato
  await page.reload();
  await expect(page.locator('.ed-b[data-tipo="testo"] [contenteditable]').first()).toHaveText(
    'Ritrovo in piazza alle 8.',
  );

  await page.request.delete(`/api/admin/pagine-sito/${indirizzo}`);
  expect(errori).toEqual([]);
});

// change editor-che-non-perde
test('i link con le loro parole restano, i limiti si vedono e il pannello aggiorna la pagina', async ({ page }) => {
  await entra(page);
  const { id } = await nuovaUscita(page);
  const url = `/api/admin/eventi/${id}/pagina/bozza`;
  const testo =
    'Leggi il [regolamento](https://example.com/regole), scrivi a [noi](mailto:prova@example.com) o apri https://example.com/a';
  const blocchi = [
    { tipo: 'testo', testo },
    { tipo: 'foto', url: '/foto/prova.webp', didascalia: 'Prima' },
  ];
  const { versione } = (await (await page.request.get(`/api/admin/eventi/${id}/bozza`)).json()) as { versione: string };
  expect((await page.request.put(url, { data: { blocchi, versione } })).ok()).toBe(true);
  await page.goto(`/area/direttivo/uscite/${id}/pagina`);
  const riga = page.locator('.ed-b').first().locator('[contenteditable]');
  await riga.click();
  await page.keyboard.press('Control+End');
  await page.keyboard.type(' ora');
  await salvato(page);
  const bozza = async () =>
    ((await (await page.request.get(`/api/admin/eventi/${id}/bozza`)).json()) as { blocchi: { testo: string }[] })
      .blocchi;
  expect((await bozza())[0]?.testo).toContain(
    'Leggi il [regolamento](https://example.com/regole), scrivi a [noi](mailto:',
  );

  // la descrizione scritta nel pannello di destra si vede subito sulla pagina
  const foto = page.locator('.ed-b').nth(1);
  await foto.locator('figcaption').click();
  await page.locator('.ed-destra-pannello').getByLabel('Descrizione').fill('Dal pannello');
  await expect(foto.locator('figcaption')).toHaveText('Dal pannello');

  // oltre il limite l'editor lo dice e non lascia pubblicare
  await foto.locator('figcaption').fill('a'.repeat(203));
  await expect(page.locator('.ed-avviso')).toContainText('gli ultimi 3 caratteri non si salvano');
  await page.locator('.ed-barra').getByRole('button', { name: 'Pubblica' }).click();
  await expect(page.locator('.msg.err')).toContainText('Testo troppo lungo');
  await expect(page.getByRole('button', { name: 'Pubblica ora' })).toBeDisabled();
});
