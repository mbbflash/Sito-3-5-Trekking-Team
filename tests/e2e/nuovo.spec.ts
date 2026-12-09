import { expect, test, type Page } from '@playwright/test';

// Nuovo frontend React sotto /nuovo/ (change migrazione-stack, fase 2): stesse schermate pubbliche del sito attuale.

const senzaErrori = (page: Page) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  return errori;
};

test('la home React mostra il blocco in alto, le uscite successive e la cena del seed', async ({ page }) => {
  const errori = senzaErrori(page);
  await page.goto('/nuovo/');
  await expect(page).toHaveTitle('Tre Quinti Trekking');
  await expect(page.getByRole('heading', { level: 1, name: /Camminiamo insieme dal 2018/ })).toBeVisible();
  await expect(page.locator('.cartello')).toContainText('Cena di fine anno');
  await expect(page.getByRole('heading', { name: 'Le uscite successive' })).toBeVisible();
  await expect(page.locator('main')).not.toContainText('Caricamento');
  expect(errori).toEqual([]);
});

test('il menu porta alle uscite e le viste cambiano indirizzo', async ({ page, isMobile }) => {
  await page.goto('/nuovo/');
  if (isMobile) await page.locator('#menuBtn').click();
  await page.locator('nav').getByRole('link', { name: 'Uscite' }).click();
  await expect(page).toHaveURL(/\/nuovo\/uscite$/);
  await expect(page.getByRole('heading', { name: 'Prossime uscite' })).toBeVisible();
  await page.getByRole('button', { name: 'Archivio' }).click();
  await expect(page).toHaveURL(/vista=archivio/);
  await expect(page.locator('table')).toContainText('Monte Fiocca');
  await page.getByRole('button', { name: 'Mese' }).click();
  await expect(page.locator('.navmese')).toBeVisible();
});

test('un indirizzo profondo si apre anche ricaricando la pagina', async ({ page }) => {
  const errori = senzaErrori(page);
  await page.goto('/nuovo/faq');
  await expect(page.getByRole('heading', { name: 'Domande frequenti' })).toBeVisible();
  await page.goto('/nuovo/contatti');
  await expect(page.getByRole('heading', { name: 'Contatti e social' })).toBeVisible();
  await page.goto('/nuovo/pagina-che-non-esiste');
  await expect(page.getByRole('heading', { name: 'Pagina non trovata' })).toBeVisible();
  expect(errori).toEqual([]);
});

test("l'ospite si iscrive alla cena dal modulo", async ({ page }) => {
  await page.goto('/nuovo/uscite');
  const card = page.locator('.card.evento', { hasText: 'Cena di fine anno' });
  await expect(card).toBeVisible();
  const pulsante = card.getByRole('button', { name: 'Iscriviti a questa uscita' });
  test.skip(!(await pulsante.isVisible()), 'iscrizioni della cena chiuse nella data di oggi');
  await pulsante.click();
  const email = `ospite-${Date.now()}-${Math.floor(Math.random() * 1e6)}@esempio.it`;
  await page.getByLabel('Nome e cognome *').fill('Ospite Di Prova');
  await page.getByLabel('Email *').fill(email);
  await page.getByLabel(/Acconsento/).check();
  await page.getByRole('button', { name: 'Invia iscrizione' }).click();
  await expect(page.getByRole('heading', { name: 'Iscrizione ricevuta' })).toBeVisible();
});

test("il modulo d'iscrizione React guida in 3 passaggi e mostra IBAN e causale", async ({ page }) => {
  const errori = senzaErrori(page);
  await page.goto('/nuovo/associazione');
  const modulo = page.locator('.modulo-isc');
  await expect(modulo.getByRole('button', { name: 'Indietro' })).toHaveCount(0);
  await expect(modulo.getByRole('button', { name: 'Invia la richiesta' })).toHaveCount(0);

  await page.locator('#i-email').fill(`prova-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`);
  await modulo.getByRole('button', { name: 'Avanti' }).click();
  await expect(modulo.getByRole('alert')).toContainText('maggiorenne');
  await page.locator('[name=maggiorenne]').check();
  await modulo.getByRole('button', { name: 'Avanti' }).click();

  await page.locator('[name=nome]').fill('Mario');
  await modulo.getByRole('button', { name: 'Avanti' }).click();
  await expect(modulo.getByRole('alert')).toContainText('il cognome');
  await expect(page.locator('[name=cognome]')).toBeFocused();
  for (const [nome, valore] of [
    ['cognome', 'Rossi'],
    ['luogo_nascita', 'Lucca'],
    ['data_nascita', '1985-12-10'],
    ['indirizzo', 'Via Roma 1'],
    ['cap', '55100'],
    ['comune', 'Lucca'],
    ['provincia', 'LU'],
    ['codice_fiscale', 'RSSMRA85T10A562S'],
    ['telefono', '3331234567'],
  ] as const)
    await page.locator(`[name=${nome}]`).fill(valore);
  await modulo.getByRole('button', { name: 'Avanti' }).click();

  await page.locator('[name=accetta_condizioni]').check();
  await page.locator('[name=foto_riprese][value=si]').check();
  await page.locator('[name=pubblicazione][value=no]').check();
  await page.locator('[name=bonifico_confermato]').check();
  await modulo.getByRole('button', { name: 'Invia la richiesta' }).click();

  await expect(page.getByRole('heading', { name: 'Richiesta inviata' })).toBeVisible();
  await expect(modulo).toContainText('IT28D0503470110000000001860');
  await expect(modulo).toContainText('Partecipante - Mario Rossi');
  await expect(modulo).toContainText('RSSMRA85T10A562S');
  expect(errori).toEqual([]);
});
