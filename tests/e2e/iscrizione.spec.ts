import { expect, test } from '@playwright/test';

// Modulo d'iscrizione in 3 passaggi (change modulo-iscrizione-integrato). Solo dati inventati.
test("il modulo d'iscrizione guida in 3 passaggi e mostra IBAN e causale", async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await page.goto('/#associazione');
  await expect(page.locator('#adIndietro')).toBeHidden();
  await expect(page.locator('#adInvia')).toBeHidden();

  await page.locator('#i-email').fill(`prova-${Date.now()}@example.com`);
  await page.locator('#adAvanti').click();
  await expect(page.locator('#adMsg')).toContainText('maggiorenne');
  await page.locator('[name=maggiorenne]').check();
  await page.locator('#adAvanti').click();

  for (const [nome, valore] of [
    ['nome', 'Mario'],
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
  await page.locator('#adAvanti').click();

  await page.locator('[name=accetta_condizioni]').check();
  await page.locator('[name=foto_riprese][value=si]').check();
  await page.locator('[name=pubblicazione][value=no]').check();
  await page.locator('[name=bonifico_confermato]').check();
  await page.locator('#adInvia').click();

  await expect(page.getByRole('heading', { name: 'Richiesta inviata' })).toBeVisible();
  await expect(page.locator('.modulo-isc')).toContainText('IT28D0503470110000000001860');
  await expect(page.locator('.modulo-isc')).toContainText('Partecipante - Mario Rossi');
  expect(errori).toEqual([]);
});
