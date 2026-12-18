import { expect, test } from '@playwright/test';
import { annullaConferma, finestraConferma } from './conferma';

// "Invia dal sito" nella finestra degli iscritti (change comunicazioni-dal-sito, spec gestione-direttivo "Invio dal
// sito delle comunicazioni" e "Storico delle comunicazioni inviate"). In locale Gmail non è configurato: le email
// restano in coda. Solo dati finti, creati per ogni prova con nomi unici.
const PROVA = {
  nome: 'Prova',
  cognome: 'Direttivo',
  email: 'prova.direttivo@example.com',
  password: 'password-di-prova',
};

test('invio dal sito con conferma forte, ripensamento e storico', async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await page.request.post('/api/setup', { data: PROVA });
  await page.goto('/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await expect(page.getByRole('button', { name: 'Direttivo' })).toBeVisible();

  const quando = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);
  const titolo = `Messaggi ${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  expect(
    (await page.request.post('/api/admin/eventi', { data: { titolo, data: quando, aperto_non_soci: true } })).ok(),
  ).toBe(true);
  const ev = ((await (await page.request.get('/api/eventi')).json()) as { id: number; titolo: string }[]).find(
    (x) => x.titolo === titolo,
  );
  for (const nome of ['Ospite Attento', 'Ospite Puntuale'])
    expect(
      (
        await page.request.post(`/api/eventi/${ev?.id}/ospite`, {
          data: { nome, email: `${nome.split(' ')[1]?.toLowerCase()}.${Date.now()}@example.com`, privacy: true },
        })
      ).ok(),
    ).toBe(true);

  await page.goto('/area/direttivo/uscite');
  await page
    .locator('.card.evento', { hasText: titolo })
    .getByRole('button', { name: /Iscritti \(2\)/ })
    .click();
  const sezione = page.getByRole('dialog').getByTestId('comunicazioni');
  await expect(sezione).toContainText('Apri in posta; si apre il tuo programma di posta');

  // il modello Annullamento su un'uscita in programma: il pulsante annulla anche l'uscita (change
  // annullamento-che-annulla) e la sezione avvisa che posta e copia non cambiano lo stato
  await sezione.getByLabel('Modello').selectOption({ label: 'Annullamento' });
  await expect(sezione.getByTestId('avviso-annullamento')).toContainText('ancora in programma');
  await expect(sezione.getByRole('button', { name: "Annulla l'uscita e invia" })).toBeVisible();
  await sezione.getByLabel('Modello').selectOption({ label: 'Informazioni utili' });
  await expect(sezione.locator('.msg.attenzione')).toHaveCount(0);
  // testo libero che parla di un rinvio: il sito lo fa notare, ma la casella parte vuota
  await sezione.getByLabel('Oggetto').fill('Uscita rimandata per neve');
  const avviso = sezione.getByTestId('avviso-annullamento');
  await expect(avviso).toContainText('Il testo parla di un rinvio');
  await expect(avviso.getByRole('checkbox')).not.toBeChecked();
  await expect(sezione.getByRole('button', { name: 'Invia dal sito' })).toBeVisible();
  await sezione.getByLabel('Oggetto').fill('Ritrovo anticipato');
  await expect(avviso).toHaveCount(0);

  // ripensamento: niente salvato
  await sezione.getByRole('button', { name: 'Invia dal sito' }).click();
  const conf = finestraConferma(page);
  await expect(conf).toContainText("Inviare l'email a 2 partecipanti?");
  await expect(conf).toContainText('Ospite Attento (ospite), Ospite Puntuale (ospite)');
  await expect(conf).toContainText('Ritrovo anticipato');
  await annullaConferma(page);
  await expect(sezione.getByTestId('comunicazioni-inviate')).toHaveCount(0);

  // invio: il pulsante si accende solo con la spunta
  await sezione.getByRole('button', { name: 'Invia dal sito' }).click();
  const invia = conf.getByRole('button', { name: 'Invia 2 email' });
  await expect(invia).toBeDisabled();
  await conf.getByRole('checkbox').check();
  await invia.click();
  await expect(sezione).toContainText('Comunicazione inviata: 2 email in partenza.');
  await expect(sezione.getByTestId('comunicazioni-inviate')).toContainText('"Ritrovo anticipato" · Prova Direttivo');
  await expect(sezione.getByTestId('comunicazioni-inviate')).toContainText('2 in coda');

  // doppio clic: la stessa comunicazione non riparte
  await sezione.getByRole('button', { name: 'Invia dal sito' }).click();
  await conf.getByRole('checkbox').check();
  await conf.getByRole('button', { name: 'Invia 2 email' }).click();
  await expect(sezione).toContainText('è appena partita');
  expect(errori).toEqual([]);
});

test("il modello Annullamento inviato dal sito annulla anche l'uscita", async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await page.request.post('/api/setup', { data: PROVA });
  await page.goto('/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await expect(page.getByRole('button', { name: 'Direttivo' })).toBeVisible();

  const quando = new Date(Date.now() + 16 * 864e5).toISOString().slice(0, 10);
  const titolo = `Annullo ${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  expect(
    (await page.request.post('/api/admin/eventi', { data: { titolo, data: quando, aperto_non_soci: true } })).ok(),
  ).toBe(true);
  const ev = ((await (await page.request.get('/api/eventi')).json()) as { id: number; titolo: string }[]).find(
    (x) => x.titolo === titolo,
  );
  expect(
    (
      await page.request.post(`/api/eventi/${ev?.id}/ospite`, {
        data: { nome: 'Ospite Annullato', email: `annullato.${Date.now()}@example.com`, privacy: true },
      })
    ).ok(),
  ).toBe(true);

  await page.goto('/area/direttivo/uscite');
  // in un database vuoto potrebbe essere la prossima uscita, in evidenza in cima
  await page
    .locator('.card.evento, .prossima-evidenza', { hasText: titolo })
    .getByRole('button', { name: /Iscritti \(1\)/ })
    .click();
  const finestra = page.getByRole('dialog');
  const sezione = finestra.getByTestId('comunicazioni');
  await sezione.getByLabel('Modello').selectOption({ label: 'Annullamento' });
  await sezione.getByRole('button', { name: "Annulla l'uscita e invia" }).click();
  const conf = finestraConferma(page);
  await expect(conf).toContainText("Annullare l'uscita e scrivere a 1 partecipante?");
  await expect(conf).toContainText('il promemoria della sera prima non parte');
  await conf.getByRole('checkbox').check();
  await conf.getByRole('button', { name: 'Annulla e invia' }).click();
  await expect(sezione).toContainText('Uscita annullata e comunicazione inviata: 1 email in partenza.');
  await expect(finestra.getByLabel("Stato dell'uscita")).toHaveValue('annullata');
  // ora l'uscita è annullata: il pulsante torna "Invia dal sito" e la sezione non avvisa più
  await expect(sezione.getByRole('button', { name: 'Invia dal sito' })).toBeVisible();
  await expect(sezione.getByTestId('avviso-annullamento')).toHaveCount(0);
  expect(errori).toEqual([]);
});
