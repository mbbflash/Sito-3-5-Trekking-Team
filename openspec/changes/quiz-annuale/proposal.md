# Proposal

## Why

Il quiz della cena sociale vive in una repo a parte (`mbbflash/app-quiz-annuale-3-5`): un solo `index.html` su
GitHub Pages, con Firebase Realtime Database per il gioco in diretta e un Google Sheet (Apps Script con PIN) per
domande e risultati. Ha tre limiti: punteggio e risposta giusta li calcola il telefono (si può barare), il tempo
dipende dall'orologio di ogni telefono, e vive su un secondo fornitore con chiavi, regole e PIN da tenere allineati.

Matteo (12 dicembre 2026) vuole il quiz con la stessa architettura e la stessa grafica del sito, protetto da una
password chiesta dal sito, mantenendo il Google Sheet. Una prima versione "ponte" (PR 60: quiz originale servito dal
Worker del sito su `quiz.beta`, Firebase invariato) è in `main` ma non è mai stata pubblicata. Visto che per la cena
del 12/12 si usa ancora la versione su GitHub Pages, Matteo ha scelto l'architettura definitiva: **tutto su
Cloudflare** (circa 30 giocatori in contemporanea, largamente nel piano gratuito). Ha poi chiesto che il quiz sia
**un'app a sé**: indirizzo `quiz.trequintitrekking.it`, release proprie, identità riconoscibile pur con la stessa
grafica e lo stesso ecosistema, e un'**area amministrativa** del quiz invece della regia nel pannello del direttivo.

## What Changes

- **Gioco in diretta su un Durable Object** (`PartitaQuiz`, archiviazione SQLite, disponibile nel piano gratuito):
  una partita = un oggetto. I telefoni si collegano con un WebSocket (API con ibernazione). Il server tiene lo stato,
  misura i tempi con il proprio orologio, calcola i punti e manda la risposta giusta solo dopo la rivelazione.
  Al tempo scaduto la domanda si chiude da sola (alarm del Durable Object).
- **App separata nella stessa repo**: Worker `tre-quinti-quiz` su `quiz.trequintitrekking.it`, con build, anteprima
  delle PR, workflow di pubblicazione **Pubblica quiz** e release GitHub proprie (tag `quiz-v<data>-<commit>`, non
  segnate come "latest" per non coprire quelle del sito). Pubblicare il quiz non tocca il sito e viceversa.
- **Stesso ecosistema**: stessa repo, CI, regole OpenSpec, TypeScript strict, React, Tailwind, caratteri, colori,
  icone e componenti condivisi; stesso database D1 del sito (per gli account dell'area amministrativa).
- **Identità propria**: nome "Quiz Tre Quinti", intestazione e icona sue, manifest per installarlo come app a parte,
  piè di pagina "un'app di Tre Quinti Trekking" con link al sito, versione e data.
- **Area amministrativa del quiz** (`quiz.trequintitrekking.it/admin`) con login proprio e le credenziali del sito:
  entrano i membri del direttivo e i soci nominati **organizzatori del quiz** dal direttivo nell'area stessa, senza
  PIN. Da lì si creano le partite, si scrivono le domande, si conduce la serata e si salvano i risultati.
- **Domande e risultati nel database del sito** (tabelle nuove `quiz_partite`, `quiz_domande`, `quiz_risultati`),
  divisi per partita, così ogni evento ha la sua partita e resta lo storico.
- **Google Sheet tramite l'account di servizio del sito** (lo stesso di iscrizioni e soci): "Carica dal foglio"
  legge la scheda Domande, "Salva nel foglio" scrive le domande e "Salva risultati" aggiunge le righe alla scheda
  Risultati, con le stesse colonne di oggi. Sparisce l'Apps Script con il PIN.
- **Accesso dei giocatori con la password della serata** (secret `QUIZ_PASSWORD`, come nel ponte): schermata
  dell'app, cookie firmato di 24 ore, QR con la password nel frammento. Gli ospiti possono giocare.
- **Vista da proiettore** (`quiz.trequintitrekking.it/schermo`): domanda, timer, risposte arrivate, distribuzione
  dopo la rivelazione, classifica e podio, per lo schermo grande in sala.
- Restano dal quiz originale: avatar disegnato, nome, suoni, coriandoli, modalità sincronizzata e libera,
  riconoscimenti speciali, meta del prossimo anno, Story 1080x1920 da scaricare o condividere.
- **Via il ponte**: il Worker del sito torna com'era prima della PR 60 (niente `quiz.beta`, niente rotte del quiz,
  protezione beta invariata); tolti `public/quiz-file/` (gioco JavaScript, Firebase e qrcodejs copiati), le regole
  Firebase e l'Apps Script in `docs/quiz/`. Nessuna origine esterna nella CSP del quiz.

Scartati: lo stesso Worker del sito con un secondo dominio (non permette release separate e lega ogni pubblicazione
del quiz a quella del sito); un database D1 solo per il quiz (l'area amministrativa dovrebbe duplicare gli account);
tenere Firebase con l'interfaccia in React. Per avere punteggi calcolati dal server servirebbero le Cloud
Functions, che richiedono il piano Blaze con carta; resterebbero due fornitori e due sistemi di accesso.

## Impact

- Zone sensibili previste: configurazione Cloudflare nuova `wrangler.quiz.jsonc` (Worker, dominio, Durable Object,
  D1 condiviso, ambiente anteprima) e `wrangler.jsonc` del sito (tolto il dominio del ponte); workflow GitHub (nuovo
  "Pubblica quiz", anteprima e CI estese al quiz); `vite.quiz.config.ts` e `vite.config.ts` (tolte le pagine del
  ponte); schema del database (quattro tabelle nuove, solo `CREATE TABLE IF NOT EXISTS`); login e permessi (login
  dell'area amministrativa con gli account del sito, organizzatori, password della serata); CSP del quiz;
  una dipendenza nuova `uqr` (QR in SVG, MIT, nessuna dipendenza).
- Costi: zero. Durable Objects con SQLite sono nel piano Workers Free (100.000 richieste al giorno; i messaggi
  WebSocket in arrivo contano 1 su 20). Una serata con 30 telefoni usa poche migliaia di messaggi.
- Firebase non serve più: il progetto `quiz-tre-quinti` si può lasciare com'è per la versione su GitHub Pages.
- Passi manuali di Matteo, dalla dashboard: dopo la prima pubblicazione secret del Worker `tre-quinti-quiz`
  (`QUIZ_PASSWORD`, `QUIZ_FOGLIO_ID`, `GOOGLE_SA_EMAIL`, `GOOGLE_SA_KEY`), condivisione del foglio del quiz con l'email
  dell'account di servizio (Editor), nessun record DNS `quiz` già esistente. Il token Cloudflare di GitHub è lo
  stesso del sito.

## Capabilities

### New Capabilities
- `quiz-serata`: app del quiz in diretta delle serate dell'associazione su `quiz.trequintitrekking.it`, con area
  amministrativa, pubblicazione e release proprie.
