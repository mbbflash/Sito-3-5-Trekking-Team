import { expect, request as nuovaRichiesta, test } from '@playwright/test';

// Lista d'attesa nel nuovo frontend (change lista-attesa): ci si mette in coda e si subentra dopo un annullamento.
// Solo dati finti, creati per ogni prova con nomi unici.
const PROVA = {
  nome: 'Prova',
  cognome: 'Direttivo',
  email: 'prova.direttivo@example.com',
  password: 'password-di-prova',
};

test('un socio entra in lista d’attesa e subentra quando un iscritto rinuncia', async ({ page, request, baseURL }) => {
  await request.post('/api/setup', { data: PROVA });
  await request.post('/api/login', { data: { email: PROVA.email, password: PROVA.password } });
  const quando = new Date(Date.now() + 9 * 864e5).toISOString().slice(0, 10);
  const titolo = `Uscita piena ${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  expect(
    (
      await request.post('/api/admin/eventi', {
        data: { titolo, data: quando, posti: 1, lista_attesa: 'soci', conferma_subentro: false },
      })
    ).ok(),
  ).toBe(true);
  const ev = ((await (await request.get('/api/eventi')).json()) as { id: number; titolo: string }[]).find(
    (x) => x.titolo === titolo,
  );
  expect(ev).toBeTruthy();

  // un altro socio occupa l'unico posto
  const email = `occupa.${Date.now()}.${Math.random().toString(36).slice(2, 6)}@example.com`;
  const nuovo = await request.post('/api/admin/soci', { data: { email, nome: 'Occupa', cognome: 'Posto' } });
  const { password } = (await nuovo.json()) as { password: string };
  const altro = await nuovaRichiesta.newContext({ baseURL });
  await altro.post('/api/login', { data: { email, password } });
  await altro.post('/api/password', { data: { vecchia: password, nuova: 'nuova-password-occupa' } });
  await altro.post('/api/login', { data: { email, password: 'nuova-password-occupa' } });
  expect((await altro.post(`/api/eventi/${ev?.id}/iscrivi`, { data: {} })).ok()).toBe(true);

  await page.goto('/nuovo/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await page.locator('.schede a').filter({ hasText: 'Uscite' }).first().click();
  const scheda = page.locator('.card.evento', { hasText: titolo });
  await expect(scheda).toContainText("completa, lista d'attesa aperta");
  await scheda.getByRole('button', { name: 'Mettiti in lista d’attesa' }).click();
  await page.getByRole('button', { name: 'Mettimi in lista d’attesa' }).click();
  await expect(scheda).toContainText("in lista d'attesa, posizione 1");
  await expect(scheda).toContainText("completa, 1 in lista d'attesa");

  // chi aveva il posto rinuncia: subentra il primo in coda
  expect((await altro.delete(`/api/eventi/${ev?.id}/iscrivi`)).ok()).toBe(true);
  await page.reload();
  await expect(scheda).toContainText('sei iscritto');
  await expect(scheda).toContainText("posto confermato dalla lista d'attesa");
  await altro.dispose();
});
