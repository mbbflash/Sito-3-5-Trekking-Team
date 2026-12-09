import PAGINA from '../pagina.html?raw';
import { nuovaApp } from './app';
import { iscrizione } from './iscrizione';
import { errore } from './lib/risposte';
import { richiediLogin, rotteAccesso } from './rotte/autenticazione';
import { rotteDirettivo } from './rotte/direttivo';
import { rottePubbliche } from './rotte/pubbliche';
import { rotteSoci } from './rotte/soci';

export type { AppEnv } from './app';

// Worker del sito: API in Hono (fase 1 della change migrazione-stack).
// L'ordine di registrazione conta: Hono esegue rotte e middleware nell'ordine in cui sono dichiarati,
// e la prima rotta che risponde ferma la catena. Lo schema è lo stesso del Worker storico:
// rotte pubbliche, poi login obbligatorio, poi cambio password obbligatorio, poi soci, poi direttivo.

const CSP =
  "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:";

const app = nuovaApp();

app.onError((e) => {
  console.error(e);
  return errore('Errore del server.', 500);
});

app.all('/', paginaHtml);
app.all('/index.html', paginaHtml);

// protezione CSRF semplice: le richieste che modificano devono venire dallo stesso sito
app.use('/api/*', async (c, next) => {
  if (c.req.method !== 'GET') {
    const origine = c.req.header('origin');
    if (origine && origine !== new URL(c.req.url).origin) return errore('Origine non valida', 403);
  }
  await next();
});

// Modulo d'iscrizione (change modulo-iscrizione-integrato): POST /api/richiesta, foglio e ricevute.
// Le sue rotte fanno da sole i controlli di origine e ruolo; GET /api/admin/richieste pulisce i dati scaduti e passa avanti.
app.route('/', iscrizione);

rottePubbliche(app);
rotteAccesso(app);
richiediLogin(app);
rotteSoci(app);
rotteDirettivo(app);

app.notFound((c) =>
  c.req.path.startsWith('/api/') ? errore('Non trovato', 404) : new Response('Non trovato', { status: 404 }),
);

function paginaHtml(): Response {
  return new Response(PAGINA, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': CSP, 'x-frame-options': 'DENY' },
  });
}

export default app satisfies ExportedHandler<Env>;
