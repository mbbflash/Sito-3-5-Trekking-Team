# Design

## Quadro
```
telefoni (quiz.beta)  ──WebSocket──┐
proiettore (quiz.beta/schermo) ─WS─┤   Worker (Hono)  ──►  Durable Object PartitaQuiz (una per partita)
regia (beta/area/direttivo/quiz) ─WS┘        │                    stato in archiviazione SQLite, alarm per il tempo
                                             ├──►  D1: quiz_partite, quiz_domande, quiz_risultati
                                             └──►  Google Sheet del quiz (account di servizio del sito)
```
Il Durable Object non è raggiungibile da fuori: ci arriva solo il Worker, che controlla l'accesso e passa al
Durable Object il ruolo della connessione in un'intestazione interna.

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
- Classe esportata da `src/worker/index.ts`, binding `PARTITE` in `wrangler.jsonc` (produzione e `env.anteprima`),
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
- Dominio del quiz (`quiz.`, come nel ponte): `/` giocatori, `/schermo` proiettore, `/api/quiz/accesso`,
  `/api/quiz/uscita`, `/api/quiz/partita` (partita aperta: id, titolo, o 404), `/api/quiz/partite/:id/ws`
  (WebSocket, ruolo `giocatore` o `schermo`). Serve il cookie `tq_quiz` (password della serata, come nel ponte).
  Su ogni altro host gli stessi indirizzi sono sotto `/quiz`, `/quiz/schermo`.
- Regia: `/api/admin/quiz/...` con la sessione del sito e ruolo direttivo (funzione `direttivo()`), CSRF come il resto:
  `GET/POST /partite`, `GET/PUT/DELETE /partite/:id` (titolo, secondi, domande), `POST /partite/:id/apri` (carica
  le domande nel Durable Object e la segna aperta; una sola partita aperta alla volta), `POST /partite/:id/chiudi`,
  `GET /partite/:id/ws` (WebSocket della regia), `POST /partite/:id/foglio/carica`, `POST /partite/:id/foglio/salva`,
  `POST /partite/:id/risultati` (copia la classifica dal Durable Object in D1 e nel foglio).
- CSP della pagina del quiz: `default-src 'self'; connect-src 'self'` (WebSocket sullo stesso host), niente origini
  esterne. Il proiettore e i telefoni non registrano il service worker del sito.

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
Solo tabelle nuove: le crea `schema.sql` nel workflow di pubblicazione e in quello dell'anteprima, senza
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
- `quiz.html` → `src/quiz/main.tsx` (React, router per `/` e `/schermo`), `quiz-accesso.html` resta.
- Componenti in `src/quiz/`: Ingresso (nome e avatar), Attesa, Domanda, Rivelazione, Classifica, Podio, Fine con
  meta e Story, Proiettore. Logica di connessione in `src/quiz/connessione.ts` (riconnessione automatica con attesa
  crescente, indicatore "collegato").
- Regia: `src/app/pagine/area/direttivo/Quiz.tsx` caricata a parte (come l'editor), con elenco partite, editor delle
  domande, pulsanti foglio, conduzione live (fasi, distribuzione risposte, chi ha risposto), QR per i giocatori e
  link al proiettore. Voce "Quiz" nel menu del direttivo.
- Grafica: token del sito (Tailwind 4 `@theme` di `stili.css`), Barlow, icone `<Icona>` al posto delle emoji; la
  Story usa i caratteri del sito.
- QR: libreria `uqr` (SVG, nessuna dipendenza).

## Anteprima con dati finti
`src/app/anteprima/server.ts` risponde alle API della regia con partite finte; la connessione live usa il
simulatore in memoria con il riduttore condiviso (un giocatore finto risponde da solo), così si vede tutto il flusso.

## Test
- Unitari sul riduttore: punti, tempo scaduto, risposta doppia, vista senza risposta giusta, libera, riconoscimenti.
- API (Vitest nel runtime Workers): accesso, permessi della regia, CRUD partite e domande, WebSocket con il Durable
  Object (entra, rispondi, rivela, ripresa con gettone), foglio con `fetch` finto.
- e2e: regia lancia una domanda, un giocatore risponde, il proiettore mostra la distribuzione.
