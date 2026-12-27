import { env, exports } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DalServer, VistaGiocatore, VistaRegia } from '../../src/shared/quiz';
import { BASE, creaDirettivo, creaSocio, svuota } from './utenti';

// Spec quiz-serata, piattaforma-sicurezza "Dominio del quiz senza basic auth", sito-pubblico "Pulsante Quiz" e
// gestione-direttivo "Interruttore del pulsante Quiz" (change quiz-annuale). Solo dati inventati.
const QUIZ = 'https://quiz.trequinti.test';
const CODICE = 'Sentiero2026';
const segreti = env as unknown as Record<string, string | undefined>;

function apri(
  indirizzo: string,
  opz: { method?: string; body?: unknown; cookie?: string; origin?: string; ip?: string; ws?: boolean } = {},
): Promise<Response> {
  const headers = new Headers();
  if (opz.body !== undefined) headers.set('content-type', 'application/json');
  if (opz.cookie) headers.set('cookie', opz.cookie);
  if (opz.origin) headers.set('origin', opz.origin);
  if (opz.ws) headers.set('upgrade', 'websocket');
  headers.set('cf-connecting-ip', opz.ip ?? '203.0.113.7');
  return exports.default.fetch(
    new Request(indirizzo, {
      method: opz.method ?? 'GET',
      headers,
      body: opz.body !== undefined ? JSON.stringify(opz.body) : null,
    }),
  );
}

const accedi = (codice: string, ip?: string): Promise<Response> =>
  apri(QUIZ + '/api/quiz/accesso', { method: 'POST', body: { codice }, ip });

const cookieQuiz = (r: Response): string => (r.headers.get('set-cookie') ?? '').split(';')[0] ?? '';

const DOMANDE = [
  {
    categoria: 'Sentieri',
    testo: 'Quanto è alta la Pania della Croce?',
    opzioni: ['1859 m', '1500 m'],
    corretta: 0,
    nota: 'Regina delle Apuane.',
  },
  { categoria: 'Natura', testo: 'Il camoscio è un?', opzioni: ['Bovide', 'Cervide', 'Felino'], corretta: 0, nota: '' },
];

/** Partita con domande e codice, aperta; restituisce il suo id. */
async function partitaAperta(direttivo: string, titolo = 'Cena 2026', codice = CODICE): Promise<number> {
  const r = await apri(QUIZ + '/api/quiz/admin/partite', {
    method: 'POST',
    cookie: direttivo,
    body: { titolo, codice, secondi: 20 },
  });
  expect(r.status).toBe(200);
  const { id } = await r.json<{ id: number }>();
  const m = await apri(`${QUIZ}/api/quiz/admin/partite/${id}`, {
    method: 'PUT',
    cookie: direttivo,
    body: { titolo, codice, secondi: 20, domande: DOMANDE },
  });
  expect(m.status).toBe(200);
  expect((await apri(`${QUIZ}/api/quiz/admin/partite/${id}/apri`, { method: 'POST', cookie: direttivo })).status).toBe(
    200,
  );
  return id;
}

/** WebSocket di prova che raccoglie i messaggi del server. */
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
  return {
    manda: (m: unknown) => ws.send(JSON.stringify(m)),
    /** Primo messaggio (già arrivato da `dopo` in poi, o in arrivo) che soddisfa la prova. */
    aspetta: (prova: (m: DalServer) => boolean, dopo = 0): Promise<DalServer> => {
      const gia = arrivati.slice(dopo).find(prova);
      if (gia) return Promise.resolve(gia);
      return new Promise((fatto) => attese.push({ prova, fatto }));
    },
    quanti: () => arrivati.length,
    chiudi: () => ws.close(1000),
  };
}

const vista = <T>(m: DalServer): T => (m as unknown as { vista: T }).vista;

let direttivo = '';
beforeEach(async () => {
  await svuota();
  direttivo = await creaDirettivo();
});
afterEach(() => {
  delete segreti.BETA_PAROLA;
});

describe('indirizzo e dominio del quiz', () => {
  it('pagine del quiz con CSP solo self, il resto del sito è 404', async () => {
    for (const p of ['/', '/schermo', '/admin', '/admin/partite/3']) {
      const r = await apri(QUIZ + p);
      expect(r.status, p).toBe(200);
      expect(await r.text()).toContain('src/quiz/main.tsx');
      expect(r.headers.get('content-security-policy')).toContain("connect-src 'self';");
      expect(r.headers.get('content-security-policy')).not.toContain('firebase');
      expect(r.headers.get('x-frame-options')).toBe('DENY');
      expect(r.headers.get('x-robots-tag')).toBe('noindex');
    }
    for (const p of ['/api/eventi', '/area', '/eventi', '/uscite', '/quiz-file/quiz.js', '/api/quiz/altro'])
      expect((await apri(QUIZ + p)).status, p).toBe(404);
  });

  it('sugli altri indirizzi il quiz è sotto /quiz', async () => {
    for (const p of ['/quiz', '/quiz/schermo', '/quiz/admin'])
      expect(await (await apri(BASE + p)).text(), p).toContain('src/quiz/main.tsx');
    expect((await apri(BASE + '/api/eventi')).status).toBe(200);
  });

  it('con l’avviso della beta acceso il dominio del quiz non lo mostra, il sito sì', async () => {
    segreti.BETA_PAROLA = 'valore di prova';
    expect(await (await apri(QUIZ + '/')).text()).not.toContain('Vetta in costruzione');
    expect((await apri(QUIZ + '/api/me')).status).toBe(200);
    expect(await (await apri(BASE + '/')).text()).toContain('Vetta in costruzione');
  });
});

describe('codice della serata', () => {
  it('senza partita aperta non c’è nessun quiz in corso', async () => {
    expect((await apri(QUIZ + '/api/quiz/partita')).status).toBe(404);
    expect((await accedi(CODICE)).status).toBe(503);
  });

  it('codice giusto (maiuscole indifferenti) dà l’accesso, sbagliato no', async () => {
    await partitaAperta(direttivo);
    expect((await accedi('altro-codice')).status).toBe(401);
    const r = await accedi('  sentiero2026 ');
    expect(r.status).toBe(200);
    const cookie = cookieQuiz(r);
    expect(r.headers.get('set-cookie')).toContain('HttpOnly');
    const p = await (await apri(QUIZ + '/api/quiz/partita', { cookie })).json<{ titolo: string; accesso: boolean }>();
    expect(p).toMatchObject({ titolo: 'Cena 2026', accesso: true });
    expect(JSON.stringify(p)).not.toContain('entiero');
  });

  it('se il codice cambia o la partita si chiude l’accesso decade', async () => {
    const id = await partitaAperta(direttivo);
    const cookie = cookieQuiz(await accedi(CODICE));
    const accesso = async (c: string) =>
      (await (await apri(QUIZ + '/api/quiz/partita', { cookie: c })).json<{ accesso: boolean }>()).accesso;
    expect(await accesso(cookie)).toBe(true);
    const cambio = await apri(`${QUIZ}/api/quiz/admin/partite/${id}`, {
      method: 'PUT',
      cookie: direttivo,
      body: { titolo: 'Cena 2026', codice: 'NuovoCodice', secondi: 20 },
    });
    expect(cambio.status).toBe(200);
    expect(await accesso(cookie)).toBe(false);
    // il nuovo codice funziona davvero, così il 401 di dopo viene dalla chiusura e non da un accesso mai riuscito
    const r = await accedi('nuovocodice');
    expect(r.status).toBe(200);
    const nuovo = cookieQuiz(r);
    expect(await accesso(nuovo)).toBe(true);
    const prima = await apri(`${QUIZ}/api/quiz/partite/${id}/ws`, { cookie: nuovo, ws: true });
    expect(prima.status).toBe(101);
    prima.webSocket?.accept();
    prima.webSocket?.close();
    const chiusa = await apri(`${QUIZ}/api/quiz/admin/partite/${id}/chiudi`, { method: 'POST', cookie: direttivo });
    expect(chiusa.status).toBe(200);
    expect((await apri(`${QUIZ}/api/quiz/partite/${id}/ws`, { cookie: nuovo, ws: true })).status).toBe(401);
  });

  it('40 errori di uno non fermano la sala, dopo 300 dalla stessa rete risponde 429', async () => {
    await partitaAperta(direttivo);
    for (let i = 0; i < 40; i++) expect((await accedi('no', '198.51.100.9')).status).toBe(401);
    expect((await accedi(CODICE, '198.51.100.9')).status).toBe(200);
    await env.DB.prepare('UPDATE tentativi_login SET conteggio = 299 WHERE chiave = ?').bind('quiz:198.51.100.9').run();
    expect((await accedi('no', '198.51.100.9')).status).toBe(401);
    expect((await accedi(CODICE, '198.51.100.9')).status).toBe(429);
    expect((await accedi(CODICE, '198.51.100.10')).status).toBe(200);
  });

  it('richiesta da un altro sito: 403', async () => {
    await partitaAperta(direttivo);
    const r = await apri(QUIZ + '/api/quiz/accesso', {
      method: 'POST',
      body: { codice: CODICE },
      origin: 'https://esempio.it',
    });
    expect(r.status).toBe(403);
  });
});

describe('area amministrativa', () => {
  it('senza login 401, socio qualsiasi 403, organizzatore nominato entra ma non nomina', async () => {
    expect((await apri(QUIZ + '/api/quiz/admin/partite')).status).toBe(401);
    const socio = await creaSocio(direttivo);
    const no = await apri(QUIZ + '/api/quiz/admin/partite', { cookie: socio.cookie });
    expect(no.status).toBe(403);
    expect((await no.json<{ errore: string }>()).errore).toBe('Non sei tra gli organizzatori del quiz.');
    const nomina = await apri(QUIZ + '/api/quiz/admin/organizzatori', {
      method: 'POST',
      cookie: direttivo,
      body: { email: 'socio@esempio.it' },
    });
    expect(nomina.status).toBe(200);
    expect((await apri(QUIZ + '/api/quiz/admin/partite', { cookie: socio.cookie })).status).toBe(200);
    expect((await apri(QUIZ + '/api/quiz/admin/organizzatori', { cookie: socio.cookie })).status).toBe(403);
    const io = await (await apri(QUIZ + '/api/quiz/admin/io', { cookie: socio.cookie })).json<{ direttivo: boolean }>();
    expect(io.direttivo).toBe(false);
  });

  it('il login del sito funziona sul dominio del quiz con cookie solo per quel dominio', async () => {
    const r = await apri(QUIZ + '/api/login', {
      method: 'POST',
      body: { email: 'presidente@esempio.it', password: 'direttivo-segreto-1' },
    });
    expect(r.status).toBe(200);
    expect(r.headers.get('set-cookie')).not.toContain('Domain=');
  });

  it('domande non valide sono rifiutate con un messaggio chiaro', async () => {
    const { id } = await (
      await apri(QUIZ + '/api/quiz/admin/partite', { method: 'POST', cookie: direttivo, body: { titolo: 'Prova' } })
    ).json<{ id: number }>();
    // codice già valido: così l'apertura rifiutata dopo dipende solo dalle domande
    const base = { titolo: 'Prova', codice: CODICE, secondi: 20 };
    const ok = await apri(`${QUIZ}/api/quiz/admin/partite/${id}`, { method: 'PUT', cookie: direttivo, body: base });
    expect(ok.status).toBe(200);
    const r = await apri(`${QUIZ}/api/quiz/admin/partite/${id}`, {
      method: 'PUT',
      cookie: direttivo,
      body: { ...base, domande: [{ testo: 'Sola?', opzioni: ['Sì'], corretta: 0 }] },
    });
    expect(r.status).toBe(400);
    expect((await r.json<{ errore: string }>()).errore).toContain('Domanda 1');
    const aperta = await apri(`${QUIZ}/api/quiz/admin/partite/${id}/apri`, { method: 'POST', cookie: direttivo });
    expect(aperta.status).toBe(400);
    expect((await aperta.json<{ errore: string }>()).errore).toBe('Aggiungi almeno una domanda.');
  });

  it('aprendo una partita l’altra aperta passa a chiusa', async () => {
    const prima = await partitaAperta(direttivo, 'Prima');
    const seconda = await partitaAperta(direttivo, 'Seconda', 'altro-codice');
    const elenco = await (
      await apri(QUIZ + '/api/quiz/admin/partite', { cookie: direttivo })
    ).json<{ id: number; stato: string }[]>();
    expect(elenco.find((p) => p.id === prima)?.stato).toBe('chiusa');
    expect(elenco.find((p) => p.id === seconda)?.stato).toBe('aperta');
  });

  it('senza secret del foglio i pulsanti spiegano cosa manca', async () => {
    const id = await partitaAperta(direttivo);
    const r = await apri(`${QUIZ}/api/quiz/admin/partite/${id}/foglio/carica`, { method: 'POST', cookie: direttivo });
    expect(r.status).toBe(503);
    expect((await r.json<{ errore: string }>()).errore).toContain('QUIZ_FOGLIO_ID');
  });

  // change quiz-senza-perdite: il foglio si riscrive in un colpo solo, senza svuotarlo prima
  it('domande salvate nel foglio: una scrittura sola che copre anche le righe di prima', async () => {
    const id = await partitaAperta(direttivo);
    const chiamate: { metodo: string; url: string; corpo: string }[] = [];
    await conFoglio(
      (url, init) => {
        chiamate.push({ metodo: init?.method ?? 'GET', url, corpo: String(init?.body ?? '') });
        return init?.method === 'PUT'
          ? Response.json({ error: {} }, { status: 500 })
          : Response.json({ values: Array.from({ length: 9 }, (_, i) => ['', `Vecchia ${i}?`]) });
      },
      async () => {
        const r = await apri(`${QUIZ}/api/quiz/admin/partite/${id}/foglio/salva`, {
          method: 'POST',
          cookie: direttivo,
        });
        expect(r.status).toBe(502);
      },
    );
    expect(chiamate.map((c) => c.metodo)).toEqual(['GET', 'PUT']);
    const { values } = JSON.parse(chiamate[1]?.corpo ?? '{}') as { values: string[][] };
    expect(values).toHaveLength(9);
    expect(values[0]?.[1]).toBe(DOMANDE[0]?.testo);
    expect(values[8]).toEqual(['', '', '', '', '', '', '', '']);
  });

  // change quiz-senza-intoppi
  it('domande caricate dal foglio a partita aperta: la sala gioca quelle nuove', async () => {
    const id = await partitaAperta(direttivo);
    const righe = () =>
      Response.json({ values: [['Prova', 'Domanda arrivata dal foglio?', 'Sì', 'No', '', '', 'A', '']] });
    await conFoglio(righe, async () => {
      const carica = () =>
        apri(`${QUIZ}/api/quiz/admin/partite/${id}/foglio/carica`, { method: 'POST', cookie: direttivo });
      const r = await carica();
      expect(await r.json()).toEqual({ domande: 1 });
      const regia = await collega(`${QUIZ}/api/quiz/admin/partite/${id}/ws`, direttivo);
      const n = regia.quanti();
      regia.manda({ tipo: 'lancia', indice: 0 });
      const aperta = await regia.aspetta((m) => m.tipo === 'stato' && vista<VistaRegia>(m).fase === 'domanda', n);
      expect(vista<VistaRegia>(aperta).domanda?.testo).toBe('Domanda arrivata dal foglio?');
      // a partita iniziata chi conduce sa che le nuove valgono dopo "Azzera"
      expect((await (await carica()).json<{ avviso?: string }>()).avviso).toContain('Azzera');
    });
  });
});

/** Esegue `prova` con il foglio Google finto: `rispondi` riceve le chiamate al foglio. */
async function conFoglio(rispondi: (url: string, init?: RequestInit) => Response, prova: () => Promise<void>) {
  const coppia = (await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify'],
  )) as CryptoKeyPair;
  const pkcs8 = new Uint8Array((await crypto.subtle.exportKey('pkcs8', coppia.privateKey)) as ArrayBuffer);
  segreti.GOOGLE_SA_EMAIL = 'sa@example.iam.gserviceaccount.com';
  segreti.GOOGLE_SA_KEY = `-----BEGIN PRIVATE KEY-----\n${btoa(String.fromCharCode(...pkcs8))}\n-----END PRIVATE KEY-----`;
  segreti.QUIZ_FOGLIO_ID = 'foglio-quiz-di-prova';
  vi.stubGlobal('fetch', async (u: string | URL | Request, init?: RequestInit) => {
    const url = String(u instanceof Request ? u.url : u);
    return url.includes('oauth2') ? Response.json({ access_token: 'prova', expires_in: 3600 }) : rispondi(url, init);
  });
  try {
    await prova();
  } finally {
    vi.unstubAllGlobals();
    delete segreti.GOOGLE_SA_EMAIL;
    delete segreti.GOOGLE_SA_KEY;
    delete segreti.QUIZ_FOGLIO_ID;
  }
}

describe('partita in diretta', () => {
  it('giocatore, regia e proiettore: risposta nascosta fino alla rivelazione, punti dal server, risultati salvati', async () => {
    const id = await partitaAperta(direttivo);
    const cookie = cookieQuiz(await accedi(CODICE));
    expect((await apri(`${QUIZ}/api/quiz/partite/${id}/ws`, { ws: true })).status).toBe(401);
    expect((await apri(`${QUIZ}/api/quiz/admin/partite/${id}/ws`, { cookie, ws: true })).status).toBe(401);

    const regia = await collega(`${QUIZ}/api/quiz/admin/partite/${id}/ws`, direttivo);
    const schermo = await collega(`${QUIZ}/api/quiz/partite/${id}/ws?ruolo=schermo`, cookie);
    const tel = await collega(`${QUIZ}/api/quiz/partite/${id}/ws`, cookie);

    tel.manda({
      tipo: 'entra',
      nome: 'Camoscio',
      avatar: 'v2:m:1:short:0:none:sun:alpino:0:1:risata:grande:2:1:mappa:vetta',
    });
    const benvenuto = await tel.aspetta((m) => m.tipo === 'benvenuto');
    expect(benvenuto).toMatchObject({ tipo: 'benvenuto', gettone: expect.stringMatching(/^[0-9a-f]{32}$/) });
    await regia.aspetta((m) => m.tipo === 'stato' && vista<VistaRegia>(m).presenti.some((p) => p.collegato));

    // la regia non può essere imitata dal telefono
    const n = tel.quanti();
    tel.manda({ tipo: 'lancia', indice: 0 });
    expect(await tel.aspetta((m) => m.tipo === 'errore', n)).toMatchObject({ testo: 'Messaggio non valido.' });

    let s = schermo.quanti();
    let t = tel.quanti();
    regia.manda({ tipo: 'lancia', indice: 0 });
    const aperta = await tel.aspetta((m) => m.tipo === 'stato' && vista<VistaGiocatore>(m).fase === 'domanda', t);
    expect(vista<VistaGiocatore>(aperta).domanda).toMatchObject({ testo: DOMANDE[0]?.testo });
    expect(vista<VistaGiocatore>(aperta).domanda?.corretta).toBeUndefined();
    const suSchermo = await schermo.aspetta(
      (m) => m.tipo === 'stato' && vista<VistaGiocatore>(m).fase === 'domanda',
      s,
    );
    expect(JSON.stringify(suSchermo)).not.toContain('Regina');

    // unico giocatore: rispondendo la domanda si rivela da sola
    t = tel.quanti();
    tel.manda({ tipo: 'rispondi', domanda: 0, scelta: 0 });
    const rivelata = await tel.aspetta((m) => m.tipo === 'stato' && vista<VistaGiocatore>(m).fase === 'rivelazione', t);
    const io = vista<VistaGiocatore>(rivelata).io;
    expect(io?.risposta?.giusta).toBe(true);
    expect(io?.punti).toBeGreaterThan(1400);
    expect(vista<VistaGiocatore>(rivelata).domanda?.corretta).toBe(0);

    // un altro telefono con lo stesso gettone ritrova lo stesso giocatore
    const altro = await collega(`${QUIZ}/api/quiz/partite/${id}/ws`, cookie);
    altro.manda({ tipo: 'entra', nome: '', avatar: '', gettone: (benvenuto as { gettone: string }).gettone });
    expect(await altro.aspetta((m) => m.tipo === 'benvenuto')).toMatchObject({
      giocatore: (benvenuto as { giocatore: string }).giocatore,
    });

    s = schermo.quanti();
    regia.manda({ tipo: 'podio' });
    const podio = await schermo.aspetta((m) => m.tipo === 'stato' && vista<VistaGiocatore>(m).fase === 'podio', s);
    expect(vista<VistaGiocatore>(podio).classifica?.[0]?.nome).toBe('Camoscio');

    const salva = await apri(`${QUIZ}/api/quiz/admin/partite/${id}/risultati`, { method: 'POST', cookie: direttivo });
    expect(await salva.json()).toMatchObject({ salvati: 1, foglio: 'non collegato' });
    const riga = await env.DB.prepare('SELECT nome, posizione, corrette FROM quiz_risultati WHERE partita_id = ?')
      .bind(id)
      .first();
    expect(riga).toEqual({ nome: 'Camoscio', posizione: 1, corrette: 1 });

    // nel foglio le righe si aggiungono: copia una volta sola anche con due "Salva" insieme, e dopo un errore si può rifare
    const salvaRisultati = async () =>
      (
        await (
          await apri(`${QUIZ}/api/quiz/admin/partite/${id}/risultati`, { method: 'POST', cookie: direttivo })
        ).json<{ foglio: string }>()
      ).foglio;
    await conFoglio(
      () => Response.json({}, { status: 500 }),
      async () => expect(await salvaRisultati()).toBe('il foglio non ha risposto'),
    );
    let copie = 0;
    await conFoglio(
      () => {
        copie++;
        return Response.json({});
      },
      async () => {
        const esiti = await Promise.all([salvaRisultati(), salvaRisultati()]);
        expect(esiti.sort()).toEqual([expect.stringMatching(/^già copiati nel foglio il/), 'ok']);
      },
    );
    expect(copie).toBe(1);

    for (const x of [regia, schermo, tel, altro]) x.chiudi();
  });

  it('un giocatore tolto riceve il messaggio e con lo stesso telefono non rientra', async () => {
    const id = await partitaAperta(direttivo);
    const cookie = cookieQuiz(await accedi(CODICE));
    const regia = await collega(`${QUIZ}/api/quiz/admin/partite/${id}/ws`, direttivo);
    const tel = await collega(`${QUIZ}/api/quiz/partite/${id}/ws`, cookie);
    tel.manda({ tipo: 'entra', nome: 'Marmotta', avatar: '' });
    const b = (await tel.aspetta((m) => m.tipo === 'benvenuto')) as { giocatore: string; gettone: string };
    regia.manda({ tipo: 'togli', giocatore: b.giocatore });
    expect(await tel.aspetta((m) => m.tipo === 'errore')).toMatchObject({
      testo: "L'organizzazione ti ha tolto dalla partita.",
    });
    const di_nuovo = await collega(`${QUIZ}/api/quiz/partite/${id}/ws`, cookie);
    di_nuovo.manda({ tipo: 'entra', nome: 'Marmotta', avatar: '', gettone: b.gettone });
    expect(await di_nuovo.aspetta((m) => m.tipo === 'errore')).toMatchObject({
      testo: 'Sei stato tolto da questa partita.',
    });
    for (const x of [regia, di_nuovo]) x.chiudi();
  });
});

// change quiz-sicuro: tentativi contati senza buchi, un giocatore per connessione e al massimo due per telefono,
// domande cambiate a partita avviata, dati cancellati con la partita
describe('quiz sicuro', () => {
  it('tanti codici sbagliati insieme non superano il limite', async () => {
    await partitaAperta(direttivo);
    await accedi('no', '198.51.100.20');
    await env.DB.prepare('UPDATE tentativi_login SET conteggio = 270 WHERE chiave = ?')
      .bind('quiz:198.51.100.20')
      .run();
    const stati = await Promise.all(
      Array.from({ length: 40 }, () => accedi('no', '198.51.100.20').then((r) => r.status)),
    );
    expect(stati.filter((s) => s === 401).length).toBeLessThanOrEqual(30);
    expect(stati.filter((s) => s === 429).length).toBeGreaterThanOrEqual(10);
  });

  it('un codice giusto non consuma i tentativi', async () => {
    await partitaAperta(direttivo);
    for (let i = 0; i < 31; i++) expect((await accedi(CODICE, '198.51.100.21')).status).toBe(200);
  });

  it('una connessione, un giocatore; dallo stesso telefono al massimo due; chi è tolto non rientra con un altro nome', async () => {
    const id = await partitaAperta(direttivo);
    const cookie = cookieQuiz(await accedi(CODICE));
    const regia = await collega(`${QUIZ}/api/quiz/admin/partite/${id}/ws`, direttivo);
    const uno = await collega(`${QUIZ}/api/quiz/partite/${id}/ws`, cookie);
    uno.manda({ tipo: 'entra', nome: 'Camoscio', avatar: '' });
    const b = (await uno.aspetta((m) => m.tipo === 'benvenuto')) as { giocatore: string };
    uno.manda({ tipo: 'entra', nome: 'Altro', avatar: '' });
    expect(await uno.aspetta((m) => m.tipo === 'errore')).toMatchObject({ testo: 'Sei già in gara.' });
    const due = await collega(`${QUIZ}/api/quiz/partite/${id}/ws`, cookie);
    due.manda({ tipo: 'entra', nome: 'Marmotta', avatar: '' });
    await due.aspetta((m) => m.tipo === 'benvenuto');
    const tre = await collega(`${QUIZ}/api/quiz/partite/${id}/ws`, cookie);
    tre.manda({ tipo: 'entra', nome: 'Stambecco', avatar: '' });
    expect(await tre.aspetta((m) => m.tipo === 'errore')).toMatchObject({
      testo: 'Da questo telefono sono già in gara 2 giocatori.',
    });
    regia.manda({ tipo: 'togli', giocatore: b.giocatore });
    await uno.aspetta((m) => m.tipo === 'errore' && m.testo.startsWith("L'organizzazione"));
    const quattro = await collega(`${QUIZ}/api/quiz/partite/${id}/ws`, cookie);
    quattro.manda({ tipo: 'entra', nome: 'Nome Nuovo', avatar: '' });
    expect(await quattro.aspetta((m) => m.tipo === 'errore')).toMatchObject({
      testo: 'Sei stato tolto da questa partita.',
    });
    for (const x of [regia, due, tre, quattro]) x.chiudi();
  });

  it('più di 100 domande: messaggio chiaro invece di un errore 500', async () => {
    const { id } = await (
      await apri(QUIZ + '/api/quiz/admin/partite', { method: 'POST', cookie: direttivo, body: { titolo: 'Prova' } })
    ).json<{ id: number }>();
    const domande = Array.from({ length: 101 }, () => DOMANDE[0]);
    const r = await apri(`${QUIZ}/api/quiz/admin/partite/${id}`, {
      method: 'PUT',
      cookie: direttivo,
      body: { titolo: 'Prova', codice: '', secondi: 20, domande },
    });
    expect(r.status).toBe(400);
    expect((await r.json<{ errore: string }>()).errore).toBe('Al massimo 100 domande per partita.');
  });

  it('domande cambiate a partita avviata: avviso, e valgono dopo Azzera', async () => {
    const id = await partitaAperta(direttivo);
    const regia = await collega(`${QUIZ}/api/quiz/admin/partite/${id}/ws`, direttivo);
    regia.manda({ tipo: 'lancia', indice: 0 });
    await regia.aspetta((m) => m.tipo === 'stato' && vista<VistaRegia>(m).fase === 'domanda');
    const nuove = [{ ...DOMANDE[0], testo: 'Domanda cambiata?' }, DOMANDE[1]];
    const r = await apri(`${QUIZ}/api/quiz/admin/partite/${id}`, {
      method: 'PUT',
      cookie: direttivo,
      body: { titolo: 'Cena 2026', codice: CODICE, secondi: 30, domande: nuove },
    });
    expect((await r.json<{ avviso?: string }>()).avviso).toContain('Azzera');
    const n = regia.quanti();
    regia.manda({ tipo: 'azzera' });
    const v = vista<VistaRegia>(
      await regia.aspetta((m) => m.tipo === 'stato' && vista<VistaRegia>(m).fase === 'attesa', n),
    );
    expect(v.domande[0]?.testo).toBe('Domanda cambiata?');
    expect(v.secondi).toBe(30);
    regia.chiudi();
  });

  it('cancellando la partita si cancellano anche giocatori e risposte del server di gioco', async () => {
    const id = await partitaAperta(direttivo);
    const cookie = cookieQuiz(await accedi(CODICE));
    const tel = await collega(`${QUIZ}/api/quiz/partite/${id}/ws`, cookie);
    tel.manda({ tipo: 'entra', nome: 'Camoscio', avatar: '' });
    await tel.aspetta((m) => m.tipo === 'benvenuto');
    tel.chiudi();
    await apri(`${QUIZ}/api/quiz/admin/partite/${id}/chiudi`, { method: 'POST', cookie: direttivo });
    const stub = env.PARTITE.get(env.PARTITE.idFromName(`partita-${id}`));
    expect(await stub.risultati()).not.toBeNull();
    expect((await apri(`${QUIZ}/api/quiz/admin/partite/${id}`, { method: 'DELETE', cookie: direttivo })).status).toBe(
      200,
    );
    expect(await stub.risultati()).toBeNull();
  });
});

describe('pulsante Quiz nel sito', () => {
  it('spento di default, lo accende solo il direttivo', async () => {
    const prima = await (
      await apri(BASE + '/api/impostazioni')
    ).json<{ quizPulsante: boolean; quizIndirizzo: string }>();
    expect(prima).toMatchObject({ quizPulsante: false, quizIndirizzo: '/quiz' });
    const socio = await creaSocio(direttivo);
    expect(
      (
        await apri(BASE + '/api/admin/impostazioni/quiz', {
          method: 'PUT',
          cookie: socio.cookie,
          body: { acceso: true },
        })
      ).status,
    ).toBe(403);
    const r = await apri(BASE + '/api/admin/impostazioni/quiz', {
      method: 'PUT',
      cookie: direttivo,
      body: { acceso: true },
    });
    expect(r.status).toBe(200);
    expect((await (await apri(BASE + '/api/impostazioni')).json<{ quizPulsante: boolean }>()).quizPulsante).toBe(true);
  });
});
