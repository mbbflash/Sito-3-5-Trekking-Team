import type { MiddlewareHandler } from 'hono';
import type { AppEnv } from '../app';
import { suDominioQuiz } from '../quiz/rotte';

// Dominio principale del sito (change dominio-principale, spec piattaforma-sicurezza "Rimando al dominio principale",
// sito-pubblico "Vecchi indirizzi di Google Sites" e pwa "App aperta o installata dalla beta").
//
// www. e beta. rimandano al dominio principale con lo stesso percorso. La destinazione è sempre fissa: niente host
// presi dalla richiesta. Il rimando dura un giorno nella cache del browser, così si può tornare indietro.

export const DOMINIO_PRINCIPALE = 'https://trequintitrekking.it';
/** Host che rimandano al dominio principale: elenco chiuso. */
const ALIAS = new Set(['www.trequintitrekking.it', 'beta.trequintitrekking.it']);
const DURATA_RIMANDO = 'max-age=86400';

/** Indirizzi del vecchio Google Sites che nel sito nuovo hanno un altro nome. Riservati nell'editor delle pagine. */
export const VECCHI_INDIRIZZI: Record<string, string> = {
  'home-page': '/',
  'prossima-escursione': '/eventi',
  'cena-fine-anno': '/eventi',
  'archivio-escursioni': '/eventi?vista=archivio',
};
/** Pagine del vecchio sito con sottopagine (per esempio /associazione/storia): ogni sottopagina va qui. */
const SOTTOPAGINE: Record<string, string> = {
  associazione: '/associazione',
  'archivio-escursioni': '/eventi?vista=archivio',
};

// Service worker che prende il posto di quello della beta: si attiva subito, svuota le cache, si cancella
// e porta le schede aperte sulla stessa pagina del dominio principale.
const SW_CHIUSURA = `// Il sito si è spostato su ${DOMINIO_PRINCIPALE} (change dominio-principale).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (ev) => {
  ev.waitUntil((async () => {
    for (const nome of await caches.keys()) await caches.delete(nome);
    await self.registration.unregister();
    for (const c of await self.clients.matchAll({ type: 'window' })) {
      const u = new URL(c.url);
      c.navigate('${DOMINIO_PRINCIPALE}' + u.pathname + u.search).catch(() => {});
    }
  })());
});
`;

/** Primo pezzo del percorso, per esempio "archivio-escursioni" da "/archivio-escursioni/monte-corchia/". */
const primoPezzo = (percorso: string): string => percorso.split('/')[1] ?? '';

function rimando(destinazione: string, metodo: string): Response {
  return new Response(null, {
    status: metodo === 'GET' || metodo === 'HEAD' ? 301 : 308,
    headers: { location: destinazione, 'cache-control': DURATA_RIMANDO },
  });
}

export const dominioPrincipale: MiddlewareHandler<AppEnv> = async (c, next) => {
  const url = new URL(c.req.url);
  const metodo = c.req.method;

  if (ALIAS.has(url.hostname)) {
    if (url.pathname === '/sw.js')
      return new Response(SW_CHIUSURA, {
        headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-cache' },
      });
    return rimando(DOMINIO_PRINCIPALE + url.pathname + url.search, metodo);
  }

  if (!suDominioQuiz(c.req.url) && (metodo === 'GET' || metodo === 'HEAD')) {
    const pezzo = primoPezzo(url.pathname);
    const esatto = url.pathname === `/${pezzo}` || url.pathname === `/${pezzo}/`;
    // l'indirizzo della pagina, con o senza barra finale, oppure una sottopagina di quelle che ne avevano
    const nuovo = esatto
      ? Object.hasOwn(VECCHI_INDIRIZZI, pezzo)
        ? VECCHI_INDIRIZZI[pezzo]
        : undefined
      : Object.hasOwn(SOTTOPAGINE, pezzo)
        ? SOTTOPAGINE[pezzo]
        : undefined;
    if (nuovo && url.pathname !== nuovo) return rimando(nuovo, metodo);
  }

  await next();
};
