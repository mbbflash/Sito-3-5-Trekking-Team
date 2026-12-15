import type { Utente } from '../../shared/tipi';
import { etichettaDispositivo } from './dispositivo';
import { nuovoToken } from './password';

export const COOKIE = 'tq_sessione';
export const SESSIONE_GIORNI = 30;

export function leggiCookie(req: Request, nome: string): string | null {
  const c = req.headers.get('cookie') || '';
  const m = c.match(new RegExp('(?:^|; )' + nome + '=([^;]+)'));
  return m?.[1] ?? null;
}

export const cookieSessione = (token: string): string =>
  `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSIONE_GIORNI * 86400}`;
/**
 * Hash SHA-256 (esadecimale) del token del cookie: nella tabella `sessioni` si salva solo questo (change rinforzi-sicurezza).
 * Il token è di 32 byte casuali, quindi non servono salt né un hash lento.
 */
export async function hashToken(token: string): Promise<string> {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)));
  return Array.from(h, (b) => b.toString(16).padStart(2, '0')).join('');
}

export const cookieCancellato = `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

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
}

/**
 * Sessione valida con il suo utente, oppure null (cookie assente, sessione scaduta o inattiva, utente disattivato).
 * Usandola si rinnova: ultimo uso e scadenza si aggiornano al massimo una volta all'ora (change sessioni-protette).
 */
export async function sessioneCorrente(req: Request, env: Env): Promise<Sessione | null> {
  const token = leggiCookie(req, COOKIE);
  if (!token) return null;
  const hash = await hashToken(token);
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
  return { utente, id: s_id, metodo: s_metodo };
}

/** Utente della sessione valida, oppure null. */
export async function utenteCorrente(req: Request, env: Env): Promise<Utente | null> {
  return (await sessioneCorrente(req, env))?.utente ?? null;
}

// Limite tentativi: 8 tentativi falliti ogni 15 minuti per IP+email.
export const FINESTRA = 15 * 60 * 1000;
const MASSIMO = 8;

interface Tentativi {
  conteggio: number;
  dal: number;
}

/** false se la chiave ha già `massimo` errori nella finestra (8 per il login dei soci, di più per il quiz). */
export async function puoProvare(env: Env, chiave: string, massimo = MASSIMO): Promise<boolean> {
  const r = await env.DB.prepare('SELECT conteggio, dal FROM tentativi_login WHERE chiave = ?')
    .bind(chiave)
    .first<Tentativi>();
  return !(r && Date.now() - r.dal < FINESTRA && r.conteggio >= massimo);
}

export async function registraFallimento(env: Env, chiave: string): Promise<void> {
  const ora = Date.now();
  const r = await env.DB.prepare('SELECT conteggio, dal FROM tentativi_login WHERE chiave = ?')
    .bind(chiave)
    .first<Tentativi>();
  if (!r || ora - r.dal >= FINESTRA) {
    await env.DB.prepare('INSERT OR REPLACE INTO tentativi_login (chiave, conteggio, dal) VALUES (?, 1, ?)')
      .bind(chiave, ora)
      .run();
  } else {
    await env.DB.prepare('UPDATE tentativi_login SET conteggio = conteggio + 1 WHERE chiave = ?').bind(chiave).run();
  }
}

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
 * Crea una sessione di 30 giorni per l'utente (login con password o con Google) e restituisce il token.
 * Poi registra data e metodo dell'ultimo accesso (change accessi-soci-direttivo): a parte e senza bloccare il
 * login, così una colonna mancante (ALTER TABLE non ancora eseguito) non impedisce a nessuno di entrare.
 */
export async function creaSessione(
  env: Env,
  utenteId: number,
  metodo: MetodoLogin,
  extra: D1PreparedStatement[] = [],
  /** User-Agent del browser: se ne salva solo l'etichetta, per "Dispositivi collegati" (change sessioni-protette) */
  userAgent?: string | null,
): Promise<string> {
  const token = nuovoToken();
  const ora = Date.now();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessioni WHERE scadenza < ?').bind(ora),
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
    ...extra,
  ]);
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
