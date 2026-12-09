# Tasks

## 1. Manifest e icone

- [ ] 1.1 Generare `icona-192.png`, `icona-512.png`, `icona-maskable-512.png` e `apple-touch-icon.png` da `public/img/logo.png` e verificare dimensioni e margine della maskable con maskable.app
- [ ] 1.2 Creare `public/manifest.webmanifest` secondo la spec e verificare con il pannello Application di Chrome DevTools che non ci siano errori
- [ ] 1.3 Aggiungere in `src/pagina.html` il link al manifest, `apple-touch-icon` e i meta `apple-mobile-web-app-*`, e verificare l'aggiunta alla schermata Home su un iPhone

## 2. Allow-list lato server

- [ ] 2.1 In `src/index.js` aggiungere `X-Offline: si` alle risposte di `/api/eventi`, `/api/archivio`, `/api/numeri` e `/api/eventi/:id/pagina` solo se pubblicata; verificare con `curl -I` in `wrangler dev` che una bozza non abbia l'intestazione
- [ ] 2.2 Aggiornare `docs/api.md` con la nuova intestazione e verificare `npm run spec:validate`

## 3. Service worker

- [ ] 3.1 Scrivere `public/sw.js` con le strategie del design (shell rete-prima con timeout, API marcate rete-prima, immagini cache con limite, solo rete per il resto) e verificare in DevTools, modalità offline, che home, uscite e una pagina visitata si aprano
- [ ] 3.2 Verificare in DevTools > Cache Storage che dopo login e navigazione nell'area soci e nel pannello direttivo non ci siano risposte di `/api/me`, `/api/mie`, `/api/admin/*` o bozze
- [ ] 3.3 Implementare versionamento e pulizia delle cache vecchie, e verificare che cambiando `VERSIONE` le cache precedenti spariscano

## 4. Interfaccia

- [ ] 4.1 Registrare il service worker in `src/pagina.html` e mostrare l'avviso "Nuova versione disponibile" con pulsante Aggiorna; verificare con due deploy locali successivi
- [ ] 4.2 Mostrare l'avviso offline con data dell'ultimo aggiornamento quando una risposta arriva con `X-Da-Cache: si`, e i messaggi "serve la connessione" su login, moduli e area soci; verificare in modalità offline
- [ ] 4.3 Aggiungere il pulsante "Installa l'app" nel menu e la voce FAQ per iPhone, seguendo DESIGN.md; verificare su Chrome Android e desktop che compaia e sparisca dopo l'installazione
- [ ] 4.4 Riportare in `anteprima/index.html` gli stessi elementi di interfaccia senza registrare il service worker, e verificare che l'anteprima si apra da file senza errori in console

## 5. Verifica finale e documentazione

- [ ] 5.1 Eseguire Lighthouse (categoria PWA/installabilità) sulla versione deployata e allegare il risultato alla PR
- [ ] 5.2 Aggiornare README.md (funzionalità), `docs/architettura.md` (service worker e cache) e LEGGIMI.md (cambiare `VERSIONE` a ogni deploy, procedura di rollback), e verificare i link

## Workflow follow-up

- Archiviare la change con `/openspec-archive-change` dopo il deploy in produzione.
