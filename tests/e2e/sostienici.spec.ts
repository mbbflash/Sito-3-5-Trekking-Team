import { expect, test } from '@playwright/test';

// Pagina Sostienici (change sostienici-donazioni): interruttore "donazioni", link nel piè di pagina, IBAN da copiare.
// L'interruttore è di tutto il sito: un solo test lo cambia e alla fine lo rimette spento.
const PROVA = {
  nome: 'Prova',
  cognome: 'Direttivo',
  email: 'prova.direttivo@example.com',
  password: 'password-di-prova',
};

test('il direttivo accende le donazioni e chi visita copia l’IBAN', async ({ page, context }) => {
  test.setTimeout(60_000);
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.request.post('/api/setup', { data: PROVA });
  await page.request.post('/api/login', { data: { email: PROVA.email, password: PROVA.password } });
  try {
    // /api/impostazioni resta un minuto nella cache del browser: si accende prima di aprire qualsiasi pagina
    await page.request.put('/api/admin/impostazioni/funzioni', { data: { chiave: 'donazioni', acceso: false } });
    expect((await page.request.get('/api/pagine/sostienici')).status()).toBe(404);
    await page.request.put('/api/admin/impostazioni/funzioni', { data: { chiave: 'donazioni', acceso: true } });
    await page.goto('/associazione');
    await expect(page.getByRole('heading', { name: 'Sostieni l’associazione' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Come donare' })).toHaveAttribute('href', '/sostienici');
    await page.locator('footer').getByRole('link', { name: 'Sostienici' }).click();
    await expect(page).toHaveURL(/\/sostienici$/);
    await expect(page.getByRole('heading', { name: 'Sostienici', level: 1 })).toBeVisible();
    await expect(page.getByText('IT28 D050 3470 1100 0000 0001 860')).toBeVisible();
    await expect(page.getByText('Detrazione del 30%')).toBeVisible();

    await page.getByRole('button', { name: 'Copia IBAN' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Copiato negli appunti' })).toHaveCount(1);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('IT28D0503470110000000001860');
  } finally {
    await page.request.put('/api/admin/impostazioni/funzioni', { data: { chiave: 'donazioni', acceso: false } });
  }
  expect(errori).toEqual([]);
});
