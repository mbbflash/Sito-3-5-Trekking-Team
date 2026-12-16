import { env, exports } from 'cloudflare:workers';
import { runDurableObjectAlarm, runInDurableObject } from 'cloudflare:test';
import { beforeEach, describe, expect, it } from 'vitest';
import type { DalServer, VistaGiocatore, VistaRegia } from '../../src/shared/quiz';
import { creaDirettivo, creaSocio, svuota } from './utenti';

// Quiz: rotte e azioni della partita che nessun test provava (revisione del 16 dicembre, change test-affidabili):
// dettaglio e cancellazione di una partita, organizzatore tolto, salvataggio nel foglio, uscita, e nel Durable
// Object modalità libera, meta, rinomina, azzera, svuota e scadenza automatica. Solo dati inventati.

const QUIZ = 'https://quiz.trequinti.test';
const CODICE = 'Sentiero2026';
const DOMANDE = [
  { categoria: 'Sentieri', testo: 'Domanda di prova uno?', opzioni: ['Giusta', 'Sbagliata'], corretta: 0, nota: '' },
  { categoria: 'Natura', testo: 'Domanda di prova due?', opzioni: ['No', 'Sì', 'Forse'], corretta: 1, nota: '' },
];

let ipProva = 0;
function apri(
  indirizzo: string,
  opz: { method?: string; body?: unknown; cookie?: string; ws?: boolean } = {},
): Promise<Response> {
  const headers = new Headers();
  if (opz.body !== undefined) headers.set('content-type', 'application/json');
  if (opz.cookie) headers.set('cookie', opz.cookie);
  if (opz.ws) headers.set('upgrade', 'websocket');
  headers.set('cf-connecting-ip', `203.0.113.${(ipProva % 200) + 20}`);
  return exports.default.fetch(
    new Request(indirizzo, {
      method: opz.method ?? 'GET',
      headers,
      body: opz.body !== undefined ? JSON.stringify(opz.body) : null,
    }),
  );
}

/** Cookie del codice della serata: ogni chiamata è un telefono diverso. */
async function telefono(): Promise<string> {
  ipProva++;
  const r = await apri(QUIZ + '/api/quiz/accesso', { method: 'POST', body: { codice: CODICE } });
  expect(r.status).toBe(200);
  return (r.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
}

async function nuovaPartita(cookie: string, apriSubito = true): Promise<number> {
  const r = await apri(QUIZ + '/api/quiz/admin/partite', { method: 'POST', cookie, body: { titolo: 'Prova' } });
  expect(r.status).toBe(200);
  const { id } = await r.json<{ id: number }>();
  const m = await apri(`${QUIZ}/api/quiz/admin/partite/${id}`, {
    method: 'PUT',
    cookie,
    body: { titolo: 'Prova', codice: CODICE, secondi: 20, domande: DOMANDE },
  });
  expect(m.status).toBe(200);
  if (apriSubito)
    expect((await apri(`${QUIZ}/api/quiz/admin/partite/${id}/apri`, { method: 'POST', cookie })).status).toBe(200);
  return id;
}

async function collega(indirizzo: string, cookie: string) {
  const r = await apri(indirizzo, { cookie, ws: true });
  expect(r.status).toBe(101);
  const ws = r.webSocket as WebSocket;
  ws.accept();
  const arrivati: DalServer[] = [];
  const attese: { prova: (m: DalServer) => boolean; fatto: (m: DalServer) => void }[] = [];
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data as string) as DalServer;
    arrivati.push(m);
    for (const a of [...attese]) {
      if (!a.prova(m)) continue;
      attese.splice(attese.indexOf(a), 1);
      a.fatto(m);
    }
  });
  // si guardano solo i messaggi arrivati dopo l'ultimo invio di questa connessione: uno stato vecchio che soddisfa
  // la prova per caso non deve far passare il test
  let segno = 0;
  return {
    manda: (m: unknown) => {
      segno = arrivati.length;
      ws.send(JSON.stringify(m));
    },
    aspetta: (prova: (m: DalServer) => boolean): Promise<DalServer> => {
      const gia = arrivati.slice(segno).find(prova);
      if (gia) return Promise.resolve(gia);
      return new Promise((fatto) => attese.push({ prova, fatto }));
    },
    chiudi: () => ws.close(1000),
  };
}

const vista = <T>(m: DalServer): T => (m as unknown as { vista: T }).vista;
const regiaDi = (m: DalServer) => (m.tipo === 'stato' ? vista<VistaRegia>(m) : null);
const giocatoreDi = (m: DalServer) => (m.tipo === 'stato' ? vista<VistaGiocatore>(m) : null);

let direttivo = '';
beforeEach(async () => {
  await svuota();
  direttivo = await creaDirettivo();
});

describe('rotte del quiz senza test', () => {
  it('dettaglio e cancellazione di una partita', async () => {
    const id = await nuovaPartita(direttivo);
    const d = await apri(`${QUIZ}/api/quiz/admin/partite/${id}`, { cookie: direttivo });
    expect(await d.json()).toMatchObject({ titolo: 'Prova', stato: 'aperta', domande: [{}, {}] });
    expect((await apri(`${QUIZ}/api/quiz/admin/partite/9999`, { cookie: direttivo })).status).toBe(404);
    // aperta non si cancella
    const no = await apri(`${QUIZ}/api/quiz/admin/partite/${id}`, { method: 'DELETE', cookie: direttivo });
    expect(no.status).toBe(409);
    await apri(`${QUIZ}/api/quiz/admin/partite/${id}/chiudi`, { method: 'POST', cookie: direttivo });
    const si = await apri(`${QUIZ}/api/quiz/admin/partite/${id}`, { method: 'DELETE', cookie: direttivo });
    expect(si.status).toBe(200);
    expect((await apri(`${QUIZ}/api/quiz/admin/partite/${id}`, { cookie: direttivo })).status).toBe(404);
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM quiz_domande').first('n')).toBe(0);
  });

  it('un organizzatore tolto non entra più nell’area del quiz', async () => {
    const socio = await creaSocio(direttivo, 'organizza@esempio.it');
    await apri(QUIZ + '/api/quiz/admin/organizzatori', {
      method: 'POST',
      cookie: direttivo,
      body: { email: 'organizza@esempio.it' },
    });
    expect((await apri(QUIZ + '/api/quiz/admin/partite', { cookie: socio.cookie })).status).toBe(200);
    // solo il direttivo toglie gli organizzatori
    const da_socio = await apri(`${QUIZ}/api/quiz/admin/organizzatori/${socio.id}`, {
      method: 'DELETE',
      cookie: socio.cookie,
    });
    expect(da_socio.status).toBe(403);
    const tolto = await apri(`${QUIZ}/api/quiz/admin/organizzatori/${socio.id}`, {
      method: 'DELETE',
      cookie: direttivo,
    });
    expect(tolto.status).toBe(200);
    expect((await apri(QUIZ + '/api/quiz/admin/partite', { cookie: socio.cookie })).status).toBe(403);
  });

  it('salvataggio nel foglio senza foglio collegato e uscita dal quiz', async () => {
    const id = await nuovaPartita(direttivo, false);
    const r = await apri(`${QUIZ}/api/quiz/admin/partite/${id}/foglio/salva`, { method: 'POST', cookie: direttivo });
    expect(r.status).toBe(503);
    const u = await apri(QUIZ + '/api/quiz/uscita', { method: 'POST' });
    expect(u.status).toBe(200);
    expect(u.headers.get('set-cookie')).toMatch(/^tq_quiz=;.*Max-Age=0/);
  });
});

describe('azioni della partita senza test', () => {
  it('modalità libera, meta, rinomina, azzera e svuota', async () => {
    const id = await nuovaPartita(direttivo);
    const regia = await collega(`${QUIZ}/api/quiz/admin/partite/${id}/ws`, direttivo);
    regia.manda({ tipo: 'modalita', modalita: 'libera' });
    await regia.aspetta((m) => regiaDi(m)?.modalita === 'libera');

    const tel = await collega(`${QUIZ}/api/quiz/partite/${id}/ws`, await telefono());
    tel.manda({ tipo: 'entra', nome: 'Volpe', avatar: '' });
    const { giocatore } = (await tel.aspetta((m) => m.tipo === 'benvenuto')) as unknown as { giocatore: string };

    // in libera ognuno va avanti da solo
    tel.manda({ tipo: 'prossima' });
    await tel.aspetta((m) => giocatoreDi(m)?.domanda?.indice === 0);
    tel.manda({ tipo: 'rispondi', domanda: 0, scelta: 0 });
    await regia.aspetta((m) => (regiaDi(m)?.presenti[0]?.punti ?? 0) > 0);

    tel.manda({ tipo: 'meta', testo: 'Monte di prova' });
    await regia.aspetta((m) => regiaDi(m)?.presenti[0]?.meta === 'Monte di prova');

    regia.manda({ tipo: 'rinomina', giocatore, nome: 'Volpe Rossa' });
    await tel.aspetta((m) => giocatoreDi(m)?.io?.nome === 'Volpe Rossa');

    regia.manda({ tipo: 'azzera' });
    const azzerata = regiaDi(
      await regia.aspetta((m) => regiaDi(m)?.presenti.length === 1 && regiaDi(m)?.presenti[0]?.punti === 0),
    );
    expect(azzerata?.presenti[0]?.nome).toBe('Volpe Rossa');

    regia.manda({ tipo: 'svuota' });
    await regia.aspetta((m) => regiaDi(m)?.presenti.length === 0);
    for (const x of [regia, tel]) x.chiudi();
  });

  it('alla scadenza la domanda in diretta si rivela da sola', async () => {
    const id = await nuovaPartita(direttivo);
    const regia = await collega(`${QUIZ}/api/quiz/admin/partite/${id}/ws`, direttivo);
    const tel = await collega(`${QUIZ}/api/quiz/partite/${id}/ws`, await telefono());
    tel.manda({ tipo: 'entra', nome: 'Stambecco', avatar: '' });
    await tel.aspetta((m) => m.tipo === 'benvenuto');
    regia.manda({ tipo: 'lancia', indice: 0 });
    await regia.aspetta((m) => regiaDi(m)?.fase === 'domanda');

    const stub = env.PARTITE.get(env.PARTITE.idFromName(`partita-${id}`));
    // il tempo della domanda è finito: si anticipa la scadenza invece di aspettare 20 secondi
    await runInDurableObject(stub, (istanza: unknown) => {
      const s = (istanza as { stato: { scadenza: number | null } | null }).stato;
      if (s) s.scadenza = Date.now() - 1;
    });
    expect(await runDurableObjectAlarm(stub)).toBe(true);
    await regia.aspetta((m) => regiaDi(m)?.fase === 'rivelazione');
    const svelata = giocatoreDi(await tel.aspetta((m) => giocatoreDi(m)?.fase === 'rivelazione'));
    expect(svelata?.domanda?.corretta).toBe(0);
    for (const x of [regia, tel]) x.chiudi();
  });
});
