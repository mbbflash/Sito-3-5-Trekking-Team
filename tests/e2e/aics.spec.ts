import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { LINK_SEGNALIBRO } from '../../src/app/aics/segnalibro';
import { portaleFinto, URL_AICS } from './aics-finto';
import { accettaConferme } from './conferma';

// Spec aics (change attivazione-assicurazione-aics): pulsanti nel pannello Richieste e segnalibro sul portale AICS.
// Il portale è una copia finta servita dal test (aics-finto.ts): nessuna richiesta esce verso AICS. Solo dati inventati;
// il codice fiscale è l'esempio pubblico "Mario Rossi".

const PROVA = {
  nome: 'Prova',
  cognome: 'Direttivo',
  email: 'prova.direttivo@example.com',
  password: 'password-di-prova',
};
const I = '#ctl00_ContentPlaceHolder2_Tab1_Tab_Soci_DetSoci_';

test.beforeEach(async ({ request }) => {
  await request.post('/api/setup', { data: PROVA });
});

/** Appunti finti sulle pagine del portale: il segnalibro legge `testo`, quello che scrive finisce in __scritto. */
async function appuntiAics(context: BrowserContext, testo: string) {
  await context.addInitScript((t) => {
    if (location.hostname !== 'www.aicsnetwork.net') return;
    const w = window as unknown as { __scritto?: string };
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        readText: () => Promise.resolve(t),
        writeText: (x: string) => {
          w.__scritto = x;
          return Promise.resolve();
        },
      },
    });
  }, testo);
}

/** Preme il segnalibro sulla pagina e restituisce la finestra nuova che compila. */
async function premiSegnalibro(context: BrowserContext, pagina: Page, link = LINK_SEGNALIBRO): Promise<Page> {
  const codice = decodeURIComponent(link.slice('javascript:'.length));
  const [nuova] = await Promise.all([context.waitForEvent('page'), pagina.evaluate(codice)]);
  return nuova;
}

const datiProva = (campi: Record<string, unknown> = {}) =>
  'TQAICS1:' +
  JSON.stringify({
    v: 1,
    cognome: 'Rossi',
    nome: 'Mario',
    sesso: 'M',
    nascita: '10/12/1985',
    catastale: 'A562',
    provinciaNascita: 'PI',
    cf: 'RSSMRA85T10A562S',
    indirizzo: 'Via Roma 1',
    cap: '55100',
    provincia: 'LU',
    comune: 'Lucca',
    email: 'mario.rossi@example.com',
    cellulare: '3331234567',
    qualifica: 'SO',
    attivita: 'T0005',
    daStampare: true,
    ...campi,
  });

test('dal pannello al modulo AICS compilato, senza Conferma', async ({ page, context }) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  page.on('dialog', (d) => void d.accept());
  await accettaConferme(page);
  // appunti finti anche sul sito: il testo copiato da "Compila AICS" finisce in __appunti
  await page.addInitScript(() => {
    const w = window as unknown as { __appunti?: string };
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: (x: string) => {
          w.__appunti = x;
          return Promise.resolve();
        },
        readText: () => Promise.resolve(w.__appunti ?? ''),
      },
    });
  });

  await page.goto('/area');
  await page.getByLabel('Email').fill(PROVA.email);
  await page.getByLabel('Password').fill(PROVA.password);
  await page.getByRole('button', { name: 'Entra' }).click();
  await expect(
    page.getByRole('navigation', { name: 'Sezione' }).getByRole('link', { name: /Direttivo/ }),
  ).toBeVisible();

  // una richiesta partecipante dal modulo del sito, approvata dal direttivo
  const email = `aics.${Date.now()}.${Math.floor(Math.random() * 1e6)}@example.com`;
  const inviata = await page.request.post('/api/richiesta', {
    data: {
      email,
      tessera: 'partecipante',
      maggiorenne: true,
      nome: 'Mario',
      cognome: 'Rossi',
      luogo_nascita: 'San Giuliano Terme',
      data_nascita: '1985-12-10',
      indirizzo: 'Via Roma 1',
      cap: '55100',
      comune: 'Lucca',
      provincia: 'lu',
      codice_fiscale: 'rssmra85t10a562s',
      telefono: '+39 333 123 4567',
      accetta_condizioni: true,
      foto_riprese: 'si',
      pubblicazione: 'no',
      bonifico_confermato: true,
    },
  });
  expect(inviata.ok()).toBe(true);
  const richieste = (await (await page.request.get('/api/admin/richieste')).json()) as { id: number; email: string }[];
  const id = richieste.find((r) => r.email === email)?.id;
  expect((await page.request.post(`/api/admin/richieste/${id}/approva`)).ok()).toBe(true);

  await page.goto('/area/direttivo/richieste');
  const riga = page.locator('tr', { hasText: email });
  await expect(riga).toContainText('AICS: da fare');
  await riga.getByRole('button', { name: 'Compila AICS' }).click();
  await expect(riga.getByRole('status')).toContainText('Dati copiati');
  const copiato = await page.evaluate(() => (window as unknown as { __appunti?: string }).__appunti ?? '');
  expect(copiato.startsWith('TQAICS1:')).toBe(true);
  expect(JSON.parse(copiato.slice(8))).toMatchObject({
    sesso: 'M',
    nascita: '10/12/1985',
    catastale: 'A562',
    provinciaNascita: 'PI',
    cellulare: '3331234567',
    qualifica: 'SO',
    attivita: 'T0005',
  });

  // il link del segnalibro preso dalla pagina, come lo trascina il direttivo
  await page.locator('#segnalibro-aics summary').click();
  const link = page.locator('#segnalibro-aics').getByRole('link', { name: 'Compila AICS' });
  await expect(link).toHaveAttribute('href', /^javascript:/);
  const href = (await link.getAttribute('href')) ?? '';

  const aics = await portaleFinto(context);
  await appuntiAics(context, copiato);
  const portale = await context.newPage();
  await portale.goto(URL_AICS);
  const modulo = await premiSegnalibro(context, portale, href);
  await expect(modulo.locator('#tqaics-riquadro')).toContainText('Tutti i campi sono compilati', { timeout: 30_000 });
  await expect(modulo.locator(I + 'Txt_Soci_Cognom')).toHaveValue('Rossi');
  await expect(modulo.locator(I + 'DDL_Soci_Sesso')).toHaveValue('M');
  await expect(modulo.locator(I + 'Txt_Soci_NasDat')).toHaveValue('10/12/1985');
  await expect(modulo.locator(I + 'DDL_Soci_NasPro')).toHaveValue('PI');
  await expect(modulo.locator(I + 'DDL_Soci_NasCom')).toHaveValue('2001');
  await expect(modulo.locator(I + 'Txt_Soci_CodFis')).toHaveValue('RSSMRA85T10A562S');
  await expect(modulo.locator(I + 'DDL_Soci_ResPro')).toHaveValue('LU');
  await expect(modulo.locator(I + 'DDL_Soci_ResCom')).toHaveValue('3002');
  await expect(modulo.locator(I + 'Txt_Soci_TelCel')).toHaveValue('3331234567');
  await expect(modulo.locator(I + 'DDL_Qualifica_Sociale')).toHaveValue('SO');
  await expect(modulo.locator(I + 'DDL_Attivita_Sociale')).toHaveValue('T0005');
  await expect(modulo.locator(I + 'DDL_Newsletter')).toHaveValue('Si');
  await expect(modulo.locator(I + 'Chk_Soci_TesSta')).toBeChecked();
  // solo i ricaricamenti delle tendine e del codice fiscale, mai Conferma
  expect(aics.invii.length).toBeGreaterThan(0);
  expect(aics.invii.every((v) => !Object.keys(v).some((k) => k.endsWith('Img_Registra')))).toBe(true);
  // gli appunti sono stati svuotati dopo la lettura
  expect(await portale.evaluate(() => (window as unknown as { __scritto?: string }).__scritto)).toBe('');

  // dopo Conferma su AICS il direttivo segna la richiesta
  await riga.getByRole('button', { name: 'Fatto su AICS' }).click();
  await expect(riga).toContainText('AICS: fatto il');
  expect(errori).toEqual([]);
});

test('comune non trovato e nato all’estero: il campo resta da scegliere a mano', async ({ context }) => {
  await portaleFinto(context);
  await appuntiAics(
    context,
    datiProva({ comune: 'Paese Inventato', catastale: 'Z129', provinciaNascita: 'EE', nascita: '02/03/1980' }),
  );
  const portale = await context.newPage();
  await portale.goto(URL_AICS);
  const modulo = await premiSegnalibro(context, portale);
  const riquadro = modulo.locator('#tqaics-riquadro');
  await expect(riquadro).toContainText('Da completare a mano', { timeout: 30_000 });
  await expect(riquadro).toContainText('Comune di residenza (da scegliere a mano)');
  await expect(modulo.locator(I + 'DDL_Soci_NasCom')).toHaveValue('9001');
  await expect(modulo.locator(I + 'DDL_Soci_ResCom')).toHaveValue('');
  await expect(modulo.locator(I + 'DDL_Soci_ResCom')).toHaveCSS('outline-style', 'solid');
  await expect(modulo.locator(I + 'DDL_Attivita_Sociale')).toHaveValue('T0005');
});

test('il segnalibro non tocca pagine sbagliate né moduli già compilati', async ({ context }) => {
  await portaleFinto(context);
  await appuntiAics(context, datiProva());
  const pagina = await context.newPage();
  const messaggi: string[] = [];
  pagina.on('dialog', (d) => {
    messaggi.push(d.message());
    void d.accept();
  });
  const codice = decodeURIComponent(LINK_SEGNALIBRO.slice('javascript:'.length));

  await pagina.goto('https://www.aicsnetwork.net/AICSnw/Home.aspx');
  await pagina.evaluate(codice);
  await expect.poll(() => messaggi.at(-1)).toContain('Soci > Nuovo socio');

  await pagina.goto(URL_AICS);
  await pagina.locator(I + 'Txt_Soci_Cognom').fill('Già scritto');
  await pagina.evaluate(codice);
  await expect.poll(() => messaggi.at(-1)).toContain('già un cognome');
  await expect(pagina.locator(I + 'Txt_Soci_Nome')).toHaveValue('');
  expect(context.pages()).toHaveLength(1);
});
