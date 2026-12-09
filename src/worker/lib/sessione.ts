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
    .bind(token, Date.now())
    .first<Utente>();
}

// Limite tentativi: 8 tentativi falliti ogni 15 minuti per IP+email.
const FINESTRA = 15 * 60 * 1000;
const MASSIMO = 8;

interface Tentativi {
  conteggio: number;
  dal: number;
}

export async function puoProvare(env: Env, chiave: string): Promise<boolean> {
  const r = await env.DB.prepare('SELECT conteggio, dal FROM tentativi_login WHERE chiave = ?')
    .bind(chiave)
    .first<Tentativi>();
  return !(r && Date.now() - r.dal < FINESTRA && r.conteggio >= MASSIMO);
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

/** Crea una sessione di 30 giorni per l'utente (login con password o con Google) e restituisce il token. */
export async function creaSessione(env: Env, utenteId: number, extra: D1PreparedStatement[] = []): Promise<string> {
  const token = nuovoToken();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessioni WHERE scadenza < ?').bind(Date.now()),
    env.DB.prepare('INSERT INTO sessioni (token, utente_id, scadenza) VALUES (?,?,?)').bind(
      token,
      utenteId,
      Date.now() + SESSIONE_GIORNI * 864e5,
    ),
    ...extra,
  ]);
  return token;
}
