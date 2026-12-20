import { expect, test } from '@playwright/test';
import { apriImpostazione } from './menu-direttivo';

// Scheda "Il giorno dell'uscita" in Bacheca con la lista dello zaino (change giorno-uscita-zaino). Solo dati finti.
const PROVA = {
  nome: 'Prova',
  cognome: 'Direttivo',
  email: 'prova.direttivo@example.com',
  password: 'password-di-prova',
};
const oggi = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });

test.beforeEach(async ({ request }) => {
  await request.post('/api/setup', { data: PROVA });
});

test(
  "il giorno dell'uscita l'iscritto trova ritrovo, contatto e zaino in Bacheca",
  { tag: '@telefono' },
  async ({ page }) => {
    const errori: string[] = [];
    page.on('pageerror', (e) => errori.push(e.message));
    await page.goto('/area');
    await page.getByLabel('Email').fill(PROVA.email);
    await page.getByLabel('Password').fill(PROVA.password);
    await page.getByRole('button', { name: 'Entra' }).click();
    await expect(
      page.getByRole('navigation', { name: 'Sezione' }).getByRole('link', { name: 'Direttivo' }),
    ).toBeVisible();

    const titolo = `Giorno uscita ${Date.now()}`;
    const r = await page.request.post('/api/admin/eventi', {
      data: {
        titolo,
        tipo: 'escursione',
        data: oggi(),
        ora: '08:15',
        ritrovo: 'Piazzale di prova',
        contatto_giorno: 'Guida di prova 333 000 0000',
      },
    });
    expect(r.ok()).toBe(true);
    const { id } = (await r.json()) as { id: number };
    try {
      expect((await page.request.post(`/api/eventi/${id}/iscrivi`, { data: { auto: true, posti_auto: 2 } })).ok()).toBe(
        true,
      );
      await page.goto('/area');
      const scheda = page.getByTestId('giorno-uscita').filter({ hasText: titolo });
      await expect(scheda).toContainText('Oggi');
      await expect(scheda).toContainText('08:15');
      await expect(scheda).toContainText('Piazzale di prova');
      await expect(scheda).toContainText("Porti l'auto, 2 posti liberi.");
      await expect(scheda.getByRole('link', { name: 'Guida di prova 333 000 0000' })).toHaveAttribute(
        'href',
        'tel:3330000000',
      );
      await expect(scheda.getByRole('link', { name: 'Ritrovo su Maps' })).toBeVisible();

      // zaino: la spunta resta sul telefono dopo aver ricaricato
      await scheda.getByText('Il tuo zaino').click();
      await scheda.getByLabel('Giacca impermeabile').check();
      await page.reload();
      await scheda.getByText('Il tuo zaino').click();
      await expect(scheda.getByLabel('Giacca impermeabile')).toBeChecked();

      // la card del direttivo con le liste per stagione
      await apriImpostazione(page, 'Lista dello zaino');
      await expect(page.getByRole('heading', { name: 'Lista dello zaino' })).toBeVisible();
      await expect(page.getByLabel('Inverno', { exact: true })).toHaveValue(/Berretto e guanti/);
      expect(errori).toEqual([]);
    } finally {
      await page.request.delete(`/api/admin/eventi/${id}`);
    }
  },
);
