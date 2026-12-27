# Architettura

## Schema generale

```
Browser (SPA React in src/app)
   │  fetch JSON /api/*, cookie __Host-tq_sessione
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
- **Frontend**: React 19 + React Router + TanStack Query + Tailwind 4 in `src/app/`, servito su `/` (fase 4 della change `migrazione-stack`; il vecchio `src/pagina.html` è stato rimosso).
  - entrata `index.html` e `src/app/main.tsx`; indirizzi a percorso (`/eventi`, `/eventi/12`, `/area/direttivo/soci`; i vecchi `/uscite` rimandano a `/eventi`); schermate in `src/app/pagine/`, pezzi comuni in `src/app/componenti/`;
  - lo stile è un solo foglio, `src/app/stili.css` (la grafica del sito storico più quella delle schermate nuove), con i token di `DESIGN.md` in Tailwind (senza il reset di base, per non cambiare l'aspetto); il tema scuro è in `tema-scuro.css`, l'editor delle pagine in `stili-editor.css`, e qualche schermata caricata a parte ha il suo foglio. Il test `tests/unit/stili-vivi.test.ts` fallisce se un foglio tiene regole per classi che nessun componente usa più;
  - la formattazione dei testi delle pagine (`src/shared/formatta.ts`) è condivisa e ha test in `tests/unit/`;
  - il build mette il frontend in `dist/client/` (`index.html` e `assets/`); gli indirizzi che non sono API né file li gestisce il Worker, che risponde con `index.html` (binding `ASSETS`) e una CSP senza script inline. I vecchi link con hash (`/#uscite`) e quelli della beta (`/nuovo/...`) non vengono convertiti: portano alla home o a "Pagina non trovata";
  - il modulo di adesione è `src/app/componenti/ModuloAdesione.tsx` (invio a `/api/richiesta`); l'area soci è in `src/app/pagine/area/` con un indirizzo per scheda; il pannello del direttivo è `Direttivo.tsx`, con l'editor delle pagine (`Editor.tsx`, scaricato a parte solo quando si apre, per non appesantire il primo caricamento).
- **Assets**: i file in `public/` sono serviti direttamente da Cloudflare (`[assets]`), senza passare dal codice.
- **Posizione**: il Worker gira vicino al database (`placement` in `wrangler.jsonc`, change `risposte-piu-veloci`), così più letture nella stessa risposta costano pochi millisecondi; l'intestazione `cf-placement` dice dove ha lavorato. Le letture che non dipendono l'una dall'altra partono insieme.
- **Database**: D1, cioè SQLite gestito da Cloudflare. Schema in `schema.sql`, nessun ORM.
- **Foto**: R2, caricate dall'editor delle pagine, salvate come `foto/<uuid>.<ext>` e servite su `/foto/<uuid>.<ext>`.

## Flusso di una richiesta

1. Gli indirizzi del frontend (GET fuori da `/api/` che non sono file) restituiscono `index.html` con CSP, `X-Frame-Options: DENY` e Trusted Types in sola osservazione (`Content-Security-Policy-Report-Only: require-trusted-types-for 'script'`: le violazioni finiscono nel registro degli errori, change `trusted-types-osservazione`) (ogni risposta del Worker ha anche HSTS, `nosniff` e `Referrer-Policy`); i file li servono gli assets. `/assets/`, `/img/` e `/fonts/` non passano nemmeno dal Worker, quindi non contano tra le richieste gratuite, e prendono le stesse intestazioni di sicurezza da `public/_headers` (change `file-statici-diretti`); `/sw.js` passa dal Worker perché su `beta.` e `www.` risponde in modo diverso.
2. `/foto/*` legge da R2; `/calendario.ics` genera il feed. Foto, feed e `/llms-full.txt` restano nella cache di Cloudflare
   (feed e testo per 5 minuti, `src/worker/lib/cache.ts`).
3. `/api/*`:
   - richieste non GET con `Origin` diverso dal sito, o senza `Origin` e con `Sec-Fetch-Site` di un altro sito: 403;
   - API pubbliche (eventi, numeri, archivio, richiesta, iscrizione ospite, pagina uscita, setup, login, logout);
   - lettura della sessione dal cookie, poi API dei soci;
   - blocco se l'utente deve ancora cambiare la password temporanea;
   - API `/api/admin/*` solo per ruolo `direttivo`.
4. Errori non gestiti: log del Worker e 500 generico.

## Giri programmati

Tre cron in `wrangler.jsonc` (il piano gratuito ne concede 5 per account, gli altri 2 sono dell'anteprima). Ogni esecuzione ha i
suoi limiti di tempo di calcolo e di chiamate esterne, quindi il lavoro è diviso (change `giro-orario-leggero`, `src/worker/giri.ts`):

- **ogni ora in punto**, `giroAvvisi`: conferme e ospiti scaduti, avviso degli errori, riepilogo del lunedì ed email in coda;
- **ogni ora ai 20**, `giroFogli`: foglio soci, fogli delle uscite, copia sulla vecchia app, Wrapped, uno dopo l'altro con un solo
  accesso a Google per tipo di permesso;
- **ogni notte alle 3:30 UTC**, `puliziaGiornaliera`: dati scaduti.

Ogni giro scrive una riga nei log con i passi, la durata e l'esito, senza dati di persone. Log e tracce restano 7 giorni in
Cloudflare > Workers > tre-quinti-trekking > Observability; le tracce dicono quanto dura ogni chiamata a D1, R2 e Google.

## App installabile (PWA)

- `public/manifest.webmanifest` e le icone in `public/img/` (`icona-192.png`, `icona-512.png`, `icona-maskable-512.png`, `apple-touch-icon.png`) rendono il sito installabile.
- `src/app/pwa/sw.ts` è il service worker (Workbox), generato dal build con `vite-plugin-pwa` in modalità `injectManifest` e pubblicato come `/sw.js` con scope `/`. Lo registra il frontend (`src/app/pwa/registra.ts`), solo su https o localhost; mai l'anteprima con dati di esempio né `vite dev`:
  - file del build (`index.html`, js e css di `/assets/`, logo e icona): salvati all'installazione con la loro impronta, tranne quelli che servono solo con la rete (editor, statistiche e altri strumenti del direttivo, quiz: elenco `SOLO_CON_LA_RETE` in `vite.config.ts`, controllato da `npm run bundle:check`);
  - pagine del sito (ogni indirizzo fuori da `/api/` e `/foto/` che non è un file): prima la rete, se manca o non risponde entro 4 secondi `index.html` del build, che corrisponde ai js e css salvati;
  - API: si salvano **solo** le risposte con `X-Offline: si`; senza rete, o se la rete non risponde entro 4 secondi, si serve la copia con `X-Da-Cache: si` e la pagina mostra l'avviso offline con la data del salvataggio; se una risposta torna senza l'intestazione (per esempio una pagina rimessa in bozza) la copia viene cancellata;
  - immagini `/img/` e caratteri `/fonts/`: copia subito e aggiornamento in background; foto `/foto/`: copia permanente (nomi unici); massimo 150 file;
  - richieste diverse da GET, `/calendario.ics` e tutto il resto: solo rete.
- Cache con prefisso `tq-` (`tq-precache`, `tq-dati`, `tq-statici`); all'attivazione si cancellano le altre `tq-`, comprese quelle del vecchio `public/sw.js` scritto a mano e `tq-shell`, la copia della pagina del sito storico. Il build mette nel service worker l'impronta di ogni file (la versione pubblicata è scritta nel bundle), quindi ogni pubblicazione che cambia qualcosa produce un `/sw.js` nuovo: la versione nuova resta in attesa e compare "Nuova versione disponibile" con il pulsante Aggiorna.
- Dietro la password della beta `manifest.webmanifest`, `/img/`, `/fonts/` e `/assets/` restano liberi; `sw.js` passa dal Worker.
- Area soci (`/area`): chi non ha fatto l'accesso su quel dispositivo, senza rete, vede solo un messaggio e nessun dato personale. Per il socio collegato profilo, avvisi, documenti e "Le mie uscite" del socio collegato si salvano in IndexedDB (database `tq-soci`, `src/app/pwa/dati-soci.ts`) e senza rete si mostrano con l'avviso offline; l'elenco delle uscite arriva già dalla copia del service worker. Si salva solo ciò che passa da `apiSocio` (`src/app/pwa/area-offline.ts`), mai i dati del direttivo. La copia si cancella al logout (anche senza rete) e quando `/api/me` dice che la sessione non c'è più; un 401 da solo non basta, si chiede prima a `/api/me`. Vale 30 giorni dall'ultima apertura con la rete, 7 per il direttivo. Tutto ciò che resta sul dispositivo di chi è entrato (copie, spunte dello zaino, badge visti, testi in preparazione) è elencato in `src/app/pwa/dispositivo.ts`, dove va aggiunta ogni chiave nuova: "Esci" lo toglie dall'area soci e dalla gestione del quiz, e le altre schede aperte si ricaricano (canale `tq-socio`). I testi in preparazione (riserva dell'editor, "Nuova uscita") hanno il loro proprietario e durano 30 giorni. Se "Esci" non riesce ad arrivare al sito resta un segno sul dispositivo e l'accesso si chiude alla prima apertura con la rete, prima di chiedere chi è collegato (change `dispositivo-pulito`). Senza rete i pulsanti che modificano dati (iscrizione, annullamento, proposta, profilo, password) sono disattivati con il messaggio che serve la connessione. Le query di TanStack Query usano `networkMode: 'always'`, così partono anche offline e trovano le copie.

## Ruoli

| Ruolo | Come si ottiene | Cosa può fare |
|---|---|---|
| Visitatore | nessun login | sito pubblico, richiesta di adesione, iscrizione a uscite aperte |
| Socio | richiesta approvata o aggiunto a mano | area soci |
| Direttivo | primo avvio, oppure promosso da un altro membro del direttivo | tutto, incluso il pannello di gestione |

## Contenuti

- **Nel database**: uscite, pagine delle uscite (JSON a blocchi in `eventi.pagina`), pagine del sito modificate dal direttivo (tabella `pagine`, con bozza e versione pubblicata), soci, richieste, iscrizioni, avvisi, documenti, proposte.
- **Pagine del sito a blocchi**: Home, Associazione (con il direttivo), Convenzioni, FAQ e Contatti. Finché il direttivo non ne pubblica una versione, il sito mostra il contenuto di partenza scritto in `src/shared/pagine-predefinite.ts` (change `pagine-modificabili`).
- **Nel codice** (`src/app/dati.ts`): informativa privacy e sintesi dello statuto. L'informativa del quiz è in `src/quiz/informativa.ts`. Per cambiarli serve una pubblicazione.

## Deploy e ambienti

Un solo ambiente di produzione, pubblicato a mano dal workflow **Pubblica in produzione** (solo da `main`, ambiente
GitHub `produzione`). Non c'è staging.
Per lo sviluppo si usa `npm run dev` (Vite) con D1 locale.

GitHub Actions (`.github/workflows/ci.yml`) su ogni PR: typecheck, ESLint e Prettier, test delle API con Vitest
nel runtime Workers (`tests/api/`, D1 locale inizializzato da `schema.sql`), validazione OpenSpec, build, e test
end-to-end con Playwright su computer (`tests/e2e/`); su telefono girano solo i test con il tag `@telefono`
(menu, layout delle pagine principali, modulo d'iscrizione, area soci).
La repo è pubblica, quindi Actions è gratuito: la CI punta sulla velocità (change `ci-veloce-pubblica`). Un job
rapido guarda se la PR tocca codice; poi partono insieme "Tipi, lint, spec e build", "Test API" e i test end-to-end
divisi in 3 parti, con npm e Chromium in cache; il job finale **Esito CI** è verde se nessuno è rosso. Le PR di soli
`*.md`, `docs/`, `openspec/` fanno solo lockfile, lint e spec. Sul push di `main` dopo il merge non si rifà nulla,
perché i file sono gli stessi già provati nella PR. Un push nuovo sulla PR annulla la run vecchia. Anche l'anteprima su
Cloudflare salta le PR di soli documenti, e il controllo "README allineato" parte solo quando la PR tocca i file che
controlla. La pubblicazione salta `npm run check` se il commit arriva da una PR con "Esito CI" verde.

## Limiti del piano gratuito (indicativi, da verificare sulla documentazione Cloudflare)

Workers 100.000 richieste al giorno, D1 5 GB e 5 milioni di letture al giorno, R2 10 GB.
Per un'associazione con qualche centinaio di soci sono ampiamente sufficienti.
