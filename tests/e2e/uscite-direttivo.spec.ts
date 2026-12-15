import { expect, test } from '@playwright/test';
import { accettaConferme, annullaConferma, conferma, finestraConferma } from './conferma';

// Uscite e partecipanti per il direttivo (change strumenti-direttivo, gruppo 3): conferma, disdetta, auto, stato.
// Solo dati finti, creati per ogni prova con nomi unici.
const PROVA = {
  nome: 'Prova',
  cognome: 'Direttivo',
  email: 'prova.direttivo@example.com',
  password: 'password-di-prova',
};

test('conferma, disdetta, auto e uscita annullata', async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  page.on('dialog', (d) => void d.accept());
  await accettaConferme(page);
  await page.request.post('/api/setup', { data: PROVA });
  await page.goto('/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await expect(page.getByRole('button', { name: 'Direttivo' })).toBeVisible();

  const quando = new Date(Date.now() + 12 * 864e5).toISOString().slice(0, 10);
  const titolo = `Giro ${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  expect(
    (await page.request.post('/api/admin/eventi', { data: { titolo, data: quando, aperto_non_soci: true } })).ok(),
  ).toBe(true);
  const ev = ((await (await page.request.get('/api/eventi')).json()) as { id: number; titolo: string }[]).find(
    (x) => x.titolo === titolo,
  );
  expect((await page.request.post(`/api/eventi/${ev?.id}/iscrivi`, { data: { auto: true, posti_auto: 3 } })).ok()).toBe(
    true,
  );
  const email = `ospite.${Date.now()}@example.com`;
  expect(
    (
      await page.request.post(`/api/eventi/${ev?.id}/ospite`, {
        data: { nome: 'Ospite Camminatore', email, privacy: true },
      })
    ).ok(),
  ).toBe(true);

  await page.goto('/area/direttivo/uscite');
  const scheda = page.locator('.card.evento', { hasText: titolo });
  await scheda.getByRole('button', { name: /Iscritti \(2\)/ }).click();
  const finestra = page.getByRole('dialog');
  await expect(finestra.getByTestId('auto-uscita')).toContainText('1 auto');
  await expect(finestra.getByTestId('auto-uscita')).toContainText('Ospite Camminatore');

  // conferma condivisa: resta dopo la riapertura
  await finestra.getByLabel('Confermato Ospite Camminatore').check();
  await finestra.getByRole('button', { name: 'Chiudi' }).last().click();
  await scheda.getByRole('button', { name: /Iscritti/ }).click();
  await expect(page.getByRole('dialog').getByLabel('Confermato Ospite Camminatore')).toBeChecked();

  // disdetta: la riga va in fondo barrata e il totale scende
  const riga = page.getByRole('dialog').locator('tr', { hasText: 'Ospite Camminatore' });
  await riga.getByRole('button', { name: 'Disdetto' }).click();
  await expect(riga).toHaveClass(/disdetto/);
  await expect(riga.getByRole('link', { name: 'Prepara email di disdetta' })).toHaveAttribute('href', /^mailto:/);
  await expect(page.getByRole('dialog').locator('p.meta').first()).toContainText('1 iscritti · 1 disdetti');

  // uscita annullata: prima la conferma che avvisa delle email (change avvisi-email-iscritti); con "Annulla" non cambia
  const stato = page.getByRole('dialog').getByLabel("Stato dell'uscita");
  await page.removeLocatorHandler(finestraConferma(page));
  await stato.selectOption('annullata');
  expect(await annullaConferma(page)).toContain("un'email");
  await expect(stato).toHaveValue('');
  // con la spunta e "Segna come annullata": etichetta nella scheda
  await stato.selectOption('annullata');
  await expect(finestraConferma(page).getByRole('button', { name: 'Segna come annullata' })).toBeDisabled();
  await conferma(page);
  await expect(page.getByRole('dialog')).toContainText('Annullata: iscrizioni chiuse');
  // in locale l'invio non è configurato: gli avvisi restano in coda e la riga lo dice
  await expect(page.getByRole('dialog').getByTestId('avvisi-email')).toContainText('in coda');
  await expect(page.getByRole('dialog').getByTestId('avvisi-email')).toContainText("L'invio delle email non è attivo");
  await page.getByRole('dialog').getByRole('button', { name: 'Chiudi' }).last().click();
  await expect(scheda.locator('.tag.stato-uscita')).toHaveText('Annullata');
  expect(errori).toEqual([]);
});
