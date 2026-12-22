import { leggiModulo, MAX_JSON } from './corpo';
import type { MiddlewareHandler } from 'hono';
import type { AppEnv } from '../app';
import { suDominioQuiz } from '../quiz/rotte';
import { cookieTemporaneo } from './firma';
import { paginaBeta } from './pagina-beta';
import { leggiCookie } from './sessione';

// Avviso "Vetta in costruzione" davanti al sito in prova, con un pulsante OK e nessuna parola segreta
// (change beta-avviso-costruzione, spec piattaforma-sicurezza; prima c'era la parola, change beta-parola-segreta).
//
// L'avviso si mostra solo alle pagine aperte dal browser: API e file rispondono come sempre.
// Il cookie dice soltanto "avviso già visto" e non protegge nulla, per questo non è firmato.
//
// Interruttore, in ordine:
// 1. la scheda "Sito" del foglio soci, copiata nella tabella impostazioni dalla sincronizzazione (chiave beta_protezione);
// 2. senza quella riga, acceso se sul Worker c'è ancora il secret BETA_PAROLA o BETA_PASSWORD.

/**
 * Percorsi che la pagina dell'avviso usa (logo, caratteri) o che il browser chiede da solo (manifest), più quelli del
 * connettore per assistenti AI (change connettore-mcp-direttivo), che chiamano server e app, non persone: li protegge
 * OAuth, e la pagina di collegamento sta comunque nell'area soci.
 */
export const PERCORSI_LIBERI = ['/img/', '/fonts/', '/manifest.webmanifest', '/mcp', '/.well-known/', '/oauth/'];
/** Indirizzo del pulsante OK della pagina "Vetta in costruzione". */
export const PERCORSO_SBLOCCO = '/accesso-beta';
export const COOKIE_BETA = 'tq_beta';
const GIORNI = 30;
/** Per quanto ogni istanza del Worker tiene in memoria l'interruttore letto dal database. */
const CACHE_MS = 30_000;

const libero = (percorso: string): boolean =>
  PERCORSI_LIBERI.some((p) => (p.endsWith('/') ? percorso.startsWith(p) : percorso === p));

let cache: { attivo: boolean; quando: number; chiave: string } | null = null;

/** Da chiamare quando cambiano le impostazioni (sincronizzazione del foglio) e nei test. */
export function azzeraCacheBeta(): void {
  cache = null;
}

async function avvisoAcceso(env: Env): Promise<boolean> {
  const riserva = env.BETA_PAROLA || env.BETA_PASSWORD || '';
  if (cache && cache.chiave === riserva && Date.now() - cache.quando < CACHE_MS) return cache.attivo;
  const riga = await env.DB.prepare("SELECT valore FROM impostazioni WHERE chiave = 'beta_protezione'").first<{
    valore: string;
  }>();
  const attivo = riga ? riga.valore !== '0' : !!riserva;
  cache = { attivo, quando: Date.now(), chiave: riserva };
  return attivo;
}

/** Solo percorsi di questo sito: niente "//altro.sito" o "/\altro.sito". */
export function ritornoSicuro(valore: unknown): string {
  if (typeof valore !== 'string' || valore.length > 500) return '/';
  if (!valore.startsWith('/') || valore.startsWith('//') || valore.startsWith('/\\')) return '/';
  if (valore === PERCORSO_SBLOCCO || [...valore].some((ch) => ch.charCodeAt(0) < 32)) return '/';
  return valore;
}

const INTESTAZIONI_PAGINA = {
  'content-type': 'text/html; charset=utf-8',
  'cache-control': 'no-store',
  'x-robots-tag': 'noindex',
  'x-frame-options': 'DENY',
  'content-security-policy':
    "default-src 'none'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
};

/** Richiesta del browser che si aspetta una pagina (non un'API, non un file). */
const navigazione = (metodo: string, percorso: string): boolean =>
  (metodo === 'GET' || metodo === 'HEAD') && !percorso.startsWith('/api/') && !/\.[a-z0-9]+$/i.test(percorso);

export const protezioneBeta: MiddlewareHandler<AppEnv> = async (c, next) => {
  const percorso = c.req.path;
  // il dominio del quiz ha il suo codice della serata (change quiz-annuale)
  if (libero(percorso) || suDominioQuiz(c.req.url)) return next();
  if (!(await avvisoAcceso(c.env))) return next();

  const url = new URL(c.req.url);
  if (percorso === PERCORSO_SBLOCCO && c.req.method === 'POST') return entra(c.req.raw, url);
  if (navigazione(c.req.method, percorso) && !leggiCookie(c.req.raw, COOKIE_BETA))
    return new Response(paginaBeta(url.pathname + url.search), { status: 200, headers: INTESTAZIONI_PAGINA });

  await next();
  // la risposta può avere intestazioni immutabili (per esempio da ASSETS): in quel caso si copia
  try {
    c.res.headers.set('x-robots-tag', 'noindex');
  } catch {
    c.res = new Response(c.res.body, c.res);
    c.res.headers.set('x-robots-tag', 'noindex');
  }
};

/** Pulsante OK: cookie "avviso visto" e ritorno alla pagina chiesta. */
async function entra(req: Request, url: URL): Promise<Response> {
  const origine = req.headers.get('origin');
  if (origine && origine !== url.origin) return new Response('Origine non valida', { status: 403 });
  let ritorno = '/';
  try {
    ritorno = ritornoSicuro((await leggiModulo(req, MAX_JSON)).get('ritorno'));
  } catch {
    // modulo illeggibile: si entra dalla pagina iniziale
  }
  return new Response(null, {
    status: 303,
    headers: {
      location: ritorno,
      'set-cookie': cookieTemporaneo(COOKIE_BETA, 'visto', GIORNI * 24 * 3600),
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex',
    },
  });
}
