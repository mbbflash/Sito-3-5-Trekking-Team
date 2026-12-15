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
