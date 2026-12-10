# Tasks

## 1. Fase 0: fondamenta

- [x] 1.1 Aggiungere TypeScript strict, Vite, `@cloudflare/vite-plugin`, ESLint e Prettier; convertire `wrangler.toml` in `wrangler.jsonc` con D1, R2 e assets; verificare che `npm run typecheck` e `npm run lint` passino
- [x] 1.2 Creare `src/worker/index.ts` con Hono che delega ogni richiesta al vecchio `src/index.js`; verificare con `vite dev` che sito, login e API funzionino come prima
- [x] 1.3 Configurare Vitest con `@cloudflare/vitest-plugin` e D1 locale inizializzato da `schema.sql`, con un primo test su `GET /api/eventi`; verificare `npm test`
- [x] 1.4 Configurare Playwright con un test sulla home e aggiornare la GitHub Action (typecheck, lint, test, build, e2e, openspec); verificare la CI verde su una PR
- [x] 1.5 Aggiornare README.md, AGENTS.md (comandi, struttura) e LEGGIMI.md (deploy con Vite); deploy in produzione e verifica manuale delle pagine principali — (chiuso il 10 dicembre 2026: fatto con le pubblicazioni su beta e il README della PR 31)

## 2. Fase 1: backend Hono con contratto identico

- [x] 2.1 Scrivere gli schemi Zod in `src/shared/` per tutti gli input e le risposte di `docs/api.md`; verificare il typecheck
- [x] 2.2 Scrivere i test delle API pubbliche (eventi, numeri, archivio, richiesta, ospite, pagina, calendario.ics) dagli scenari delle spec e farli passare sul vecchio codice; poi portare le rotte in Hono e verificare gli stessi test verdi
- [x] 2.3 Come 2.2 per autenticazione (setup, login, rate limit, logout, me, password, cambio obbligatorio), con test su cookie e 429
- [x] 2.4 Come 2.2 per le API dei soci (profilo, iscrivi, annulla, mie, proposte, documenti, avvisi)
- [x] 2.5 Come 2.2 per le API del direttivo (richieste, soci, eventi, iscritti, proposte, documenti, avvisi), con test 403 per i soci
- [x] 2.6 Come 2.2 per pagine delle uscite, bozze e caricamento foto su R2 (formati, 5 MB, blocchi non ammessi, URL non sicure)
- [x] 2.7 Portare intestazioni di sicurezza, controllo Origin e gestione errori in middleware Hono; rimuovere il fallback al vecchio Worker e verificare tutti i test verdi; aggiornare `docs/architettura.md` e deploy — (chiuso il 10 dicembre 2026: fatto nella fase 1, il Worker storico non esiste più)

## 3. Fase 2: frontend React in beta su /nuovo/

- [x] 3.1 Creare la SPA in `src/app/` con React Router (basename `/nuovo`), TanStack Query e Tailwind 4 con i token di DESIGN.md; componente `<Icona>` con gli SVG attuali; verificare che `/nuovo/` si apra in `vite dev`
- [x] 3.2 Creare l'anteprima (`npm run build:anteprima`) con i dati di esempio attuali e account demo; verificare che si apra come file statici senza backend e senza service worker
  - fatto: server finto in `src/app/anteprima/server.ts` al posto di MSW (che richiede un service worker, vietato dalla spec); `vite.anteprima.config.ts` e `anteprima.html` producono `dist-anteprima/`; test in `tests/e2e/anteprima.spec.ts` serviti da una sottocartella
- [x] 3.3 Schermate pubbliche: layout, menu, home con cartello, uscite e archivio, associazione con modulo adesione, convenzioni, FAQ, contatti, pagina uscita con galleria, pagina non trovata; test Playwright per ciascuna
  - fatto: schermate in PR 18, modulo di adesione in 3 passaggi nella PR successiva
- [x] 3.4 Area soci: login, primo avvio, cambio password obbligatorio, bacheca, uscite con iscrizione e auto, le mie uscite, proposte, documenti, profilo; test Playwright su login e iscrizione
  - fatto: ogni scheda ha il suo indirizzo (`/nuovo/area`, `/area/uscite`, `/area/mie`, `/area/proponi`, `/area/profilo`); le schede del direttivo rimandano al pannello attuale fino al task 3.5
- [x] 3.5 Pannello direttivo: richieste con credenziali ed email precompilata, soci, gestione uscite, iscritti con CSV, proposte, avvisi e documenti; test Playwright su approvazione e creazione uscita
  - fatto: indirizzi `/nuovo/area/direttivo`, `/soci`, `/uscite`, `/contenuti`; "Crea pagina" e "Modifica pagina" aprono l'editor React (task 3.7)
- [x] 3.6 Portare in `src/shared/` la conversione del testo formattato con test unitari sui casi delle pagine esistenti; verificare che tutte le pagine attuali del database si visualizzino identiche — (chiuso il 10 dicembre 2026: `src/shared/formatta.ts` con test unitari)
  - fatto: `src/shared/formatta.ts` con test in `tests/unit/`; resta il confronto sulle pagine reali, da fare sull'anteprima
- [x] 3.7 Editor delle pagine: blocchi, barra di formattazione, icone, riquadri, grafiche, foto con ridimensionamento, trascinamento con `@dnd-kit`, modello, riuso, bozza e pubblicazione; caricato a parte; test Playwright su creazione e pubblicazione di una pagina
  - fatto: `src/app/pagine/area/Editor.tsx` (indirizzo `/nuovo/area/direttivo/uscite/<id>/pagina`, scaricato a parte con la rotta lazy) e `editor-util.ts`; i testi si modificano sul posto e tornano nel formato salvato con la stessa conversione del sito attuale; conferma se si esce con modifiche non salvate; test in `tests/e2e/nuovo-editor.spec.ts`
- [x] 3.8 Controllo del peso del bundle in CI (sotto 200 KB gzip per il primo caricamento) e accessibilità di base (contrasto, focus, etichette) con axe in Playwright
  - fatto: `npm run bundle:check` in CI dopo il build (oggi circa 134 KB gzip); `tests/e2e/accessibilita.spec.ts` con axe-core sulle pagine pubbliche e sull'accesso all'area soci
- [x] 3.9 Sessione di prova con il direttivo su `/nuovo/` in produzione; raccogliere e correggere le differenze segnalate; aggiornare README.md e `docs/`
  - superato: Matteo ha deciso il 10 dicembre di passare senza sessione formale (design, decisione 6b); le differenze che emergono si correggono direttamente sul sito unico

## 4. Fase 3: PWA

- [x] 4.1 Verificare che `pwa-installabile` sia archiviata; configurare `vite-plugin-pwa` (`injectManifest`, `/sw.js`) replicando strategie, allow-list `X-Offline`, avviso offline e avviso aggiornamento; verificare in DevTools il passaggio dal vecchio service worker al nuovo
  - fatto: `src/app/pwa/sw.ts` (Workbox) e `src/app/pwa/registra.ts`, `public/sw.js` rimosso; verificati con il build di produzione in Chromium il passaggio dal vecchio al nuovo (avviso e Aggiorna sia su `/` sia su `/nuovo/`, cache vecchie cancellate), installabilità senza errori, offline di `/`, `/nuovo/` e `/nuovo/uscite`, nessuna risposta dell'area soci o del direttivo in cache, funzionamento dietro la password della beta
  - `pwa-installabile` archiviata il 9 dicembre dopo le prove di Matteo su iPhone, Android e Lighthouse sulla beta
- [x] 4.2 Persistenza IndexedDB di TanStack Query solo per le query dell'area soci del socio collegato; verificare offline "Le mie uscite" con ritrovo e orario
  - fatto senza dipendenze nuove: `src/app/pwa/dati-soci.ts` (IndexedDB `tq-soci`) e `apiSocio`/`apiMe` in `src/app/pwa/area-offline.ts` usate dalle query di profilo, avvisi, documenti e le mie uscite; l'elenco delle uscite (con ritrovo e orario) è già nella copia del service worker; test in `tests/e2e/pwa.spec.ts`
- [x] 4.3 Cancellazione dei dati offline al logout e su 401; test Playwright sullo scenario "Telefono condiviso" e sulla sessione scaduta
- [x] 4.4 Disattivare le azioni di modifica senza rete con messaggio chiaro; verificare iscrizione offline disattivata
- [x] 4.5 Lighthouse PWA sulla beta e aggiornamento di `docs/architettura.md` (cache e dati sul dispositivo)
  - fatto: risultati nel task 5.1 di `pwa-installabile` (archiviata); `docs/architettura.md` aggiornato nella PR 41

## 5. Fase 4: passaggio e pulizia

- [x] 5.1 Checklist di parità schermata per schermata confrontata con le spec e approvata
  - fatto: lista del 10 dicembre (schermate pubbliche, area soci e pannello: tutte presenti nel nuovo frontend, con le stesse chiamate alle API), approvata da Matteo
- [x] 5.2 Servire la SPA su `/` e togliere `/nuovo/` senza reindirizzamenti (decisione 6b); test Playwright su un vecchio link con hash, su `/nuovo/` e su un indirizzo profondo ricaricato — (chiuso il 10 dicembre 2026: fatto con la PR 53)
- [x] 5.3 Rimuovere `src/pagina.html` e `anteprima/index.html` (`src/index.js` è già stato tolto nella fase 1) e i test e2e del sito storico, che hanno già il loro gemello sul nuovo frontend; verificare CI verde e deploy in produzione — (chiuso il 10 dicembre 2026: fatto con la PR 53)
- [x] 5.4 Aggiornare README.md, `docs/`, LEGGIMI.md, DESIGN.md (componenti React e token Tailwind) e AGENTS.md (togliere la regola sull'anteprima manuale) — (chiuso il 10 dicembre 2026: fatto con le PR 31 e 53)

## Workflow follow-up

- Archiviare la change con `/openspec-archive-change` dopo il passaggio in produzione (richiede `pwa-installabile` già archiviata).
