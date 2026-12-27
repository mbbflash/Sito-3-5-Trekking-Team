// Service worker del sito (change migrazione-stack, fase 3; comportamento della change pwa-installabile).
// Si genera dal build con vite-plugin-pwa (injectManifest) e si pubblica come /sw.js, lo stesso indirizzo del
// service worker scritto a mano che sostituisce: chi ha già l'app installata passa a questo senza fare nulla.
//
// Non serve più cambiare a mano una VERSIONE: il build scrive qui l'elenco dei file con la loro impronta,
// quindi ogni pubblicazione che cambia qualcosa produce un sw.js diverso e chi ha il sito aperto vede
// "Nuova versione disponibile".

import { cacheNames, clientsClaim, setCacheNameDetails } from 'workbox-core';
import { ExpirationPlugin } from 'workbox-expiration';
import { cleanupOutdatedCaches, matchPrecache, precacheAndRoute } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { CacheFirst, StaleWhileRevalidate } from 'workbox-strategies';
import { invia, TAG_SYNC } from './coda';

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: (string | { url: string; revision: string | null })[] };

setCacheNameDetails({ prefix: 'tq', suffix: '', precache: 'precache', runtime: 'runtime' });

/** Risposte delle API marcate dal server con X-Offline: si. */
const DATI = 'tq-dati';
/** Immagini, caratteri e foto delle pagine. */
const STATICI = 'tq-statici';
const MAX_STATICI = 150;
/** File GPX delle tracce, a parte dalle foto perché non li spingano fuori (change uscita-senza-rete). */
const TRACCE = 'tq-tracce';
const MAX_TRACCE = 30;
const ATTESA_RETE_MS = 4000;
const SERVE_RETE = 'Serve la connessione a internet per questa operazione.';

// Le rotte si controllano nell'ordine in cui sono registrate: la navigazione va prima dei file del build,
// così le pagine (index.html è anche nell'elenco del build) seguono la regola rete-prima e non copia-prima.
registerRoute(({ request, url }) => request.mode === 'navigate' && paginaDelSito(url), pagina);
// Le navigazioni verso /api/ (accesso con Google, link dalle email) non passano da qui: vanno in rete come senza
// service worker, così i rimandi al login di Google restano quelli del server (change link-server-dalle-pagine).
registerRoute(
  ({ request, url }) =>
    stessoSito(url) && url.pathname.startsWith('/api/') && request.method === 'GET' && request.mode !== 'navigate',
  ({ request, event }) => apiConCopia(request, event),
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
// le tracce GPX hanno nomi casuali e non cambiano mai: servono in montagna anche senza rete (change uscita-senza-rete)
registerRoute(
  ({ url }) => stessoSito(url) && /^\/tracce\/[a-z0-9-]+\.gpx$/.test(url.pathname),
  new CacheFirst({ cacheName: TRACCE, plugins: [new ExpirationPlugin({ maxEntries: MAX_TRACCE })] }),
);
// tutto il resto (calendario.ics, moduli, richieste diverse da GET): solo rete

// Alla prima installazione si attiva subito; le versioni successive restano in attesa finché la pagina,
// che mostra "Nuova versione disponibile", non manda SKIP_WAITING (o finché tutte le schede non sono chiuse).
self.addEventListener('activate', (ev) => {
  ev.waitUntil(
    (async () => {
      // cache del service worker precedente (tq-shell-<versione>, tq-dati-<versione>, ...)
      // e tq-shell, la copia della pagina del sito storico, che non esiste più
      const tenere = new Set([cacheNames.precache, cacheNames.runtime, DATI, STATICI, TRACCE]);
      for (const nome of await caches.keys())
        if (nome.startsWith('tq-') && !tenere.has(nome)) await caches.delete(nome);
    })(),
  );
});
cleanupOutdatedCaches();
clientsClaim();

self.addEventListener('message', (ev) => {
  // il sito storico mandava la stringa, il frontend React manda l'oggetto
  const d: unknown = ev.data;
  if (
    d === 'SKIP_WAITING' ||
    (typeof d === 'object' && d !== null && (d as { type?: unknown }).type === 'SKIP_WAITING')
  )
    void self.skipWaiting();
});

// Background Sync (change uscita-senza-rete): tornata la rete il browser sveglia il service worker, che manda le
// azioni fatte senza rete anche a sito chiuso. Se ne restano (server in errore, rete ancora debole), l'errore chiede
// al browser di riprovare più tardi.
interface EventoSync extends ExtendableEvent {
  readonly tag: string;
}
self.addEventListener('sync' as keyof ServiceWorkerGlobalScopeEventMap, (ev) => {
  const e = ev as EventoSync;
  if (e.tag !== TAG_SYNC) return;
  e.waitUntil(
    invia().then((g) => {
      if (g.restano) throw new Error('Azioni ancora da inviare');
    }),
  );
});

// clic su una notifica della campanella del direttivo: torna alla scheda del sito già aperta, o ne apre una
self.addEventListener('notificationclick', (ev) => {
  ev.notification.close();
  const dove = typeof ev.notification.data === 'string' ? ev.notification.data : '/area/direttivo/richieste';
  ev.waitUntil(
    (async () => {
      const aperte = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const scheda = aperte.find((c) => new URL(c.url).origin === self.location.origin);
      if (!scheda) {
        await self.clients.openWindow(dove);
        return;
      }
      // la scheda già aperta va alla pagina della notifica, non resta dov'era
      const vista = await scheda.focus();
      if (new URL(vista.url).pathname !== new URL(dove, self.location.origin).pathname)
        await vista.navigate(dove).catch(() => undefined);
    })(),
  );
});

function stessoSito(url: URL): boolean {
  return url.origin === self.location.origin;
}

/** Pagine del frontend React: tutto lo stesso sito tranne API, foto, file (calendario.ics, sw.js, ...) e il quiz, che è un'altra app. */
function paginaDelSito(url: URL): boolean {
  if (!stessoSito(url)) return false;
  const p = url.pathname;
  return !/^\/(api\/|foto\/|quiz(\/|$))/.test(p) && !/\.[a-z0-9]+$/i.test(p);
}

/** Prima la rete; se manca o non risponde entro 4 secondi, la copia. */
async function reteConAttesa(req: Request): Promise<Response | null> {
  const daRete = fetch(req);
  daRete.catch(() => undefined);
  const timer = new Promise<null>((ok) => setTimeout(ok, ATTESA_RETE_MS, null));
  try {
    return await Promise.race([daRete, timer]);
  } catch {
    return null;
  }
}

// Senza rete si usa la pagina del build, che corrisponde ai file js e css salvati con lei.
async function pagina({ request }: { request: Request }): Promise<Response> {
  const r = await reteConAttesa(request);
  if (r) return r;
  return (await matchPrecache('/index.html')) ?? senzaRete();
}

function senzaRete(): Response {
  return new Response('<h1>Sei offline</h1><p>Apri il sito con la connessione almeno una volta.</p>', {
    status: 503,
    headers: { 'content-type': 'text/html; charset=utf-8' },
  });
}

// API: si salva solo ciò che il server marca con X-Offline: si (mai dati personali o bozze).
async function daReteESalva(req: Request, cache: Cache): Promise<Response> {
  const r = await fetch(req);
  if (r.ok && r.headers.get('x-offline') === 'si') {
    const h = new Headers(r.headers);
    h.set('x-tq-salvato', new Date().toISOString());
    const corpo = await r.clone().blob();
    // con la memoria del telefono piena la copia non si salva, ma la risposta della rete è buona
    await cache.put(req, new Response(corpo, { status: r.status, headers: h })).catch(() => undefined);
  } else if (r.ok || r.status === 404) {
    await cache.delete(req); // per esempio una pagina tornata bozza o tolta; un 5xx passeggero non tocca la copia
  }
  return r;
}

function dallaCopia(copia: Response): Response {
  const h = new Headers(copia.headers);
  h.set('x-da-cache', 'si');
  return new Response(copia.body, { status: copia.status, headers: h });
}

async function apiConCopia(req: Request, ev: ExtendableEvent): Promise<Response> {
  const cache = await caches.open(DATI);
  const daRete = daReteESalva(req, cache);
  // con un segnale debole la risposta può arrivare tardi: la copia si aggiorna lo stesso (change senza-rete-affidabile)
  ev.waitUntil(daRete.catch(() => undefined));
  try {
    // chi chiede il valore vero ('no-store', 'reload') aspetta la rete; senza copia si aspetta comunque
    if (req.cache === 'default') {
      const lenta = new Promise<null>((ok) => setTimeout(ok, ATTESA_RETE_MS, null));
      const copia = (await Promise.race([daRete, lenta])) ?? (await cache.match(req).then((c) => c && dallaCopia(c)));
      if (copia) return copia;
    }
    return await daRete;
  } catch {
    const copia = await cache.match(req);
    if (copia) return dallaCopia(copia);
    return new Response(JSON.stringify({ errore: SERVE_RETE, offline: true }), {
      status: 503,
      headers: { 'content-type': 'application/json; charset=utf-8', 'x-offline-sw': 'si' },
    });
  }
}
