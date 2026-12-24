import type { MetodiAccesso } from '../../shared/tipi';
import type { App, Ctx } from '../app';
import { chiaveFirma, chiaviVerifica, cookieTemporaneo, cookieVia, firma, verifica } from '../lib/firma';
import {
  casualeUrl,
  googleConfigurato,
  scambiaCodice,
  urlAutorizzazione,
  verificaIdToken,
  type IdentitaGoogle,
} from '../lib/google';
import { COOKIE_INVITO, invitoUsabile, invitoValido, PERCORSO_PRIMO_ACCESSO, usaInvito } from '../inviti';
import { chiudiAccessi, googleCollegato } from '../lib/accessi';
import { batchSe, tutte, type Condizione } from '../lib/batch';
import { json } from '../lib/risposte';
import { emailAltre, utentePerEmail } from '../persone';
import { cookieSessione, creaSessione, leggiCookie, sessioneCorrente } from '../lib/sessione';

// Spec autenticazione e adesione-soci, change accesso-google: avvio del flusso, ritorno da Google e
// dati per precompilare il modulo di adesione. Ogni esito torna al sito con un codice nell'URL,
// mai con dati personali.

export const COOKIE_OAUTH = 'tq_oauth';
export const COOKIE_ADESIONE = 'tq_google_adesione';
export const COOKIE_RECENTE = 'tq_google_recente';
const DURATA_OAUTH = 600;
const DURATA_ADESIONE = 900;
export const DURATA_RECENTE = 600;
/** Per collegare Google la sessione deve essere nata da al massimo 15 minuti (change accessi-robusti). */
export const ACCESSO_RECENTE_COLLEGA = 15 * 60 * 1000;

type Scopo = 'login' | 'adesione' | 'collega' | 'quiz' | 'invito';
interface StatoOAuth extends Record<string, unknown> {
  state: string;
  nonce: string;
  verificatore: string;
  scopo: Scopo;
  uid?: number;
  /** invito di primo accesso da usare al ritorno (scopo 'invito', change email-primo-accesso) */
  invito?: number;
}
/** Dati Google per il modulo di adesione (email solo se verificata da Google). */
export interface DatiAdesione extends Record<string, unknown> {
  sub: string;
  email: string | null;
  nome: string;
  cognome: string;
}

// indirizzi del frontend a cui torna ogni esito
const AREA = '/area';
const PROFILO = '/area/profilo';
const ADESIONE = '/associazione';
/** Area amministrativa del quiz (change quiz-annuale): `/admin` sul dominio del quiz, `/quiz/admin` sugli altri. */
const adminQuiz = (url: string): string => (new URL(url).hostname.startsWith('quiz.') ? '/admin' : '/quiz/admin');

function vai(c: Ctx, percorso: string, cookie: string[] = []): Response {
  const h = new Headers({ location: new URL(percorso, c.req.url).toString(), 'cache-control': 'no-store' });
  for (const x of cookie) h.append('set-cookie', x);
  return new Response(null, { status: 302, headers: h });
}

const conEsito = (base: string, esito: string): string => `${base}?accesso=${esito}`;

/** Metodi di accesso di un utente: password sì o no, account Google collegati, email secondarie. */
export async function metodiAccesso(env: Env, utenteId: number): Promise<MetodiAccesso> {
  const [r, { results }, altre] = await Promise.all([
    env.DB.prepare('SELECT ha_password FROM utenti WHERE id = ?').bind(utenteId).first<{ ha_password: number }>(),
    env.DB.prepare("SELECT id, email FROM accessi_esterni WHERE utente_id = ? AND provider = 'google' ORDER BY id")
      .bind(utenteId)
      .all<{ id: number; email: string | null }>(),
    emailAltre(env.DB, utenteId),
  ]);
  const google = results.map((g) => g.email ?? '');
  return {
    password: !!r?.ha_password,
    google: google.length ? (google[0] ?? '') : null,
    google_tutti: google,
    google_elenco: results.map((g) => ({ id: g.id, email: g.email ?? '' })),
    email_altre: altre,
  };
}

/** Account Google che una persona può avere al massimo (change persone-email-ruoli). */
export const MAX_GOOGLE = 5;

async function cookieRecente(segreto: string, uid: number): Promise<string> {
  return cookieTemporaneo(COOKIE_RECENTE, await firma(segreto, 'recente', { uid }, DURATA_RECENTE), DURATA_RECENTE);
}

export function rotteGoogle(app: App): void {
  // avvio: stato, nonce e verificatore PKCE in un cookie firmato di 10 minuti, poi su Google
  app.get('/api/auth/google', async (c) => {
    const segreto = chiaveFirma(c.env);
    const s = c.req.query('scopo');
    const scopo: Scopo = s === 'adesione' || s === 'collega' || s === 'quiz' || s === 'invito' ? s : 'login';
    const ritorno =
      scopo === 'collega'
        ? PROFILO
        : scopo === 'adesione'
          ? ADESIONE
          : scopo === 'quiz'
            ? adminQuiz(c.req.url)
            : scopo === 'invito'
              ? PERCORSO_PRIMO_ACCESSO
              : AREA;
    if (!googleConfigurato(c.env) || !segreto) return vai(c, conEsito(ritorno, 'non-disponibile'));
    let uid: number | undefined;
    if (scopo === 'collega') {
      // collegare un account Google lascia entrare per sempre: serve un accesso fatto da poco, non una sessione
      // qualsiasi, e non vale con la password temporanea (change accessi-robusti)
      const s = await sessioneCorrente(c.req.raw, c.env);
      if (!s || s.utente.cambio_password) return vai(c, conEsito(AREA, 'errore'));
      if (Date.now() - (s.creata ?? 0) > ACCESSO_RECENTE_COLLEGA) return vai(c, conEsito(PROFILO, 'riaccedi'));
      uid = s.utente.id;
    }
    // dal link dell'email: l'invito arriva dal cookie firmato lasciato dalla pagina /primo-accesso
    let invito: number | undefined;
    if (scopo === 'invito') {
      const v = await verifica<{ invito: number }>(
        chiaviVerifica(c.env),
        'invito',
        leggiCookie(c.req.raw, COOKIE_INVITO),
      );
      if (!v || typeof v.invito !== 'number') return vai(c, conEsito(PERCORSO_PRIMO_ACCESSO, 'invito-scaduto'));
      invito = v.invito;
    }
    const stato: StatoOAuth = {
      state: casualeUrl(),
      nonce: casualeUrl(),
      verificatore: casualeUrl(),
      scopo,
      uid,
      invito,
    };
    const valore = await firma(segreto, 'oauth', stato, DURATA_OAUTH);
    return vai(c, await urlAutorizzazione(c.env, c.req.url, stato), [
      cookieTemporaneo(COOKIE_OAUTH, valore, DURATA_OAUTH),
    ]);
  });

  app.get('/api/auth/google/callback', async (c) => {
    const segreto = chiaveFirma(c.env);
    const via = cookieVia(COOKIE_OAUTH);
    const stato = segreto
      ? await verifica<StatoOAuth>(chiaviVerifica(c.env), 'oauth', leggiCookie(c.req.raw, COOKIE_OAUTH))
      : null;
    const base =
      stato?.scopo === 'quiz' ? adminQuiz(c.req.url) : stato?.scopo === 'invito' ? PERCORSO_PRIMO_ACCESSO : AREA;
    if (!googleConfigurato(c.env) || !segreto) return vai(c, conEsito(base, 'non-disponibile'), [via]);
    const ritorno = stato?.scopo === 'collega' ? PROFILO : base;
    if (c.req.query('error')) return vai(c, conEsito(ritorno, 'annullato'), [via]);
    const codice = c.req.query('code');
    // state diverso da quello avviato da questo browser: risposta manomessa, nessuna sessione
    if (!stato || !codice || c.req.query('state') !== stato.state) return vai(c, conEsito(base, 'errore'), [via]);
    const token = await scambiaCodice(c.env, c.req.url, codice, stato.verificatore);
    const id = token ? await verificaIdToken(c.env, token, stato.nonce) : null;
    if (!id) return vai(c, conEsito(ritorno, 'errore'), [via]);

    if (stato.scopo === 'collega') return collega(c, segreto, stato, id, via);
    if (stato.scopo === 'invito') return primoAccesso(c, segreto, stato, id, via);
    return accedi(c, segreto, stato.scopo, id, via);
  });

  // dati Google firmati per precompilare il modulo di adesione (il cookie è HttpOnly)
  app.get('/api/auth/google/adesione', async (c) => {
    const chiavi = chiaviVerifica(c.env);
    const d = chiavi.length
      ? await verifica<DatiAdesione>(chiavi, 'adesione', leggiCookie(c.req.raw, COOKIE_ADESIONE))
      : null;
    return json({ dati: d ? { nome: d.nome, cognome: d.cognome, email: d.email } : null });
  });

  // "Non sono io" nel modulo: su un dispositivo condiviso i dati possono essere di chi l'ha usato prima
  app.delete('/api/auth/google/adesione', () => json({ ok: true }, 200, { 'set-cookie': cookieVia(COOKIE_ADESIONE) }));
}

async function collega(c: Ctx, segreto: string, stato: StatoOAuth, id: IdentitaGoogle, via: string) {
  const s = await sessioneCorrente(c.req.raw, c.env);
  const io = s?.utente;
  if (!s || !io || io.id !== stato.uid || io.cambio_password) return vai(c, conEsito(AREA, 'errore'), [via]);
  const gia = await c.env.DB.prepare("SELECT utente_id FROM accessi_esterni WHERE provider = 'google' AND soggetto = ?")
    .bind(id.sub)
    .first<{ utente_id: number }>();
  if (gia && gia.utente_id !== io.id) return vai(c, conEsito(PROFILO, 'google-gia-usato'), [via]);
  if (!gia) {
    // un account in più, non al posto di quelli che ci sono (change persone-email-ruoli)
    const n = await c.env.DB.prepare(
      "SELECT COUNT(*) AS n FROM accessi_esterni WHERE utente_id = ? AND provider = 'google'",
    )
      .bind(io.id)
      .first<{ n: number }>();
    if ((n?.n ?? 0) >= MAX_GOOGLE) return vai(c, conEsito(PROFILO, 'google-troppi'), [via]);
    // la sessione deve esserci ancora: se nel frattempo il direttivo ha chiuso gli accessi, non si collega niente
    const fatto = await batchSe(
      c.env.DB,
      { sql: 'EXISTS (SELECT 1 FROM sessioni WHERE rowid = ? AND utente_id = ?)', valori: [s.id, io.id] },
      [
        c.env.DB.prepare(
          "INSERT INTO accessi_esterni (utente_id, provider, soggetto, email) VALUES (?, 'google', ?, ?)",
        ).bind(io.id, id.sub, id.email),
        c.env.DB.prepare('UPDATE utenti SET google_auto = 1 WHERE id = ?').bind(io.id),
      ],
    );
    if (!fatto) return vai(c, conEsito(AREA, 'errore'), [via]);
  }
  return vai(c, conEsito(PROFILO, 'google-collegato'), [via, await cookieRecente(segreto, io.id)]);
}

/**
 * Primo accesso dal link dell'email (change email-primo-accesso): collega questo account Google al socio
 * dell'invito anche con un'email diversa, perché il link prova che la casella del socio è sua.
 */
async function primoAccesso(c: Ctx, segreto: string, stato: StatoOAuth, id: IdentitaGoogle, via: string) {
  const viaInvito = cookieVia(COOKIE_INVITO);
  const inv = stato.invito ? await invitoUsabile(c.env, stato.invito) : null;
  if (!stato.invito || !inv) return vai(c, conEsito(PERCORSO_PRIMO_ACCESSO, 'invito-scaduto'), [via, viaInvito]);
  const gia = await c.env.DB.prepare("SELECT utente_id FROM accessi_esterni WHERE provider = 'google' AND soggetto = ?")
    .bind(id.sub)
    .first<{ utente_id: number }>();
  // l'invito resta valido: il socio può riprovare con un altro account o scegliere la password
  if (gia && gia.utente_id !== inv.utente) return vai(c, conEsito(PERCORSO_PRIMO_ACCESSO, 'google-gia-usato'), [via]);
  // tutto insieme, solo se l'invito vale ancora: si consuma, si chiudono gli accessi vecchi (per esempio una sessione
  // con la password temporanea) e nasce la sessione nuova
  const token = await creaSessione(
    c.env,
    inv.utente,
    'google',
    tutte(invitoValido(stato.invito, inv.utente), {
      sql: "NOT EXISTS (SELECT 1 FROM accessi_esterni WHERE provider = 'google' AND soggetto = ? AND utente_id != ?)",
      valori: [id.sub, inv.utente],
    }),
    [
      usaInvito(c.env.DB, stato.invito),
      ...chiudiAccessi(c.env.DB, inv.utente, { inviti: true, assistenti: true }),
      // si aggiunge agli account Google che la persona ha già (change persone-email-ruoli)
      c.env.DB.prepare(
        "INSERT OR IGNORE INTO accessi_esterni (utente_id, provider, soggetto, email) VALUES (?, 'google', ?, ?)",
      ).bind(inv.utente, id.sub, id.email),
      // la password temporanea mai usata smette di valere, come nel primo accesso con Google
      c.env.DB.prepare('UPDATE utenti SET cambio_password = 0, ha_password = 0, google_auto = 1 WHERE id = ?').bind(
        inv.utente,
      ),
    ],
    c.req.header('user-agent'),
  );
  if (!token) return vai(c, conEsito(PERCORSO_PRIMO_ACCESSO, 'invito-scaduto'), [via, viaInvito]);
  return vai(c, conEsito(AREA, 'collegato'), [
    via,
    viaInvito,
    cookieSessione(token, c.req.url),
    await cookieRecente(segreto, inv.utente),
  ]);
}

async function accedi(c: Ctx, segreto: string, scopo: Scopo, id: IdentitaGoogle, via: string) {
  // dal quiz si torna sempre all'area amministrativa, che controlla da sé direttivo e organizzatori
  const areaRitorno = scopo === 'quiz' ? adminQuiz(c.req.url) : AREA;
  const entra = async (uid: number, percorso: string, se: Condizione, extra: D1PreparedStatement[] = []) => {
    // chi ha ancora solo la password temporanea (per esempio un socio creato dal foglio soci, che non l'ha mai
    // ricevuta) entra con Google senza doverla cambiare: la temporanea smette di valere e dal Profilo può
    // impostare una password sua entro 10 minuti
    const temporanea = c.env.DB.prepare(
      'UPDATE utenti SET cambio_password = 0, ha_password = 0 WHERE id = ? AND cambio_password = 1',
    ).bind(uid);
    const token = await creaSessione(c.env, uid, 'google', se, [...extra, temporanea], c.req.header('user-agent'));
    // tra la lettura e l'accesso il direttivo ha tolto il collegamento o disattivato la persona
    if (!token) return vai(c, conEsito(areaRitorno, 'errore'), [via]);
    return vai(c, percorso, [via, cookieSessione(token, c.req.url), await cookieRecente(segreto, uid)]);
  };

  // account Google già collegato
  const collegato = await c.env.DB.prepare(
    `SELECT u.id, u.attivo FROM accessi_esterni a JOIN utenti u ON u.id = a.utente_id
     WHERE a.provider = 'google' AND a.soggetto = ?`,
  )
    .bind(id.sub)
    .first<{ id: number; attivo: number }>();
  if (collegato) {
    if (!collegato.attivo) return vai(c, conEsito(areaRitorno, 'negato'), [via]);
    return entra(collegato.id, areaRitorno, googleCollegato(collegato.id, id.sub));
  }

  // collegamento automatico solo con email di Gmail o Google Workspace, verificata e uguale a una email della persona, principale o
  // secondaria (change persone-email-ruoli); si aggiunge agli account Google che ha già, tranne se uno ha la stessa email
  if (id.email && id.email_verificata) {
    const uid = await utentePerEmail(c.env.DB, id.email);
    const u = uid
      ? await c.env.DB.prepare(
          `SELECT u.id, u.attivo, u.google_auto, (SELECT COUNT(*) FROM accessi_esterni a WHERE a.utente_id = u.id AND a.provider = 'google'
             AND lower(a.email) = ?) AS stessa,
             (SELECT COUNT(*) FROM accessi_esterni a WHERE a.utente_id = u.id AND a.provider = 'google') AS quanti
           FROM utenti u WHERE u.id = ?`,
        )
          .bind(id.email.toLowerCase(), uid)
          .first<{ id: number; attivo: number; google_auto: number; stessa: number; quanti: number }>()
      : null;
    if (u && !u.attivo) return vai(c, conEsito(areaRitorno, 'negato'), [via]);
    if (u && (u.stessa || u.quanti >= MAX_GOOGLE)) return vai(c, conEsito(areaRitorno, 'altro-google'), [via]);
    // il collegamento è stato tolto apposta: si rimette solo dal Profilo o con un invito (change accessi-chiusi-insieme)
    if (u && !u.google_auto) return vai(c, conEsito(areaRitorno, 'google-spento'), [via]);
    // una casella non gestita da Google può essere passata ad altri dopo la verifica: serve un altro accesso prima
    if (u && !id.email_google) return vai(c, conEsito(areaRitorno, 'google-da-collegare'), [via]);
    if (u) {
      const email = id.email.toLowerCase();
      const ancoraSua: Condizione = {
        sql: `EXISTS (SELECT 1 FROM utenti WHERE id = ?1 AND attivo = 1 AND google_auto = 1 AND (lower(email) = ?2
              OR EXISTS (SELECT 1 FROM email_utenti WHERE utente_id = ?1 AND email = ?2)))`,
        valori: [u.id, email],
      };
      return entra(u.id, conEsito(areaRitorno, 'collegato'), ancoraSua, [
        c.env.DB.prepare(
          "INSERT INTO accessi_esterni (utente_id, provider, soggetto, email) VALUES (?, 'google', ?, ?)",
        ).bind(u.id, id.sub, id.email),
      ]);
    }
  }

  // richiesta di adesione ancora da approvare
  const attesa = await c.env.DB.prepare(
    `SELECT id FROM richieste WHERE stato = 'nuova' AND (google_sub = ? OR (? = 1 AND lower(email) = ?))`,
  )
    .bind(id.sub, id.email_verificata ? 1 : 0, id.email ?? '')
    .first();
  if (attesa) return vai(c, conEsito(areaRitorno, 'in-attesa'), [via]);
  if (scopo === 'quiz') return vai(c, conEsito(areaRitorno, 'non-socio'), [via]);

  // non socio: modulo di adesione precompilato
  const dati: DatiAdesione = {
    sub: id.sub,
    email: id.email_verificata ? id.email : null,
    nome: id.nome,
    cognome: id.cognome,
  };
  const valore = await firma(segreto, 'adesione', dati, DURATA_ADESIONE);
  return vai(c, conEsito(ADESIONE, scopo === 'adesione' ? 'google' : 'non-socio') + '#adesione', [
    via,
    cookieTemporaneo(COOKIE_ADESIONE, valore, DURATA_ADESIONE),
  ]);
}
