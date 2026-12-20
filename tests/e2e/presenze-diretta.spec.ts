import { expect, test, type Browser, type Page } from '@playwright/test';

// Presenze in diretta al ritrovo (change presenze-in-diretta): due telefoni del direttivo sulla stessa uscita, la
// spunta fatta su uno compare da sola sull'altro, "Ci sono tutti" e "Partiamo" che scrive il registro. Solo dati
// finti.
const PROVA = {
  nome: 'Prova',
  cognome: 'Direttivo',
  email: 'prova.direttivo@example.com',
  password: 'password-di-prova',
};
const oggi = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
const unico = () => `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

test.beforeEach(async ({ request }) => {
  await request.post('/api/setup', { data: PROVA });
});

async function entra(page: Page) {
  await page.goto('/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await expect(
    page.getByRole('navigation', { name: 'Sezione' }).getByRole('link', { name: 'Direttivo' }),
  ).toBeVisible();
}

/** Secondo telefono: un'altra sessione della stessa persona, a misura di telefono. */
async function secondoTelefono(browser: Browser): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  await entra(p);
  return p;
}

test('la spunta fatta su un telefono compare da sola sull’altro, poi Ci sono tutti e Partiamo', async ({
  page,
  browser,
}) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await entra(page);
  const titolo = `In diretta ${unico()}`;
  const r = await page.request.post('/api/admin/eventi', {
    data: { titolo, tipo: 'escursione', data: oggi(), ora: '08:00', ritrovo: 'Piazzale di prova', aperto_non_soci: 1 },
  });
  const { id } = (await r.json()) as { id: number };
  expect((await page.request.post(`/api/eventi/${id}/iscrivi`, { data: {} })).ok()).toBe(true);
  // un ospite finto, che non arriverà
  expect(
    (
      await page.request.post(`/api/eventi/${id}/ospite`, {
        data: { nome: 'Ospite Assente', email: `ospite.${unico()}@example.com`, privacy: true },
      })
    ).ok(),
  ).toBe(true);
  const due = await secondoTelefono(browser);
  try {
    await page.goto('/area');
    await due.goto('/area');
    const card = page.getByTestId('presenze-diretta').filter({ hasText: titolo });
    const card2 = due.getByTestId('presenze-diretta').filter({ hasText: titolo });
    await expect(card.getByTestId('diretta-stato')).toHaveText('In diretta');
    await expect(card2.getByTestId('diretta-stato')).toHaveText('In diretta');
    await expect(card.getByTestId('diretta-conta')).toHaveText('0 su 2 arrivati');

    await card.getByLabel('Prova Direttivo').check();
    // sull'altro telefono, senza ricaricare
    await expect(card2.getByLabel('Prova Direttivo')).toBeChecked();
    await expect(card2.getByTestId('diretta-conta')).toHaveText('1 su 2 arrivati');
    await expect(card2.locator('.diretta-chi')).toContainText('tu,');
    await expect(card2.getByTestId('diretta-mancano')).toHaveText('Mancano: Ospite Assente');

    await card2.getByLabel('Ospite Assente').check();
    await expect(card.getByTestId('diretta-tutti')).toHaveText('Ci sono tutti');
    await card2.getByLabel('Ospite Assente').uncheck();
    await expect(card.getByTestId('diretta-conta')).toHaveText('1 su 2 arrivati');

    await card.getByRole('button', { name: 'Partiamo' }).click();
    const finestra = page.getByRole('dialog', { name: 'Partiamo?' });
    await expect(finestra).toContainText('Ospite Assente');
    await finestra.getByRole('button', { name: 'Partiamo' }).click();
    await expect(card2.getByTestId('diretta-partiti')).toContainText('Non è arrivato: Ospite Assente');
    await expect(card2.getByRole('button', { name: 'Partiamo' })).toHaveCount(0);
    const stato = (await (await page.request.get(`/api/admin/eventi/${id}/presenze`)).json()) as {
      presenti: number;
      validi: number;
    };
    expect(stato).toMatchObject({ presenti: 1, validi: 2 });
    expect(errori).toEqual([]);
  } finally {
    await due.context().close();
    await page.request.delete(`/api/admin/eventi/${id}`);
  }
});
