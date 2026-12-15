import { expect, test } from '@playwright/test';

// Filtri della pagina Eventi (change filtri-eventi). Solo dati finti del seed locale.
test('i filtri restringono l’elenco e restano nell’indirizzo', async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/eventi');
  const filtri = page.getByTestId('filtri-eventi');
  await expect(filtri).toBeVisible();
  const prima = await page.locator('#cal [data-testid="filtri-eventi"] ~ *').count();
  await filtri.getByLabel('Tipo').selectOption('evento');
  await expect(page).toHaveURL(/tipo=evento/);
  await expect(filtri.getByRole('status')).toContainText('con questi filtri');
  const dopo = await page.locator('#cal [data-testid="filtri-eventi"] ~ *').count();
  expect(dopo).toBeLessThanOrEqual(prima);

  await filtri.getByLabel('Cerca nel titolo').fill('nessuna meta con questo nome');
  await expect(page.getByTestId('nessun-evento')).toContainText('Nessun evento con questi filtri');
  await filtri.getByRole('button', { name: 'Togli i filtri' }).click();
  await expect(page).not.toHaveURL(/tipo=/);
  expect(await page.locator('#cal [data-testid="filtri-eventi"] ~ *').count()).toBe(prima);

  // archivio: un link filtrato si apre già filtrato
  await page.goto('/eventi?vista=archivio&tipo=escursione');
  await expect(page.getByTestId('filtri-eventi').getByLabel('Tipo')).toHaveValue('escursione');
  expect(errori).toEqual([]);
});
