import { expect, test } from '@playwright/test';

// Decorazioni di stagione e aspetto per ognuno (change tema-stagionale, spec sito-pubblico).

test('la decorazione del giorno si vede e ognuno la può spegnere', async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  // le stagioni coprono tutto l'anno: con le impostazioni di partenza c'è sempre una decorazione
  await page.goto('/eventi');
  const decorazione = page.locator('.hero .stagione');
  await expect(decorazione).toBeVisible();
  await expect(decorazione).toHaveAttribute('aria-hidden', 'true');

  await page.getByRole('button', { name: 'Accedi' }).click();
  await page
    .locator('.menu-utente')
    .getByRole('button', { name: /Decorazioni di stagione/ })
    .click();
  await expect(decorazione).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.hero h1')).toBeVisible();
  await expect(decorazione).toHaveCount(0);

  // l'anteprima con ?stagione= vale anche con le decorazioni spente
  await page.goto('/eventi?stagione=natale');
  await expect(page.locator('.hero .stagione-natale .lucina').first()).toBeVisible();
  expect(errori).toEqual([]);
});

test('testo grande e animazioni spente restano sul dispositivo', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Accedi' }).click();
  const testo = page.locator('.menu-utente').getByRole('button', { name: /Testo grande/ });
  await expect(testo).toHaveAttribute('aria-pressed', 'false');
  await testo.click();
  await expect(page.locator('html')).toHaveAttribute('data-testo', 'grande');
  await page
    .locator('.menu-utente')
    .getByRole('button', { name: /Animazioni/ })
    .click();
  await expect(page.locator('html')).toHaveAttribute('data-animazioni', 'no');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-testo', 'grande');
  await expect(page.locator('html')).toHaveAttribute('data-animazioni', 'no');
});
