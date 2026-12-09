// Service worker del sito (change migrazione-stack, fase 3; comportamento della change pwa-installabile).
// Si genera dal build con vite-plugin-pwa (injectManifest) e si pubblica come /sw.js, lo stesso indirizzo del
// service worker scritto a mano che sostituisce: chi ha già l'app installata passa a questo senza fare nulla.
// Serve sia il sito storico (/) sia il nuovo frontend React (/nuovo/).
//
// Non serve più cambiare a mano una VERSIONE: il build scrive qui l'elenco dei file con la loro impronta
// (e quella di src/pagina.html), quindi ogni pubblicazione che cambia qualcosa produce un sw.js diverso
// e chi ha il sito aperto vede "Nuova versione disponibile".

import { cacheNames, clientsClaim, setCacheNameDetails } from 'workbox-core';
import { ExpirationPlugin } from 'workbox-expiration';
import { cleanupOutdatedCaches, matchPrecache, precacheAndRoute } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { CacheFirst, StaleWhileRevalidate } from 'workbox-strategies';

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: (string | { url: string; revision: string | null })[] };

setCacheNameDetails({ prefix: 'tq', suffix: '', precache: 'precache', runtime: 'runtime' });

/** Ultima copia della pagina del sito storico presa dalla rete (più recente di quella del build). */
const SHELL = 'tq-shell';
/** Risposte delle API marcate dal server con X-Offline: si. */
const DATI = 'tq-dati';
/** Immagini, caratteri e foto delle pagine. */
const STATICI = 'tq-statici';
const MAX_STATICI = 150;
const ATTESA_RETE_MS = 4000;
const SERVE_RETE = 'Serve la connessione a internet per questa operazione.';

// Le rotte si controllano nell'ordine in cui sono registrate: la navigazione va prima dei file del build,
// così la pagina "/" (che è anche nell'elenco del build) segue la regola rete-prima e non copia-prima.
registerRoute(({ request, url }) => request.mode === 'navigate' && esterna(url) === 'storico', paginaStorica);
registerRoute(({ request, url }) => request.mode === 'navigate' && esterna(url) === 'nuovo', paginaNuova);
registerRoute(
  ({ request, url }) => stessoSito(url) && url.pathname.startsWith('/api/') && request.method === 'GET',
  ({ request }) => apiConCopia(request),
);

precacheAndRoute(self.__WB_MANIFEST);

const scadenza = () => new ExpirationPlugin({ maxEntries: MAX_STATICI });
registerRoute(
  ({ url }) => stessoSito(url) && (url.pathname.startsWith('/img/') || url.pathname.startsWith('/fonts/')),
  new StaleWhileRevalidate({ cacheName: STATICI, plugins: [scadenza()] }),
);
// le foto delle pagine hanno nomi unici e non cambiano mai
registerRoute(
  ({ url }) => stessoSito(url) && url.pathname.startsWith('/foto/'),
  new CacheFirst({ cacheName: STATICI, plugins: [scadenza()] }),
);
// tutto il resto (calendario.ics, moduli, richieste diverse da GET): solo rete

// Alla prima installazione si attiva subito; le versioni successive restano in attesa finché la pagina,
// che mostra "Nuova versione disponibile", non manda SKIP_WAITING (o finché tutte le schede non sono chiuse).
self.addEventListener('activate', (ev) => {
  ev.waitUntil(
    (async () => {
      // cache del service worker precedente (tq-shell-<versione>, tq-dati-<versione>, ...)
      const tenere = new Set([cacheNames.precache, cacheNames.runtime, SHELL, DATI, STATICI]);
      for (const nome of await caches.keys())
        if (nome.startsWith('tq-') && !tenere.has(nome)) await caches.delete(nome);
    })(),
  );
});
cleanupOutdatedCaches();
clientsClaim();

self.addEventListener('message', (ev) => {
  // il sito storico manda la stringa, il nuovo frontend l'oggetto
  const d: unknown = ev.data;
  if (
    d === 'SKIP_WAITING' ||
    (typeof d === 'object' && d !== null && (d as { type?: unknown }).type === 'SKIP_WAITING')
  )
    void self.skipWaiting();
});

function stessoSito(url: URL): boolean {
  return url.origin === self.location.origin;
}

function esterna(url: URL): 'storico' | 'nuovo' | null {
  if (!stessoSito(url)) return null;
  if (url.pathname === '/' || url.pathname === '/index.html') return 'storico';
  if (url.pathname === '/nuovo' || url.pathname.startsWith('/nuovo/')) return 'nuovo';
  return null;
}

/** Prima la rete; se manca o non risponde entro 4 secondi, la copia. */
async function reteConAttesa(req: Request, salva?: (r: Response) => Promise<void>): Promise<Response | null> {
  const daRete = fetch(req).then(async (r) => {
    if (r.ok && salva) await salva(r.clone());
    return r;
  });
  daRete.catch(() => undefined);
  const timer = new Promise<null>((ok) => setTimeout(ok, ATTESA_RETE_MS, null));
  try {
    return await Promise.race([daRete, timer]);
  } catch {
    return null;
  }
}

// Sito storico: la pagina è tutta in un file, quindi va bene anche l'ultima copia presa dalla rete.
async function paginaStorica({ request }: { request: Request }): Promise<Response> {
  const shell = await caches.open(SHELL);
  const r = await reteConAttesa(request, (copia) => shell.put('/', copia));
  if (r) return r;
  return (await shell.match('/')) ?? (await matchPrecache('/')) ?? senzaRete();
}

// Nuovo frontend: senza rete si usa la pagina del build, che corrisponde ai file js e css salvati con lei.
async function paginaNuova({ request }: { request: Request }): Promise<Response> {
  const r = await reteConAttesa(request);
  if (r) return r;
  return (await matchPrecache('/nuovo/index.html')) ?? senzaRete();
}

function senzaRete(): Response {
  return new Response('<h1>Sei offline</h1><p>Apri il sito con la connessione almeno una volta.</p>', {
    status: 503,
    headers: { 'content-type': 'text/html; charset=utf-8' },
  });
}

// API: si salva solo ciò che il server marca con X-Offline: si (mai dati personali o bozze).
async function apiConCopia(req: Request): Promise<Response> {
  const cache = await caches.open(DATI);
  try {
    const r = await fetch(req);
    if (r.ok && r.headers.get('x-offline') === 'si') {
      const h = new Headers(r.headers);
      h.set('x-tq-salvato', new Date().toISOString());
      await cache.put(req, new Response(await r.clone().blob(), { status: r.status, headers: h }));
    } else {
      await cache.delete(req); // per esempio una pagina tornata bozza
    }
    return r;
  } catch {
    const copia = await cache.match(req);
    if (copia) {
      const h = new Headers(copia.headers);
      h.set('x-da-cache', 'si');
      return new Response(copia.body, { status: copia.status, headers: h });
    }
    return new Response(JSON.stringify({ errore: SERVE_RETE, offline: true }), {
      status: 503,
      headers: { 'content-type': 'application/json; charset=utf-8', 'x-offline-sw': 'si' },
    });
  }
}
