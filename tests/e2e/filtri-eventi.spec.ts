import { expect, test } from '@playwright/test';

// Filtri della pagina Eventi (change filtri-eventi). Usa solo gli eventi del seed locale ("Cena di fine anno" in
// programma, "Monte Fiocca" in archivio), così gli eventi creati dagli altri test in parallelo non contano.
test('i filtri restringono l’elenco e restano nell’indirizzo', async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/eventi');
  const filtri = page.getByTestId('filtri-eventi');
  const cena = page.locator('#cal').getByText('Cena di fine anno').first();
  await expect(cena).toBeVisible();

  await filtri.getByLabel('Tipo').selectOption('escursione');
  await expect(page).toHaveURL(/tipo=escursione/);
  await expect(filtri.getByRole('status')).toContainText('con questi filtri');
  await expect(cena).toBeHidden();
  await filtri.getByLabel('Tipo').selectOption('evento');
  await expect(cena).toBeVisible();

  await filtri.getByLabel('Cerca nel titolo').fill('nessuna meta con questo nome');
  await expect(page.getByTestId('nessun-evento')).toContainText('Nessun evento con questi filtri');
  await filtri.getByRole('button', { name: 'Togli i filtri' }).click();
  await expect(page).not.toHaveURL(/tipo=/);
  await expect(cena).toBeVisible();

  // archivio: un link filtrato si apre già filtrato
  await page.goto('/eventi?vista=archivio&tipo=evento');
  await expect(page.getByTestId('filtri-eventi').getByLabel('Tipo')).toHaveValue('evento');
  await expect(page.locator('#cal').getByText('Monte Fiocca')).toBeHidden();
  await page.goto('/eventi?vista=archivio&tipo=escursione&q=fiocca');
  await expect(page.locator('#cal').getByText('Monte Fiocca').first()).toBeVisible();
  expect(errori).toEqual([]);
});
