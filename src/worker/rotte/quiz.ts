import type { MiddlewareHandler } from 'hono';
import type { App, AppEnv, Ctx } from '../app';
import { corpoGrezzo } from '../app';
import { testo } from '../comuni';
import { chiaveFirma, cookieTemporaneo, cookieVia, firma, verifica } from '../lib/firma';
import { errore, json } from '../lib/risposte';
import { puoProvare, registraFallimento } from '../lib/sessione';

// Quiz della cena sociale (change quiz-annuale, spec quiz-serata).
// Sul dominio quiz.beta.trequintitrekking.it il Worker serve solo il quiz; sugli altri indirizzi il quiz è su /quiz.
// L'accesso è una password della serata (secret QUIZ_PASSWORD) chiesta da una schermata del sito.

export const COOKIE_QUIZ = 'tq_quiz';
const DURATA = 24 * 60 * 60;
/** Errori ammessi per IP in 15 minuti: alla cena molti telefoni escono dallo stesso IP del locale. */
const MASSIMO_ERRORI = 30;

/** Il dominio del quiz è ogni host che inizia con "quiz.". */
export const suDominioQuiz = (indirizzo: string): boolean => new URL(indirizzo).hostname.startsWith('quiz.');

// Il gioco usa Firebase Realtime Database e Authentication (accesso anonimo) e l'Apps Script del foglio Google.
// Il ripiego long-polling di Firebase carica script dal database, per questo è anche in script-src.
const CSP_QUIZ = [
  "default-src 'self'",
  "script-src 'self' https://*.firebasedatabase.app",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "img-src 'self' data: blob:",
  "connect-src 'self' wss://*.firebasedatabase.app https://*.firebasedatabase.app https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://script.google.com https://script.googleusercontent.com",
  'frame-src https://*.firebaseapp.com',
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const chiave = (env: Env, password: string): string => `quiz:${password}:${chiaveFirma(env) ?? ''}`;

const sha256 = (t: string): Promise<ArrayBuffer> => crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));

/** true se la richiesta ha un cookie del quiz valido per la password attuale. */
async function haAccesso(c: Ctx): Promise<boolean> {
  const password = c.env.QUIZ_PASSWORD;
  if (!password) return false;
  const cookie = /(?:^|;\s*)tq_quiz=([^;]+)/.exec(c.req.header('cookie') ?? '')?.[1];
  return (await verifica(chiave(c.env, password), cookie)) !== null;
}

/** Pagina del build (quiz o schermata di accesso) con le intestazioni del quiz. */
async function pagina(c: Ctx, nome: 'quiz' | 'quiz-accesso'): Promise<Response> {
  // si chiede l'indirizzo senza .html, che gli assets altrimenti reindirizzerebbero
  const r = await c.env.ASSETS.fetch(new URL(`/${nome}`, c.req.url));
  return new Response(r.body, {
    status: r.ok ? 200 : r.status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'content-security-policy': CSP_QUIZ,
      'x-frame-options': 'DENY',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex',
    },
  });
}

async function accesso(c: Ctx): Promise<Response> {
  const origine = c.req.header('origin');
  if (origine && origine !== new URL(c.req.url).origin) return errore('Origine non valida', 403);
  const password = c.env.QUIZ_PASSWORD;
  if (!password) return errore('Quiz chiuso: password della serata non impostata.', 503);
  const tentativi = 'quiz:' + (c.req.header('cf-connecting-ip') || '');
  if (!(await puoProvare(c.env, tentativi, MASSIMO_ERRORI))) return errore('Troppi tentativi, riprova tra poco.', 429);

  const scritta = testo((await corpoGrezzo(c)).password, 200);
  const [attesa, arrivata] = await Promise.all([sha256(password), sha256(scritta)]);
  if (!scritta || !crypto.subtle.timingSafeEqual(attesa, arrivata)) {
    await registraFallimento(c.env, tentativi);
    return errore('Password sbagliata.', 401);
  }
  const valore = await firma(chiave(c.env, password), { quiz: 1 }, DURATA);
  return json({ ok: true }, 200, { 'set-cookie': cookieTemporaneo(COOKIE_QUIZ, valore, DURATA) });
}

/** Risponde alle richieste del quiz; null se la richiesta non è del quiz. */
async function rispondi(c: Ctx, dominioQuiz: boolean): Promise<Response | null> {
  const p = c.req.path;
  const lettura = c.req.method === 'GET' || c.req.method === 'HEAD';

  if (p === '/api/quiz/accesso' && c.req.method === 'POST') return accesso(c);
  if (p === '/api/quiz/uscita' && c.req.method === 'POST') {
    return json({ ok: true }, 200, { 'set-cookie': cookieVia(COOKIE_QUIZ) });
  }
  if (p.startsWith('/api/quiz/')) return errore('Non trovato', 404);

  const paginaQuiz = dominioQuiz ? p === '/' : p === '/quiz' || p === '/quiz/';
  if (paginaQuiz && lettura) return pagina(c, (await haAccesso(c)) ? 'quiz' : 'quiz-accesso');

  // gioco e librerie: solo dopo l'accesso
  if (p.startsWith('/quiz-file/')) {
    if (!(await haAccesso(c))) return errore('Serve la password della serata.', 401);
    const r = await c.env.ASSETS.fetch(c.req.raw);
    const copia = new Response(r.body, r);
    copia.headers.set('cache-control', 'no-store');
    return copia;
  }

  if (!dominioQuiz) return null;
  // sul dominio del quiz: solo i file del build, le immagini e i caratteri
  if (lettura && /^\/(assets|img|fonts)\//.test(p)) return c.env.ASSETS.fetch(c.req.raw);
  return errore('Non trovato', 404);
}

/** Da registrare prima della protezione beta: sul dominio del quiz risponde a tutto, senza basic auth. */
export const dominioQuiz: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (!suDominioQuiz(c.req.url)) return next();
  return (await rispondi(c, true)) ?? errore('Non trovato', 404);
};

/** Il quiz sugli altri indirizzi (/quiz, /api/quiz/*, /quiz-file/*), dopo la protezione beta. */
export function rotteQuiz(app: App): void {
  app.use('*', async (c, next) => {
    const r = await rispondi(c, false);
    if (r) return r;
    await next();
  });
}
