import { expect, test } from '@playwright/test';

// Strumenti del direttivo sull'elenco soci (change strumenti-direttivo, gruppo 2). Solo dati finti.
const PROVA = {
  nome: 'Prova',
  cognome: 'Direttivo',
  email: 'prova.direttivo@example.com',
  password: 'password-di-prova',
};

test.beforeEach(async ({ request }) => {
  await request.post('/api/setup', { data: PROVA });
});

test('cruscotto, filtri, scheda socio, nota e sollecito', async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await page.goto('/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await page.goto('/area/direttivo/soci');

  // un socio nuovo, aggiunto a mano: quota dell'anno, scadenza provvisoria
  const email = `strumenti.${Date.now()}@example.com`;
  await page.getByLabel('Nome', { exact: true }).fill('Rosa');
  await page.getByLabel('Cognome', { exact: true }).fill('Sentiero');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByRole('button', { name: 'Crea credenziali' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();

  const cruscotto = page.getByTestId('cruscotto-soci');
  await expect(cruscotto).toBeVisible();
  await expect(page.getByTestId('senza-scadenza')).toBeVisible();

  await page.getByLabel('Cerca socio').fill(email);
  const riga = page.locator('tr', { hasText: email });
  await expect(riga).toHaveCount(1);
  await expect(riga).toContainText('provvisoria');

  // scheda del socio: nota e sollecito "a voce"
  await riga.getByRole('button', { name: 'Sentiero Rosa' }).click();
  const scheda = page.getByTestId('scheda-socio');
  await expect(scheda).toBeVisible();
  await scheda.getByLabel('Nota del direttivo').fill('Tessera da ritirare in sede');
  await scheda.getByRole('button', { name: 'Salva nota' }).click();
  await expect(scheda).toContainText('Nota salvata.');
  // il pannello è aperto da solo per le tessere in scadenza o scadute: lo apriamo comunque
  await scheda.locator('details.pannello-sollecito').evaluate((d) => {
    (d as HTMLDetailsElement).open = true;
  });
  await scheda.getByRole('button', { name: 'Segna come sollecitato' }).click();
  await expect(scheda.getByTestId('ultimo-sollecito')).toContainText('di persona o al telefono');
  await scheda.getByLabel('Consegnata').check();
  await expect(scheda.getByLabel('Preparata')).toBeChecked();
  await page.keyboard.press('Escape');
  await expect(scheda).toBeHidden();
  await expect(riga).toContainText('cartacea: consegnata');
  await expect(riga).toContainText('nota');

  // filtro tessera cartacea e reset
  await page.getByLabel('Tessera cartacea').selectOption('da_preparare');
  await expect(riga).toHaveCount(0);
  await page.getByRole('button', { name: 'Reset filtri' }).click();
  await expect(page.getByLabel('Cerca socio')).toHaveValue('');
  expect(errori).toEqual([]);
});
