import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { accettaConferme, finestraConferma } from './conferma';

// Quiz della serata (change quiz-annuale, spec quiz-serata): una partita completa con un giocatore e la regia,
// tutto sul dispositivo di ciascuno. Solo dati finti.
const PROVA = {
  nome: 'Prova',
  cognome: 'Direttivo',
  email: 'prova.direttivo@example.com',
  password: 'password-di-prova',
};
const CODICE = 'sentiero-e2e';

// una sola partita aperta alla volta: due prove insieme se la chiuderebbero a vicenda
test.describe.configure({ mode: 'default' });

const axe = async (page: Page) => {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  return r.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`);
};

test('partita completa: codice, avatar, domanda, rivelazione con distribuzione, podio', async ({
  browser,
  request,
}) => {
  await request.post('/api/setup', { data: PROVA });

  // regia: login nell'area amministrativa e partita pronta
  const regia = await browser.newPage();
  regia.on('dialog', (d) => void d.accept());
  await accettaConferme(regia);
  await regia.goto('/quiz/admin');
  await regia.getByLabel('Email').fill(PROVA.email);
  await regia.getByLabel('Password').fill(PROVA.password);
  await regia.getByRole('button', { name: 'Entra' }).click();
  await expect(regia.getByRole('heading', { name: 'Nuova partita' })).toBeVisible();
  const titolo = `Cena e2e ${Date.now()}`;
  const nuova = await regia.request.post('/api/quiz/admin/partite', { data: { titolo, codice: CODICE, secondi: 30 } });
  const { id } = (await nuova.json()) as { id: number };
  await regia.request.put(`/api/quiz/admin/partite/${id}`, {
    data: {
      titolo,
      codice: CODICE,
      secondi: 30,
      domande: [
        {
          categoria: 'Sentieri',
          testo: 'Che colore ha il segnavia?',
          opzioni: ['Bianco e rosso', 'Blu'],
          corretta: 0,
          nota: 'Come la nostra bandiera.',
        },
      ],
    },
  });
  expect((await regia.request.post(`/api/quiz/admin/partite/${id}/apri`)).ok()).toBe(true);

  // giocatore: codice, nome e avatar
  const ctx = await browser.newContext();
  const tel = await ctx.newPage();
  const errori: string[] = [];
  tel.on('pageerror', (e) => errori.push(e.message));
  await tel.goto('/quiz');
  await expect(tel.getByRole('heading', { name: /Questo sentiero si apre solo a chi c/ })).toBeVisible();
  // change privacy-senza-terzi: codice fiscale e informativa del quiz in fondo alla schermata
  await expect(tel.getByText('C.F. 92073950468')).toBeVisible();
  await expect(tel.getByText('Quiz, versione di sviluppo')).toBeVisible();
  await tel.getByRole('button', { name: 'Privacy' }).click();
  await expect(tel.getByRole('heading', { name: 'Informativa privacy del quiz' })).toBeVisible();
  await expect(tel.getByText(/restano 2 anni/)).toBeVisible();
  await tel.getByRole('button', { name: 'Chiudi' }).click();
  await expect(tel.getByRole('heading', { name: 'Informativa privacy del quiz' })).toBeHidden();
  expect(await axe(tel)).toEqual([]);
  await tel.getByLabel('Codice della serata').fill('SBAGLIATO');
  await tel.getByRole('button', { name: 'Si parte!' }).click();
  await expect(tel.getByRole('alert')).toContainText('Codice sbagliato');
  await tel.getByLabel('Codice della serata').fill(CODICE.toUpperCase());
  await tel.getByRole('button', { name: 'Si parte!' }).click();
  await tel.getByLabel('Nome o soprannome').fill('Camoscio');
  await tel.getByRole('tab', { name: 'Zaino e accessori' }).click();
  await tel.getByRole('button', { name: 'Mappa' }).click();
  await tel.getByRole('button', { name: 'Mettiti in cammino' }).click();
  await expect(tel.getByRole('heading', { name: 'Ciao Camoscio!' })).toBeVisible();

  // la regia vede il giocatore e lancia la domanda
  await regia.reload();
  await regia.getByRole('button', { name: new RegExp(titolo) }).click();
  await expect(regia.getByText('Camoscio')).toBeVisible();
  await regia.getByRole('button', { name: 'Prima domanda' }).click();

  await expect(tel.getByRole('heading', { name: 'Che colore ha il segnavia?' })).toBeVisible();
  await tel.getByRole('button', { name: /Bianco e rosso/ }).click();
  // unico giocatore: la domanda si rivela da sola, con la distribuzione sul telefono
  await expect(tel.getByText(/Bravo! \+\d+ punti/)).toBeVisible();
  await expect(tel.getByText('Come la nostra bandiera.')).toBeVisible();
  await expect(tel.getByRole('button', { name: /Bianco e rosso.*giusta.*1/ })).toBeVisible();

  await regia.getByRole('button', { name: 'Podio' }).click();
  // la conferma la accetta il gestore installato con accettaConferme
  await expect(finestraConferma(regia)).toBeHidden();
  await expect(tel.getByRole('heading', { name: 'Siamo in vetta!' })).toBeVisible();
  expect(await axe(tel)).toEqual([]);

  await regia.request.post(`/api/quiz/admin/partite/${id}/chiudi`);
  expect(errori).toEqual([]);
  await ctx.close();
});

// change quiz-robusto
test('codice cambiato a partita aperta e conduzione persa: la pagina lo dice e si riparte', async ({
  browser,
  request,
}) => {
  await request.post('/api/setup', { data: PROVA });
  const ctxRegia = await browser.newContext();
  const regia = await ctxRegia.newPage();
  await regia.request.post('/api/login', { data: { email: PROVA.email, password: PROVA.password } });
  const titolo = `Codice e2e ${Date.now()}`;
  const dati = (codice: string) => ({
    data: {
      titolo,
      codice,
      secondi: 30,
      domande: [{ categoria: 'Prova', testo: 'Domanda di prova?', opzioni: ['Sì', 'No'], corretta: 0, nota: '' }],
    },
  });
  const nuova = await regia.request.post('/api/quiz/admin/partite', dati('primo-codice'));
  const { id } = (await nuova.json()) as { id: number };
  expect((await regia.request.put(`/api/quiz/admin/partite/${id}`, dati('primo-codice'))).ok()).toBe(true);
  expect((await regia.request.post(`/api/quiz/admin/partite/${id}/apri`)).ok()).toBe(true);

  const ctx = await browser.newContext();
  const tel = await ctx.newPage();
  // le connessioni del telefono, per farle cadere come quando si blocca lo schermo: "senza rete" di Playwright ferma
  // le richieste ma non le WebSocket, che qui si fanno rifiutare con un indirizzo che non c'è
  await tel.addInitScript(() => {
    const w = window as unknown as { connessioni: WebSocket[]; senzaRete: boolean };
    w.connessioni = [];
    window.WebSocket = class extends WebSocket {
      constructor(url: string | URL) {
        super(w.senzaRete ? new URL('/api/quiz/non-esiste/ws', url) : url);
        w.connessioni.push(this);
      }
    };
  });
  await tel.goto('/quiz#accesso=primo-codice');
  await tel.getByLabel('Nome o soprannome').fill('Gracchio');
  await tel.getByRole('button', { name: 'Mettiti in cammino' }).click();
  await expect(tel.getByRole('heading', { name: 'Ciao Gracchio!' })).toBeVisible();

  expect((await regia.request.put(`/api/quiz/admin/partite/${id}`, dati('secondo-codice'))).ok()).toBe(true);
  await expect(tel.getByRole('heading', { name: 'Il codice è cambiato' })).toBeVisible();
  expect(await axe(tel)).toEqual([]);
  await tel.getByRole('button', { name: 'Metti il codice nuovo' }).click();
  await tel.getByLabel('Codice della serata').fill('secondo-codice');
  await tel.getByRole('button', { name: 'Si parte!' }).click();
  // ritrova il suo giocatore senza riscrivere il nome
  await expect(tel.getByRole('heading', { name: 'Ciao Gracchio!' })).toBeVisible();

  // telefono senza rete mentre il codice cambia ancora: resta dov'era, e al ritorno chiede quello nuovo
  await ctx.setOffline(true);
  await tel.evaluate(() => {
    const w = window as unknown as { connessioni: WebSocket[]; senzaRete: boolean };
    w.senzaRete = true;
    w.connessioni.at(-1)?.close();
  });
  await expect(tel.getByRole('status')).toContainText('Mi ricollego');
  expect((await regia.request.put(`/api/quiz/admin/partite/${id}`, dati('terzo-codice'))).ok()).toBe(true);
  await expect(tel.getByRole('heading', { name: 'Ciao Gracchio!' })).toBeVisible();
  await ctx.setOffline(false);
  await tel.evaluate(() => void ((window as unknown as { senzaRete: boolean }).senzaRete = false));
  await expect(tel.getByLabel('Codice della serata')).toBeVisible({ timeout: 15_000 });

  await regia.goto('/quiz/admin');
  await regia.getByRole('button', { name: new RegExp(titolo) }).click();
  await expect(regia.getByText('Gracchio')).toBeVisible();
  // il server chiude la conduzione a chi non può più farla (qui la chiusura è simulata, le regole le provano i test API)
  await regia.routeWebSocket(/\/api\/quiz\/admin\/partite\/\d+\/ws/, (ws) => void ws.close({ code: 4003 }));
  await regia.reload();
  await regia.getByRole('button', { name: new RegExp(titolo) }).click();
  await expect(regia.getByRole('alert')).toContainText('Il tuo accesso alla conduzione è stato chiuso');
  expect(await axe(regia)).toEqual([]);
  await regia.request.post(`/api/quiz/admin/partite/${id}/chiudi`);
  for (const c of [ctx, ctxRegia]) await c.close();
});

// change quiz-senza-intoppi
test('modalità libera: a tempo finito senza risposta si va avanti lo stesso', async ({ browser, request }) => {
  await request.post('/api/setup', { data: PROVA });
  await request.post('/api/login', { data: { email: PROVA.email, password: PROVA.password } });
  const domanda = (testo: string) => ({ categoria: '', testo, opzioni: ['Sì', 'No'], corretta: 0, nota: '' });
  const data = {
    titolo: `Libera e2e ${Date.now()}`,
    codice: 'libera-e2e',
    secondi: 5,
    domande: [domanda('Prima tappa?'), domanda('Seconda tappa?')],
  };
  const { id } = (await (await request.post('/api/quiz/admin/partite', { data })).json()) as { id: number };
  expect((await request.put(`/api/quiz/admin/partite/${id}`, { data })).ok()).toBe(true);
  expect((await request.post(`/api/quiz/admin/partite/${id}/apri`)).ok()).toBe(true);
  const ctx = await browser.newContext();
  const tel = await ctx.newPage();
  await tel.goto('/quiz#accesso=libera-e2e');
  await tel.getByLabel('Nome o soprannome').fill('Tartaruga');
  await tel.getByRole('button', { name: 'Mettiti in cammino' }).click();
  await expect(tel.getByRole('heading', { name: 'Ciao Tartaruga!' })).toBeVisible();
  const ctxRegia = await browser.newContext({ storageState: await request.storageState() });
  const regia = await ctxRegia.newPage();
  await accettaConferme(regia);
  await regia.goto('/quiz/admin');
  await regia.getByRole('button', { name: new RegExp(data.titolo) }).click();
  await regia.getByRole('button', { name: 'Passa a modalità libera' }).click();
  await expect(tel.getByRole('heading', { name: 'Prima tappa?' })).toBeVisible();
  await expect(tel.getByText('Tempo scaduto!')).toBeVisible({ timeout: 20_000 });
  await tel.getByRole('button', { name: 'Prossima tappa' }).click();
  await expect(tel.getByRole('heading', { name: 'Seconda tappa?' })).toBeVisible();
  await request.post(`/api/quiz/admin/partite/${id}/chiudi`);
  for (const c of [ctx, ctxRegia]) await c.close();
});

// change quiz-senza-perdite
test('domande non salvate: chiede conferma prima di lasciarle o di aprire la partita', async ({ page }) => {
  await page.request.post('/api/setup', { data: PROVA });
  await page.request.post('/api/login', { data: { email: PROVA.email, password: PROVA.password } });
  const titolo = `Non salvata e2e ${Date.now()}`;
  const domande = [{ categoria: '', testo: 'Prima versione?', opzioni: ['Sì', 'No'], corretta: 0, nota: '' }];
  await page.request.post('/api/quiz/admin/partite', { data: { titolo, codice: 'bozza-e2e', secondi: 20 } });
  // il primo caricamento non riesce: si riprova da lì, senza il modulo di accesso
  await page.route('**/api/quiz/admin/io', (r) => r.abort());
  await page.goto('/quiz/admin');
  await expect(page.getByRole('heading', { name: 'Area non caricata' })).toBeVisible();
  await page.unroute('**/api/quiz/admin/io');
  await page.getByRole('button', { name: 'Riprova' }).click();
  await page.getByRole('button', { name: new RegExp(titolo) }).click();

  const testo = page.getByLabel('Testo della domanda');
  await page.getByRole('button', { name: 'Aggiungi una domanda' }).click();
  await testo.fill(domande[0]?.testo ?? '');
  for (const [i, o] of ['Sì', 'No'].entries()) await page.getByLabel(`Risposta ${i + 1}`, { exact: true }).fill(o);
  const finestra = finestraConferma(page);
  await page.getByRole('button', { name: 'Apri ai giocatori' }).click();
  await expect(finestra).toContainText('Aprire con le domande di prima?');
  await finestra.getByRole('button', { name: 'Annulla' }).click();
  await page.getByRole('button', { name: 'Tutte le partite' }).click();
  await expect(finestra).toContainText('Lasciare le modifiche non salvate?');
  await finestra.getByRole('button', { name: 'Annulla' }).click();
  await expect(testo).toHaveValue('Prima versione?');

  // salvate: si esce senza domande
  await page.getByRole('button', { name: 'Salva la partita' }).click();
  await expect(page.getByText('Partita salvata.')).toBeVisible();
  await page.getByRole('button', { name: 'Tutte le partite' }).click();
  await page.getByRole('button', { name: new RegExp(`${titolo}.*1 domande`) }).click();
  await expect(testo).toHaveValue('Prima versione?');
});

test('domande caricate dal foglio: il modulo mostra quelle nuove', async ({ page }) => {
  await page.request.post('/api/setup', { data: PROVA });
  await page.request.post('/api/login', { data: { email: PROVA.email, password: PROVA.password } });
  const dati = (testo: string) => ({
    data: {
      titolo,
      codice: 'foglio-e2e',
      secondi: 20,
      domande: [{ categoria: '', testo, opzioni: ['Sì', 'No'], corretta: 0, nota: '' }],
    },
  });
  const titolo = `Foglio e2e ${Date.now()}`;
  const { id } = (await (await page.request.post('/api/quiz/admin/partite', dati('Vecchia?'))).json()) as {
    id: number;
  };
  const url = `/api/quiz/admin/partite/${id}`;
  expect((await page.request.put(url, dati('Vecchia?'))).ok()).toBe(true);
  // il foglio Google in locale non c'è: si finge collegato e il caricamento cambia le domande nel database
  await page.route('**/api/quiz/admin/io', async (r) => {
    const risposta = await r.fetch();
    await r.fulfill({ response: risposta, json: { ...((await risposta.json()) as object), foglio: true } });
  });
  await page.route('**/foglio/carica', async (r) => {
    await page.request.put(url, dati('Nuova dal foglio?'));
    await r.fulfill({ json: { domande: 1 } });
  });
  await accettaConferme(page);
  await page.goto('/quiz/admin');
  await page.getByRole('button', { name: new RegExp(titolo) }).click();
  await page.getByRole('button', { name: 'Carica dal foglio' }).click();
  await expect(page.getByText('Domande: 1.')).toBeVisible();
  await page.getByRole('button', { name: 'Salva la partita' }).click();
  await expect(page.getByText('Partita salvata.')).toBeVisible();
  const salvata = (await (await page.request.get(url)).json()) as { domande: { testo: string }[] };
  expect(salvata.domande[0]?.testo).toBe('Nuova dal foglio?');
});
