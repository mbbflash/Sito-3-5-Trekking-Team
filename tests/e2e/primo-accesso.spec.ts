import { expect, test } from '@playwright/test';
import { conferma } from './conferma';

// Email di primo accesso (change email-primo-accesso) sul sito vero in locale, senza l'account Gmail configurato:
// il pannello spiega che l'invio non è configurato e la pagina del link rifiuta un link inventato.
const PROVA = {
  nome: 'Prova',
  cognome: 'Direttivo',
  email: 'prova.direttivo@example.com',
  password: 'password-di-prova',
};

test.beforeEach(async ({ request }) => {
  // crea il primo account del direttivo se il database locale è vuoto; altrimenti risponde 403 e va bene così
  await request.post('/api/setup', { data: PROVA });
});

test('link inventato: messaggio chiaro e il token sparisce dall indirizzo', { tag: '@telefono' }, async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await page.goto('/primo-accesso?t=' + 'x'.repeat(43));
  await expect(page.getByRole('heading', { name: /Primo accesso/ })).toBeVisible();
  await expect(page.locator('.msg.err')).toContainText('non è valido');
  await expect(page).toHaveURL(/\/primo-accesso$/);
  await expect(page.getByRole('link', { name: /Vai all.area soci/ })).toBeVisible();
  expect(errori).toEqual([]);
});

test('senza Gmail configurato il pannello lo dice e non manda email', async ({ page }) => {
  const email = `invito-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@example.com`;
  await page.goto('/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await page.goto('/area/direttivo/soci');
  await page.locator('details.strumenti-soci summary').click();
  const inviti = page.getByTestId('inviti-primo-accesso');
  await expect(inviti).toContainText('Invio email non ancora configurato');
  await expect(inviti.getByRole('button', { name: /Invia a tutti/ })).toBeDisabled();
  // email di prova (change email-di-prova): campo con l'email di chi è entrato, pulsante spento senza Gmail
  await expect(inviti.getByLabel('Email di prova a')).toHaveValue(PROVA.email);
  await expect(inviti.getByRole('button', { name: 'Invia email di prova' })).toBeDisabled();

  await page.getByLabel('Nome', { exact: true }).fill('Invito');
  await page.getByLabel('Cognome', { exact: true }).fill('Senza Gmail');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByRole('button', { name: 'Crea credenziali' }).click();
  await expect(page.getByRole('button', { name: 'Invia email primo accesso' })).toBeVisible();
  await page.getByRole('button', { name: 'Invia email primo accesso' }).click();
  expect(await conferma(page)).toContain("Inviare l'email di primo accesso");
  await expect(page.locator('.msg.err')).toContainText('non configurato');
  await page.getByRole('button', { name: 'Chiudi' }).click();

  const riga = page.locator('tbody tr', { hasText: email });
  // da telefono la riga è compatta: i dettagli si aprono (change direttivo-liste-corte)
  const dettagli = riga.getByRole('button', { name: 'Dettagli' });
  if (await dettagli.isVisible()) await dettagli.click();
  await expect(riga).toContainText('Mai entrato');
  await riga.getByRole('button', { name: 'Invia email' }).click();
  await conferma(page);
  // l'esito arriva in un avviso nella pagina, non più in un alert() del browser (change direttivo-ordinato)
  const avviso = page.getByRole('alert').filter({ hasText: 'non configurato' });
  await expect(avviso).toBeVisible();
  await avviso.getByRole('button', { name: "Chiudi l'avviso" }).click();
  await expect(avviso).toHaveCount(0);
});
