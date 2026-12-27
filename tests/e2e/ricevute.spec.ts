import { expect, test } from '@playwright/test';
import { conferma, finestraConferma } from './conferma';

// Ricevute di donazione e di quota (change ricevute-direttivo, spec ricevute e menu-direttivo).
// Solo dati finti. L'interruttore è di tutto il sito: questo test lo accende e alla fine lo rimette spento.
const PROVA = {
  nome: 'Prova',
  cognome: 'Direttivo',
  email: 'prova.direttivo@example.com',
  password: 'password-di-prova',
};
// i due test accendono e spengono lo stesso interruttore: uno dopo l'altro, mai insieme
test.describe.configure({ mode: 'serial' });

test('il direttivo emette, scarica e annulla una ricevuta di donazione', async ({ page }) => {
  test.setTimeout(90_000);
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await page.request.post('/api/setup', { data: PROVA });
  await page.request.post('/api/login', { data: { email: PROVA.email, password: PROVA.password } });
  try {
    // spenta, la pagina e le rotte non ci sono
    await page.request.put('/api/admin/impostazioni/funzioni', { data: { chiave: 'ricevute', acceso: false } });
    expect((await page.request.get('/api/admin/ricevute')).status()).toBe(404);
    await page.request.put('/api/admin/impostazioni/funzioni', { data: { chiave: 'ricevute', acceso: true } });

    await page.goto('/area/direttivo/ricevute');
    await expect(page.getByRole('heading', { name: 'Ricevute', level: 3 })).toBeVisible();

    // nome del presidente, stampato sotto la firma
    await page.getByLabel('Presidente e legale rappresentante').fill('Presidente di Prova');
    await page.getByRole('button', { name: 'Salva' }).click();
    await expect(page.getByLabel('Presidente e legale rappresentante')).toHaveValue('Presidente di Prova');

    await page.getByRole('button', { name: 'Nuova ricevuta' }).click();
    const modulo = page.getByRole('dialog', { name: 'Nuova ricevuta' });
    await expect(modulo).toBeVisible();
    await modulo.getByLabel('Nome', { exact: true }).fill('Donatrice');
    await modulo.getByLabel('Cognome').fill('Di Esempio');
    // un codice fiscale sbagliato si segnala sul campo
    await modulo.getByLabel(/^Codice fiscale/).fill('RSSMRA80A01H501X');
    await modulo.getByLabel('Importo in euro').fill('50');
    await modulo.getByRole('button', { name: 'Anteprima' }).click();
    await expect(modulo.getByLabel(/^Codice fiscale/)).toHaveAttribute('aria-invalid', 'true');
    // con il motivo vero, non "Serve la connessione" (change errori-chiari)
    await expect(modulo.locator('[id$="-codice_fiscale-err"]')).toContainText(/codice fiscale/i);
    await modulo.getByLabel(/^Codice fiscale/).fill('RSSMRA80A01H501U');
    await modulo.getByRole('button', { name: 'Anteprima' }).click();
    await expect(modulo.getByRole('link', { name: 'Apri l’anteprima (PDF)' })).toHaveAttribute('href', /^blob:/);

    await modulo.getByRole('button', { name: 'Emetti la ricevuta' }).click();
    expect(await conferma(page)).toContain('Donatrice Di Esempio');
    await expect(modulo).toHaveCount(0);
    await expect(page.locator('.msg.ok')).toContainText('emessa');
    const numero = (await page.locator('.msg.ok').innerText()).match(/Ricevuta (\d{2}\/\d{2}-D) emessa/)?.[1];
    expect(numero).toBeTruthy();
    // il database locale può avere ricevute di giri precedenti: si guarda quella appena emessa
    const riga = page.getByTestId('ricevuta').filter({ has: page.getByRole('cell', { name: numero, exact: true }) });
    await expect(riga).toContainText('Donatrice Di Esempio');
    await expect(riga).toContainText('50,00');
    const scarico = page.waitForEvent('download');
    await riga.getByRole('button', { name: /^Scarica PDF/ }).click();
    const file = await scarico;
    expect(file.suggestedFilename()).toMatch(/^Ricevuta \d{2}-\d{2}-D\.pdf$/);

    await riga.getByRole('button', { name: /^Annulla/ }).click();
    await finestraConferma(page).getByLabel('Motivo (obbligatorio)').fill('Importo sbagliato');
    await conferma(page);
    await expect(riga).toContainText('annullata');
    await expect(riga).toContainText('Importo sbagliato');
    await expect(riga.getByRole('button', { name: /^Annulla/ })).toHaveCount(0);
  } finally {
    await page.request.put('/api/admin/impostazioni/funzioni', { data: { chiave: 'ricevute', acceso: false } });
  }
  expect(errori).toEqual([]);
});

test('il direttivo carica la firma e prepara la ricevuta della quota di un socio', async ({ page }) => {
  test.setTimeout(90_000);
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await page.request.post('/api/setup', { data: PROVA });
  await page.request.post('/api/login', { data: { email: PROVA.email, password: PROVA.password } });
  try {
    await page.request.put('/api/admin/impostazioni/funzioni', { data: { chiave: 'ricevute', acceso: true } });
    await page.request.put('/api/admin/ricevute/impostazioni', { data: { presidente: 'Presidente di Prova' } });

    // la firma: un'immagine qualsiasi del sito, ritagliata e messa su fondo bianco dal browser
    await page.goto('/area/direttivo/ricevute');
    await page.locator('#ric-firma').setInputFiles('public/img/marchio.png');
    await expect(page.getByText('Firma salvata.')).toBeVisible();
    await expect(page.getByRole('img', { name: 'Firma attuale del presidente' })).toBeVisible();

    // "Prepara ricevuta" dai rinnovi apre il modulo della quota con il socio scelto, senza emettere nulla
    const soci = (await (await page.request.get('/api/admin/soci')).json()) as {
      id: number;
      nome: string;
      cognome: string;
    }[];
    const io = soci.find((s) => s.nome === PROVA.nome && s.cognome === PROVA.cognome);
    expect(io).toBeTruthy();
    const prima = ((await (await page.request.get('/api/admin/ricevute')).json()) as { ricevute: unknown[] }).ricevute
      .length;
    await page.goto(`/area/direttivo/ricevute?socio=${io?.id}&tessera=sostenitore`);
    const modulo = page.getByRole('dialog', { name: 'Nuova ricevuta' });
    await expect(modulo.getByLabel('Quota associativa')).toBeChecked();
    await expect(modulo.getByLabel(/^Sostenitore/)).toBeChecked();
    await expect(modulo.getByLabel('Nome', { exact: true })).toHaveValue(PROVA.nome);
    await expect(modulo.getByLabel('Importo in euro')).toHaveValue('10');
    await modulo.getByRole('button', { name: 'Anteprima' }).click();
    await expect(modulo.getByRole('link', { name: 'Apri l’anteprima (PDF)' })).toBeVisible();
    await modulo.getByRole('button', { name: 'Chiudi' }).click();
    const dopo = ((await (await page.request.get('/api/admin/ricevute')).json()) as { ricevute: unknown[] }).ricevute
      .length;
    expect(dopo).toBe(prima);
  } finally {
    await page.request.delete('/api/admin/ricevute/firma');
    await page.request.put('/api/admin/impostazioni/funzioni', { data: { chiave: 'ricevute', acceso: false } });
  }
  expect(errori).toEqual([]);
});
