# Architettura

## Schema generale

```
Browser (SPA in pagina.html)
   │  fetch JSON /api/*, cookie tq_sessione
   ▼
Cloudflare Worker (src/worker, Hono) ── assets statici (public/)
   │                    │
   ▼                    ▼
 D1 (SQLite)        R2 (foto pagine uscite)
```

- **Un solo Worker** gestisce tutto: pagina HTML, API, feed `.ics`, foto. Non ci sono server da mantenere.
- **Entry point** `src/worker/index.ts` (TypeScript, Hono). Registra in ordine middleware e gruppi di rotte (`src/worker/rotte/`): in Hono la prima rotta che risponde ferma la catena, quindi l'ordine riproduce i livelli di accesso descritti sotto. Gli input passano dagli schemi Zod di `src/shared/schemi.ts`, tolleranti come il vecchio codice (un campo mancante diventa vuoto e il messaggio d'errore lo dà la rotta).
- **Test di contratto**: `tests/api/` copre tutte le API con gli scenari delle spec. Sono stati scritti e fatti passare sul Worker storico `src/index.js` prima del porting in Hono (PR 10), poi il vecchio file è stato rimosso.
- **Build** con Vite e `@cloudflare/vite-plugin` (v1, legge `wrangler.jsonc`): `npm run dev` avvia Worker, D1 e R2 locali, `npm run build` produce `dist/`, poi `wrangler deploy`.
- **Frontend**: `src/pagina.html` viene importato come testo (`import ... from './pagina.html?raw'`) e servito su `/`.
  È una single page app in JavaScript vanilla; la navigazione usa l'hash dell'URL (`#uscite`, `#area`, `#uscita-12`).
- **Nuovo frontend (fase 2, in beta)**: React 19 + React Router + TanStack Query + Tailwind 4 in `src/app/`, servito su `/nuovo/`.
  - entrata `nuovo/index.html` e `src/app/main.tsx` (router con basename `/nuovo`); schermate in `src/app/pagine/`, pezzi comuni in `src/app/componenti/`;
  - lo stile è il CSS del sito attuale copiato in `src/app/stili-storici.css`, più i token di `DESIGN.md` in Tailwind (senza il reset di base, per non cambiare l'aspetto);
  - la formattazione dei testi delle pagine (`src/shared/formatta.ts`) è condivisa e ha test in `tests/unit/`;
  - il build mette il frontend in `dist/client/nuovo/` e `assets/`; gli indirizzi `/nuovo/...` che non sono file li gestisce il Worker, che risponde con `nuovo/index.html` (binding `ASSETS`) e una CSP senza script inline;
  - il modulo di adesione è `src/app/componenti/ModuloAdesione.tsx` (stesse domande e controlli del sito attuale, invio a `/api/richiesta`); l'area soci è in `src/app/pagine/area/` con un indirizzo per scheda; anche il pannello del direttivo (`Direttivo.tsx`) è portato, con l'editor delle pagine (`Editor.tsx`, scaricato a parte solo quando si apre, per non appesantire il primo caricamento).
- **Assets**: i file in `public/` sono serviti direttamente da Cloudflare (`[assets]`), senza passare dal codice.
- **Database**: D1, cioè SQLite gestito da Cloudflare. Schema in `schema.sql`, nessun ORM.
- **Foto**: R2, caricate dall'editor delle pagine, salvate come `foto/<uuid>.<ext>` e servite su `/foto/<uuid>.<ext>`.

## Flusso di una richiesta

1. `/` e `/index.html` restituiscono la SPA con CSP e `X-Frame-Options: DENY`; `/nuovo/...` restituisce il nuovo frontend React.
2. `/foto/*` legge da R2; `/calendario.ics` genera il feed.
3. `/api/*`:
   - richieste non GET con `Origin` diverso dal sito: 403;
   - API pubbliche (eventi, numeri, archivio, richiesta, iscrizione ospite, pagina uscita, setup, login, logout);
   - lettura della sessione dal cookie, poi API dei soci;
   - blocco se l'utente deve ancora cambiare la password temporanea;
   - API `/api/admin/*` solo per ruolo `direttivo`.
4. Errori non gestiti: log del Worker e 500 generico.

## App installabile (PWA)

- `public/manifest.webmanifest` e le icone in `public/img/` (`icona-192.png`, `icona-512.png`, `icona-maskable-512.png`, `apple-touch-icon.png`) rendono il sito installabile.
- `src/app/pwa/sw.ts` è il service worker (Workbox), generato dal build con `vite-plugin-pwa` in modalità `injectManifest` e pubblicato come `/sw.js` con scope `/`. Lo registrano `pagina.html` e il nuovo frontend (`src/app/pwa/registra.ts`), solo su https o localhost; mai l'anteprima con dati di esempio né `vite dev`:
  - file del build (`nuovo/index.html`, js e css di `/assets/`, logo e icona) e la pagina `/`: salvati all'installazione con la loro impronta;
  - pagina del sito storico (`/`): prima la rete, se manca o non risponde entro 4 secondi l'ultima copia presa dalla rete o quella del build;
  - pagine del nuovo frontend (`/nuovo/...`): prima la rete, senza rete `nuovo/index.html` del build, che corrisponde ai js e css salvati;
  - API: si salvano **solo** le risposte con `X-Offline: si`; senza rete si serve la copia con `X-Da-Cache: si` e la pagina mostra l'avviso offline con la data del salvataggio; se una risposta torna senza l'intestazione (per esempio una pagina rimessa in bozza) la copia viene cancellata;
  - immagini `/img/` e caratteri `/fonts/`: copia subito e aggiornamento in background; foto `/foto/`: copia permanente (nomi unici); massimo 150 file;
  - richieste diverse da GET, `/calendario.ics` e tutto il resto: solo rete.
- Cache con prefisso `tq-` (`tq-precache`, `tq-shell`, `tq-dati`, `tq-statici`); all'attivazione si cancellano le altre `tq-`, comprese quelle del vecchio `public/sw.js` scritto a mano. Il build mette nel service worker l'impronta di ogni file e di `src/pagina.html` (più la versione pubblicata), quindi ogni pubblicazione che cambia qualcosa produce un `/sw.js` nuovo: la versione nuova resta in attesa e compare "Nuova versione disponibile" con il pulsante Aggiorna, sia sul sito storico sia su `/nuovo/`.
- Dietro la password della beta `manifest.webmanifest`, `/img/` e `/fonts/` restano liberi; `sw.js` e i file del build passano dalla password, che il browser rimanda da solo anche alle richieste del service worker.
- Sito storico: l'area soci senza rete mostra un messaggio e nessun dato personale; nulla dell'area soci o del direttivo viene salvato sul dispositivo.
- Nuovo frontend (`/nuovo/area`): profilo, avvisi, documenti e "Le mie uscite" del socio collegato si salvano in IndexedDB (database `tq-soci`, `src/app/pwa/dati-soci.ts`) e senza rete si mostrano con l'avviso offline; l'elenco delle uscite arriva già dalla copia del service worker. Si salva solo ciò che passa da `apiSocio` (`src/app/pwa/area-offline.ts`), mai i dati del direttivo. La copia si cancella al logout (anche senza rete), su qualunque risposta 401 e quando `/api/me` dice che la sessione non c'è più. Senza rete i pulsanti che modificano dati (iscrizione, annullamento, proposta, profilo, password) sono disattivati con il messaggio che serve la connessione. Le query di TanStack Query usano `networkMode: 'always'`, così partono anche offline e trovano le copie.

## Ruoli

| Ruolo | Come si ottiene | Cosa può fare |
|---|---|---|
| Visitatore | nessun login | sito pubblico, richiesta di adesione, iscrizione a uscite aperte |
| Socio | richiesta approvata o aggiunto a mano | area soci |
| Direttivo | primo avvio, oppure promosso da un altro membro del direttivo | tutto, incluso il pannello di gestione |

## Contenuti

- **Nel database**: uscite, pagine delle uscite (JSON a blocchi in `eventi.pagina`), soci, richieste, iscrizioni, avvisi, documenti, proposte.
- **Nel codice** (`src/pagina.html`): direttivo, convenzioni, FAQ, contatti, link Telegram. Per cambiarli serve un deploy.

## Deploy e ambienti

Un solo ambiente di produzione, pubblicato a mano con `npm run deploy`. Non c'è staging.
Per lo sviluppo si usa `npm run dev` (Vite) con D1 locale.

GitHub Actions (`.github/workflows/ci.yml`) su ogni PR: typecheck, ESLint e Prettier, test delle API con Vitest
nel runtime Workers (`tests/api/`, D1 locale inizializzato da `schema.sql`), validazione OpenSpec, build, e test
end-to-end con Playwright su telefono e computer (`tests/e2e/`).

## Limiti del piano gratuito (indicativi, da verificare sulla documentazione Cloudflare)

Workers 100.000 richieste al giorno, D1 5 GB e 5 milioni di letture al giorno, R2 10 GB.
Per un'associazione con qualche centinaio di soci sono ampiamente sufficienti.
