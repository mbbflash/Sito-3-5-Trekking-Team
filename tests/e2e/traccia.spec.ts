import { expect, test } from '@playwright/test';
import { PROVA, entra, nuovaUscita } from './direttivo';

// Blocco Traccia GPX (change traccia-gpx, spec pagine-uscite). Coordinate e quote inventate.

test.beforeEach(async ({ request }) => {
  await request.post('/api/setup', { data: PROVA });
});

/** Traccia di 2 km verso nord che sale da 500 a 700 m e torna a 600. */
const GPX = Buffer.from(
  `<?xml version="1.0"?><gpx version="1.1" creator="prova" xmlns="http://www.topografix.com/GPX/1/1"><trk><trkseg>` +
    Array.from({ length: 21 }, (_, i) => {
      const ele = i <= 14 ? 500 + (i * 200) / 14 : 700 - ((i - 14) * 100) / 6;
      return `<trkpt lat="${(44 + i * 0.0009).toFixed(4)}" lon="10.5"><ele>${ele.toFixed(1)}</ele></trkpt>`;
    }).join('') +
    `</trkseg></trk></gpx>`,
);

test('il direttivo carica una traccia GPX e la pagina mostra profilo e file', async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await entra(page);
  const { id } = await nuovaUscita(page);
  await page.goto(`/area/direttivo/uscite/${id}/pagina`);
  await expect(page.locator('.ed-stato')).toBeVisible();
  await page.getByRole('button', { name: '+ Aggiungi un blocco' }).click();
  await page.locator('.ed-sinistra').getByRole('button', { name: 'Traccia GPX' }).click();
  const pannello = page.locator('.ed-impostazioni');
  await expect(pannello.getByRole('heading', { name: 'Traccia GPX' })).toBeVisible();
  await pannello
    .locator('input[type=file]')
    .setInputFiles({ name: 'Monte Prova.gpx', mimeType: 'application/gpx+xml', buffer: GPX });
  await expect(page.locator('.ed-avviso')).toContainText('Traccia caricata.');
  await expect(pannello).toContainText('Monte Prova.gpx');
  await expect(pannello).toContainText('200 m di salita');
  await expect(page.locator('.ed-salvataggio')).toContainText('Bozza salvata alle');

  // pubblicata, la pagina dell'uscita mostra numeri, profilo e file: si tiene solo la traccia, perché il modello
  // ha ancora testi e pulsanti da completare
  const bozza = (await (await page.request.get(`/api/admin/eventi/${id}/bozza`)).json()) as {
    blocchi: { tipo: string }[];
  };
  const solo = bozza.blocchi.filter((b) => b.tipo === 'traccia');
  expect(solo).toHaveLength(1);
  expect(
    (await page.request.post(`/api/admin/eventi/${id}/pagina`, { data: { blocchi: solo, pubblicata: true } })).ok(),
  ).toBe(true);
  await page.goto(`/eventi/${id}`);
  const traccia = page.locator('.traccia');
  await expect(traccia.getByRole('heading', { name: 'Il percorso' })).toBeVisible();
  await expect(traccia).toContainText('Salita');
  await expect(traccia).toContainText('200 m');
  await expect(
    traccia.getByRole('img', { name: /Profilo altimetrico: 2,0 km, quota da 500 a 700 metri/ }),
  ).toBeVisible();
  const file = traccia.getByRole('link', { name: 'Scarica la traccia GPX' });
  const href = (await file.getAttribute('href')) ?? '';
  expect(href).toMatch(/^\/tracce\/[a-f0-9-]+\.gpx$/);
  expect(await (await page.request.get(href)).text()).toContain('<trkpt');
  // passando sul grafico si legge la quota
  await traccia.locator('.traccia-profilo svg').hover({ position: { x: 200, y: 60 } });
  await expect(traccia.locator('figcaption')).toContainText(/Al km [\d,]+: \d+ m di quota/);
  expect(errori).toEqual([]);
});
