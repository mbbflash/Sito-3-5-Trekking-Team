import type { MiddlewareHandler } from 'hono';
import {
  CODICE_MIN,
  codiceNormale,
  domandaNonValida,
  limitaSecondi,
  MAX_DOMANDE,
  partitaQuizZ,
  type Domanda,
} from '../../shared/quiz';
import { corpoGrezzo, idDa, leggi, type App, type AppEnv, type Ctx } from '../app';
import { testo } from '../comuni';
import { chiaveFirma, chiaviVerifica, cookieTemporaneo, cookieVia, firma, verifica } from '../lib/firma';
import { MAX_JSON_GESTIONE } from '../lib/corpo';
import { errore, json } from '../lib/risposte';
import { leggiFunzioni } from '../funzioni';
import { utentePerEmail } from '../persone';
import { impostazioniPagamenti } from '../rinnovi';
import { FINESTRA, contaInvio, improntaSessione, leggiCookie, reteDi, utenteCorrente } from '../lib/sessione';
import {
  SCHEDA_DOMANDE,
  aggiungiRisultati,
  configFoglioQuiz,
  leggiDomande,
  righeRisultati,
  scriviDomande,
} from './foglio';
import {
  INTESTAZIONE_CODICE,
  INTESTAZIONE_DISPOSITIVO,
  INTESTAZIONE_RUOLO,
  INTESTAZIONE_SESSIONE,
  INTESTAZIONE_UTENTE,
} from './partita';
import { decorazioneDiOggi } from '../stagioni';

// Quiz della serata (change quiz-annuale, spec quiz-serata). Sul dominio quiz.trequintitrekking.it il Worker serve
// solo il quiz; sugli altri indirizzi le pagine sono sotto /quiz. Le API sono sempre /api/quiz/...

export const COOKIE_QUIZ = 'tq_quiz';
const DURATA = 24 * 60 * 60;
/** Codici sbagliati ammessi da una rete in 15 minuti: alla cena tutta la sala esce dallo stesso indirizzo del locale. */
const MASSIMO_ERRORI = 300;
/** Telefoni nuovi ammessi da una rete in un'ora con lo stesso codice: più dei posti di una partita (change quiz-robusto). */
const MASSIMO_TELEFONI = 150;
const ID = ':id{[0-9]+}';

/** Il dominio del quiz è ogni host che inizia con "quiz.". */
export const suDominioQuiz = (indirizzo: string): boolean => new URL(indirizzo).hostname.startsWith('quiz.');

/** Indirizzo del quiz per il pulsante del sito: il dominio vero in produzione, /quiz altrove. */
export const indirizzoQuiz = (indirizzo: string): string =>
  new URL(indirizzo).hostname.endsWith('trequintitrekking.it') ? 'https://quiz.trequintitrekking.it' : '/quiz';

// Solo risorse proprie: niente Firebase, niente CDN (requisito "Nessuna risorsa esterna").
const CSP_QUIZ = [
  "default-src 'self'",
  `script-src 'self'${import.meta.env.DEV ? " 'unsafe-inline'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

/** Percorsi delle pagine del quiz: sul suo dominio dalla radice, altrove sotto /quiz. */
const PAGINA_DOMINIO = /^\/(schermo|admin(\/.*)?)?$/;
const PAGINA_ALTROVE = /^\/quiz(\/(schermo|admin(\/.*)?)?)?\/?$/;

async function pagina(c: Ctx): Promise<Response> {
  // si chiede l'indirizzo senza .html, che gli assets altrimenti reindirizzerebbero
  const r = await c.env.ASSETS.fetch(new URL('/quiz', c.req.url));
  return new Response(r.body, {
    status: r.ok ? 200 : r.status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'content-security-policy': CSP_QUIZ,
      'x-frame-options': 'DENY',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex',
    },
  });
}

/** Sul dominio del quiz passano solo pagine, API del quiz, login del sito e file del build. Prima della protezione beta. */
export const dominioQuiz: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (!suDominioQuiz(c.req.url)) return next();
  const p = c.req.path;
  const lettura = c.req.method === 'GET' || c.req.method === 'HEAD';
  if (
    p.startsWith('/api/quiz/') ||
    ['/api/login', '/api/logout', '/api/me', '/api/auth/google', '/api/auth/google/callback'].includes(p)
  )
    return next();
  if (lettura && PAGINA_DOMINIO.test(p)) return pagina(c);
  if (lettura && /^\/(assets|img|fonts)\//.test(p)) return c.env.ASSETS.fetch(c.req.raw);
  // in `vite dev` i moduli arrivano da Vite
  if (import.meta.env.DEV && lettura && /^\/(@|src\/|node_modules\/)/.test(p)) return next();
  return errore('Non trovato', 404);
};

// ----- partite e codice della serata -----

interface RigaPartita {
  id: number;
  titolo: string;
  codice: string;
  secondi: number;
  stato: 'bozza' | 'aperta' | 'chiusa';
  creata: string;
}

const partitaAperta = (env: Env) =>
  env.DB.prepare("SELECT * FROM quiz_partite WHERE stato = 'aperta' ORDER BY id DESC LIMIT 1").first<RigaPartita>();

/**
 * Contenuto del cookie: `d` identificativo casuale del telefono, `p` partita, `c` impronta del codice. La firma non dipende
 * dal codice, così quando il codice cambia l'accesso decade ma il telefono si riconosce ancora (change quiz-robusto).
 */
type DatiCookie = { d: string; p: number; c: string };

const chiaveCookie = (chiave: string | null): string => `quiz:${chiave ?? ''}`;

async function leggiTelefono(c: Ctx): Promise<DatiCookie | null> {
  const chiavi = chiaviVerifica(c.env);
  const dati = await verifica<DatiCookie>(
    (chiavi.length ? chiavi : [null]).map(chiaveCookie),
    'quiz',
    leggiCookie(c.req.raw, COOKIE_QUIZ),
  );
  return dati && /^[0-9a-f]{16}$/.test(dati.d) ? dati : null;
}

/** Partita aperta a cui la richiesta ha accesso con il cookie del codice di adesso, oppure null. */
async function accessoValido(c: Ctx): Promise<(RigaPartita & { dispositivo: string; impronta: string }) | null> {
  const p = await partitaAperta(c.env);
  if (!p?.codice) return null;
  const [dati, impronta] = await Promise.all([leggiTelefono(c), improntaCodice(p)]);
  return dati?.p === p.id && dati.c === impronta ? { ...p, dispositivo: dati.d, impronta } : null;
}

const sha256 = (t: string): Promise<ArrayBuffer> => crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));

const esadecimale = (byte: Uint8Array): string => Array.from(byte, (x) => x.toString(16).padStart(2, '0')).join('');

/** Riconosce il codice di una partita senza scriverlo in chiaro nel cookie o nel Durable Object. */
const improntaCodice = async (p: Pick<RigaPartita, 'id' | 'codice'>): Promise<string> =>
  esadecimale(new Uint8Array(await sha256(`${p.id}:${codiceNormale(p.codice)}`)));

const stub = (env: Env, id: number) => env.PARTITE.get(env.PARTITE.idFromName(`partita-${id}`));

/** Passa il WebSocket al Durable Object con il ruolo (e telefono e codice, o utente e sessione) già verificati dal Worker. */
function versoPartita(
  c: Ctx,
  id: number,
  ruolo: 'giocatore' | 'schermo' | 'regia',
  chi: { dispositivo: string; codice: string } | { utente: number; sessione: string },
): Promise<Response> | Response {
  if (c.req.header('upgrade') !== 'websocket') return errore('Serve un WebSocket.', 426);
  const origine = c.req.header('origin');
  if (origine && origine !== new URL(c.req.url).origin) return errore('Origine non valida', 403);
  const headers = new Headers(c.req.raw.headers);
  headers.set(INTESTAZIONE_RUOLO, ruolo);
  // le intestazioni interne arrivano solo da qui, mai dal browser
  for (const nome of [INTESTAZIONE_DISPOSITIVO, INTESTAZIONE_CODICE, INTESTAZIONE_UTENTE, INTESTAZIONE_SESSIONE])
    headers.delete(nome);
  if ('utente' in chi) {
    headers.set(INTESTAZIONE_UTENTE, String(chi.utente));
    headers.set(INTESTAZIONE_SESSIONE, chi.sessione);
  } else {
    headers.set(INTESTAZIONE_DISPOSITIVO, chi.dispositivo);
    headers.set(INTESTAZIONE_CODICE, chi.codice);
  }
  return stub(c.env, id).fetch(new Request(c.req.url, { headers }));
}

async function domandeDi(env: Env, id: number): Promise<Domanda[]> {
  const { results } = await env.DB.prepare(
    'SELECT categoria, testo, opzioni, corretta, nota FROM quiz_domande WHERE partita_id = ? ORDER BY ordine',
  )
    .bind(id)
    .all<{ categoria: string; testo: string; opzioni: string; corretta: number; nota: string }>();
  return results.map((d) => ({ ...d, opzioni: JSON.parse(d.opzioni) as string[] }));
}

const sostituisciDomande = (env: Env, id: number, domande: Domanda[]) =>
  env.DB.batch([
    env.DB.prepare('DELETE FROM quiz_domande WHERE partita_id = ?').bind(id),
    ...domande.map((d, i) =>
      env.DB.prepare(
        'INSERT INTO quiz_domande (partita_id, ordine, categoria, testo, opzioni, corretta, nota) VALUES (?,?,?,?,?,?,?)',
      ).bind(id, i, d.categoria, d.testo, JSON.stringify(d.opzioni), d.corretta, d.nota),
    ),
  ]);

/**
 * Partita già aperta: porta nella stanza titolo, tempo, domande e codice salvati. Se è iniziata restano quelli in gioco e
 * restituisce l'avviso per chi conduce.
 */
async function aggiornaStanza(env: Env, p: RigaPartita): Promise<{ avviso?: string }> {
  if (p.stato !== 'aperta') return {};
  // codice diverso da prima: giocatori e proiettore escono e rimettono quello nuovo
  const codice = await improntaCodice(p);
  const { avviata } = await stub(env, p.id).prepara(p.id, p.titolo, p.secondi, await domandeDi(env, p.id), codice);
  // a partita iniziata domande e tempo nuovi valgono da "Azzera" (o "Svuota"), che li ricarica
  return avviata
    ? {
        avviso: 'Partita salvata. È già iniziata: le domande e il tempo nuovi valgono dopo "Azzera" nella regia.',
      }
    : {};
}

const controllaDomande = (domande: Domanda[]): string | null =>
  domande.map((d, i) => domandaNonValida(d, i + 1)).find((e) => e !== null) ?? null;

const SENZA_FOGLIO =
  'Foglio non collegato: servono i secret QUIZ_FOGLIO_ID, GOOGLE_SA_EMAIL e GOOGLE_SA_KEY (vedi docs/quiz/LEGGIMI.md).';

/** Registrate prima del login del sito: giocatori, proiettore e area amministrativa (che controlla da sé l'accesso). */
export function rotteQuiz(app: App): void {
  // sugli altri indirizzi le pagine del quiz stanno sotto /quiz
  app.on(['GET', 'HEAD'], '/quiz/*', async (c, next) => (PAGINA_ALTROVE.test(c.req.path) ? pagina(c) : next()));
  app.on(['GET', 'HEAD'], '/quiz', (c) => pagina(c));

  // pulsante "Quiz" nel sito (spec sito-pubblico)
  app.get('/api/impostazioni', async (c) => {
    const r = await c.env.DB.prepare("SELECT valore FROM impostazioni WHERE chiave = 'quiz_pulsante'").first<{
      valore: string;
    }>();
    // change funzioni-attivabili: anche gli interruttori delle funzioni non essenziali; nome paypal.me solo con
    // PayPal acceso (change rinnovo-con-ricevuta)
    const [funzioni, pag, decorazione] = await Promise.all([
      leggiFunzioni(c.env.DB),
      impostazioniPagamenti(c.env.DB),
      decorazioneDiOggi(c.env.DB),
    ]);
    // decorazione di stagione del giorno (change tema-stagionale): solo la chiave, il calendario resta sul server
    const stagione = funzioni.stagioni ? decorazione : null;
    return json(
      {
        quizPulsante: r?.valore === '1',
        quizIndirizzo: indirizzoQuiz(c.req.url),
        funzioni,
        paypal: pag.paypal,
        stagione,
      },
      200,
      { 'cache-control': 'public, max-age=60' },
    );
  });

  app.get('/api/quiz/partita', async (c) => {
    const p = await partitaAperta(c.env);
    if (!p) return errore('Nessun quiz in corso.', 404);
    return json({ id: p.id, titolo: p.titolo, accesso: (await accessoValido(c)) !== null });
  });

  app.post('/api/quiz/accesso', async (c) => {
    const p = await partitaAperta(c.env);
    if (!p?.codice) return errore('Nessun quiz in corso.', 503);
    const tentativi = 'quiz:' + reteDi(c.req.raw);
    // il tentativo si conta prima di confrontare il codice, con un solo comando: tante richieste insieme non
    // superano il limite; un codice giusto restituisce il tentativo
    if (!(await contaInvio(c.env, tentativi, MASSIMO_ERRORI, FINESTRA)))
      return errore('Troppi tentativi, riprova tra poco.', 429);
    const scritto = codiceNormale(testo((await corpoGrezzo(c)).codice, 100));
    const [atteso, arrivato] = await Promise.all([sha256(codiceNormale(p.codice)), sha256(scritto)]);
    if (!scritto || !crypto.subtle.timingSafeEqual(atteso, arrivato))
      return errore('Codice sbagliato: chiedilo agli organizzatori.', 401);
    await c.env.DB.prepare('UPDATE tentativi_login SET conteggio = conteggio - 1 WHERE chiave = ? AND conteggio > 0')
      .bind(tentativi)
      .run();
    // identificativo casuale del telefono: limita i giocatori per telefono (change quiz-sicuro). Chi ne ha già uno lo tiene
    const impronta = await improntaCodice(p);
    let d = (await leggiTelefono(c))?.d;
    if (!d) {
      // il conto è legato al codice: quando la regia lo cambia si riparte da zero
      if (!(await contaInvio(c.env, `quiz-telefoni:${impronta.slice(0, 16)}|${reteDi(c.req.raw)}`, MASSIMO_TELEFONI)))
        return errore('Troppi telefoni nuovi da questa rete, riprova più tardi.', 429);
      d = esadecimale(crypto.getRandomValues(new Uint8Array(8)));
    }
    const valore = await firma(chiaveCookie(chiaveFirma(c.env)), 'quiz', { p: p.id, d, c: impronta }, DURATA);
    return json({ ok: true, id: p.id, titolo: p.titolo }, 200, {
      'set-cookie': cookieTemporaneo(COOKIE_QUIZ, valore, DURATA),
    });
  });

  app.post('/api/quiz/uscita', () => json({ ok: true }, 200, { 'set-cookie': cookieVia(COOKIE_QUIZ) }));

  app.get(`/api/quiz/partite/${ID}/ws`, async (c) => {
    const p = await accessoValido(c);
    if (!p || p.id !== idDa(c)) return errore('Serve il codice della serata.', 401);
    return c.req.query('ruolo') === 'schermo'
      ? versoPartita(c, p.id, 'schermo', { dispositivo: p.dispositivo, codice: p.impronta })
      : versoPartita(c, p.id, 'giocatore', { dispositivo: p.dispositivo, codice: p.impronta });
  });

  // ----- area amministrativa: direttivo e organizzatori nominati -----
  app.use('/api/quiz/admin/*', async (c, next) => {
    const io = await utenteCorrente(c.req.raw, c.env);
    if (!io) return errore('Accesso richiesto.', 401);
    if (io.cambio_password) return errore('Cambia prima la password dal sito.', 403);
    if (io.ruolo !== 'direttivo') {
      const org = await c.env.DB.prepare('SELECT 1 AS si FROM quiz_organizzatori WHERE utente_id = ?')
        .bind(io.id)
        .first();
      if (!org) return errore('Non sei tra gli organizzatori del quiz.', 403);
    }
    c.set('io', io);
    await next();
  });

  app.get('/api/quiz/admin/io', (c) =>
    json({
      nome: c.var.io.nome,
      cognome: c.var.io.cognome,
      direttivo: c.var.io.ruolo === 'direttivo',
      foglio: configFoglioQuiz(c.env) !== null,
    }),
  );

  app.get('/api/quiz/admin/partite', async (c) => {
    const { results } = await c.env.DB.prepare(
      `SELECT p.*, (SELECT COUNT(*) FROM quiz_domande d WHERE d.partita_id = p.id) AS domande
       FROM quiz_partite p ORDER BY p.id DESC`,
    ).all<RigaPartita & { domande: number }>();
    return json(results);
  });

  app.post('/api/quiz/admin/partite', async (c) => {
    const b = await leggi(c, partitaQuizZ, MAX_JSON_GESTIONE);
    if (!b.titolo) return errore('Scrivi il titolo della partita.');
    if (b.codice && b.codice.length < CODICE_MIN) return errore(`Il codice deve avere almeno ${CODICE_MIN} caratteri.`);
    const r = await c.env.DB.prepare('INSERT INTO quiz_partite (titolo, codice, secondi) VALUES (?,?,?) RETURNING id')
      .bind(b.titolo, b.codice, limitaSecondi(b.secondi))
      .first<{ id: number }>();
    return json({ id: r?.id });
  });

  const leggiPartita = (env: Env, id: number) =>
    env.DB.prepare('SELECT * FROM quiz_partite WHERE id = ?').bind(id).first<RigaPartita>();

  app.get(`/api/quiz/admin/partite/${ID}`, async (c) => {
    const p = await leggiPartita(c.env, idDa(c));
    if (!p) return errore('Partita non trovata.', 404);
    return json({ ...p, domande: await domandeDi(c.env, p.id) });
  });

  app.put(`/api/quiz/admin/partite/${ID}`, async (c) => {
    const p = await leggiPartita(c.env, idDa(c));
    if (!p) return errore('Partita non trovata.', 404);
    const b = await leggi(c, partitaQuizZ, MAX_JSON_GESTIONE);
    if (!b.titolo) return errore('Scrivi il titolo della partita.');
    if (b.domande && b.domande.length > MAX_DOMANDE) return errore(`Al massimo ${MAX_DOMANDE} domande per partita.`);
    if (b.codice.length < CODICE_MIN && (b.codice || p.stato === 'aperta'))
      return errore(`Il codice deve avere almeno ${CODICE_MIN} caratteri.`);
    if (b.domande) {
      const e = controllaDomande(b.domande);
      if (e) return errore(e);
      await sostituisciDomande(c.env, p.id, b.domande);
    }
    await c.env.DB.prepare('UPDATE quiz_partite SET titolo = ?, codice = ?, secondi = ? WHERE id = ?')
      .bind(b.titolo, b.codice, limitaSecondi(b.secondi), p.id)
      .run();
    const nuova = { ...p, titolo: b.titolo, codice: b.codice, secondi: limitaSecondi(b.secondi) };
    return json({ ok: true, ...(await aggiornaStanza(c.env, nuova)) });
  });

  app.delete(`/api/quiz/admin/partite/${ID}`, async (c) => {
    const p = await leggiPartita(c.env, idDa(c));
    if (!p) return errore('Partita non trovata.', 404);
    if (p.stato === 'aperta') return errore('Chiudi prima la partita.', 409);
    // giocatori, mete e risposte nel Durable Object si cancellano con la partita (informativa del quiz)
    await stub(c.env, p.id).cancella();
    await c.env.DB.batch([
      c.env.DB.prepare('DELETE FROM quiz_domande WHERE partita_id = ?').bind(p.id),
      c.env.DB.prepare('DELETE FROM quiz_risultati WHERE partita_id = ?').bind(p.id),
      c.env.DB.prepare('DELETE FROM quiz_partite WHERE id = ?').bind(p.id),
    ]);
    return json({ ok: true });
  });

  app.post(`/api/quiz/admin/partite/${ID}/apri`, async (c) => {
    const p = await leggiPartita(c.env, idDa(c));
    if (!p) return errore('Partita non trovata.', 404);
    if (p.codice.length < CODICE_MIN) return errore('Scrivi prima il codice della serata.');
    const domande = await domandeDi(c.env, p.id);
    if (domande.length === 0) return errore('Aggiungi almeno una domanda.');
    // una sola partita aperta: l'altra si chiude e i suoi giocatori escono
    const { results: altre } = await c.env.DB.prepare("SELECT id FROM quiz_partite WHERE stato = 'aperta' AND id != ?")
      .bind(p.id)
      .all<{ id: number }>();
    // prima il server di gioco, poi il database: se qualcosa non risponde la partita non risulta aperta senza esserlo, e
    // premendo di nuovo "Apri" si riparte da capo (change quiz-sala-piena)
    const gioco = stub(c.env, p.id);
    await gioco.prepara(p.id, p.titolo, p.secondi, domande, await improntaCodice(p));
    try {
      await Promise.all(altre.map((a) => stub(c.env, a.id).chiudi()));
      await c.env.DB.batch([
        c.env.DB.prepare("UPDATE quiz_partite SET stato = 'chiusa' WHERE stato = 'aperta' AND id != ?").bind(p.id),
        c.env.DB.prepare("UPDATE quiz_partite SET stato = 'aperta' WHERE id = ?").bind(p.id),
      ]);
    } catch (e) {
      // se era chiusa torna chiusa, con la cancellazione dei dati in programma
      if (p.stato !== 'aperta') await gioco.chiudi();
      throw e;
    }
    return json({ ok: true });
  });

  app.post(`/api/quiz/admin/partite/${ID}/chiudi`, async (c) => {
    const p = await leggiPartita(c.env, idDa(c));
    if (!p) return errore('Partita non trovata.', 404);
    // prima il server di gioco: se si ferma a metà il pulsante "Chiudi" c'è ancora e si riprova
    await stub(c.env, p.id).chiudi();
    await c.env.DB.prepare("UPDATE quiz_partite SET stato = 'chiusa' WHERE id = ?").bind(p.id).run();
    return json({ ok: true });
  });

  app.get(`/api/quiz/admin/partite/${ID}/ws`, async (c) => {
    const p = await leggiPartita(c.env, idDa(c));
    if (!p) return errore('Partita non trovata.', 404);
    if (p.stato !== 'aperta') return errore('Apri prima la partita.', 409);
    return versoPartita(c, p.id, 'regia', { utente: c.var.io.id, sessione: await improntaSessione(c.req.raw) });
  });

  app.post(`/api/quiz/admin/partite/${ID}/risultati`, async (c) => {
    const p = await leggiPartita(c.env, idDa(c));
    if (!p) return errore('Partita non trovata.', 404);
    const r = await stub(c.env, p.id).risultati();
    if (!r || r.classifica.length === 0) return errore('Nessun risultato da salvare.');
    const premio = (id: string) => r.riconoscimenti.find((x) => x.giocatore === id)?.titolo ?? '';
    await c.env.DB.batch([
      c.env.DB.prepare('DELETE FROM quiz_risultati WHERE partita_id = ?').bind(p.id),
      ...r.classifica.map((g) =>
        c.env.DB.prepare(
          'INSERT INTO quiz_risultati (partita_id, posizione, nome, punti, corrette, risposte, riconoscimento, meta) VALUES (?,?,?,?,?,?,?,?)',
        ).bind(p.id, g.posizione, g.nome, g.punti, g.corrette, g.risposte, premio(g.id), r.mete[g.id] ?? ''),
      ),
    ]);
    const cfg = configFoglioQuiz(c.env);
    let foglio = 'non collegato';
    // nel foglio le righe si aggiungono: una partita si copia una volta sola, un secondo "Salva" aggiorna solo il
    // database (in D1 le righe si sostituiscono)
    const segno = `quiz_foglio_copiato:${p.id}`;
    const copiata = await c.env.DB.prepare('SELECT valore FROM impostazioni WHERE chiave = ?')
      .bind(segno)
      .first<{ valore: string }>();
    if (cfg && copiata) foglio = `già copiati nel foglio il ${copiata.valore}`;
    else if (cfg) {
      const data = new Date().toLocaleDateString('it-IT', { timeZone: 'Europe/Rome' });
      try {
        await aggiungiRisultati(cfg, righeRisultati(data, p.titolo, r.classifica, r.riconoscimenti, r.mete));
        foglio = 'ok';
        await c.env.DB.prepare(
          "INSERT INTO impostazioni (chiave, valore, aggiornato) VALUES (?, ?, datetime('now')) ON CONFLICT(chiave) DO NOTHING",
        )
          .bind(segno, data)
          .run();
      } catch (e) {
        foglio = e instanceof Error ? e.message : 'errore';
      }
    }
    return json({ salvati: r.classifica.length, foglio });
  });

  app.post(`/api/quiz/admin/partite/${ID}/foglio/carica`, async (c) => {
    const p = await leggiPartita(c.env, idDa(c));
    if (!p) return errore('Partita non trovata.', 404);
    const cfg = configFoglioQuiz(c.env);
    if (!cfg) return errore(SENZA_FOGLIO, 503);
    let domande: Domanda[];
    try {
      domande = await leggiDomande(cfg);
    } catch (e) {
      return errore(e instanceof Error ? e.message : 'Foglio non raggiungibile.', 502);
    }
    if (domande.length === 0) return errore(`Nella scheda ${SCHEDA_DOMANDE} del foglio non ci sono domande.`);
    if (domande.length > MAX_DOMANDE)
      return errore(`Nella scheda ${SCHEDA_DOMANDE} ci sono ${domande.length} domande: al massimo ${MAX_DOMANDE}.`);
    const e = controllaDomande(domande);
    if (e) return errore(`${e} (scheda ${SCHEDA_DOMANDE} del foglio)`);
    await sostituisciDomande(c.env, p.id, domande);
    // la stanza già aperta gioca le domande nuove (change quiz-senza-intoppi)
    return json({ domande: domande.length, ...(await aggiornaStanza(c.env, p)) });
  });

  app.post(`/api/quiz/admin/partite/${ID}/foglio/salva`, async (c) => {
    const p = await leggiPartita(c.env, idDa(c));
    if (!p) return errore('Partita non trovata.', 404);
    const cfg = configFoglioQuiz(c.env);
    if (!cfg) return errore(SENZA_FOGLIO, 503);
    const domande = await domandeDi(c.env, p.id);
    try {
      await scriviDomande(cfg, domande);
    } catch (e) {
      return errore(e instanceof Error ? e.message : 'Foglio non raggiungibile.', 502);
    }
    return json({ domande: domande.length });
  });

  // ----- organizzatori: li nomina solo il direttivo -----
  app.use('/api/quiz/admin/organizzatori/*', async (c, next) =>
    c.var.io.ruolo === 'direttivo' ? next() : errore('Riservato al direttivo.', 403),
  );
  app.use('/api/quiz/admin/organizzatori', async (c, next) =>
    c.var.io.ruolo === 'direttivo' ? next() : errore('Riservato al direttivo.', 403),
  );

  app.get('/api/quiz/admin/organizzatori', async (c) => {
    const { results } = await c.env.DB.prepare(
      `SELECT u.id, u.nome, u.cognome, u.email, o.dal FROM quiz_organizzatori o JOIN utenti u ON u.id = o.utente_id
       ORDER BY u.cognome, u.nome`,
    ).all();
    return json(results);
  });

  app.post('/api/quiz/admin/organizzatori', async (c) => {
    const email = testo((await corpoGrezzo(c)).email, 200).toLowerCase();
    // anche con una email secondaria della persona (change persone-email-ruoli)
    const uid = await utentePerEmail(c.env.DB, email);
    const u = uid
      ? await c.env.DB.prepare('SELECT id, ruolo FROM utenti WHERE id = ? AND attivo = 1')
          .bind(uid)
          .first<{ id: number; ruolo: string }>()
      : null;
    if (!u) return errore('Nessun socio attivo con questa email.', 404);
    if (u.ruolo === 'direttivo') return errore('Il direttivo entra già nell’area amministrativa.');
    await c.env.DB.prepare('INSERT OR IGNORE INTO quiz_organizzatori (utente_id) VALUES (?)').bind(u.id).run();
    return json({ ok: true });
  });

  app.delete(`/api/quiz/admin/organizzatori/${ID}`, async (c) => {
    await c.env.DB.prepare('DELETE FROM quiz_organizzatori WHERE utente_id = ?').bind(idDa(c)).run();
    // la regia che aveva aperta si chiude subito
    const aperta = await partitaAperta(c.env);
    if (aperta) await stub(c.env, aperta.id).chiudiRegia(idDa(c));
    return json({ ok: true });
  });

  app.all('/api/quiz/*', () => errore('Non trovato', 404));
}

/** Interruttore del pulsante Quiz (spec gestione-direttivo): dopo il controllo del ruolo direttivo. */
export function rotteImpostazioniQuiz(app: App): void {
  app.put('/api/admin/impostazioni/quiz', async (c) => {
    const acceso = Boolean((await corpoGrezzo(c)).acceso);
    await c.env.DB.prepare(
      `INSERT INTO impostazioni (chiave, valore, aggiornato) VALUES ('quiz_pulsante', ?, datetime('now'))
       ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore, aggiornato = excluded.aggiornato`,
    )
      .bind(acceso ? '1' : '0')
      .run();
    return json({ quizPulsante: acceso });
  });
}
