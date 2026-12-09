import PAGINA_GREZZA from '../pagina.html?raw';
import { VERSIONE_SITO } from '../shared/versione';
import { nuovaApp } from './app';
import { iscrizione, pulisciDatiScaduti } from './iscrizione';
import { scadiConferme } from './lista-attesa';
import { sincronizzaSoci } from './soci-foglio';
import { protezioneBeta } from './lib/beta';
import { errore } from './lib/risposte';
import { richiediLogin, rotteAccesso } from './rotte/autenticazione';
import { rotteDirettivo } from './rotte/direttivo';
import { rotteGoogle } from './rotte/google';
import { rottePubbliche } from './rotte/pubbliche';
import { rotteSoci } from './rotte/soci';

export type { AppEnv } from './app';

// Worker del sito: API in Hono (fase 1 della change migrazione-stack).
// L'ordine di registrazione conta: Hono esegue rotte e middleware nell'ordine in cui sono dichiarati,
// e la prima rotta che risponde ferma la catena. Lo schema è lo stesso del Worker storico:
// rotte pubbliche, poi login obbligatorio, poi cambio password obbligatorio, poi soci, poi direttivo.

const CSP =
  "default-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; script-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:";

// Il nuovo frontend non ha script inline; solo `vite dev` ne aggiunge uno per il ricaricamento a caldo.
const CSP_NUOVO = import.meta.env.DEV ? CSP : CSP.replace("script-src 'self' 'unsafe-inline'", "script-src 'self'");

// versione e data di pubblicazione nel piè di pagina del sito storico (change versione-pubblicazione)
const PAGINA = PAGINA_GREZZA.replace('<!--VERSIONE-->', VERSIONE_SITO);

const app = nuovaApp();

app.onError((e) => {
  console.error(e);
  return errore('Errore del server.', 500);
});

// Prima di tutto: password del sito in prova, se i secret BETA_UTENTE e BETA_PASSWORD sono impostati (change beta-protetta).
app.use('*', protezioneBeta);

app.all('/', paginaHtml);
app.all('/index.html', paginaHtml);

// Nuovo frontend React (fase 2): i file esistenti in /nuovo/ li servono gli assets senza passare dal Worker;
// gli altri indirizzi /nuovo/... sono rotte di React e ricevono nuovo/index.html.
app.get('/nuovo', (c) => c.redirect('/nuovo/', 301));
app.get('/nuovo/*', async (c) => {
  // file del build (js, css, icone): con run_worker_first passano dal Worker e li servono gli assets
  if (/\.[a-z0-9]+$/i.test(c.req.path)) return c.env.ASSETS.fetch(c.req.raw);
  const r = await c.env.ASSETS.fetch(new URL('/nuovo/index.html', c.req.url));
  return new Response(r.body, {
    status: r.status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'content-security-policy': CSP_NUOVO,
      'x-frame-options': 'DENY',
    },
  });
});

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
rotteGoogle(app);
richiediLogin(app);
rotteSoci(app);
rotteDirettivo(app);

// Fuori da /api/ gli indirizzi senza rotta sono file statici (sw.js, img, nuovo/...): li servono gli assets.
app.notFound((c) => (c.req.path.startsWith('/api/') ? errore('Non trovato', 404) : c.env.ASSETS.fetch(c.req.raw)));

function paginaHtml(): Response {
  return new Response(PAGINA, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': CSP, 'x-frame-options': 'DENY' },
  });
}

/** Deve coincidere con il secondo cron di triggers.crons in wrangler.jsonc. */
const CRON_SOCI = '0 * * * *';

export default {
  fetch: app.fetch,
  // pulizia giornaliera dei dati scaduti (triggers.crons in wrangler.jsonc, change privacy-e-statuto)
  // sincronizzazione oraria con il foglio soci (change sincronizzazione-soci): non fa nulla senza i secret
  scheduled(controllo, env, ctx) {
    // ogni ora scadono anche le conferme dei subentri dalla lista d'attesa (change lista-attesa)
    if (controllo.cron === CRON_SOCI) ctx.waitUntil(Promise.all([sincronizzaSoci(env), scadiConferme(env.DB)]));
    else ctx.waitUntil(pulisciDatiScaduti(env).then((n) => console.log('Pulizia dati scaduti', JSON.stringify(n))));
  },
} satisfies ExportedHandler<Env>;
