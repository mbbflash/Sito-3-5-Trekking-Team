import { expect, test } from '@playwright/test';

// Editor delle pagine nel frontend React (change migrazione-stack, task 3.7). Solo dati finti.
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

test.beforeEach(async ({ request }) => {
  await request.post('/api/setup', { data: PROVA });
});

test('il direttivo crea la pagina di un’uscita dal modello, la modifica e la pubblica', async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  page.on('dialog', (d) => void d.accept());

  await page.goto('/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await expect(page.locator('.schede a').first()).toBeVisible();
  // uscita senza pagina creata dall'API: la procedura guidata la creerebbe già con il modello compilato
  const titolo = `Pagina di prova ${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  expect((await page.request.post('/api/admin/eventi', { data: { titolo, data: '2030-07-20' } })).ok()).toBe(true);
  await page.goto('/area/direttivo/uscite');
  const card = page.locator('.card.evento', { hasText: titolo });
  await card.getByRole('link', { name: 'Crea pagina' }).click();

  // si parte dal modello dell'escursione
  await expect(page).toHaveURL(/\/area\/direttivo\/uscite\/\d+\/pagina$/);
  const id = /uscite\/(\d+)\/pagina/.exec(page.url())?.[1];
  await expect(page.locator('.ve-stato')).toContainText('Modello pronto');
  await expect(page.locator('.ve-b')).toHaveCount(16);
  await expect(page.locator('.ve-blocchi h2', { hasText: 'Necessario' })).toBeVisible();

  // nuovo blocco di testo in fondo, con una parola in grassetto
  await page.getByRole('button', { name: '+ Aggiungi un blocco' }).click();
  await page.getByRole('menuitem', { name: 'Testo' }).click();
  const nuovo = page.locator('.ve-b').last().locator('[contenteditable]');
  await expect(nuovo).toBeFocused();
  await page.keyboard.type('Ritrovo alla piazza della chiesa');
  await page.keyboard.press('Shift+Home');
  await page.locator('.ve-formato').getByRole('button', { name: 'Grassetto' }).click();
  await expect(nuovo.locator('b, strong')).toHaveText('Ritrovo alla piazza della chiesa');
  await expect(page.locator('.ve-stato')).toContainText('Modifiche non salvate');

  // lo sposto su di un posto e cambio l'icona del primo titolo
  await page.locator('.ve-b.scelto').getByRole('button', { name: 'Sposta su' }).click();
  await expect(page.locator('.ve-b').nth(15).locator('[contenteditable]')).toContainText('Ritrovo alla piazza');
  const primoTitolo = page.locator('.ve-b', { has: page.locator('h2') }).first();
  await primoTitolo.click();
  await primoTitolo.getByRole('button', { name: "Scegli un'icona" }).click();
  await page.locator('.ve-picker').getByRole('button', { name: 'montagna' }).click();
  await expect(page.locator('.ve-picker')).toHaveCount(0);

  // foto di copertina
  const copertina = page.locator('.ve-b').first();
  await copertina.click();
  await copertina.locator('input[type=file]').setInputFiles({ name: 'prova.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.locator('.ve-stato')).toContainText(/Foto caricate|bucket R2/);

  await page.getByRole('switch', { name: 'Visibile sul sito' }).check();
  await page.locator('.ve-barra').getByRole('button', { name: 'Salva' }).click();
  await expect(page.locator('.ve-stato')).toContainText('Salvato e pubblicato.');

  // la pagina pubblica mostra il testo nuovo in grassetto e il titolo con l'icona scelta
  await page.goto(`/uscite/${id}`);
  await expect(page.locator('strong, b', { hasText: 'Ritrovo alla piazza della chiesa' })).toBeVisible();
  await expect(page.locator('h2', { hasText: 'Difficoltà lungo il sentiero' }).locator('svg.ico')).toBeVisible();

  // riaprendo l'editor ritrovo il contenuto salvato
  await page.goto(`/area/direttivo/uscite/${id}/pagina`);
  await expect(page.locator('.ve-stato')).toContainText('Clicca su un blocco');
  await expect(page.locator('.ve-b')).toHaveCount(17);
  expect(errori).toEqual([]);
});

test('uscendo con modifiche non salvate chiede conferma', async ({ page }) => {
  await page.goto('/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await page.goto('/area/direttivo/uscite');
  await page.getByLabel(/Mostra anche le uscite passate/).check();
  await page
    .locator('.card.evento')
    .first()
    .getByRole('link', { name: /^(Crea|Modifica) pagina$/ })
    .click();
  await expect(page.locator('.ve-barra')).toBeVisible();
  await page.locator('.ve-blocchi [contenteditable]').first().click();
  await page.keyboard.type(' modifica');
  let domanda = '';
  page.once('dialog', (d) => {
    domanda = d.message();
    void d.dismiss();
  });
  await page.getByRole('button', { name: '← Uscite' }).click();
  await expect.poll(() => domanda).toContain('modifiche non salvate');
  await expect(page.locator('.ve-barra')).toBeVisible();
});
