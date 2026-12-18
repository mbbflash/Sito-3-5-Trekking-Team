import { expect, test } from '@playwright/test';
import { accettaConferme, annullaConferma, conferma, finestraConferma } from './conferma';

// Uscite e partecipanti per il direttivo (change strumenti-direttivo, gruppo 3): disdetta, auto, stato e, dal giorno
// dell'uscita, registro presenze (change registro-presenze).
// Solo dati finti, creati per ogni prova con nomi unici.
const PROVA = {
  nome: 'Prova',
  cognome: 'Direttivo',
  email: 'prova.direttivo@example.com',
  password: 'password-di-prova',
};

test('disdetta, auto e uscita annullata', async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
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

  // uscita non ancora fatta: niente registro presenze (change registro-presenze)
  await expect(finestra.getByTestId('registro-presenze')).toHaveCount(0);
  await expect(finestra.getByRole('switch', { name: /^Presente:/ })).toHaveCount(0);

  // disdetta: la riga va in fondo barrata e il totale scende
  const riga = page.getByRole('dialog').locator('tr', { hasText: 'Ospite Camminatore' });
  await riga.getByRole('button', { name: 'Disdetto' }).click();
  await expect(riga).toHaveClass(/disdetto/);
  await expect(riga.getByRole('link', { name: 'Prepara email di disdetta' })).toHaveAttribute('href', /^mailto:/);
  await expect(page.getByRole('dialog').locator('p.meta').first()).toContainText('1 iscritto · 1 disdetto');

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
  // la card dice lo stato sotto il titolo, con icona e testo (change uscite-annullate-chiare)
  await expect(scheda.locator('.stato-fermo')).toHaveText('Annullata');
  expect(errori).toEqual([]);
});

test("registro presenze: dal link dell'email, tutti presenti di base, assente in grigio, presenze a posto", async ({
  page,
}) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await page.request.post('/api/setup', { data: PROVA });
  await page.goto('/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await expect(page.getByRole('button', { name: 'Direttivo' })).toBeVisible();

  // uscita di oggi: il registro c'è già dal giorno dell'uscita
  const oggi = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
  const titolo = `Presenze ${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  expect(
    (await page.request.post('/api/admin/eventi', { data: { titolo, data: oggi, aperto_non_soci: true } })).ok(),
  ).toBe(true);
  const ev = ((await (await page.request.get('/api/admin/eventi')).json()) as { id: number; titolo: string }[]).find(
    (x) => x.titolo === titolo,
  );
  expect((await page.request.post(`/api/eventi/${ev?.id}/iscrivi`, { data: {} })).ok()).toBe(true);
  expect(
    (
      await page.request.post(`/api/eventi/${ev?.id}/ospite`, {
        data: { nome: 'Ospite Assente', email: `assente.${Date.now()}@example.com`, privacy: true },
      })
    ).ok(),
  ).toBe(true);

  // la mattina stessa, al punto di ritrovo: l'uscita di oggi è in cima, nel riquadro della prossima uscita, con
  // "Segna le presenze" (change presenze-al-ritrovo, direttivo-liste-corte)
  await page.goto('/area/direttivo/uscite');
  const voce = page.locator('.prossima-evidenza', { hasText: titolo });
  await expect(voce).toContainText('Prossima uscita, oggi');
  await voce.getByRole('button', { name: 'Segna le presenze' }).click();
  await expect(page.getByRole('dialog').getByTestId('registro-presenze')).toContainText('2 presenti su 2');
  await page.getByRole('dialog').getByRole('button', { name: 'Chiudi' }).last().click();

  // il link del promemoria apre direttamente la finestra dell'uscita
  await page.goto(`/area/direttivo/uscite?presenze=${ev?.id}`);
  const finestra = page.getByRole('dialog');
  const barra = finestra.getByTestId('registro-presenze');
  await expect(barra).toContainText('2 presenti su 2');
  await expect(page).toHaveURL(/\/area\/direttivo\/uscite$/);

  const interruttore = finestra.getByRole('switch', { name: 'Presente: Ospite Assente' });
  await expect(interruttore).toBeChecked();
  await interruttore.uncheck();
  const riga = finestra.locator('tr', { hasText: 'Ospite Assente' });
  await expect(riga).toHaveClass(/assente/);
  await expect(riga.locator('.tag', { hasText: 'assente' })).toBeVisible();
  await expect(barra).toContainText('1 presente su 2 · 1 assente');

  await barra.getByRole('button', { name: 'Tutti presenti' }).click();
  expect(await conferma(page)).toContain("Rimettere presente l'assente?");
  await expect(barra).toContainText('2 presenti su 2');
  await expect(interruttore).toBeChecked();
  await expect(riga).not.toHaveClass(/assente/);

  await barra.getByRole('button', { name: 'Presenze a posto' }).click();
  await expect(barra).toContainText('Presenze a posto, segnate da Prova Direttivo');
  await expect(barra.getByRole('button', { name: 'Presenze a posto' })).toHaveCount(0);
  // a posto già al ritrovo: il pulsante torna "Iscritti" (e il giorno dopo non parte il promemoria)
  await finestra.getByRole('button', { name: 'Chiudi' }).last().click();
  await expect(voce.getByRole('button', { name: 'Segna le presenze' })).toHaveCount(0);
  expect(errori).toEqual([]);
});
