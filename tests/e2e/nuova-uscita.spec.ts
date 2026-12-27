import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Nuova uscita guidata (change uscite-guidate): quattro passi, bozza nascosta al calendario, pubblicazione.
// Solo dati finti, con titoli unici perché i test girano in parallelo.
const PROVA = {
  nome: 'Prova',
  cognome: 'Direttivo',
  email: 'prova.direttivo@example.com',
  password: 'password-di-prova',
};

async function entra(page: Page) {
  await page.request.post('/api/setup', { data: PROVA });
  await page.goto('/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await expect(page.locator('.schede a').first()).toBeVisible();
}

async function senzaProblemi(page: Page) {
  const r = await new AxeBuilder({ page })
    .include('.nu')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`)).toEqual(
    [],
  );
}

const avanti = (page: Page) => page.getByRole('button', { name: /^Avanti/ }).click();

test('nuova uscita da zero: bozza nascosta dal calendario, poi pubblicata', async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await entra(page);
  const titolo = `Giro guidato ${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const quando = new Date(Date.now() + 20 * 864e5).toISOString().slice(0, 10);

  await page.goto('/area/direttivo/uscite');
  await page.getByRole('link', { name: '+ Nuova uscita' }).click();
  await expect(page).toHaveURL(/\/area\/direttivo\/uscite\/nuova/);
  await expect(page.locator('.schede a', { hasText: 'Uscite' })).toHaveClass(/attivo/);

  // passo 1: senza scelta non si va avanti
  await avanti(page);
  await expect(page.locator('#corpo')).toContainText('Scegli da dove partire.');
  await page.getByRole('radio', { name: /Da zero/ }).click();
  await senzaProblemi(page);
  await avanti(page);

  // passo 2: titolo e data obbligatori, data passata rifiutata
  await expect(page).toHaveURL(/passo=2/);
  await avanti(page);
  await expect(page.locator('#corpo')).toContainText('Manca il titolo.');
  await page.getByLabel('Titolo *').fill(titolo);
  await page.getByLabel('Data *').fill('2020-01-01');
  await avanti(page);
  await expect(page.locator('#corpo')).toContainText('La data è già passata');
  await page.getByLabel('Data *').fill(quando);
  await page.getByLabel('Luogo di ritrovo').fill('Piazza della stazione');
  await page.getByLabel('Durata', { exact: true }).fill('4,30 h');
  // box del percorso (change uscita-dalle-box): partenza e rientro finiscono nella pagina, senza «…»
  await page.getByLabel('Località di partenza').fill('Isola Santa');
  await page.getByLabel('Rientro previsto').fill('17:30');
  await senzaProblemi(page);
  await avanti(page);

  // passo 3: la scadenza parte da sola due giorni prima
  await expect(page).toHaveURL(/passo=3/);
  await expect(page.getByLabel('Iscrizioni entro')).not.toHaveValue('');
  await page.getByLabel('Posti', { exact: true }).fill('15');
  await senzaProblemi(page);

  // chiudo e riapro: riprendo dal passo dove ero
  await page.goto('/area/direttivo/uscite/nuova');
  await page.getByRole('button', { name: 'Riprendi' }).click();
  await expect(page).toHaveURL(/passo=3/);
  await expect(page.getByLabel('Posti', { exact: true })).toHaveValue('15');
  await avanti(page);

  // passo 4: riepilogo e anteprima con il modello compilato dai dati
  await expect(page).toHaveURL(/passo=4/);
  await expect(page.locator('.nu')).toContainText(titolo);
  const anteprima = page.getByLabel('Anteprima della pagina');
  await expect(anteprima).toContainText('Piazza della stazione');
  await expect(anteprima).toContainText('4,30 h');
  await expect(anteprima).toContainText('Rientro previsto: ore 17:30');
  // ritrovo, partenza e rientro vengono dalle box: la pagina non ha testi da completare a mano
  // (change testi-da-completare, uscita-dalle-box)
  await expect(anteprima).toContainText('Partenza e arrivo: Isola Santa');
  await expect(page.locator('.nu-completa')).toHaveCount(0);
  // ritrovo cambiato dopo che la pagina è già scritta: la pagina lo segue (change uscite-senza-sorprese)
  await page.getByRole('button', { name: 'Cambia: Ritrovo' }).click();
  await page.getByLabel('Luogo di ritrovo').fill('Bar del paese');
  await avanti(page);
  // chiusura delle iscrizioni tolta apposta: non torna da sola
  await page.getByLabel('Iscrizioni entro').fill('');
  await avanti(page);
  await expect(anteprima).toContainText('Ritrovo principale: Bar del paese');
  await expect(anteprima).not.toContainText('Piazza della stazione');
  await expect(page.locator('.nu-riepilogo')).toContainText("fino al giorno dell'uscita");
  await expect(anteprima.locator('.da-completare')).toHaveCount(0);
  await senzaProblemi(page);
  await page.getByRole('button', { name: 'Salva come bozza', exact: true }).click();

  // in bozza: nell'elenco con l'etichetta, fuori dal calendario e dall'API pubblica
  await expect(page).toHaveURL(/\/area\/direttivo\/uscite$/);
  const scheda = page.locator('.card.evento', { hasText: titolo });
  await expect(scheda.locator('.tag', { hasText: 'Bozza' })).toBeVisible();
  const pubblici = (await (await page.request.get('/api/eventi')).json()) as { titolo: string }[];
  expect(pubblici.some((e) => e.titolo === titolo)).toBe(false);
  expect(await page.evaluate(() => localStorage.getItem('tq-nuova-uscita'))).toBeNull();
  await page.goto('/eventi');
  await expect(page.locator('main')).not.toContainText('Caricamento');
  await expect(page.getByText(titolo)).toHaveCount(0);

  // pubblico dall'elenco: compare nel calendario
  await page.goto('/area/direttivo/uscite');
  await scheda.getByRole('button', { name: 'Pubblica', exact: true }).click();
  await expect(scheda.locator('.tag', { hasText: 'Bozza' })).toHaveCount(0);
  await page.goto('/eventi');
  await expect(page.getByText(titolo).first()).toBeVisible();

  // "Modifica dati" riapre gli stessi passi, dal secondo
  await page.goto('/area/direttivo/uscite');
  const card = page.locator('.card.evento', { hasText: titolo });
  await card.locator('details.altro summary').click();
  await card.getByRole('link', { name: 'Modifica dati' }).click();
  await expect(page).toHaveURL(/\/modifica\?passo=2/);
  await expect(page.getByLabel('Titolo *')).toHaveValue(titolo);

  // in modifica le box ripartono dai valori salvati e cambiarle aggiorna la pagina (change uscita-dalle-box)
  await expect(page.getByLabel('Località di partenza')).toHaveValue('Isola Santa');
  await expect(page.getByLabel('Rientro previsto')).toHaveValue('17:30');
  await page.getByLabel('Rientro previsto').fill('18:15');
  await avanti(page);
  await avanti(page);
  await page.getByRole('button', { name: /Salva/ }).first().click();
  await expect(page).toHaveURL(/\/area\/direttivo\/uscite$/);
  const id = Number(
    ((await (await page.request.get('/api/admin/eventi')).json()) as { id: number; titolo: string }[]).find(
      (x) => x.titolo === titolo,
    )?.id,
  );
  await page.goto(`/area/direttivo/uscite/${id}/pagina`);
  await expect(page.locator('body')).toContainText('Rientro previsto: ore 18:15');
  expect(errori).toEqual([]);
});

test('uscita rimandata: chiusura riproposta, e niente salvataggi sopra quelli di un altro', async ({ page }) => {
  await entra(page);
  const titolo = `Rimandata ${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const giorno = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  // in bozza: gli altri test guardano il prossimo evento della home
  const dati = { tipo: 'escursione', titolo, data: giorno(3), scadenza: giorno(-3), posti: 10, bozza: 1 };
  const { id } = (await (await page.request.post('/api/admin/eventi', { data: dati })).json()) as { id: number };

  await page.goto(`/area/direttivo/uscite/${id}/modifica?passo=2`);
  await page.getByLabel('Data *').fill(giorno(30));
  await avanti(page);
  await expect(page.getByLabel('Iscrizioni entro')).toHaveValue(giorno(28));
  await avanti(page);

  // intanto un altro cambia i posti: il mio salvataggio si ferma e i suoi dati restano
  await page.request.post('/api/admin/eventi', { data: { ...dati, id, posti: 25 } });
  await page.getByRole('button', { name: /Salva/ }).first().click();
  await expect(page.locator('#corpo')).toContainText('Questa uscita è cambiata dopo che l’hai aperta');
  const ora = ((await (await page.request.get('/api/admin/eventi')).json()) as { id: number; posti: number }[]).find(
    (x) => x.id === id,
  );
  expect(ora?.posti).toBe(25);
});
