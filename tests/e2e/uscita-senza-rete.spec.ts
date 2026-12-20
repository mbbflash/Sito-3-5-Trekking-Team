import { expect, test, type Page } from '@playwright/test';

// Uscita senza rete (change uscita-senza-rete): presenze al ritrovo e diario fatti offline che partono da soli al
// ritorno della rete, "Dove sono?" con il GPS sulla traccia, "Se serve aiuto" con la posizione. Solo dati finti,
// coordinate inventate. Sul server di sviluppo non c'è il service worker: la coda parte dalla pagina all'evento
// "online", come su iPhone.
const PROVA = {
  nome: 'Prova',
  cognome: 'Direttivo',
  email: 'prova.direttivo@example.com',
  password: 'password-di-prova',
};
const oggi = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
const unico = () => `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

test.beforeEach(async ({ request }) => {
  await request.post('/api/setup', { data: PROVA });
});

async function entra(page: Page) {
  await page.goto('/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await expect(
    page.getByRole('navigation', { name: 'Sezione' }).getByRole('link', { name: 'Direttivo' }),
  ).toBeVisible();
}

/** Uscita di oggi con l'iscrizione della persona di prova. */
async function uscitaDiOggi(page: Page, extra: Record<string, unknown> = {}): Promise<{ id: number; titolo: string }> {
  const titolo = `Senza rete ${unico()}`;
  const r = await page.request.post('/api/admin/eventi', {
    data: { titolo, tipo: 'escursione', data: oggi(), ora: '07:45', ritrovo: 'Piazzale di prova', ...extra },
  });
  expect(r.ok()).toBe(true);
  const { id } = (await r.json()) as { id: number };
  expect((await page.request.post(`/api/eventi/${id}/iscrivi`, { data: {} })).ok()).toBe(true);
  return { id, titolo };
}

// Con "Presenze in diretta" accesa (predefinita) la card del ritrovo conta gli arrivi (change presenze-in-diretta):
// il tocco senza rete resta in coda e parte da solo, la card in diretta è provata in presenze-diretta.spec.ts.
test('il direttivo segna gli arrivi al ritrovo senza rete e partono al ritorno del segnale', async ({
  page,
  context,
}) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await entra(page);
  const { id, titolo } = await uscitaDiOggi(page);
  try {
    await page.goto('/area');
    const card = page.getByTestId('presenze-diretta').filter({ hasText: titolo });
    await expect(card).toContainText('Arrivi al ritrovo, 07:45');
    await expect(card.getByTestId('diretta-conta')).toHaveText('0 su 1 arrivati');
    const persona = card.getByLabel('Prova Direttivo');
    await expect(persona).not.toBeChecked();

    await context.setOffline(true);
    await persona.check();
    await expect(card.getByTestId('diretta-conta')).toHaveText('1 su 1 arrivati');
    await expect(card).toContainText('da inviare');
    await expect(card.getByTestId('diretta-stato')).toContainText('Senza rete');
    await expect(page.getByTestId('coda-attesa')).toContainText('1 modifica fatta senza rete');

    await context.setOffline(false);
    await expect(page.getByTestId('coda-inviate')).toContainText('Salvata la modifica fatta senza rete');
    await expect(page.getByTestId('coda-attesa')).toHaveCount(0);
    await expect(card).not.toContainText('da inviare');
    await expect(card.locator('.diretta-chi')).toContainText('tu,');
    const oggiPresenze = (await (await page.request.get('/api/admin/presenze-oggi')).json()) as {
      id: number;
      diretta?: { arrivi: Record<string, { arrivato: boolean }> };
    }[];
    const arrivi = oggiPresenze.find((u) => u.id === id)?.diretta?.arrivi ?? {};
    expect(Object.values(arrivi).map((a) => a.arrivato)).toEqual([true]);
    expect(errori).toEqual([]);
  } finally {
    await page.request.delete(`/api/admin/eventi/${id}`);
  }
});

test('la nota del diario scritta senza rete si salva al ritorno della rete', async ({ page, context }) => {
  await entra(page);
  const { id, titolo } = await uscitaDiOggi(page);
  try {
    await page.goto('/area/mie');
    // con molte uscite di altri test la riga può essere dopo le prime dieci
    const tutto = page.getByRole('button', { name: /Mostra tutto/ });
    if (await tutto.isVisible()) await tutto.click();
    const riga = page.locator('tr').filter({ hasText: titolo });
    await expect(riga.getByRole('button', { name: /Scrivi nel diario/ })).toBeVisible();
    await context.setOffline(true);
    await riga.getByRole('button', { name: /Scrivi nel diario/ }).click();
    await page.getByLabel('La tua nota').fill('Vista fino al mare');
    await page.getByRole('button', { name: 'Salva' }).click();
    await expect(page.getByTestId('diario-in-attesa')).toBeVisible();
    await expect(riga.locator('.nota-diario')).toHaveText('Vista fino al mare');

    await context.setOffline(false);
    await expect(page.getByTestId('diario-in-attesa')).toHaveCount(0);
    await expect(page.getByTestId('coda-inviate')).toBeVisible();
    const mie = (await (await page.request.get('/api/mie')).json()) as { id: number; diario: string | null }[];
    expect(mie.find((x) => x.id === id)?.diario).toBe('Vista fino al mare');
  } finally {
    await page.request.delete(`/api/admin/eventi/${id}`);
  }
});

/** Traccia di 2 km verso nord che sale da 500 a 700 m e torna a 600. */
const GPX =
  `<?xml version="1.0"?><gpx version="1.1" creator="prova" xmlns="http://www.topografix.com/GPX/1/1"><trk><trkseg>` +
  Array.from({ length: 21 }, (_, i) => {
    const ele = i <= 14 ? 500 + (i * 200) / 14 : 700 - ((i - 14) * 100) / 6;
    return `<trkpt lat="${(44 + i * 0.0009).toFixed(4)}" lon="10.5"><ele>${ele.toFixed(1)}</ele></trkpt>`;
  }).join('') +
  `</trkseg></trk></gpx>`;

test('"Dove sono?" mostra il punto sulla traccia e "Se serve aiuto" prepara l’SMS con la posizione', async ({
  page,
  context,
}) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await context.grantPermissions(['geolocation']);
  // a circa metà della salita, sulla traccia
  await context.setGeolocation({ latitude: 44.0063, longitude: 10.5, accuracy: 15 });
  await entra(page);
  const { id, titolo } = await uscitaDiOggi(page, { contatto_giorno: 'Guida di prova 333 000 0000' });
  try {
    const t = await page.request.post('/api/admin/tracce', {
      headers: { 'content-type': 'application/gpx+xml' },
      data: Buffer.from(GPX),
    });
    expect(t.ok()).toBe(true);
    const { url } = (await t.json()) as { url: string };
    const profilo = Array.from({ length: 21 }, (_, i) => [
      +(i * 0.1).toFixed(2),
      Math.round(i <= 14 ? 500 + (i * 200) / 14 : 700 - ((i - 14) * 100) / 6),
    ]);
    const blocco = {
      tipo: 'traccia',
      file: url,
      nome_file: 'prova.gpx',
      km: 2,
      salita: 200,
      discesa: 100,
      quota_max: 700,
      quota_min: 500,
      profilo,
    };
    expect((await page.request.put(`/api/admin/eventi/${id}/pagina/bozza`, { data: { blocchi: [blocco] } })).ok()).toBe(
      true,
    );
    expect((await page.request.post(`/api/admin/eventi/${id}/pagina/pubblica`, { data: {} })).ok()).toBe(true);

    await page.goto(`/eventi/${id}`);
    await page.getByRole('button', { name: 'Dove sono?' }).click();
    const dove = page.getByTestId('dove-sono');
    await expect(dove.getByRole('img', { name: /Mappa della traccia con la tua posizione/ })).toBeVisible();
    await expect(dove).toContainText('Fatti');
    await expect(dove).toContainText('0,7 km');
    await expect(dove).toContainText('Salita che manca');
    await expect(page.getByTestId('sei-qui')).toBeVisible();
    await expect(page.getByTestId('fuori-traccia')).toHaveCount(0);
    // fuori traccia di circa 350 m
    await context.setGeolocation({ latitude: 44.0063, longitude: 10.5044, accuracy: 15 });
    await expect(page.getByTestId('fuori-traccia')).toContainText(/Sei a 3\d0 m dalla traccia/);
    await dove.getByRole('button', { name: 'Smetti' }).click();
    await expect(dove).toHaveCount(0);
    await expect(page.getByTestId('sei-qui')).toHaveCount(0);

    // Bacheca: "Se serve aiuto" con il 112 e l'SMS al contatto del giorno
    await page.goto('/area');
    const scheda = page.getByTestId('giorno-uscita').filter({ hasText: titolo });
    await expect(scheda.getByRole('link', { name: 'Chiama il 112' })).toHaveAttribute('href', 'tel:112');
    await scheda.getByRole('button', { name: 'Manda la mia posizione' }).click();
    const sms = scheda.getByRole('link', { name: "Scrivi l'SMS" });
    await expect(sms).toHaveAttribute('href', /^sms:3330000000\?&body=Sono%20qui%3A%2044\.00630%2C%2010\.50440/);
    expect(errori).toEqual([]);
  } finally {
    await page.request.delete(`/api/admin/eventi/${id}`);
  }
});
