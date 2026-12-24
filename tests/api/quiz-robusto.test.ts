import { env, exports } from 'cloudflare:workers';
import { runInDurableObject } from 'cloudflare:test';
import { beforeEach, describe, expect, it } from 'vitest';
import type { DalServer, VistaGiocatore, VistaRegia } from '../../src/shared/quiz';
import { creaDirettivo, creaSocio, svuota } from './utenti';

// Change quiz-robusto, spec quiz-serata: telefono riconosciuto anche con un codice nuovo, permessi della regia riletti,
// codice cambiato, partita chiusa e tetti del server di gioco. Solo dati inventati.

const QUIZ = 'https://quiz.trequinti.test';
const CODICE = 'Sentiero2026';
const DOMANDE = [{ categoria: 'Prova', testo: 'Domanda di prova?', opzioni: ['Sì', 'No'], corretta: 0, nota: '' }];

function apri(
  percorso: string,
  opz: { method?: string; body?: unknown; cookie?: string; ip?: string; ws?: boolean } = {},
): Promise<Response> {
  const headers = new Headers({ 'cf-connecting-ip': opz.ip ?? '203.0.113.9' });
  if (opz.body !== undefined) headers.set('content-type', 'application/json');
  if (opz.cookie) headers.set('cookie', opz.cookie);
  if (opz.ws) headers.set('upgrade', 'websocket');
  const body = opz.body !== undefined ? JSON.stringify(opz.body) : null;
  return exports.default.fetch(new Request(QUIZ + percorso, { method: opz.method ?? 'GET', headers, body }));
}

const accedi = (codice: string, cookie?: string) =>
  apri('/api/quiz/accesso', { method: 'POST', body: { codice }, ...(cookie ? { cookie } : {}) });

async function telefono(codice = CODICE, cookie?: string): Promise<string> {
  const r = await accedi(codice, cookie);
  expect(r.status).toBe(200);
  return (r.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
}

const salva = (id: number, codice: string, titolo = 'Prova') =>
  apri(`/api/quiz/admin/partite/${id}`, {
    method: 'PUT',
    cookie: direttivo,
    body: { titolo, codice, secondi: 20, domande: DOMANDE },
  });

async function nuovaPartita(): Promise<number> {
  const r = await apri('/api/quiz/admin/partite', { method: 'POST', cookie: direttivo, body: { titolo: 'Prova' } });
  const { id } = await r.json<{ id: number }>();
  expect((await salva(id, CODICE)).status).toBe(200);
  expect((await apri(`/api/quiz/admin/partite/${id}/apri`, { method: 'POST', cookie: direttivo })).status).toBe(200);
  return id;
}

async function collega(percorso: string, cookie: string) {
  const r = await apri(percorso, { cookie, ws: true });
  expect(r.status).toBe(101);
  const ws = r.webSocket as WebSocket;
  const arrivati: DalServer[] = [];
  const attese: { prova: (m: DalServer) => boolean; fatto: (m: DalServer) => void }[] = [];
  let segno = 0;
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data as string) as DalServer;
    arrivati.push(m);
    for (const a of attese.filter((x) => x.prova(m))) {
      attese.splice(attese.indexOf(a), 1);
      a.fatto(m);
    }
  });
  /** Codice con cui il server ha chiuso. */
  const chiusa = new Promise<number>((fatto) => ws.addEventListener('close', (e) => fatto(e.code)));
  ws.accept();
  return {
    chiusa,
    grezzo: (t: string) => ws.send(t),
    manda: (m: unknown) => {
      segno = arrivati.length;
      ws.send(JSON.stringify(m));
    },
    aspetta: (prova: (m: DalServer) => boolean): Promise<DalServer> => {
      const gia = arrivati.slice(segno).find(prova);
      return gia ? Promise.resolve(gia) : new Promise((fatto) => attese.push({ prova, fatto }));
    },
    arrivati: () => arrivati,
    chiudi: () => ws.close(1000),
  };
}

type Tel = Awaited<ReturnType<typeof collega>>;
const giocatore = (id: number, cookie: string) => collega(`/api/quiz/partite/${id}/ws`, cookie);
const regiaDi = (id: number, cookie = direttivo) => collega(`/api/quiz/admin/partite/${id}/ws`, cookie);
const vista = <T>(m: DalServer): T | null => (m.tipo === 'stato' ? (m as unknown as { vista: T }).vista : null);
const errore = (m: DalServer) => m.tipo === 'errore';

async function entra(g: Awaited<ReturnType<typeof collega>>, nome: string) {
  g.manda({ tipo: 'entra', nome, avatar: '' });
  return (await g.aspetta((m) => m.tipo === 'benvenuto')) as { giocatore: string; gettone: string };
}

/** Parti interne del Durable Object usate dalle prove. */
interface Interno {
  stato: { giocatori: Record<string, { nome: string; meta: string }>; bloccati: string[] } | null;
  controllate: number;
  sessioniValide: (s: string[]) => Promise<Set<string> | null>;
  salva: () => Promise<void>;
  troppi: (legame: object) => boolean;
  diffuso: number;
}
const oggetto = (id: number) => env.PARTITE.get(env.PARTITE.idFromName(`partita-${id}`));
const dentro = <R>(id: number, f: (i: Interno, s: DurableObjectState) => R | Promise<R>) =>
  runInDurableObject(oggetto(id), (i: unknown, s) => f(i as Interno, s));
/** Come se fossero passati i 30 secondi tra un controllo e l'altro. */
const passaTempo = (id: number) => dentro(id, (i) => void (i.controllate = 0));
const nomi = (id: number) => dentro(id, (i) => Object.values(i.stato?.giocatori ?? {}).map((g) => g.nome));

let direttivo = '';
beforeEach(async () => {
  await svuota();
  direttivo = await creaDirettivo();
});

describe('telefoni', () => {
  it('chi rimette il codice resta lo stesso telefono, anche quando il codice cambia', async () => {
    const id = await nuovaPartita();
    const cookie = await telefono();
    const [uno, due] = [await giocatore(id, cookie), await giocatore(id, cookie)];
    const b = await entra(uno, 'Camoscio');
    await entra(due, 'Marmotta');
    const tre = await giocatore(id, await telefono(CODICE, cookie));
    tre.manda({ tipo: 'entra', nome: 'Stambecco', avatar: '' });
    expect(await tre.aspetta(errore)).toMatchObject({ testo: 'Da questo telefono sono già in gara 2 giocatori.' });

    const regia = await regiaDi(id);
    regia.manda({ tipo: 'togli', giocatore: b.giocatore });
    expect(await uno.chiusa).toBe(4001);
    expect((await salva(id, 'NuovoCodice')).status).toBe(200);
    const quattro = await giocatore(id, await telefono('NuovoCodice', cookie));
    quattro.manda({ tipo: 'entra', nome: 'Altro Nome', avatar: '' });
    expect(await quattro.aspetta(errore)).toMatchObject({ testo: 'Sei stato tolto da questa partita.' });
    for (const x of [regia, quattro]) x.chiudi();
  });

  it('telefoni nuovi oltre il tetto della rete: 429, chi è già entrato rientra', async () => {
    const id = await nuovaPartita();
    const cookie = await telefono();
    await env.DB.prepare("UPDATE tentativi_login SET conteggio = 150 WHERE chiave LIKE 'quiz-telefoni:%'").run();
    expect((await accedi(CODICE)).status).toBe(429);
    expect((await accedi(CODICE, cookie)).status).toBe(200);
    // la regia cambia codice e la sala torna a entrare
    await salva(id, 'NuovoCodice');
    expect((await accedi('NuovoCodice')).status).toBe(200);
  });

  it('un cookie con la firma alterata non vale come telefono conosciuto', async () => {
    const id = await nuovaPartita();
    const cookie = await telefono();
    const alterato = cookie.slice(0, -4) + (cookie.endsWith('AAAA') ? 'BBBB' : 'AAAA');
    expect((await apri(`/api/quiz/partite/${id}/ws`, { cookie: alterato, ws: true })).status).toBe(401);
  });
});

describe('permessi della regia', () => {
  it('ruolo tolto durante la partita: il comando non ha effetto e la regia si chiude', async () => {
    const id = await nuovaPartita();
    const socio = await creaSocio(direttivo, 'organizza@esempio.it');
    await env.DB.prepare('INSERT INTO quiz_organizzatori (utente_id) VALUES (?)').bind(socio.id).run();
    const regia = await regiaDi(id, socio.cookie);
    const tel = await giocatore(id, await telefono());
    await entra(tel, 'Volpe');
    // tolto direttamente dal database: nessuna rotta avvisa il server di gioco
    await env.DB.prepare('DELETE FROM quiz_organizzatori').run();
    await passaTempo(id);
    regia.manda({ tipo: 'svuota' });
    expect(await regia.chiusa).toBe(4003);
    expect(await nomi(id)).toEqual(['Volpe']);
    tel.chiudi();
  });

  it('sessione chiusa: la vista nuova non arriva più', async () => {
    const id = await nuovaPartita();
    const regia = await regiaDi(id);
    const tel = await giocatore(id, await telefono());
    await env.DB.prepare('DELETE FROM sessioni').run();
    await passaTempo(id);
    await entra(tel, 'Lepre');
    expect(await regia.chiusa).toBe(4003);
    expect(regia.arrivati().some((m) => vista<VistaRegia>(m)?.presenti.length)).toBe(false);
    tel.chiudi();
  });

  it('se il database non risponde il comando non parte, i giocatori vanno avanti', async () => {
    const id = await nuovaPartita();
    const regia = await regiaDi(id);
    await dentro(id, (i) => {
      i.controllate = 0;
      i.sessioniValide = () => Promise.resolve(null);
    });
    regia.manda({ tipo: 'lancia', indice: 0 });
    expect(await regia.aspetta(errore)).toMatchObject({ testo: 'Il comando non è partito, riprova tra poco.' });
    const tel = await giocatore(id, await telefono());
    await entra(tel, 'Riccio');
    await tel.aspetta((m) => vista<VistaGiocatore>(m)?.io?.nome === 'Riccio');
    for (const x of [regia, tel]) x.chiudi();
  });

  it('permesso tolto mentre la regia si apre: il server di gioco la rifiuta', async () => {
    const id = await nuovaPartita();
    const r = await oggetto(id).fetch('https://quiz.trequinti.test/', {
      headers: { upgrade: 'websocket', 'x-quiz-ruolo': 'regia', 'x-quiz-utente': '1', 'x-quiz-sessione': 'non-esiste' },
    });
    expect(r.status).toBe(403);
  });
});

describe('codice cambiato', () => {
  it('giocatori e proiettore escono, la regia resta, e con il codice nuovo si ritrova il giocatore', async () => {
    const id = await nuovaPartita();
    const cookie = await telefono();
    const [regia, tel] = [await regiaDi(id), await giocatore(id, cookie)];
    const schermo = await collega(`/api/quiz/partite/${id}/ws?ruolo=schermo`, cookie);
    const b = await entra(tel, 'Aquila');
    // stesso codice con altre maiuscole: nessuno esce
    expect((await salva(id, CODICE.toUpperCase())).status).toBe(200);
    tel.manda({ tipo: 'meta', testo: 'Pania' });
    await tel.aspetta((m) => vista<VistaGiocatore>(m)?.io?.meta === 'Pania');

    expect((await salva(id, 'NuovoCodice', 'Titolo nuovo')).status).toBe(200);
    expect(await tel.chiusa).toBe(4004);
    expect(await schermo.chiusa).toBe(4004);
    await regia.aspetta((m) => vista<VistaRegia>(m)?.titolo === 'Titolo nuovo');

    const di_nuovo = await giocatore(id, await telefono('NuovoCodice', cookie));
    di_nuovo.manda({ tipo: 'entra', nome: '', avatar: '', gettone: b.gettone });
    await di_nuovo.aspetta((m) => vista<VistaGiocatore>(m)?.io?.nome === 'Aquila');
    // la regia lo rivede collegato anche se non c'era niente da salvare
    await regia.aspetta((m) => vista<VistaRegia>(m)?.presenti[0]?.collegato === true);
    for (const x of [regia, di_nuovo]) x.chiudi();
  });

  it('un collegamento in arrivo con il codice di prima è rifiutato dal server di gioco', async () => {
    const id = await nuovaPartita();
    const r = await oggetto(id).fetch('https://quiz.trequinti.test/', {
      headers: {
        upgrade: 'websocket',
        'x-quiz-ruolo': 'giocatore',
        'x-quiz-dispositivo': 'a',
        'x-quiz-codice': 'vecchio',
      },
    });
    expect(r.status).toBe(401);
  });

  it('salvando una partita non iniziata chi è stato tolto resta fuori', async () => {
    const id = await nuovaPartita();
    const cookie = await telefono();
    const [regia, tel] = [await regiaDi(id), await giocatore(id, cookie)];
    const b = await entra(tel, 'Corvo');
    regia.manda({ tipo: 'togli', giocatore: b.giocatore });
    await tel.chiusa;
    expect((await salva(id, CODICE, 'Titolo corretto')).status).toBe(200);
    const di_nuovo = await giocatore(id, cookie);
    di_nuovo.manda({ tipo: 'entra', nome: 'Falco', avatar: '' });
    expect(await di_nuovo.aspetta(errore)).toMatchObject({ testo: 'Sei stato tolto da questa partita.' });
    for (const x of [regia, di_nuovo]) x.chiudi();
  });
});

describe('partita chiusa', () => {
  it('non accetta collegamenti e nessun salvataggio sposta la cancellazione; riaprendo si annulla', async () => {
    const id = await nuovaPartita();
    const tel = await giocatore(id, await telefono());
    await entra(tel, 'Tasso');
    const chiudi = () => apri(`/api/quiz/admin/partite/${id}/chiudi`, { method: 'POST', cookie: direttivo });
    expect((await chiudi()).status).toBe(200);
    expect(await tel.chiusa).toBe(4000);
    const allarme = () => dentro(id, (_, s) => s.storage.getAlarm());
    const quando = await allarme();
    expect(quando).toBeGreaterThan(Date.now() + 29 * 86_400_000);
    await dentro(id, (i) => i.salva());
    expect(await allarme()).toBe(quando);
    const codice = await dentro(id, (_, s) => s.storage.get<string>('codice'));
    const r = await oggetto(id).fetch('https://quiz.trequinti.test/', {
      headers: { upgrade: 'websocket', 'x-quiz-ruolo': 'giocatore', 'x-quiz-codice': codice ?? '' },
    });
    expect(r.status).toBe(409);

    expect((await apri(`/api/quiz/admin/partite/${id}/apri`, { method: 'POST', cookie: direttivo })).status).toBe(200);
    expect(await allarme()).toBeNull();
    const di_nuovo = await giocatore(id, await telefono());
    await entra(di_nuovo, 'Ghiro');
    di_nuovo.chiudi();
  });
});

describe('tetti', () => {
  it('al settimo collegamento dello stesso telefono si chiude il più vecchio', async () => {
    const id = await nuovaPartita();
    const cookie = await telefono();
    const primo = await giocatore(id, cookie);
    const altri = [];
    for (let i = 0; i < 6; i++) altri.push(await giocatore(id, cookie));
    expect(await primo.chiusa).toBe(4005);
    await entra(altri[5] as (typeof altri)[number], 'Faina');
    for (const x of altri) x.chiudi();
  });

  it('messaggio troppo lungo: il collegamento si chiude', async () => {
    const id = await nuovaPartita();
    const tel = await giocatore(id, await telefono());
    tel.grezzo('x'.repeat(4001));
    expect(await tel.chiusa).toBe(1009);
  });

  it('i messaggi si contano per telefono, non per collegamento', async () => {
    const id = await nuovaPartita();
    await dentro(id, (i) => {
      const collegamento = (dispositivo: string) => ({ ruolo: 'giocatore', dispositivo, dal: Math.random() });
      // undici messaggi nello stesso istante, ognuno da un collegamento diverso dello stesso telefono
      const esiti = Array.from({ length: 11 }, () => i.troppi(collegamento('uno')));
      expect(esiti.filter(Boolean).length).toBe(1);
      expect(esiti[10]).toBe(true);
      expect(i.troppi(collegamento('due'))).toBe(false);
    });
  });
});

// Change quiz-sala-piena, spec quiz-serata "Sala piena" e "Apertura e chiusura senza stati a metà".
describe('sala piena', () => {
  it('chi risponde lo vede subito, agli altri i conteggi arrivano insieme e la rivelazione non aspetta', async () => {
    const id = await nuovaPartita();
    const regia = await regiaDi(id);
    const sala = [];
    for (let i = 0; i < 4; i++) sala.push(await giocatore(id, await telefono()));
    for (const [i, g] of sala.entries()) await entra(g, `Escursionista ${i}`);
    const [uno, due, tre, quattro] = sala as [Tel, Tel, Tel, Tel];
    // un secondo invio a tutti nello stesso mezzo secondo si rimanda
    await dentro(id, (i) => void (i.diffuso = 0));
    regia.manda({ tipo: 'lancia', indice: 0 });
    for (const g of sala) await g.aspetta((m) => vista<VistaGiocatore>(m)?.fase === 'domanda');
    const primaDi = quattro.arrivati().length;
    const mia = (g: Tel) => g.aspetta((m) => vista<VistaGiocatore>(m)?.io?.risposta?.scelta === 0);
    for (const g of [uno, due, tre]) {
      g.manda({ tipo: 'rispondi', domanda: 0, scelta: 0 });
      await mia(g);
    }
    await quattro.aspetta((m) => vista<VistaGiocatore>(m)?.risposteDate === 3);
    expect(quattro.arrivati().length - primaDi).toBeLessThan(3);
    const aTutti = await dentro(id, (i) => i.diffuso);
    quattro.manda({ tipo: 'rispondi', domanda: 0, scelta: 1 });
    await uno.aspetta((m) => vista<VistaGiocatore>(m)?.fase === 'rivelazione');
    expect((await dentro(id, (i) => i.diffuso)) - aTutti).toBeLessThan(400);
    for (const x of [regia, ...sala]) x.chiudi();
  });
});

describe('apertura che si ferma a metà', () => {
  it('se il database rifiuta, la partita non risulta aperta e la cancellazione dei dati resta in programma', async () => {
    const id = await nuovaPartita();
    await apri(`/api/quiz/admin/partite/${id}/chiudi`, { method: 'POST', cookie: direttivo });
    await env.DB.prepare(
      "CREATE TRIGGER ferma BEFORE UPDATE ON quiz_partite WHEN NEW.stato = 'aperta' BEGIN SELECT RAISE(ABORT, 'prova'); END",
    ).run();
    const riapri = () => apri(`/api/quiz/admin/partite/${id}/apri`, { method: 'POST', cookie: direttivo });
    try {
      expect((await riapri()).status).toBe(500);
    } finally {
      await env.DB.prepare('DROP TRIGGER ferma').run();
    }
    expect(await dentro(id, (_, s) => s.storage.getAlarm())).toBeGreaterThan(Date.now() + 29 * 86_400_000);
    expect((await accedi(CODICE)).status).toBe(503);
    expect((await riapri()).status).toBe(200);
    expect(await dentro(id, (_, s) => s.storage.getAlarm())).toBeNull();
  });
});
