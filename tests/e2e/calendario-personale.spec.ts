import { expect, test } from '@playwright/test';
import { accettaConferme } from './conferma';
import { PROVA, entra } from './direttivo';

// Card "Il tuo calendario" in I miei eventi (change calendario-personale). Solo dati finti.

test.beforeEach(async ({ request }) => {
  await request.post('/api/setup', { data: PROVA });
});

test(
  'il socio crea il suo calendario personale e lo aggiunge a Google Calendar',
  { tag: '@telefono' },
  async ({ page }) => {
    const errori: string[] = [];
    page.on('pageerror', (e) => errori.push(e.message));
    page.on('dialog', (d) => void d.accept());
    await accettaConferme(page);
    await entra(page);
    await page.request.delete('/api/calendario-personale');
    await page.goto('/area/mie');
    const card = page.locator('.cal-personale');
    await card.getByRole('button', { name: 'Crea il mio calendario' }).click();
    const google = card.getByRole('link', { name: 'Google Calendar' });
    await expect(google).toHaveAttribute('href', /^https:\/\/calendar\.google\.com\/calendar\/r\?cid=webcal%3A%2F%2F/);
    const apple = card.getByRole('link', { name: 'Apple e Outlook' });
    const webcal = (await apple.getAttribute('href')) ?? '';
    expect(webcal).toMatch(/^webcal:\/\/.+\/calendario\/[A-Za-z0-9_-]{43}\.ics$/);
    const ics = await page.request.get(webcal.replace(/^webcal:\/\/[^/]+/, ''));
    expect(ics.status()).toBe(200);
    // cambiando il link il vecchio non funziona più
    await card.getByRole('button', { name: 'Cambia link' }).click();
    await expect(apple).not.toHaveAttribute('href', webcal);
    expect((await page.request.get(webcal.replace(/^webcal:\/\/[^/]+/, ''))).status()).toBe(404);
    await card.getByRole('button', { name: 'Disattiva' }).click();
    await expect(card.getByRole('button', { name: 'Crea il mio calendario' })).toBeVisible();
    expect(errori).toEqual([]);
  },
);
