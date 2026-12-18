import type { Server } from 'node:http';
import { expect, test } from '@playwright/test';
import { avviaAnteprima } from './anteprima-server';

// Uscite annullate o rimandate ben riconoscibili (change uscite-annullate-chiare, spec sito-pubblico e area-soci).
// Dati inventati dell'anteprima: oggi "Monte Prana al tramonto" è annullata e viene prima di "Anello del Monte
// Matanna", in programma; la persona demo era iscritta a tutte e due.
let server: Server;
let base = '';

test.beforeAll(async () => {
  ({ base, server } = await avviaAnteprima());
});

test.afterAll(() => {
  server?.close();
});

test("home: cartello del prossimo evento valido e striscia sull'uscita annullata @telefono", async ({ page }) => {
  await page.goto(base);
  const striscia = page.locator('.hero .avviso-ferma');
  await expect(striscia).toContainText('Monte Prana al tramonto');
  await expect(striscia).toContainText('è annullata');
  await expect(page.locator('.hero .cartello')).toContainText('Anello del Monte Matanna');
  await expect(page.locator('.hero .cartello')).not.toContainText('Monte Prana');
  // la fila dei successivi non ripete gli eventi già in cima
  await expect(page.locator('.fila .card.evento', { hasText: 'Monte Prana al tramonto' })).toHaveCount(0);
});

test('pagina Eventi: card annullata con lo stato e senza posti liberi', async ({ page }) => {
  await page.goto(base + '#/eventi');
  const card = page.locator('.card.evento', { hasText: 'Monte Prana al tramonto' });
  await expect(card).toHaveClass(/fermo/);
  await expect(card.locator('.stato-fermo')).toHaveText('Annullata');
  await expect(card).not.toContainText('posti liberi');
  await expect(card).toContainText('Uscita annullata, ti aspettiamo alla prossima.');
  await expect(card.getByRole('button')).toHaveCount(0);
});

test("area soci: l'iscritto all'uscita annullata non deve fare nulla", async ({ page }) => {
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page.goto(base + '#/area/uscite');
  const card = page.locator('.card.evento', { hasText: 'Monte Prana al tramonto' });
  await expect(card).toContainText('Uscita annullata, non devi fare nulla.');
  await expect(card.getByRole('button', { name: 'Annulla iscrizione' })).toHaveCount(0);
  await expect(card).not.toContainText('sei iscritto');

  // in home la striscia dice cosa succede alla sua iscrizione (stessa pagina: ricaricando l'anteprima si esce)
  await page.goto(base + '#/');
  await expect(page.locator('.hero .avviso-ferma')).toContainText(
    'La tua iscrizione è annullata, non devi fare nulla.',
  );
});
