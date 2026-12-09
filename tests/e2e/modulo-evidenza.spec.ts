import { expect, test } from '@playwright/test';

// Change modulo-iscrizione-in-evidenza: "Diventa socio" porta al modulo e la ricevuta si carica dal riquadro.
test("Diventa socio nel menu apre il modulo d'iscrizione", async ({ page, isMobile }) => {
  await page.goto('/#home');
  if (isMobile) await page.locator('#menuBtn').click();
  await page.locator('nav [data-modulo]').click();
  await expect(page).toHaveURL(/#associazione$/);
  await expect(page.locator('#adesione')).toBeInViewport();
  await expect(page.getByRole('heading', { name: 'Iscriviti a Tre Quinti Trekking' })).toBeVisible();
});

test('il riquadro della ricevuta mostra il file scelto e lo toglie', async ({ page }) => {
  await page.goto('/#associazione');
  await page.locator('#i-email').fill('prova@example.com');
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

  await page
    .locator('#i-ric')
    .setInputFiles({ name: 'ricevuta.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 prova') });
  await expect(page.locator('.drop-nome')).toContainText('ricevuta.pdf');
  await page.locator('#ricTogli').click();
  await expect(page.locator('.drop-vuoto')).toBeVisible();

  await page
    .locator('#i-ric')
    .setInputFiles({ name: 'grande.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(6 * 1024 * 1024) });
  await expect(page.locator('#adMsg')).toContainText('5 MB');
  await expect(page.locator('.drop-vuoto')).toBeVisible();
});
