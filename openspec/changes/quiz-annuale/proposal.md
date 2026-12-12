# Proposal

## Why

Il quiz della cena sociale vive in una repo a parte (`mbbflash/app-quiz-annuale-3-5`): un solo `index.html` su
GitHub Pages, con Firebase Realtime Database per il gioco in diretta e un Google Sheet (Apps Script con PIN) per
domande e risultati. Ha tre limiti: punteggio e risposta giusta li calcola il telefono (si può barare), il tempo
dipende dall'orologio di ogni telefono, e vive su un secondo fornitore con chiavi, regole e PIN da tenere allineati.

Matteo (12 dicembre 2026) vuole il quiz dentro il sito, con la stessa architettura e la stessa grafica, su
`quiz.beta.trequintitrekking.it`, protetto da una password chiesta dal sito, mantenendo il Google Sheet. Una prima
versione "ponte" (PR 60: quiz originale servito dal Worker, Firebase invariato) è in `main` ma non è mai stata
pubblicata. Visto che per la cena del 12/12 si usa ancora la versione su GitHub Pages, Matteo ha scelto
l'architettura definitiva: **tutto su Cloudflare**. Con circa 30 giocatori in contemporanea si resta largamente nel
piano gratuito.

## What Changes

- **Gioco in diretta su un Durable Object** (`PartitaQuiz`, archiviazione SQLite, disponibile nel piano gratuito):
  una partita = un oggetto. I telefoni si collegano con un WebSocket (API con ibernazione). Il server tiene lo stato,
  misura i tempi con il proprio orologio, calcola i punti e manda la risposta giusta solo dopo la rivelazione.
  Al tempo scaduto la domanda si chiude da sola (alarm del Durable Object).
- **Quiz in React e TypeScript strict** con i componenti e i token del sito, sullo stesso build: pagina dei giocatori
  e vista da proiettore su `quiz.beta.trequintitrekking.it`.
- **Regia nell'area del direttivo** del sito (`/area/direttivo/quiz` su `beta.trequintitrekking.it`): entra chi ha il
  ruolo direttivo, senza PIN. Da lì si creano le partite, si scrivono le domande, si conduce la serata e si salvano i
  risultati.
- **Domande e risultati nel database del sito** (tabelle nuove `quiz_partite`, `quiz_domande`, `quiz_risultati`),
  divisi per partita, così ogni evento ha la sua partita e resta lo storico.
- **Google Sheet tramite l'account di servizio del sito** (lo stesso di iscrizioni e soci): "Carica dal foglio"
  legge la scheda Domande, "Salva nel foglio" scrive le domande e "Salva risultati" aggiunge le righe alla scheda
  Risultati, con le stesse colonne di oggi. Sparisce l'Apps Script con il PIN.
- **Accesso dei giocatori con la password della serata** (secret `QUIZ_PASSWORD`, già fatto nel ponte): schermata
  del sito, cookie firmato di 24 ore, QR con la password nel frammento. Gli ospiti possono giocare.
- **Vista da proiettore** (`quiz.beta.trequintitrekking.it/schermo`): domanda, timer, risposte arrivate, distribuzione
  dopo la rivelazione, classifica e podio, per lo schermo grande in sala.
- Restano dal quiz originale: avatar disegnato, nome, suoni, coriandoli, modalità sincronizzata e libera,
  riconoscimenti speciali, meta del prossimo anno, Story 1080x1920 da scaricare o condividere.
- **Via il ponte**: tolti `public/quiz-file/` (gioco JavaScript, Firebase e qrcodejs copiati), le regole Firebase e
  l'Apps Script in `docs/quiz/`. Nessuna origine esterna nella CSP del quiz.

Scartato: tenere Firebase con l'interfaccia in React. Per avere punteggi calcolati dal server servirebbero le Cloud
Functions, che richiedono il piano Blaze con carta; resterebbero due fornitori e due sistemi di accesso.

## Impact

- Zone sensibili previste: `wrangler.jsonc` (binding e migrazione del Durable Object, anche per l'anteprima), schema
  del database (tre tabelle nuove, solo `CREATE TABLE IF NOT EXISTS`: le applica il workflow), login e permessi
  (regia solo per il direttivo, accesso dei giocatori con password della serata), CSP della pagina del quiz,
  `vite.config.ts` (pagina del quiz nel build), una dipendenza nuova `uqr` (QR in SVG, MIT, nessuna dipendenza).
- Costi: zero. Durable Objects con SQLite sono nel piano Workers Free (100.000 richieste al giorno; i messaggi
  WebSocket in arrivo contano 1 su 20). Una serata con 30 telefoni usa poche migliaia di messaggi.
- Firebase non serve più: il progetto `quiz-tre-quinti` si può lasciare com'è per la versione su GitHub Pages.
- Passi manuali di Matteo: secret `QUIZ_PASSWORD` e `QUIZ_FOGLIO_ID` sul Worker, condivisione del foglio del quiz con
  l'email dell'account di servizio (Editor), poi "Pubblica in produzione".

## Capabilities

### New Capabilities
- `quiz-serata`: quiz in diretta delle serate dell'associazione su `quiz.beta.trequintitrekking.it`, con regia nel
  pannello del direttivo.

### Modified Capabilities
- `piattaforma-sicurezza`: la protezione della beta non vale sul dominio del quiz.
