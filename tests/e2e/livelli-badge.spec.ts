import { expect, test, type Page } from '@playwright/test';

// Livelli, badge e sfide (change livelli-badge-sfide). Solo dati finti.
const PROVA = {
  nome: 'Prova',
  cognome: 'Direttivo',
  email: 'prova.direttivo@example.com',
  password: 'password-di-prova',
};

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

test('il direttivo crea un badge speciale, lo assegna e il socio lo vede nella sua area', async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await entra(page);

  // prima visita: livello, collezione e sfide, senza finestra di badge nuovi
  await page.goto('/area/traguardi');
  await expect(page.getByTestId('gioco-livello')).toBeVisible();
  await expect(page.getByTestId('gioco-badge')).toBeVisible();
  await expect(page.getByTestId('gioco-sfide')).toBeVisible();
  await expect(page.getByTestId('badge-nuovo')).toHaveCount(0);

  // il direttivo crea il badge dalla scheda Statistiche
  const nome = `Apripista ${Date.now() % 100000}`;
  await page.goto('/area/direttivo/statistiche');
  const card = page.getByTestId('gioco-direttivo');
  await card.getByRole('button', { name: 'Nuovo badge speciale' }).click();
  await card.getByLabel('Nome del badge').fill(nome);
  await card.getByRole('button', { name: 'Crea il badge' }).click();
  await expect(card.getByText(nome)).toBeVisible();

  // e lo assegna (qui con l'API, come fa la scheda del socio) insieme a qualche punto
  const io = (await (await page.request.get('/api/me')).json()) as { utente: { id: number } };
  const dati = (await (await page.request.get('/api/admin/gioco')).json()) as {
    badge: { id: number; nome: string }[];
  };
  const badge = dati.badge.find((b) => b.nome === nome);
  expect(badge).toBeDefined();
  const url = `/api/admin/soci/${io.utente.id}/riconoscimenti`;
  expect(
    (await page.request.post(url, { data: { badge: badge?.id, punti: null, motivo: 'Ha aperto il sentiero' } })).ok(),
  ).toBe(true);
  expect(
    (await page.request.post(url, { data: { badge: null, punti: 15, motivo: 'Foto per il calendario' } })).ok(),
  ).toBe(true);

  // il socio trova la finestra del badge nuovo e poi il badge nella collezione, con il motivo
  await page.goto('/area/traguardi');
  const finestra = page.getByTestId('badge-nuovo');
  await expect(finestra.getByRole('heading', { name: nome })).toBeVisible();
  await finestra.getByRole('button', { name: 'Chiudi' }).click();
  await expect(finestra).toHaveCount(0);
  const collezione = page.getByTestId('gioco-badge');
  await expect(collezione.locator('li', { hasText: nome })).toContainText('Ha aperto il sentiero');
  await expect(page.getByTestId('gioco-punti-direttivo')).toContainText('+15');

  // ricaricando la finestra non torna
  await page.reload();
  await expect(page.getByTestId('gioco-badge')).toBeVisible();
  await expect(page.getByTestId('badge-nuovo')).toHaveCount(0);
  expect(errori).toEqual([]);
});
