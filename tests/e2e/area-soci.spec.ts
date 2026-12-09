import { expect, test } from '@playwright/test';

// Account di prova creato con il "primo avvio" sul database locale (solo dati finti).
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

test('area soci con poche schede e interruttore del direttivo', async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await page.goto('/#area');
  await page.locator('input[name=email]').fill(PROVA.email);
  await page.locator('input[name=password]').fill(PROVA.password);
  await page.locator('form button').click();

  const schede = page.locator('.schede button');
  await expect(schede).toHaveText(['Bacheca', 'Uscite', 'Le mie uscite']);
  await expect(page.locator('#corpo')).toContainText('Documenti');
  await expect(page.locator('button[data-s="profilo"]')).toBeVisible();

  await page.locator('.interruttore button[data-s="richieste"]').click();
  await expect(schede).toHaveText(['Richieste', 'Soci', 'Uscite e pagine', 'Bacheca e documenti', 'Foglio soci']);
  await expect(page.locator('#corpo')).toContainText('Proposte di uscita dei soci');

  // senza secret del foglio la scheda spiega come collegarlo (change sincronizzazione-soci)
  await page.locator('.schede button[data-s="foglio"]').click();
  await expect(page.locator('#corpo')).toContainText('non è ancora collegato al foglio Google');
  expect(errori).toEqual([]);
});

test('il menu non ha la voce Home e il logo porta alla home', async ({ page }) => {
  await page.goto('/#faq');
  await expect(page.locator('nav button[data-vai="home"]')).toHaveCount(0);
  await page.locator('.logo').click();
  await expect(page).toHaveURL(/#home$/);
});
