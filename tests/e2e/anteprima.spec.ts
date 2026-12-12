import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { expect, test } from '@playwright/test';

// Anteprima statica con dati di esempio (change migrazione-stack, task 3.2; spec anteprima).
// Il build si fa in una cartella temporanea e si serve da una sottocartella, come su un hosting di file statici.
const TIPI: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
};
let server: Server;
let base = '';

/** Un solo build per esecuzione: i worker di Playwright condividono il processo padre e si aspettano tra loro. */
async function costruisci(): Promise<string> {
  const cartella = join(tmpdir(), `anteprima-${process.ppid}`);
  const pronto = cartella + '.pronto';
  try {
    mkdirSync(cartella + '.lock');
  } catch {
    for (let i = 0; i < 240 && !existsSync(pronto); i++) await new Promise((r) => setTimeout(r, 500));
    return cartella;
  }
  execFileSync(
    'npx',
    ['vite', 'build', '--config', 'vite.anteprima.config.ts', '--outDir', cartella, '--logLevel', 'error'],
    { stdio: 'inherit' },
  );
  writeFileSync(pronto, '');
  return cartella;
}

test.beforeAll(async () => {
  const cartella = await costruisci();
  server = createServer((req, res) => {
    const percorso = decodeURIComponent((req.url ?? '/').split('?')[0] ?? '/');
    if (!percorso.startsWith('/sotto/')) {
      res.writeHead(404).end();
      return;
    }
    const relativo = normalize(percorso.slice('/sotto/'.length) || 'index.html').replace(/^(\.\.[/\\])+/, '');
    readFile(join(cartella, relativo.endsWith('/') || relativo === '.' ? 'index.html' : relativo))
      .then((dati) => res.writeHead(200, { 'content-type': TIPI[extname(relativo)] ?? 'text/html' }).end(dati))
      .catch(() => res.writeHead(404).end());
  });
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
  const indirizzo = server.address();
  base = `http://127.0.0.1:${typeof indirizzo === 'object' && indirizzo ? indirizzo.port : 0}/sotto/`;
});

test.afterAll(() => {
  server?.close();
});

test("l'anteprima si apre senza backend, con avviso e dati di esempio", async ({ page }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await page.goto(base);
  await expect(page.locator('.avviso-anteprima')).toContainText('demo@trequinti.it');
  await expect(page.getByText('Il Giro del Diavolo').first()).toBeVisible();
  await expect(page.locator('header img').first()).toHaveJSProperty('complete', true);
  expect(await page.evaluate(() => navigator.serviceWorker.getRegistrations().then((r) => r.length))).toBe(0);

  await page.goto(base + '#/uscite/2');
  await expect(page.getByRole('heading', { name: 'Necessario' })).toBeVisible();
  expect(errori).toEqual([]);
});

test("con l'account dimostrativo si entra nel pannello e ricaricando i dati tornano quelli iniziali", async ({
  page,
}) => {
  page.on('dialog', (d) => void d.accept());
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page
    .locator('.interruttore')
    .getByRole('tab', { name: /Direttivo/ })
    .click();
  await expect(page.locator('#corpo')).toContainText('Sara');

  await page.locator('.schede').getByRole('link', { name: 'Uscite e pagine' }).click();
  await page.getByRole('button', { name: '+ Nuova uscita' }).click();
  await page.getByLabel('Titolo *').fill('Uscita inventata in anteprima');
  await page.getByLabel('Data *').fill('2030-06-15');
  await page.getByRole('button', { name: 'Salva' }).click();
  await expect(page.locator('.card.evento', { hasText: 'Uscita inventata in anteprima' })).toBeVisible();

  await page.reload();
  await page.goto(base + '#/uscite');
  await expect(page.getByText('Il Giro del Diavolo').first()).toBeVisible();
  await expect(page.getByText('Uscita inventata in anteprima')).toHaveCount(0);
});

test('elenco soci: metodo di accesso, ultimo accesso, conteggi e filtro per metodo', async ({ page }) => {
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await page
    .locator('.interruttore')
    .getByRole('tab', { name: /Direttivo/ })
    .click();
  await page.locator('.schede').getByRole('link', { name: 'Soci', exact: true }).click();
  const conteggi = page.getByTestId('conteggi-accesso');
  await expect(conteggi).toContainText('Solo password 1');
  await expect(conteggi).toContainText('Solo Google 1');
  await expect(conteggi).toContainText('Google + password 1');
  await expect(conteggi).toContainText('Mai entrato 1');
  const riga = (nome: string) => page.locator('tbody tr', { hasText: nome });
  await expect(riga('Prova Luca')).toContainText('Mai entrato');
  await expect(riga('Prova Luca')).toContainText('Ultimo accesso: —');
  await expect(riga('Esempio Giulia')).toContainText('Google + password');
  await expect(riga('Esempio Giulia')).toContainText('giulia.esempio@gmail.com');
  await expect(riga('Esempio Giulia')).toContainText(/Ultimo accesso: \d{2}\/\d{2}\/\d{4} con Google/);

  await page.getByLabel('Metodo di accesso').selectOption('Solo Google');
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await expect(riga('Campione Marta')).toContainText('Solo Google');
  await expect(conteggi).toContainText('Google + password 1');
});
