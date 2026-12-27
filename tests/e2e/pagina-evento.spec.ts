import { expect, test, type Page } from '@playwright/test';

// Pulsanti della pagina dell'evento: calendario, ritrovo su Maps, condividi (change pagina-evento-strumenti).
// Il direttivo vede anche le pagine in bozza, così il test non deve pubblicarne una. Solo dati finti.
const PROVA = {
  nome: 'Prova',
  cognome: 'Direttivo',
  email: 'prova.direttivo@example.com',
  password: 'password-di-prova',
};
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

async function nuovoEvento(page: Page, dati: Record<string, unknown>): Promise<number> {
  const titolo = `Evento strumenti ${unico()}`;
  const r = await page.request.post('/api/admin/eventi', { data: { titolo, tipo: 'escursione', ...dati } });
  expect(r.ok()).toBe(true);
  const eventi = (await (await page.request.get('/api/admin/eventi?passate=1')).json()) as {
    id: number;
    titolo: string;
  }[];
  const e = eventi.find((x) => x.titolo === titolo);
  if (!e) throw new Error('evento di prova non trovato');
  return e.id;
}

test(
  'la pagina di un evento futuro offre calendario, ritrovo su Maps e condividi',
  { tag: '@telefono' },
  async ({ page, context }) => {
    const errori: string[] = [];
    page.on('pageerror', (e) => errori.push(e.message));
    await entra(page);
    const id = await nuovoEvento(page, { data: '2030-07-20', ora: '08:30', ritrovo: 'Piazzale Don Baroni' });
    await page.goto(`/eventi/${id}`);

    const maps = page.getByRole('link', { name: 'Ritrovo su Maps' });
    await expect(maps).toHaveAttribute(
      'href',
      'https://www.google.com/maps/search/?api=1&query=Piazzale%20Don%20Baroni',
    );
    await expect(maps).toHaveAttribute('target', '_blank');

    await page.getByText('Aggiungi al calendario').click();
    const google = page.getByRole('link', { name: 'Google Calendar' });
    await expect(google).toBeVisible();
    const href = (await google.getAttribute('href')) ?? '';
    expect(href).toContain('dates=20300720T083000%2F20300720T163000');
    expect(href).toContain('ctz=Europe%2FRome');
    const ics = page.getByRole('link', { name: 'Apple, Outlook e altri (.ics)' });
    await expect(ics).toHaveAttribute('href', `/eventi/${id}.ics`);
    const file = await page.request.get(`/eventi/${id}.ics`);
    expect(await file.text()).toContain(`UID:evento-${id}@trequinti`);
    // Esc chiude il menu
    await page.keyboard.press('Escape');
    await expect(google).toBeHidden();

    // senza condivisione di sistema il link finisce negli appunti
    await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => undefined);
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    });
    await page.getByRole('button', { name: 'Condividi' }).click();
    await expect(page.getByRole('button', { name: 'Link copiato' })).toBeVisible();
    expect(errori).toEqual([]);
  },
);

test('un evento passato mostra solo Condividi', async ({ page }) => {
  await entra(page);
  const id = await nuovoEvento(page, { data: '2020-03-01', ritrovo: 'Piazza Grande' });
  await page.goto(`/eventi/${id}`);
  await expect(page.getByRole('button', { name: 'Condividi' })).toBeVisible();
  await expect(page.getByText('Aggiungi al calendario')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Ritrovo su Maps' })).toHaveCount(0);
});

// change uscite-senza-sorprese
test('iscrizioni chiuse: la pagina lo dice e non offre "Iscriviti"', async ({ page }) => {
  await entra(page);
  const giorno = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const id = await nuovoEvento(page, { data: giorno(25), scadenza: giorno(-2) });
  await page.goto(`/eventi/${id}`);
  await expect(page.locator('main')).toContainText('Le iscrizioni sono chiuse.');
  await expect(page.getByRole('link', { name: 'Iscriviti', exact: true })).toHaveCount(0);
  await page.request.delete(`/api/admin/eventi/${id}`);
});

test('Modifica dati non aggiunge da sola la chiusura delle iscrizioni', async ({ page }) => {
  await entra(page);
  const id = await nuovoEvento(page, { data: '2030-07-21' });
  await page.goto(`/area/direttivo/uscite/${id}/modifica?passo=2`);
  await page.getByRole('button', { name: /^Avanti/ }).click();
  await expect(page.getByLabel('Iscrizioni entro')).toHaveValue('');
  await page.getByRole('button', { name: /^Avanti/ }).click();
  await page.getByRole('button', { name: 'Salva le modifiche' }).click();
  await expect(page).toHaveURL(/\/area\/direttivo\/uscite$/);
  const e = (
    (await (await page.request.get('/api/admin/eventi')).json()) as { id: number; scadenza: string | null }[]
  ).find((x) => x.id === id);
  expect(e?.scadenza).toBeNull();
  await page.request.delete(`/api/admin/eventi/${id}`);
});
