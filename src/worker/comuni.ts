// Funzioni comuni alle rotte portate in Hono (stesse regole del Worker storico src/index.js).
import type { Context } from 'hono';
import type { AppEnv } from './index';
import { hashToken } from './lib/sessione';

/** Testo pulito e limitato, come `testo()` del Worker storico. */
export const testo = (v: unknown, max = 500): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export const emailValida = (e: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length < 200;

export const errore = (
  c: Context<AppEnv>,
  msg: string,
  status: 400 | 401 | 403 | 404 | 413 | 429 | 500 = 400,
  campo?: string,
) => c.json(campo ? { errore: msg, campo } : { errore: msg }, status, { 'cache-control': 'no-store' });

/** Protezione CSRF: le richieste che modificano devono arrivare dallo stesso sito. */
export function stessaOrigine(c: Context<AppEnv>): boolean {
  const origine = c.req.header('origin');
  return !origine || origine === new URL(c.req.url).origin;
}

/** Utente collegato con ruolo direttivo, oppure null (stessa query del Worker storico). */
export async function direttivo(c: Context<AppEnv>): Promise<{ id: number } | null> {
  const m = (c.req.header('cookie') ?? '').match(/(?:^|; )tq_sessione=([^;]+)/);
  if (!m) return null;
  const u = await c.env.DB.prepare(
    `SELECT u.id, u.ruolo, u.cambio_password FROM sessioni s JOIN utenti u ON u.id = s.utente_id
     WHERE s.token = ? AND s.scadenza > ? AND u.attivo = 1`,
  )
    .bind(await hashToken(m[1] ?? ''), Date.now())
    .first<{ id: number; ruolo: string; cambio_password: number }>();
  return u && u.ruolo === 'direttivo' && !u.cambio_password ? { id: u.id } : null;
}
