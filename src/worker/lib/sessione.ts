import type { Utente } from '../../shared/tipi';
import { etichettaDispositivo } from './dispositivo';
import { batchSe, type Condizione } from './batch';
import { utenteInterno } from './interne';
import { nuovoToken } from './password';

/**
 * Cookie della sessione. Con il prefisso __Host- il browser lo accetta solo dal sito stesso su https: un sottodominio
 * non può impostarne uno suo (change login-robusto).
 */
export const COOKIE = '__Host-tq_sessione';
/** Nome di prima, ancora usato in locale: su http://localhost il prefisso non funziona in tutti i browser. */
export const COOKIE_SEMPLICE = 'tq_sessione';
/**
 * Passaggio al nome nuovo: il vecchio vale ancora fino a NOME_VECCHIO_FINO, solo per le sessioni nate prima di
 * NOME_NUOVO_DAL, così nessuno deve rientrare. Passata la prima data si toglie la lettura anche dal codice.
 */
export const NOME_NUOVO_DAL = Date.UTC(2026, 11, 26);
export const NOME_VECCHIO_FINO = Date.UTC(2027, 0, 31);

const inLocale = (url: string): boolean => ['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname);
export const SESSIONE_GIORNI = 30;

/**
 * Valore del cookie `nome`, oppure null se manca o se ne arrivano due con lo stesso nome (change accessi-robusti).
 * Due cookie uguali vogliono dire che qualcuno ne ha impostato un altro da un sottodominio o su http: meglio nessuna
 * sessione che quella sbagliata.
 */
export function leggiCookie(req: Request, nome: string): string | null {
  const c = req.headers.get('cookie') || '';
  const trovati = [...c.matchAll(new RegExp('(?:^|;\\s*)' + nome + '=([^;]*)', 'g'))];
  if (trovati.length !== 1) return null;
  return trovati[0]?.[1] || null;
}

/** Token della sessione nel cookie, con `vecchio` se arriva ancora con il nome di prima. */
function cookieLetto(req: Request, ora = Date.now()): { token: string; vecchio: boolean } | null {
  const locale = inLocale(req.url);
  const token = leggiCookie(req, locale ? COOKIE_SEMPLICE : COOKIE);
  if (token) return { token, vecchio: false };
  const prima = !locale && ora < NOME_VECCHIO_FINO ? leggiCookie(req, COOKIE_SEMPLICE) : null;
  return prima ? { token: prima, vecchio: true } : null;
}

export const tokenSessione = (req: Request): string | null => cookieLetto(req)?.token ?? null;

/** Impronta della sessione di chi fa la richiesta, com'è salvata nel database (di una stringa vuota se non c'è). */
export const improntaSessione = (req: Request): Promise<string> => hashToken(tokenSessione(req) ?? '');

/** Cookie da togliere: quello di adesso e, sul sito, anche quello con il nome di prima. */
export const cookieCancellati = (url: string): string[] =>
  (inLocale(url) ? [COOKIE_SEMPLICE] : [COOKIE, COOKIE_SEMPLICE]).map(
    (n) => `${n}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`,
  );

/** Cookie di una sessione appena nata o rinnovata; `url` è l'indirizzo della richiesta. */
export const cookieSessione = (token: string, url: string): string =>
  `${inLocale(url) ? COOKIE_SEMPLICE : COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSIONE_GIORNI * 86400}`;
/**
 * Hash SHA-256 (esadecimale) del token del cookie: nella tabella `sessioni` si salva solo questo (change rinforzi-sicurezza).
 * Il token è di 32 byte casuali, quindi non servono salt né un hash lento.
 */
export async function hashToken(token: string): Promise<string> {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)));
  return Array.from(h, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Inattività dopo la quale una sessione scade: 30 giorni per i soci, 7 per il direttivo (change sessioni-protette). */
export const INATTIVITA = { socio: 30 * 864e5, direttivo: 7 * 864e5 } as const;
/** Per il direttivo una sessione vale al massimo 30 giorni dall'accesso, anche se usata ogni giorno. */
export const DURATA_MASSIMA_DIRETTIVO = 30 * 864e5;
/** L'ultimo uso si scrive al massimo una volta all'ora per sessione. */
export const RINNOVO_OGNI = 60 * 60 * 1000;

export interface DatiSessione {
  creata: number | null;
  ultimo_uso: number | null;
  scadenza: number;
}

/**
 * true se la sessione vale adesso per un utente con quel ruolo. Le sessioni aperte prima della change hanno
 * creata e ultimo_uso vuoti: valgono come "adesso", così nessuno viene buttato fuori al rilascio.
 */
export function sessioneValida(ruolo: string, s: DatiSessione, ora = Date.now()): boolean {
  if (s.scadenza <= ora) return false;
  if (ruolo !== 'direttivo') return true;
  return ora - (s.ultimo_uso ?? ora) < INATTIVITA.direttivo && ora - (s.creata ?? ora) < DURATA_MASSIMA_DIRETTIVO;
}

/** Nuova scadenza di una sessione appena usata. */
export function scadenzaRinnovata(ruolo: string, creata: number, ora = Date.now()): number {
  return ruolo === 'direttivo'
    ? Math.min(ora + INATTIVITA.direttivo, creata + DURATA_MASSIMA_DIRETTIVO)
    : ora + INATTIVITA.socio;
}

export interface Sessione {
  utente: Utente;
  /** rowid della sessione, per l'elenco dei dispositivi */
  id: number;
  metodo: string | null;
  /** quando è nata la sessione (ms), null per quelle aperte prima della change sessioni-protette */
  creata: number | null;
}

/**
 * Sessione valida con il suo utente, oppure null (cookie assente, sessione scaduta o inattiva, utente disattivato).
 * Usandola si rinnova: ultimo uso e scadenza si aggiornano al massimo una volta all'ora (change sessioni-protette).
 */
export async function sessioneCorrente(req: Request, env: Env): Promise<Sessione | null> {
  // richiesta interna del connettore per assistenti AI: la persona è già stata verificata dal token OAuth
  const interno = utenteInterno(req);
  if (interno !== undefined) {
    const utente = await env.DB.prepare(
      `SELECT id, email, nome, cognome, telefono, ruolo, cambio_password, quota_anno, tessera
       FROM utenti WHERE id = ? AND attivo = 1`,
    )
      .bind(interno)
      .first<Utente>();
    return utente ? { utente, id: 0, metodo: 'connettore', creata: null } : null;
  }
  const letto = cookieLetto(req);
  if (!letto) return null;
  const hash = await hashToken(letto.token);
  const ora = Date.now();
  const r = await env.DB.prepare(
    `SELECT u.id, u.email, u.nome, u.cognome, u.telefono, u.ruolo, u.cambio_password, u.quota_anno, u.tessera,
            s.rowid AS s_id, s.creata AS s_creata, s.ultimo_uso AS s_ultimo, s.scadenza AS s_scadenza, s.metodo AS s_metodo
     FROM sessioni s JOIN utenti u ON u.id = s.utente_id
     WHERE s.token = ? AND s.scadenza > ? AND u.attivo = 1`,
  )
    .bind(hash, ora)
    .first<
      Utente & {
        s_id: number;
        s_creata: number | null;
        s_ultimo: number | null;
        s_scadenza: number;
        s_metodo: string | null;
      }
    >();
  if (!r) return null;
  const { s_id, s_creata, s_ultimo, s_scadenza, s_metodo, ...utente } = r;
  // con il nome di prima valgono solo le sessioni aperte prima del passaggio
  if (letto.vecchio && (s_creata ?? 0) >= NOME_NUOVO_DAL) return null;
  if (!sessioneValida(utente.ruolo, { creata: s_creata, ultimo_uso: s_ultimo, scadenza: s_scadenza }, ora)) {
    await env.DB.prepare('DELETE FROM sessioni WHERE rowid = ?').bind(s_id).run();
    return null;
  }
  if (s_ultimo === null || ora - s_ultimo >= RINNOVO_OGNI) {
    const creata = s_creata ?? ora;
    await env.DB.prepare('UPDATE sessioni SET ultimo_uso = ?, scadenza = ?, creata = ? WHERE rowid = ?')
      .bind(ora, scadenzaRinnovata(utente.ruolo, creata, ora), creata, s_id)
      .run();
  }
  return { utente, id: s_id, metodo: s_metodo, creata: s_creata };
}

/** Utente della sessione valida, oppure null. */
export async function utenteCorrente(req: Request, env: Env): Promise<Utente | null> {
  return (await sessioneCorrente(req, env))?.utente ?? null;
}

// Limite dei tentativi con un codice (quiz, inviti): `massimo` errori ogni 15 minuti per chiave. Il login dei soci usa
// invece contaInvio, che conta ogni tentativo con un solo comando (change accessi-robusti).
export const FINESTRA = 15 * 60 * 1000;
const MASSIMO = 8;

interface Tentativi {
  conteggio: number;
  dal: number;
}

/**
 * false se la chiave ha già `massimo` errori nella finestra. Lettura e scrittura sono due comandi separati: richieste
 * in parallelo possono superare il limite di poco; dove conta si usa contaInvio.
 */
export async function puoProvare(env: Env, chiave: string, massimo = MASSIMO): Promise<boolean> {
  const r = await env.DB.prepare('SELECT conteggio, dal FROM tentativi_login WHERE chiave = ?')
    .bind(chiave)
    .first<Tentativi>();
  return !(r && Date.now() - r.dal < FINESTRA && r.conteggio >= massimo);
}

/** Conta un errore per la chiave con un solo comando; il contatore riparte da 1 quando la finestra è passata. */
export async function registraFallimento(env: Env, chiave: string): Promise<void> {
  await contaInvio(env, chiave, Number.MAX_SAFE_INTEGER, FINESTRA);
}

/**
 * Parte dell'IP che identifica una rete: l'indirizzo intero per IPv4, i primi 64 bit per IPv6, perché una sola
 * connessione ne ha milioni a disposizione (change accessi-robusti).
 */
export function chiaveIp(ip: string | null | undefined): string {
  if (!ip) return '';
  if (!ip.includes(':')) return ip;
  const gruppi = ip.toLowerCase().split('::');
  const testa = (gruppi[0] ?? '').split(':').filter(Boolean);
  const coda = gruppi.length > 1 ? (gruppi[1] ?? '').split(':').filter(Boolean) : [];
  const pieno = [...testa, ...Array<string>(Math.max(0, 8 - testa.length - coda.length)).fill('0'), ...coda];
  return pieno.slice(0, 4).join(':') + '::/64';
}

/** Indirizzo di chi fa la richiesta, per i servizi che lo vogliono intero (Turnstile). */
export const indirizzoDi = (req: Request): string | undefined => req.headers.get('cf-connecting-ip') ?? undefined;

/**
 * Rete di chi fa la richiesta, da usare in ogni contatore: con IPv6 una sola connessione ha miliardi di indirizzi
 * (change limiti-moduli-pubblici). Un test controlla che nessun altro file legga l'intestazione.
 */
export const reteDi = (req: Request): string => chiaveIp(indirizzoDi(req));

/** Finestra più lunga dei contatori in `tentativi_login`: la pulizia giornaliera cancella le righe più vecchie. */
export const FINESTRA_MASSIMA = 60 * 60 * 1000;

/**
 * Conta un invio di un modulo pubblico per la chiave (per esempio "ospite|<ip>") e dice se resta nel limite
 * (change moduli-anti-robot). Un solo comando: il contatore riparte da 1 quando la finestra è passata.
 */
export async function contaInvio(
  env: Env,
  chiave: string,
  massimo: number,
  finestra = FINESTRA_MASSIMA,
): Promise<boolean> {
  const ora = Date.now();
  const r = await env.DB.prepare(
    `INSERT INTO tentativi_login (chiave, conteggio, dal) VALUES (?1, 1, ?2)
     ON CONFLICT(chiave) DO UPDATE SET
       conteggio = CASE WHEN ?2 - dal >= ?3 THEN 1 ELSE conteggio + 1 END,
       dal = CASE WHEN ?2 - dal >= ?3 THEN ?2 ELSE dal END
     RETURNING conteggio`,
  )
    .bind(chiave, ora, finestra)
    .first<{ conteggio: number }>();
  return (r?.conteggio ?? 1) <= massimo;
}

export type MetodoLogin = 'password' | 'google';

/**
 * Crea una sessione per l'utente (login con password o con Google) e restituisce il token. Scade dopo 30 giorni di
 * inattività per i soci, 7 per il direttivo (vedi scadenzaRinnovata).
 * `se` è quello che dà diritto a entrare (password letta, Google collegato, invito): si ricontrolla nella stessa
 * transazione, e se nel frattempo è cambiato non succede niente e restituisce null (change accessi-chiusi-insieme).
 * Le istruzioni in `extra` si eseguono prima della nascita della sessione.
 * Poi registra data e metodo dell'ultimo accesso (change accessi-soci-direttivo): a parte e senza bloccare il
 * login, così una colonna mancante (ALTER TABLE non ancora eseguito) non impedisce a nessuno di entrare.
 */
export async function creaSessione(
  env: Env,
  utenteId: number,
  metodo: MetodoLogin,
  se: Condizione,
  extra: D1PreparedStatement[] = [],
  /** User-Agent del browser: se ne salva solo l'etichetta, per "Dispositivi collegati" (change sessioni-protette) */
  userAgent?: string | null,
): Promise<string | null> {
  const token = nuovoToken();
  const ora = Date.now();
  const fatto = await batchSe(env.DB, se, [
    env.DB.prepare('DELETE FROM sessioni WHERE scadenza < ?').bind(ora),
    ...extra,
    env.DB.prepare(
      'INSERT INTO sessioni (token, utente_id, scadenza, creata, ultimo_uso, dispositivo, metodo) VALUES (?,?,?,?,?,?,?)',
    ).bind(
      await hashToken(token),
      utenteId,
      ora + SESSIONE_GIORNI * 864e5,
      ora,
      ora,
      etichettaDispositivo(userAgent),
      metodo,
    ),
  ]);
  if (!fatto) return null;
  try {
    await env.DB.prepare("UPDATE utenti SET ultimo_accesso = datetime('now'), ultimo_metodo = ? WHERE id = ?")
      .bind(metodo, utenteId)
      .run();
  } catch (e) {
    // nel log solo il motivo tecnico, mai dati del socio
    console.error('ultimo accesso non registrato:', e instanceof Error ? e.message : String(e));
  }
  return token;
}
