import { expect, test } from '@playwright/test';

// Spec privacy, sito-pubblico e adesione-soci (change privacy-e-statuto): informativa, statuto e link dai moduli.
const SITI = [{ nome: 'sito', privacy: '/privacy', statuto: '/statuto', adesione: '/associazione' }];

for (const s of SITI) {
  test(`${s.nome}: informativa con data di aggiornamento e link nel piè di pagina`, async ({ page }) => {
    await page.goto(s.privacy);
    await expect(page.getByRole('heading', { name: 'Informativa privacy' })).toBeVisible();
    await expect(page.getByText(/Ultimo aggiornamento:/)).toBeVisible();
    await expect(page.getByRole('heading', { name: "Iscrizione all'associazione" })).toBeVisible();
    await expect(page.locator('.testo-legale')).toContainText('codice fiscale');
    await expect(page.locator('.testo-legale')).toContainText('foglio Google');
    // dati facoltativi del Profilo (change area-socio-arricchita)
    await expect(page.locator('.testo-legale')).toContainText('contatto di emergenza');
    await expect(page.locator('.testo-legale')).toContainText('30 giorni dopo che non sei più socio');
    await expect(page.locator('.testo-legale')).toContainText('Scarica i miei dati');
    // ricevute di donazione e di quota (change ricevute-direttivo)
    await expect(page.locator('.testo-legale')).toContainText('restano 10 anni dall');
    const piede = page.locator('footer');
    await expect(piede.getByRole('link', { name: 'Privacy' })).toBeVisible();
    await piede.getByRole('link', { name: 'Statuto' }).click();
    await expect(page.getByRole('heading', { name: 'Statuto e regolamento' })).toBeVisible();
    const statuto = page.getByRole('link', { name: 'Leggi lo statuto' });
    await expect(statuto).toHaveAttribute('href', /^https:\/\/docs\.google\.com\/document\//);
    await expect(statuto).toHaveAttribute('target', '_blank');
  });

  test(`${s.nome}: l'informativa dal modulo di adesione si apre senza perdere i dati scritti`, async ({
    page,
    context,
  }) => {
    await page.goto(s.adesione);
    const email = page.locator('#adesione').getByLabel('Email *');
    await email.fill('prova.privacy@example.com');
    const link = page.locator('#adesione').getByRole('link', { name: 'Statuto' }).first();
    const [scheda] = await Promise.all([context.waitForEvent('page'), link.click()]);
    await expect(scheda.getByRole('heading', { name: 'Statuto e regolamento' })).toBeVisible();
    await scheda.close();
    await expect(email).toHaveValue('prova.privacy@example.com');
  });
}
