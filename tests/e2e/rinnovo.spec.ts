import { expect, test } from '@playwright/test';
import { accettaConferme } from './conferma';

// Rinnovo della tessera con la ricevuta (change rinnovo-con-ricevuta, spec area-soci e gestione-direttivo).
// Solo dati finti: l'account di prova del direttivo è anche socio e non ha una scadenza nel Libro Soci.
const PROVA = {
  nome: 'Prova',
  cognome: 'Direttivo',
  email: 'prova.direttivo@example.com',
  password: 'password-di-prova',
};

test.beforeEach(async ({ request }) => {
  await request.post('/api/setup', { data: PROVA });
});

test('il socio rinnova dalla Bacheca caricando la ricevuta e il direttivo la registra', async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await page.goto('/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();

  const invito = page.locator('.invito-rinnovo');
  await expect(invito).toBeVisible();
  const vaiAlRinnovo = invito.getByRole('link', { name: 'Rinnova e carica la ricevuta' });
  // se un giro precedente ha lasciato una ricevuta da controllare il riquadro lo dice: si passa dal Profilo
  if (await vaiAlRinnovo.isVisible()) await vaiAlRinnovo.click();
  else await page.goto('/area/profilo#rinnovo');
  await expect(page).toHaveURL(/\/area\/profilo#rinnovo$/);

  const sezione = page.locator('#rinnovo');
  await expect(sezione.getByRole('heading', { name: 'Quota e rinnovo' })).toBeVisible();
  const apri = sezione.getByText('Invia una ricevuta diversa');
  if (await apri.isVisible()) await apri.click();
  // senza file il sito chiede la ricevuta e non invia nulla
  await sezione.getByRole('button', { name: 'Invia la ricevuta' }).click();
  await expect(sezione.locator('.msg.err')).toContainText('Carica la ricevuta');
  await sezione.getByLabel('Sostenitore – 10 €').check();
  await expect(sezione).toContainText('Sostenitore - Prova Direttivo');
  await sezione.locator('input[type=file]').setInputFiles({
    name: 'ricevuta.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.7 ricevuta di prova'),
  });
  await expect(sezione).toContainText('ricevuta.pdf');
  await sezione.getByRole('button', { name: 'Invia la ricevuta' }).click();
  await expect(sezione).toContainText('il direttivo la sta controllando');

  await page.goto('/area/direttivo/richieste');
  const rinnovo = page.getByTestId('rinnovo').filter({ hasText: 'Prova Direttivo' });
  await expect(rinnovo).toContainText('Sostenitore 10 €');
  await expect(rinnovo.getByRole('link', { name: 'Apri la ricevuta' })).toHaveAttribute('href', /\/ricevuta$/);
  page.once('dialog', (d) => void d.accept());
  await accettaConferme(page);
  await rinnovo.getByRole('button', { name: 'Registrato' }).click();
  await expect(rinnovo).toHaveCount(0);

  await page.goto('/area/profilo');
  await expect(page.locator('#rinnovo')).toContainText('è stato registrato dal direttivo');
  expect(errori).toEqual([]);
});
