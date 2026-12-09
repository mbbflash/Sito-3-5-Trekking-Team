// Service worker di Tre Quinti Trekking (change OpenSpec "pwa-installabile").
// Cambiare VERSIONE a ogni deploy che modifica src/pagina.html o questo file.
const VERSIONE = '2026-12-09.2';
const SHELL = 'tq-shell-' + VERSIONE;
const DATI = 'tq-dati-' + VERSIONE;
const STATICI = 'tq-statici';
const MAX_STATICI = 150;
const ATTESA_RETE_MS = 4000;
const PRECARICA = ['/', '/manifest.webmanifest', '/img/marchio-bianco.png', '/img/logo.png', '/img/icona-192.png'];
const FONT = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];

self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(SHELL).then((c) => c.addAll(PRECARICA)));
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil((async () => {
    const tenere = [SHELL, DATI, STATICI];
    for (const nome of await caches.keys()) {
      if (nome.startsWith('tq-') && !tenere.includes(nome)) await caches.delete(nome);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', (ev) => {
  if (ev.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET') return; // moduli e modifiche: solo rete, mai in coda
  const url = new URL(req.url);

  if (url.origin === self.location.origin) {
    if (req.mode === 'navigate') return (url.pathname === '/' || url.pathname === '/index.html') ? ev.respondWith(pagina(req, ev)) : undefined;
    if (url.pathname.startsWith('/api/')) return ev.respondWith(apiConCopia(req));
    if (url.pathname.startsWith('/img/')) return ev.respondWith(copiaPoiAggiorna(req, ev));
    if (url.pathname.startsWith('/foto/')) return ev.respondWith(primaCopia(req));
    return; // calendario.ics, sw.js e il resto: solo rete
  }
  if (FONT.includes(url.origin)) return ev.respondWith(copiaPoiAggiorna(req, ev));
});

// La struttura del sito: prima la rete, la copia se la rete manca o è troppo lenta.
async function pagina(req, ev) {
  const cache = await caches.open(SHELL);
  const daRete = fetch(req).then(async (r) => {
    if (r.ok) await cache.put('/', r.clone());
    return r;
  });
  ev.waitUntil(daRete.catch(() => {}));
  const timer = new Promise((ok) => setTimeout(ok, ATTESA_RETE_MS, null));
  try {
    const r = await Promise.race([daRete, timer]);
    if (r) return r;
  } catch {}
  const copia = await cache.match('/');
  return copia || daRete.catch(() => new Response('<h1>Sei offline</h1><p>Apri il sito con la connessione almeno una volta.</p>', { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } }));
}

// API: si salva solo ciò che il server marca con X-Offline: si (mai dati personali o bozze).
async function apiConCopia(req) {
  const cache = await caches.open(DATI);
  try {
    const r = await fetch(req);
    if (r.headers.get('x-offline') === 'si' && r.ok) {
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
    return new Response(JSON.stringify({ errore: 'Serve la connessione a internet per questa operazione.', offline: true }), {
      status: 503,
      headers: { 'content-type': 'application/json; charset=utf-8', 'x-offline-sw': 'si' },
    });
  }
}

async function copiaPoiAggiorna(req, ev) {
  const cache = await caches.open(STATICI);
  const copia = await cache.match(req);
  const daRete = fetch(req).then(async (r) => {
    if (r.ok || r.type === 'opaque') { await cache.put(req, r.clone()); await sfoltisci(cache); }
    return r;
  });
  if (copia) { ev.waitUntil(daRete.catch(() => {})); return copia; }
  return daRete;
}

// Le foto delle pagine hanno nomi unici e non cambiano mai.
async function primaCopia(req) {
  const cache = await caches.open(STATICI);
  const copia = await cache.match(req);
  if (copia) return copia;
  const r = await fetch(req);
  if (r.ok) { await cache.put(req, r.clone()); await sfoltisci(cache); }
  return r;
}

async function sfoltisci(cache) {
  const chiavi = await cache.keys();
  for (let i = 0; i < chiavi.length - MAX_STATICI; i++) await cache.delete(chiavi[i]);
}
