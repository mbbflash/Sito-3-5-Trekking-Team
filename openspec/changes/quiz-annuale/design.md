# Design

## Indirizzi
- `wrangler.jsonc`: secondo dominio personalizzato `quiz.beta.trequintitrekking.it` nelle `routes` di produzione.
  Il certificato lo crea Cloudflare insieme al dominio personalizzato (vale anche per i sottodomini a due livelli).
  L'anteprima resta solo su workers.dev.
- "Dominio del quiz" = nome host che inizia con `quiz.`. Lì il Worker risponde solo a: `/` (pagina del quiz o
  schermata di accesso), `/api/quiz/*`, `/assets/*`, `/quiz-file/*`, `/img/*`, `/fonts/*`. Il resto è 404.
- Su ogni altro host la stessa pagina è su `/quiz` (per anteprime delle PR e prove), dietro l'eventuale basic auth.

## Accesso
- `POST /api/quiz/accesso` con `{ password }`: confronto in tempo costante con il secret `QUIZ_PASSWORD` (hash
  SHA-256 di entrambi, come la protezione beta). Giusta: cookie `tq_quiz` HttpOnly, Secure, SameSite=Lax, Path=/,
  24 ore, firmato con `firma()` di `lib/firma.ts`. Chiave di firma: `quiz:` + `QUIZ_PASSWORD` + `chiaveFirma(env)`,
  così cambiare la password chiude tutti gli accessi.
- Tentativi: tabella `tentativi_login` con chiave `quiz:<IP>`, al massimo 30 errori in 15 minuti (più largo del
  login dei soci perché alla cena molti telefoni possono uscire dallo stesso IP del locale). Oltre: 429.
- `POST /api/quiz/uscita` cancella il cookie. Senza `QUIZ_PASSWORD`: ogni accesso risponde 503 "Quiz chiuso".
- Pagina: con cookie valido il Worker serve `quiz.html` del build, senza la schermata di accesso `quiz-accesso.html`.
  I file in `/quiz-file/` (gioco e librerie) senza cookie rispondono 401.
- Password nel QR: la regia genera il link `https://<host>/#accesso=<password>`. La schermata di accesso legge il
  frammento (che non arriva al server né nei log), prova l'accesso e lo toglie dalla barra degli indirizzi.

## Build e grafica
- Due pagine nuove nel build del client: `quiz.html` e `quiz-accesso.html` (input di rolldown in `vite.config.ts`),
  con il foglio `src/quiz/quiz.css` (Tailwind 4, token del sito: `tq-forest` = `#730b2d`, `tq-pine` = `#8f1a3f`,
  font Barlow da `/fonts/caratteri.css`). La schermata di accesso è `src/quiz/accesso.ts` (TypeScript strict).
- Il gioco è `public/quiz-file/quiz.js`: lo script del vecchio `index.html` quasi invariato, senza la configurazione
  Tailwind in pagina. Firebase compat 9.23 e qrcodejs in `public/quiz-file/vendor/` (licenze Apache 2.0 e MIT).
- `quiz.html` non ha script in pagina: la CSP è `script-src 'self' https://*.firebasedatabase.app` (il ripiego
  long-polling di Firebase carica script dal database), `connect-src 'self' wss://*.firebasedatabase.app
  https://*.firebasedatabase.app https://identitytoolkit.googleapis.com https://securetoken.googleapis.com
  https://script.google.com https://script.googleusercontent.com`, `frame-src https://*.firebaseapp.com`, stili e
  font solo dal sito, `X-Frame-Options: DENY`.
- Il service worker del sito non viene registrato sul dominio del quiz.

## Gioco
- Ora condivisa: `.info/serverTimeOffset` di Firebase; `adesso()` = `Date.now()` + scarto. La regia scrive
  `questionStartedAt` con `adesso()` e i telefoni calcolano tempo rimasto e punti con `adesso()`.
- Regole Firebase (`docs/quiz/database.rules.json`, da incollare in console): una risposta a `answers/$q` si accetta
  solo se la partita è in modalità libera, oppure se `live/phase` è `question`, `live/questionIndex` è `$q` e
  `now` non supera l'inizio più il tempo della domanda più 3 secondi.
- Restano sul telefono, fino alla migrazione: calcolo dei punti e risposta giusta leggibile nella stanza. Rischio
  accettato per una serata tra soci.
- Google Sheet: `docs/quiz/Code.gs` invariato (Apps Script con PIN), con l'URL già usato oggi.
