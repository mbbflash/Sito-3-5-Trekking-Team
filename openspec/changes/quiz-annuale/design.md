# Design

## Quadro
```
telefoni         quiz.trequintitrekking.it/          ─┐
proiettore       quiz.trequintitrekking.it/schermo   ─┼─ Worker tre-quinti-trekking (lo stesso del sito)
area admin       quiz.trequintitrekking.it/admin     ─┘      │
sito             beta.trequintitrekking.it  ─────────────────┤
                                                             ├──► Durable Object PartitaQuiz (una per partita)
                                                             ├──► D1 tre-quinti-db
                                                             └──► Google Sheet del quiz (account di servizio)
```
Il Durable Object non è raggiungibile da fuori: ci arriva solo il Worker, che controlla l'accesso e passa il ruolo
della connessione in un'intestazione interna.

## Un Worker, due domini
- `wrangler.jsonc`: `quiz.trequintitrekking.it` come secondo dominio personalizzato al posto di `quiz.beta` (il
  certificato lo crea Cloudflare con il dominio). Dominio del quiz = host che inizia con `quiz.`, come nel ponte.
- Middleware `dominioQuiz` registrato prima della protezione beta (resta dal ponte): sul dominio del quiz risponde
  solo il quiz, niente basic auth. Sugli altri host il quiz è sotto `/quiz` (dietro l'eventuale basic auth), così le
  anteprime delle PR e lo sviluppo in locale lo mostrano.
- Codice: `src/worker/quiz/` (rotte, Durable Object, foglio), `src/quiz/` (React), `src/shared/quiz/` (logica
  comune). Pagina d'ingresso `quiz.html` nel build del sito (secondo input di Vite), con un bundle suo: il sito non
  carica nulla del quiz e viceversa.
- Release: il passo "Release" di "Pubblica in produzione" aggiunge alle note generate una sezione `## Quiz` con le
  PR uscite dall'ultima release che toccano `src/quiz/`, `src/worker/quiz/` o `src/shared/quiz/` (elenco con
  `git log` tra il tag precedente e il commit pubblicato). Senza modifiche al quiz la sezione non c'è.
- L'anteprima statica con dati finti (`npm run build:anteprima`) resta solo del sito: il quiz ha bisogno del Durable
  Object e si prova nell'anteprima vera della PR, su `/quiz`.

## Area amministrativa
- `quiz.trequintitrekking.it/admin`. Sul dominio del quiz sono attive anche le rotte di accesso del sito
  (`POST /api/login`, `POST /api/logout`, `GET /api/me`): stesso codice, stessa verifica, stesso limite di
  tentativi. Il cookie `tq_sessione` vale solo per il dominio su cui è stato dato, quindi chi entra nel quiz non
  risulta collegato al sito e viceversa. Chi deve cambiare la password viene mandato al sito.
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
- Classe in `src/worker/quiz/partita.ts`, esportata da `src/worker/index.ts`; binding `PARTITE` in `wrangler.jsonc`
  (produzione e `env.anteprima`),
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
`togli {giocatore}`, `rinomina {giocatore, nome}`, `azzera` (punteggi a zero, giocatori tenuti), `svuota` (via tutti i giocatori). Dal server: `stato {...}`, `benvenuto {giocatore, gettone}`, `errore {testo}`.
Ogni messaggio è validato con Zod; i testi passano da `testo()` (nome 40 caratteri, meta 300).

### Identità dei giocatori
A `entra` il server crea un id e un gettone casuale (16 byte) e li manda al telefono, che li tiene in
`localStorage` per quella partita. Se la pagina si ricarica o la rete cade, `entra` con il gettone riprende lo
stesso giocatore con il suo punteggio. Nessun account: bastano nome (o soprannome) e avatar.

### Gestione della stanza
- La vista della regia ha per ogni giocatore `collegato` (almeno un WebSocket aperto, contato dal Durable Object
  dai legami delle connessioni) e `rispostoOra`.
- `togli`: il giocatore e le sue risposte spariscono, le sue connessioni si chiudono con codice 4001 e il suo gettone
  va in `bloccati` dello stato: un `entra` con quel gettone risponde "Sei stato tolto da questa partita".
- `svuota`: chiude con 4002 tutte le connessioni dei giocatori e toglie tutti i giocatori (senza bloccarli).
- Le conferme sono nell'interfaccia (finestra con il nome del giocatore o il numero di giocatori).

### Avatar (escursionista a figura intera)
- Richiesta di Matteo sul prototipo: al posto dell'avatar tondo un omino stilizzato che cammina, configurabile per
  intero. Si fa prima un prototipo dell'omino e del suo editor, poi il codice.
- Formato `v3:` seguito da parti separate da `:` nell'ordine genere, pelle, capelli, colore capelli, barba, occhiali,
  cappello, colore cappello, maglia, espressione, zaino, colore zaino, bastoncini, accessorio, sfondo, pantaloni,
  colore pantaloni, colore scarponi. `v2:` e `custom:` si leggono con le parti mancanti di base; si scrive sempre `v3:`.
- Elenchi in `src/shared/quiz/avatar.ts`: cappelli anche alpino, paglia e pompon; espressioni sorriso, risata,
  occhiolino, concentrato; zaini nessuno, piccolo, grande; accessori nessuno, borraccia, binocolo, mappa, fiore;
  sfondi bosco, vetta, lago, tramonto; pantaloni lunghi, corti, zip-off; colori di pantaloni e scarponi da una tavolozza
  fissa. Ogni parte fuori elenco torna al valore di base.
- Disegno in SVG stile piatto, figura intera in proporzioni da cartone (testa grande), nel componente `Escursionista`
  con le pose `fermo`, `cammina` (gambe e braccia animate in CSS, spente con "riduci movimento") e `busto` per gli
  elenchi piccoli (stanza, classifica, Story). Editor "Prepara il tuo escursionista" a schede (Viso, Capelli, Testa,
  Vestiti, Zaino e accessori, Sfondo) con anteprima grande che cammina sul posto e "a caso".
- Pose per schermata (idee approvate da Matteo): codice, escursionista davanti a una sbarra col segnavia che si alza al
  codice giusto; editor, cammina sul posto e saltella a ogni cambio; attesa, tutti in fila sul sentiero, chi entra
  arriva da sinistra, il proprio saluta; domanda, cammina sulla barra del tempo, più veloce negli ultimi 5 secondi, e
  dopo la risposta si siede su un sasso e beve; rivelazione, salta alzando i bastoncini se giusta, si gratta la testa e
  scivola indietro se sbagliata; salita, ognuno cammina dal punto di prima al nuovo e chi sorpassa fa uno scatto; podio,
  il primo salta con la bandierina Tre Quinti, il secondo applaude, il terzo saluta, gli altri seduti sul prato; meta e
  Story, figura intera con la mappa in mano; area amministrativa e schermo, busto negli elenchi e fila sullo schermo.

## Indirizzi e accesso
Percorsi sul dominio del quiz; sugli altri host le pagine sono sotto `/quiz` (`/quiz`, `/quiz/schermo`,
`/quiz/admin`) e le API restano `/api/quiz/...`.
- Giocatori e proiettore: `/`, `/schermo`, `POST /api/quiz/accesso`, `POST /api/quiz/uscita`,
  `GET /api/quiz/partita` (partita aperta: id e titolo, o 404), `GET /api/quiz/partite/:id/ws` (WebSocket, ruolo
  `giocatore` o `schermo`). Serve il cookie `tq_quiz`.

## Continua con Google nell'area amministrativa
- Stesso flusso del sito (`/api/auth/google`, PKCE, nonce) con `scopo=quiz`: l'indirizzo di ritorno a Google si
  costruisce dall'host della richiesta, quindi sul dominio del quiz è
  `https://quiz.trequintitrekking.it/api/auth/google/callback`, da aggiungere agli URI di reindirizzamento del client
  OAuth (passo di Matteo dalla console Google). Dopo l'accesso si torna su `/admin` (o `/quiz/admin` sugli altri host);
  la sessione è quella del sito con cookie host-only. Entra solo chi ha già un account con Google collegato; i permessi
  restano quelli dell'area (direttivo o organizzatore).

## Codice della serata
- Colonna `codice` in `quiz_partite`, scritto dall'area amministrativa (4-40 caratteri, spazi ai lati tolti,
  maiuscole e minuscole indifferenti). L'area amministrativa lo mostra in chiaro a chi organizza; non compare mai
  nelle API dei giocatori.
- `POST /api/quiz/accesso {codice}`: confronto in tempo costante con il codice della partita aperta (hash SHA-256 di
  entrambi in minuscolo). Giusto: cookie `tq_quiz` firmato con `firma()` (chiave `chiaveFirma(env)`), che contiene
  id della partita e un'impronta del codice; vale 24 ore. Il cookie decade se la partita si chiude o il codice cambia.
- Senza partita aperta la schermata dice che non c'è nessun quiz in corso (503 dall'API). 30 errori per IP in 15
  minuti (tabella `tentativi_login`), poi 429.
- QR in sala: l'area amministrativa genera il link con `#accesso=<codice>`; la schermata lo legge dal frammento e lo
  toglie dalla barra degli indirizzi, come nel ponte.
- Il secret `QUIZ_PASSWORD` del ponte non si usa più. La firma usa la chiave già presente nel Worker
  (`SESSION_SECRET` o `GOOGLE_CLIENT_SECRET`).

## Pulsante "Quiz" nel sito
- Tabella `impostazioni (chiave TEXT PRIMARY KEY, valore TEXT NOT NULL, aggiornato TEXT NOT NULL DEFAULT
  (datetime('now')))`, chiave `quiz_pulsante` = `1` o `0` (assente = spento).
- `GET /api/impostazioni` pubblica (oggi solo `{ quizPulsante: boolean, quizIndirizzo: string }`, con cache breve),
  `PUT /api/admin/impostazioni/quiz` per il direttivo. L'indirizzo è `https://quiz.trequintitrekking.it` in
  produzione e `/quiz` negli altri ambienti.
- Nel frontend React: voce "Quiz" nel menu (prima di "Contatti") e riquadro in home sotto il cartello, solo se acceso.
  Nel pannello del direttivo, scheda Contenuti: interruttore "Mostra il pulsante Quiz nel sito". L'anteprima con
  dati finti (`server.ts`) risponde alle due API.
- Area amministrativa: `/admin`, `GET/POST /api/quiz/admin/partite`, `GET/PUT/DELETE /api/quiz/admin/partite/:id`
  (titolo, secondi, domande), `POST .../:id/apri` (carica le domande nel Durable Object e la segna aperta; una sola
  aperta alla volta), `POST .../:id/chiudi`, `GET .../:id/ws` (WebSocket della regia), `POST .../:id/foglio/carica`,
  `POST .../:id/foglio/salva`, `POST .../:id/risultati`, `GET/POST/DELETE /api/quiz/admin/organizzatori` (solo
  direttivo). Le richieste che modificano passano dal controllo dell'origine, come nel sito.
- Sul dominio del quiz ogni altro indirizzo risponde 404.
- Pagine del quiz: CSP `default-src 'self'; connect-src 'self'; img-src 'self' data: blob:; style-src 'self'
  'unsafe-inline'; font-src 'self'; script-src 'self'`, `X-Frame-Options: DENY`, `x-robots-tag: noindex` e le
  intestazioni di sicurezza del sito. Niente service worker sul dominio del quiz.

## Database
```sql
CREATE TABLE IF NOT EXISTS quiz_partite (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titolo TEXT NOT NULL,
  codice TEXT NOT NULL DEFAULT '',           -- codice della serata, dato di persona in sala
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
CREATE TABLE IF NOT EXISTS impostazioni (
  chiave TEXT PRIMARY KEY,                   -- 'quiz_pulsante'
  valore TEXT NOT NULL,
  aggiornato TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS quiz_organizzatori (
  utente_id INTEGER PRIMARY KEY REFERENCES utenti(id) ON DELETE CASCADE,
  dal TEXT NOT NULL DEFAULT (datetime('now'))
);
```
Solo tabelle nuove in `schema.sql`: le creano i workflow di pubblicazione (sito e quiz) e dell'anteprima, senza
`ALTER TABLE`. Cancellando una partita si cancellano domande e risultati.

## Google Sheet
Secret nuovo `QUIZ_FOGLIO_ID` (id del foglio del quiz); si usano `GOOGLE_SA_EMAIL`, `GOOGLE_SA_KEY` e `tokenGoogle()`
già presenti. Il foglio va condiviso con l'email dell'account di servizio come Editor. Stesse colonne di
oggi, ma in schede proprie (`Domandev2`, `Risultativ2`): `Domande`, `Risultati` e `Config` restano all'app vecchia, che le può ancora usare. `Configv2` non serve, la configurazione sta nell'area amministrativa:
- `Domandev2`: categoria, domanda, A, B, C, D, corretta (A-D), nota. "Carica" sostituisce le domande della partita,
  "Salva" riscrive la scheda.
- `Risultativ2`: data, evento, posizione, socio, punteggio, corrette, risposte date, riconoscimento, meta.
Senza secret i pulsanti spiegano cosa manca; il resto del quiz funziona.

## Mondo del quiz (grafica)
Il sito è sobrio; il quiz è una gita. Stessi caratteri (Barlow) e icone a tratto del sito, logo e bordeaux come
filo comune, ma tono, colori e movimento propri. Regole in una sezione "Quiz" di `DESIGN.md`, valida solo sul
dominio del quiz.
- **Paesaggio**: montagne in SVG su più piani in parallasse, cielo che cambia con la fase (alba in attesa, giorno
  durante le domande, tramonto al podio), nuvole lente.
- **Colori**: bordeaux del sito + verde bosco, giallo sole, azzurro cielo, bianco neve; contrasto del testo almeno
  4,5:1.
- **Domande come tappe**: "Tappa 4 di 12" con segnavia bianco-rosso, barra del percorso con i punti tappa.
- **Timer**: sole che scende dietro il crinale (o borraccia che si svuota) con numeri grandi negli ultimi 5 secondi.
- **Classifica come salita**: gli avatar camminano su un sentiero verso la vetta; a ogni rivelazione salgono in base
  ai punti. **Podio a tre cime** con bandierine. **Coriandoli** di foglie e fiori.
- **Suoni**: passi di scarponi, campanaccio alla risposta giusta, eco al podio; muto con un tocco, ricordato.
- **Movimento**: animazioni CSS e SVG (niente librerie), spente con `prefers-reduced-motion`; nessuna animazione
  blocca un comando.
- **Prototipo**: prima dell'interfaccia vera, un prototipo navigabile (Artifact) con le schermate principali da
  telefono e da proiettore, da approvare con Matteo.

## Interfaccia
- `quiz.html` → `src/quiz/main.tsx` (React, router per `/`, `/schermo`, `/admin/*` e gli stessi sotto `/quiz`),
  schermata d'accesso dei giocatori in React (sostituisce `quiz-accesso.html`). L'area amministrativa è caricata a
  parte.
- Componenti in `src/quiz/`: Accesso (con il messaggio "il codice si riceve alla serata"), Ingresso (nome e avatar), Attesa, Tappa (domanda), Rivelazione, Salita
  (classifica), Podio, Fine con meta e Story, Proiettore, Admin. Connessione in `src/quiz/connessione.ts`
  (riconnessione automatica con attesa crescente, indicatore "collegato").
- Area amministrativa: elenco partite, editor delle domande, pulsanti foglio, conduzione live (fasi, distribuzione
  risposte, chi ha risposto), QR per i giocatori (`uqr`), link al proiettore, scheda Organizzatori per il direttivo.
- Story 1080x1920 con il paesaggio del quiz e i caratteri del sito.

## Test
- Unitari sul riduttore: punti, tempo scaduto, risposta doppia, vista senza risposta giusta, libera, riconoscimenti.
- API (Vitest nel runtime Workers): accesso, login sul dominio del quiz, permessi (direttivo, organizzatore, socio
  qualunque), CRUD partite e domande, WebSocket con il Durable
  Object (entra, rispondi, rivela, ripresa con gettone), foglio con `fetch` finto.
- e2e: la regia lancia una domanda, un giocatore risponde, il proiettore mostra la distribuzione; con "riduci
  movimento" le animazioni sono spente; controllo di accessibilità con axe sulle schermate del quiz.
