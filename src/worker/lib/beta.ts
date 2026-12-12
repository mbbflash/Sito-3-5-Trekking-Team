import type { MiddlewareHandler } from 'hono';
import type { AppEnv } from '../app';
import { suDominioQuiz } from '../quiz/rotte';
import { chiaveFirma, cookieTemporaneo, firma, verifica } from './firma';
import { paginaBeta } from './pagina-beta';
import { leggiCookie, puoProvare, registraFallimento } from './sessione';

// Protezione del sito in prova con la pagina "Vetta in costruzione" e una parola segreta
// (change beta-parola-segreta, spec piattaforma-sicurezza; prima era HTTP Basic, change beta-protetta).
//
// Da dove arrivano interruttore e parola, in ordine:
// 1. la scheda "Sito" del foglio soci, copiata nella tabella impostazioni dalla sincronizzazione
//    (chiavi beta_protezione = '1'/'0' e beta_parola = impronta SHA-256 della parola normalizzata);
// 2. il secret BETA_PAROLA del Worker, oppure BETA_PASSWORD della vecchia protezione.
// Senza nessuno dei due la protezione è spenta.

/** Percorsi senza dati che il browser scarica senza sblocco (manifest, icone, caratteri). */
export const PERCORSI_LIBERI = ['/img/', '/fonts/', '/manifest.webmanifest'];
/** Indirizzo del modulo della pagina "Vetta in costruzione". */
export const PERCORSO_SBLOCCO = '/accesso-beta';
export const COOKIE_BETA = 'tq_beta';
const GIORNI = 30;
/** Parole sbagliate ammesse ogni 15 minuti dallo stesso IP: alla presentazione molti entrano dalla stessa rete. */
const MASSIMO_TENTATIVI = 30;
/** Per quanto ogni istanza del Worker tiene in memoria le impostazioni lette dal database. */
const CACHE_MS = 30_000;

const libero = (percorso: string): boolean =>
  PERCORSI_LIBERI.some((p) => (p.endsWith('/') ? percorso.startsWith(p) : percorso === p));

/** Spazi ai lati e doppi tolti, minuscole: dal telefono la prima lettera esce spesso maiuscola. */
export const normalizzaParola = (s: string): string => s.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();

const esadecimale = (b: ArrayBuffer): string =>
  [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');

/** Impronta SHA-256 (esadecimale) della parola normalizzata: è quella che si salva nel database. */
export async function improntaParola(parola: string): Promise<string> {
  return esadecimale(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(normalizzaParola(parola))));
}

interface Stato {
  attiva: boolean;
  /** Impronta della parola giusta; null se la protezione è accesa ma nessuna parola è impostata. */
  impronta: string | null;
}

let cache: { stato: Stato; quando: number; chiave: string } | null = null;

/** Da chiamare quando cambiano le impostazioni (sincronizzazione del foglio) e nei test. */
export function azzeraCacheBeta(): void {
  cache = null;
}

async function statoProtezione(env: Env): Promise<Stato> {
  const segreto = env.BETA_PAROLA || env.BETA_PASSWORD || '';
  if (cache && cache.chiave === segreto && Date.now() - cache.quando < CACHE_MS) return cache.stato;
  const { results } = await env.DB.prepare(
    "SELECT chiave, valore FROM impostazioni WHERE chiave IN ('beta_protezione', 'beta_parola')",
  ).all<{ chiave: string; valore: string }>();
  const dal = new Map(results.map((r) => [r.chiave, r.valore]));
  const impronta = dal.get('beta_parola') || (segreto ? await improntaParola(segreto) : null);
  const interruttore = dal.get('beta_protezione');
  const stato: Stato = { attiva: interruttore === undefined ? !!segreto : interruttore !== '0', impronta };
  cache = { stato, quando: Date.now(), chiave: segreto };
  return stato;
}

/** Chiave del cookie: cambia con la parola, così cambiarla fa scadere tutti gli sblocchi già dati. */
const chiaveCookie = (env: Env, impronta: string): string => `beta|${impronta}|${chiaveFirma(env) ?? ''}`;

const uguali = (a: string, b: string): boolean => {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  return x.byteLength === y.byteLength && crypto.subtle.timingSafeEqual(x, y);
};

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

const pagina = (stato: number, ritorno: string, avviso?: string): Response =>
  new Response(paginaBeta(ritorno, avviso), { status: stato, headers: INTESTAZIONI_PAGINA });

/** Richiesta del browser che si aspetta una pagina (non un'API, non un file). */
const navigazione = (metodo: string, percorso: string): boolean =>
  (metodo === 'GET' || metodo === 'HEAD') && !percorso.startsWith('/api/') && !/\.[a-z0-9]+$/i.test(percorso);

function bloccata(metodo: string, percorso: string, ritorno: string): Response {
  if (navigazione(metodo, percorso)) return pagina(401, ritorno);
  const testo = 'Sito in prova: inserisci la parola segreta dalla pagina iniziale.';
  const api = percorso.startsWith('/api/');
  return new Response(api ? JSON.stringify({ errore: testo }) : testo, {
    status: 401,
    headers: {
      'content-type': api ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex',
    },
  });
}

export const protezioneBeta: MiddlewareHandler<AppEnv> = async (c, next) => {
  const percorso = c.req.path;
  // il dominio del quiz ha il suo codice della serata (change quiz-annuale)
  if (libero(percorso) || suDominioQuiz(c.req.url)) return next();
  const stato = await statoProtezione(c.env);
  if (!stato.attiva) return next();

  const url = new URL(c.req.url);
  if (percorso === PERCORSO_SBLOCCO && c.req.method === 'POST') return sblocca(c.env, c.req.raw, url, stato);

  const sbloccato =
    stato.impronta !== null &&
    (await verifica(chiaveCookie(c.env, stato.impronta), leggiCookie(c.req.raw, COOKIE_BETA))) !== null;
  if (!sbloccato) return bloccata(c.req.method, percorso, url.pathname + url.search);

  await next();
  // la risposta può avere intestazioni immutabili (per esempio da ASSETS): in quel caso si copia
  try {
    c.res.headers.set('x-robots-tag', 'noindex');
  } catch {
    c.res = new Response(c.res.body, c.res);
    c.res.headers.set('x-robots-tag', 'noindex');
  }
};

async function sblocca(env: Env, req: Request, url: URL, stato: Stato): Promise<Response> {
  const origine = req.headers.get('origin');
  if (origine && origine !== url.origin) return new Response('Origine non valida', { status: 403 });
  let dati: FormData;
  try {
    dati = await req.formData();
  } catch {
    return pagina(400, '/');
  }
  const ritorno = ritornoSicuro(dati.get('ritorno'));
  const parola = dati.get('parola');
  const chiave = 'beta|' + (req.headers.get('cf-connecting-ip') || '');
  if (!(await puoProvare(env, chiave, MASSIMO_TENTATIVI)))
    return pagina(429, ritorno, 'Troppi tentativi: fai una sosta di un quarto d’ora e riprova.');
  const impronta = stato.impronta;
  const giusta =
    impronta !== null &&
    typeof parola === 'string' &&
    parola.length <= 200 &&
    uguali(await improntaParola(parola), impronta);
  if (!giusta || impronta === null) {
    await registraFallimento(env, chiave);
    return pagina(401, ritorno, 'Non è la parola giusta: il sentiero resta chiuso. Riprova.');
  }
  const valore = await firma(chiaveCookie(env, impronta), { beta: 1 }, GIORNI * 24 * 3600);
  return new Response(null, {
    status: 303,
    headers: {
      location: ritorno,
      'set-cookie': cookieTemporaneo(COOKIE_BETA, valore, GIORNI * 24 * 3600),
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex',
    },
  });
}
