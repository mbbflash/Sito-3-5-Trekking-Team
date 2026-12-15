import type { Utente } from '../../shared/tipi';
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

/** Utente della sessione valida, oppure null (cookie assente, sessione scaduta, utente disattivato). */
export async function utenteCorrente(req: Request, env: Env): Promise<Utente | null> {
  const token = leggiCookie(req, COOKIE);
  if (!token) return null;
  return env.DB.prepare(
    `SELECT u.id, u.email, u.nome, u.cognome, u.telefono, u.ruolo, u.cambio_password, u.quota_anno, u.tessera
     FROM sessioni s JOIN utenti u ON u.id = s.utente_id
     WHERE s.token = ? AND s.scadenza > ? AND u.attivo = 1`,
  )
    .bind(await hashToken(token), Date.now())
    .first<Utente>();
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
): Promise<string> {
  const token = nuovoToken();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessioni WHERE scadenza < ?').bind(Date.now()),
    env.DB.prepare('INSERT INTO sessioni (token, utente_id, scadenza) VALUES (?,?,?)').bind(
      await hashToken(token),
      utenteId,
      Date.now() + SESSIONE_GIORNI * 864e5,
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
