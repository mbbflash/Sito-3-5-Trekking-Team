// Funzioni comuni alle rotte portate in Hono (stesse regole del Worker storico src/index.js).
import type { Context } from 'hono';
import type { AppEnv } from './index';

export { emailValida, testo } from '../shared/testo';

export const errore = (
  c: Context<AppEnv>,
  msg: string,
  status: 400 | 401 | 403 | 404 | 413 | 429 | 500 = 400,
  campo?: string,
) => c.json(campo ? { errore: msg, campo } : { errore: msg }, status, { 'cache-control': 'no-store' });

/**
 * Protezione CSRF: una richiesta che modifica passa se la sua intestazione Origin è quella del sito. Senza Origin
 * passa solo se il browser non dice che arriva da un altro sito (Sec-Fetch-Site), così restano possibili i client
 * senza browser e i browser vecchi, che non mandano nessuna delle due (change accessi-robusti).
 */
export function stessaOrigine(c: Context<AppEnv>): boolean {
  const origine = c.req.header('origin');
  if (origine) return origine === new URL(c.req.url).origin;
  const sito = c.req.header('sec-fetch-site');
  return !sito || sito === 'same-origin' || sito === 'none';
}
