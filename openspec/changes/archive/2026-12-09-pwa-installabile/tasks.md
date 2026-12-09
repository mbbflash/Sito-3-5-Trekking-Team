# Tasks

## 1. Manifest e icone

- [x] 1.1 Generare `icona-192.png`, `icona-512.png`, `icona-maskable-512.png` e `apple-touch-icon.png` da `public/img/logo.png` e verificare dimensioni e margine della maskable con maskable.app
- [x] 1.2 Creare `public/manifest.webmanifest` secondo la spec e verificare con il pannello Application di Chrome DevTools che non ci siano errori
- [x] 1.3 Aggiungere in `src/pagina.html` il link al manifest, `apple-touch-icon` e i meta `apple-mobile-web-app-*`, e verificare l'aggiunta alla schermata Home su un iPhone
  - metadati presenti in `src/pagina.html` e in `nuovo/index.html`; provato da Matteo su iPhone sulla beta il 9 dicembre (icona e apertura senza barra di Safari)

## 2. Allow-list lato server

- [x] 2.1 In `src/index.js` aggiungere `X-Offline: si` alle risposte di `/api/eventi`, `/api/archivio`, `/api/numeri` e `/api/eventi/:id/pagina` solo se pubblicata; verificare con `curl -I` in `wrangler dev` che una bozza non abbia l'intestazione
- [x] 2.2 Aggiornare `docs/api.md` con la nuova intestazione e verificare `npm run spec:validate`

## 3. Service worker

- [x] 3.1 Scrivere `public/sw.js` con le strategie del design (shell rete-prima con timeout, API marcate rete-prima, immagini cache con limite, solo rete per il resto) e verificare in DevTools, modalità offline, che home, uscite e una pagina visitata si aprano
- [x] 3.2 Verificare in DevTools > Cache Storage che dopo login e navigazione nell'area soci e nel pannello direttivo non ci siano risposte di `/api/me`, `/api/mie`, `/api/admin/*` o bozze
- [x] 3.3 Implementare versionamento e pulizia delle cache vecchie, e verificare che cambiando `VERSIONE` le cache precedenti spariscano

## 4. Interfaccia

- [x] 4.1 Registrare il service worker in `src/pagina.html` e mostrare l'avviso "Nuova versione disponibile" con pulsante Aggiorna; verificare con due deploy locali successivi
- [x] 4.2 Mostrare l'avviso offline con data dell'ultimo aggiornamento quando una risposta arriva con `X-Da-Cache: si`, e i messaggi "serve la connessione" su login, moduli e area soci; verificare in modalità offline
- [x] 4.3 Aggiungere il pulsante "Installa l'app" nel menu e la voce FAQ per iPhone, seguendo DESIGN.md; verificare su Chrome Android e desktop che compaia e sparisca dopo l'installazione
  - pulsante e voce FAQ presenti nel sito storico e su `/nuovo/`; installabilità senza errori in Chromium (build di produzione, anche dietro la password della beta); provato da Matteo su Chrome Android sulla beta il 9 dicembre, insieme a offline e uscita dall'area soci
- [x] 4.4 Riportare in `anteprima/index.html` gli stessi elementi di interfaccia senza registrare il service worker, e verificare che l'anteprima si apra da file senza errori in console

## 5. Verifica finale e documentazione

- [x] 5.1 Eseguire Lighthouse (categoria PWA/installabilità) sulla versione deployata e allegare il risultato alla PR
  - dal service worker scritto a mano si è passati a quello generato dal build (change `migrazione-stack`, task 4.1): Lighthouse (mobile) di Matteo su beta.trequintitrekking.it/nuovo/ il 9 dicembre: prestazioni 98, accessibilità 93, buone pratiche 100, SEO 58. La SEO bassa dipende soprattutto dal `noindex` voluto sulla beta (change beta-protetta); mancava la meta description, aggiunta. Lighthouse 12 non ha più la categoria PWA; l'installabilità è verificata in Chromium e sui telefoni
- [x] 5.2 Aggiornare README.md (funzionalità), `docs/architettura.md` (service worker e cache) e LEGGIMI.md (cambiare `VERSIONE` a ogni deploy, procedura di rollback), e verificare i link

## Workflow follow-up

- Archiviare la change con `/openspec-archive-change` dopo il deploy in produzione.
