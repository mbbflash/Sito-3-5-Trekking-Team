import { expect, test } from '@playwright/test';

// Area soci del frontend React su /nuovo/area (change migrazione-stack, fase 2). Solo dati finti.
const PROVA = {
  nome: 'Prova',
  cognome: 'Direttivo',
  email: 'prova.direttivo@example.com',
  password: 'password-di-prova',
};

test.beforeEach(async ({ request }) => {
  // Crea il primo account del direttivo se il database locale è vuoto; altrimenti risponde 403 e va bene così.
  await request.post('/api/setup', { data: PROVA });
});

test('accesso, schede dei soci, iscrizione con auto e interruttore del direttivo', async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await page.goto('/nuovo/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill('sbagliata-di-sicuro');
  await page.getByRole('button', { name: 'Entra' }).click();
  await expect(page.locator('.msg.err')).toBeVisible();
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();

  const schede = page.locator('.schede a');
  await expect(schede).toHaveText(['Bacheca', 'Uscite', 'Le mie uscite']);
  await expect(page.locator('#corpo')).toContainText('Documenti');

  await schede.filter({ hasText: 'Uscite' }).first().click();
  await expect(page).toHaveURL(/\/nuovo\/area\/uscite$/);
  const cena = page.locator('.card.evento', { hasText: 'Cena di fine anno' });
  const iscriviti = cena.getByRole('button', { name: /Iscriviti|Modifica/ });
  if (await iscriviti.isVisible()) {
    await iscriviti.click();
    await page.getByLabel(/Vengo con la mia auto/).check();
    await page.getByLabel(/Posti liberi in auto/).fill('2');
    await page.getByRole('button', { name: 'Conferma' }).click();
    await expect(cena).toContainText("porti l'auto (2 posti liberi)");
  }

  await page.getByRole('link', { name: 'Le mie uscite' }).click();
  await expect(page.getByRole('heading', { name: 'Riepilogo' })).toBeVisible();

  await page
    .locator('.interruttore')
    .getByRole('tab', { name: /Direttivo/ })
    .click();
  await expect(schede).toHaveText(['Richieste', 'Soci', 'Uscite e pagine', 'Bacheca e documenti']);
  await expect(page.locator('#corpo')).toContainText('Pannello del direttivo');
  expect(errori).toEqual([]);
});

test('profilo e proposta raggiungibili dal loro indirizzo', async ({ page }) => {
  await page.goto('/nuovo/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await expect(page.locator('.schede a')).toHaveCount(3);
  await page.goto('/nuovo/area/profilo');
  await expect(page.getByRole('heading', { name: 'Cambia password' })).toBeVisible();
  await page.goto('/nuovo/area/proponi');
  await page.getByLabel('Dove / che cosa *').fill('Anello di prova');
  await page.getByLabel('Descrizione *').fill('Percorso inventato per il test.');
  await page.getByRole('button', { name: 'Invia proposta' }).click();
  await expect(page.locator('.msg.ok')).toContainText('Proposta inviata');
});
