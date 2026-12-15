// Funzioni comuni alle rotte portate in Hono (stesse regole del Worker storico src/index.js).
import type { Context } from 'hono';
import type { AppEnv } from './index';
import { utenteCorrente } from './lib/sessione';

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

/** Utente collegato con ruolo direttivo, oppure null: stesse regole di sessione dell'area (change sessioni-protette). */
export async function direttivo(c: Context<AppEnv>): Promise<{ id: number } | null> {
  const u = await utenteCorrente(c.req.raw, c.env);
  return u && u.ruolo === 'direttivo' && !u.cambio_password ? { id: u.id } : null;
}
