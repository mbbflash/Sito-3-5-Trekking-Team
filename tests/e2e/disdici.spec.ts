import { expect, test } from '@playwright/test';

// Pagina "Cancella iscrizione" dal link delle email agli ospiti (change email-conferme-iscrizioni). In locale il
// sito non ha i link firmati veri: si controlla che un link inventato non cambi nulla e lo dica in modo chiaro.

test(
  'link inventato: messaggio chiaro, nessun pulsante e il link sparisce dall indirizzo',
  { tag: '@telefono' },
  async ({ page }) => {
    const errori: string[] = [];
    page.on('pageerror', (e) => errori.push(e.message));
    await page.goto('/disdici?t=' + 'x'.repeat(40) + '.' + 'y'.repeat(43));
    await expect(page.getByRole('heading', { name: 'Cancella iscrizione' })).toBeVisible();
    await expect(page.locator('.msg.err')).toContainText('non è valido');
    await expect(page.getByRole('button', { name: 'Cancella iscrizione' })).toHaveCount(0);
    await expect(page).toHaveURL(/\/disdici$/);
    await expect(page).toHaveTitle(/Cancella iscrizione/);
    expect(errori).toEqual([]);
  },
);

test('senza link spiega dove trovarlo', async ({ page }) => {
  await page.goto('/disdici');
  await expect(page.getByText("Apri il link che trovi nell'email di conferma")).toBeVisible();
});
