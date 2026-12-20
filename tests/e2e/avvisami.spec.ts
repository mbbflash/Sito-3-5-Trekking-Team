import { expect, test } from '@playwright/test';

// Iscrizioni che aprono più avanti e pulsante "Avvisami" (change avvisami-iscrizioni). Solo dati finti.
const PROVA = {
  nome: 'Prova',
  cognome: 'Direttivo',
  email: 'prova.direttivo@example.com',
  password: 'password-di-prova',
};
const traGiorni = (n: number) =>
  new Date(Date.now() + n * 86_400_000).toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });

test.beforeEach(async ({ request }) => {
  await request.post('/api/setup', { data: PROVA });
});

test('prima dell’apertura il socio vede la data e chiede l’avviso', { tag: '@telefono' }, async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await page.goto('/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await expect(
    page.getByRole('navigation', { name: 'Sezione' }).getByRole('link', { name: 'Direttivo' }),
  ).toBeVisible();

  const titolo = `Apertura ${Date.now()}`;
  const r = await page.request.post('/api/admin/eventi', {
    data: { titolo, tipo: 'escursione', data: traGiorni(12), iscrizioni_dal: `${traGiorni(3)}T20:00` },
  });
  expect(r.ok()).toBe(true);
  const { id } = (await r.json()) as { id: number };
  try {
    await page.goto('/eventi');
    const riga = page
      .locator('.apertura')
      .filter({ has: page.getByText('alle 20:00') })
      .first();
    await expect(riga).toContainText('Iscrizioni da ');
    await riga.getByRole('button', { name: 'Avvisami per email' }).click();
    await expect(riga).toContainText("ti mandiamo un'email");
    await page.reload();
    await expect(riga.getByRole('button', { name: 'Non avvisarmi più' })).toBeVisible();
    await riga.getByRole('button', { name: 'Non avvisarmi più' }).click();
    await expect(riga.getByRole('button', { name: 'Avvisami per email' })).toBeVisible();
    const no = await page.request.post(`/api/eventi/${id}/iscrivi`, { data: {} });
    expect(no.status()).toBe(400);
    expect(errori).toEqual([]);
  } finally {
    await page.request.delete(`/api/admin/eventi/${id}`);
  }
});
