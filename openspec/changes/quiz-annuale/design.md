# Design

## Quadro
```
telefoni         quiz.trequintitrekking.it/          ─┐
proiettore       quiz.trequintitrekking.it/schermo   ─┼─ Worker tre-quinti-quiz (Hono) ──► Durable Object PartitaQuiz
area admin       quiz.trequintitrekking.it/admin     ─┘          │                         (una per partita)
                                                                 ├──► D1 tre-quinti-db (condiviso col sito)
                                                                 └──► Google Sheet del quiz (account di servizio)
sito             beta.trequintitrekking.it  ─── Worker tre-quinti-trekking (invariato, senza il ponte)
```
Il Durable Object non è raggiungibile da fuori: ci arriva solo il Worker del quiz, che controlla l'accesso e passa
il ruolo della connessione in un'intestazione interna.

## Due app nella stessa repo
| | Sito | Quiz |
|---|---|---|
| Worker | `tre-quinti-trekking` (`wrangler.jsonc`) | `tre-quinti-quiz` (`wrangler.quiz.jsonc`) |
| Indirizzo | `beta.trequintitrekking.it` | `quiz.trequintitrekking.it` |
| Codice | `src/worker/`, `src/app/` | `src/quiz/worker/`, `src/quiz/app/` |
| Build | `vite.config.ts` | `vite.quiz.config.ts` (`npm run build:quiz`) |
| Anteprima PR | `pr-<n>-tre-quinti-trekking-anteprima` | `pr-<n>-tre-quinti-quiz-anteprima` (D1 di anteprima) |
| Pubblicazione | "Pubblica in produzione" | "Pubblica quiz" (`.github/workflows/quiz.yml`, conferma `PUBBLICA`) |
| Release | `v<data>-<commit>`, latest | `quiz-v<data>-<commit>`, `--latest=false` |
| Condiviso | `src/shared/` (testo, schemi, `src/shared/quiz/`), token grafici, `<Icona>`, `lib/password.ts`, `lib/sessione.ts`, `lib/firma.ts`, `foglio.ts` (`tokenGoogle`) | |

- `npm run check` controlla entrambe le app (tipi, lint, test API di sito e quiz, spec). Il workflow "Pubblica quiz"
  applica `schema.sql` (idempotente) prima del deploy, come quello del sito.
- Il ponte della PR 60 esce dal Worker del sito: via `quiz.beta` da `wrangler.jsonc`, `rotte/quiz.ts`,
  `dominioQuiz`, pagine `quiz*.html` e `public/quiz-file/`. Le parti utili (accesso con password, cookie, CSP)
  passano nel Worker del quiz.

## Identità
Nome "Quiz Tre Quinti". Stessi caratteri, colori e componenti; intestazione propria (marchio bianco su bordeaux con
il nome dell'app e un'icona "quiz"), favicon e icona dell'app proprie, `manifest` del quiz (installabile a parte,
`start_url` `/`), piè di pagina con "un'app di Tre Quinti Trekking", link al sito, versione e data
(`VITE_VERSIONE_QUIZ`). Niente service worker per ora: il quiz serve solo collegato.

## Area amministrativa
- `quiz.trequintitrekking.it/admin`: login con email e password degli account del sito (stessa tabella `utenti`,
  stessa verifica PBKDF2 e stesso limite di 8 tentativi). La sessione è una riga di `sessioni` (token con hash
  SHA-256, 30 giorni) con cookie `tq_quiz_admin` sul solo dominio del quiz. Chi ha `cambio_password` deve prima
  cambiarla sul sito (messaggio con link).
- Può entrare chi ha ruolo `direttivo` oppure è in `quiz_organizzatori`. Solo il direttivo nomina e toglie gli
  organizzatori, scegliendo tra i soci attivi.
- "Continua con Google" resta fuori: richiede un nuovo indirizzo di ritorno nel client OAuth. Possibile in seguito.

## Logica di gioco condivisa
`src/shared/quiz/` contiene tipi dei messaggi, calcolo dei punti, riconoscimenti, codifica dell'avatar e un
**riduttore puro** `applica(stato, azione, adesso)` che il Durable Object usa per ogni messaggio. Lo stesso riduttore
gira nell'anteprima con dati finti (simulatore in memoria), così l'anteprima mostra il gioco vero senza server.

- Punti: risposta giusta = 1000 + arrotondamento di 500 × tempo rimasto / tempo della domanda; sbagliata o mancata = 0.
  Tempo misurato dal Durable Object tra l'apertura della domanda e l'arrivo della risposta, con 1 secondo di
  tolleranza per la rete.
- Riconoscimenti come nel quiz originale (più veloce, serie più lunga, ecc.), calcolati dal server a fine partita.
- Vista per ruolo: giocatori e proiettore ricevono la domanda aperta **senza** la risposta giusta, che arriva solo
  nella fase di rivelazione; la regia riceve tutto.

## Durable Object `PartitaQuiz`
- Classe esportata da `src/quiz/worker/index.ts`, binding `PARTITE` in `wrangler.quiz.jsonc` (produzione e anteprima),
  migrazione `new_sqlite_classes: ["PartitaQuiz"]` con tag `v1`.
- Nome dell'oggetto = id della partita in D1 (`idFromName("partita-<id>")`).
- WebSocket con ibernazione: `ctx.acceptWebSocket(ws, [ruolo])`, ruolo e giocatore in `serializeAttachment`.
- Stato salvato con `ctx.storage.put("stato", ...)` a ogni cambio: sopravvive a ibernazione e riavvii.
- Fasi: `attesa` → `domanda` → `rivelazione` → (`classifica`) → `domanda` successiva … → `podio`. Modalità `libera`:
  ogni giocatore avanza da solo, con il suo tempo per domanda misurato dal server.
- Alla scadenza del tempo (alarm) la domanda passa da sola a `rivelazione`.
- Dopo ogni cambio il Durable Object manda a ogni connessione lo stato della sua vista (con 30 telefoni è più
  semplice e robusto delle differenze).

### Messaggi
Dal giocatore: `entra {nome, avatar, gettone?}`, `rispondi {domanda, scelta}`, `prossima` (solo libera),
`meta {testo}`. Dalla regia: `attesa`, `lancia {indice}`, `rivela`, `classifica`, `podio`, `modalita {tipo}`,
`togli {giocatore}`, `azzera`. Dal server: `stato {...}`, `benvenuto {giocatore, gettone}`, `errore {testo}`.
Ogni messaggio è validato con Zod; i testi passano da `testo()` (nome 40 caratteri, meta 300).

### Identità dei giocatori
A `entra` il server crea un id e un gettone casuale (16 byte) e li manda al telefono, che li tiene in
`localStorage` per quella partita. Se la pagina si ricarica o la rete cade, `entra` con il gettone riprende lo
stesso giocatore con il suo punteggio. Nessun account: bastano nome (o soprannome) e avatar.

## Indirizzi e accesso
- Giocatori e proiettore: `/`, `/schermo`, `/api/accesso`, `/api/uscita`, `/api/partita` (partita aperta: id e
  titolo, o 404), `/api/partite/:id/ws` (WebSocket, ruolo `giocatore` o `schermo`). Serve il cookie `tq_quiz`
  (password della serata, come nel ponte: 24 ore, firmato, si invalida cambiando la password, 30 errori per IP in
  15 minuti).
- Area amministrativa: `/admin` (pagina), `/api/admin/accesso`, `/api/admin/uscita`, `/api/admin/io`,
  `GET/POST /api/admin/partite`, `GET/PUT/DELETE /api/admin/partite/:id` (titolo, secondi, domande),
  `POST /api/admin/partite/:id/apri` (carica le domande nel Durable Object e la segna aperta; una sola aperta alla
  volta), `POST /api/admin/partite/:id/chiudi`, `GET /api/admin/partite/:id/ws` (WebSocket della regia),
  `POST /api/admin/partite/:id/foglio/carica`, `POST /api/admin/partite/:id/foglio/salva`,
  `POST /api/admin/partite/:id/risultati`, `GET/POST/DELETE /api/admin/organizzatori` (solo direttivo).
  Le richieste che modificano passano dal controllo dell'origine, come nel sito.
- Ogni pagina ha CSP `default-src 'self'; connect-src 'self'; img-src 'self' data: blob:; style-src 'self'
  'unsafe-inline'`, `X-Frame-Options: DENY`, `x-robots-tag: noindex` e le intestazioni di sicurezza del sito.

## Database
```sql
CREATE TABLE IF NOT EXISTS quiz_partite (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titolo TEXT NOT NULL,
  secondi INTEGER NOT NULL DEFAULT 25,       -- tempo per domanda, 10-120
  stato TEXT NOT NULL DEFAULT 'bozza',       -- 'bozza' | 'aperta' | 'chiusa'
  creata TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS quiz_domande (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  partita_id INTEGER NOT NULL REFERENCES quiz_partite(id) ON DELETE CASCADE,
  ordine INTEGER NOT NULL,
  categoria TEXT NOT NULL DEFAULT '',
  testo TEXT NOT NULL,
  opzioni TEXT NOT NULL,                     -- JSON con 2-4 risposte
  corretta INTEGER NOT NULL,                 -- indice della risposta giusta
  nota TEXT NOT NULL DEFAULT ''              -- "Lo sapevi?" mostrato alla rivelazione
);
CREATE TABLE IF NOT EXISTS quiz_risultati (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  partita_id INTEGER NOT NULL REFERENCES quiz_partite(id) ON DELETE CASCADE,
  posizione INTEGER NOT NULL,
  nome TEXT NOT NULL,
  punti INTEGER NOT NULL,
  corrette INTEGER NOT NULL,
  risposte INTEGER NOT NULL,
  riconoscimento TEXT NOT NULL DEFAULT '',
  meta TEXT NOT NULL DEFAULT '',
  salvato TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS quiz_domande_partita ON quiz_domande(partita_id, ordine);
```
```sql
CREATE TABLE IF NOT EXISTS quiz_organizzatori (
  utente_id INTEGER PRIMARY KEY REFERENCES utenti(id) ON DELETE CASCADE,
  dal TEXT NOT NULL DEFAULT (datetime('now'))
);
```
Solo tabelle nuove in `schema.sql`: le creano i workflow di pubblicazione (sito e quiz) e dell'anteprima, senza
`ALTER TABLE`. Cancellando una partita si cancellano domande e risultati.

## Google Sheet
Secret nuovo `QUIZ_FOGLIO_ID` (id del foglio del quiz); si usano `GOOGLE_SA_EMAIL`, `GOOGLE_SA_KEY` e `tokenGoogle()`
già presenti. Il foglio va condiviso con l'email dell'account di servizio come Editor. Stesse schede e colonne di
oggi, così il foglio esistente resta valido:
- `Domande`: categoria, domanda, A, B, C, D, corretta (A-D), nota. "Carica" sostituisce le domande della partita,
  "Salva" riscrive la scheda.
- `Risultati`: data, evento, posizione, socio, punteggio, corrette, risposte date, riconoscimento, meta.
Senza secret i pulsanti spiegano cosa manca; il resto del quiz funziona.

## Interfaccia
- `quiz.html` → `src/quiz/app/main.tsx` (React, router per `/`, `/schermo`, `/admin/*`), schermata d'accesso dei
  giocatori in React (non più pagina separata). L'area amministrativa è caricata a parte.
- Componenti in `src/quiz/app/`: Ingresso (nome e avatar), Attesa, Domanda, Rivelazione, Classifica, Podio, Fine con
  meta e Story, Proiettore. Logica di connessione in `src/quiz/connessione.ts` (riconnessione automatica con attesa
  crescente, indicatore "collegato").
- Area amministrativa: elenco partite, editor delle domande, pulsanti foglio, conduzione live (fasi, distribuzione
  risposte, chi ha risposto), QR per i giocatori, link al proiettore, scheda Organizzatori per il direttivo.
- Grafica: token del sito (Tailwind 4 `@theme` di `stili.css`), Barlow, icone `<Icona>` al posto delle emoji; la
  Story usa i caratteri del sito.
- QR: libreria `uqr` (SVG, nessuna dipendenza).

## Anteprima
Ogni PR pubblica anche l'anteprima del quiz (Worker `tre-quinti-quiz-anteprima` su workers.dev, D1 e Durable Object
di anteprima, password della serata di prova nei secret dell'anteprima): lì il gioco gira davvero. Il sito resta
con la sua anteprima statica a parte; il quiz non ha una versione statica con server finto, perché l'anteprima vera
lo sostituisce.

## Test
- Unitari sul riduttore: punti, tempo scaduto, risposta doppia, vista senza risposta giusta, libera, riconoscimenti.
- API (Vitest nel runtime Workers, progetto separato con `wrangler.quiz.jsonc`): accesso, login admin, permessi
  (direttivo, organizzatore, socio qualunque), CRUD partite e domande, WebSocket con il Durable
  Object (entra, rispondi, rivela, ripresa con gettone), foglio con `fetch` finto.
- e2e: regia lancia una domanda, un giocatore risponde, il proiettore mostra la distribuzione.
