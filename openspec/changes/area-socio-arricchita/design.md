# Design

## Context

Motivazione e perimetro in `proposal.md`. Stato attuale che conta per le scelte:

- Il Profilo (`Profilo` in `src/app/pagine/area/Schede.tsx`) salva solo il telefono con `POST /api/profilo`; con il
  foglio soci collegato il cambio diventa una richiesta per il direttivo (`modifiche_foglio`), perché il telefono
  sta anche nel foglio. I dati nuovi di questa change non stanno nel foglio.
- `GET /api/mie` restituisce le iscrizioni senza km, dislivello, tipo e difficoltà; `MieUscite` conta come fatte
  tutte le iscrizioni passate non in coda, comprese uscite annullate e disdette. Il direttivo invece usa
  `uscitaFatta()` (`src/worker/rotte/strumenti.ts`) per le "uscite fatte" dell'elenco iscritti e per il curriculum.
- L'avatar del quiz esiste già: modello, opzioni e codifica in `src/shared/quiz/avatar.ts` (`codificaAvatar`,
  `decodificaAvatar`, codice di al massimo 200 caratteri), disegno in `src/quiz/Escursionista.tsx` (`Busto`,
  `Escursionista` con pose), editor in `src/quiz/EditorAvatar.tsx` con i colori del quiz e le animazioni.
- La copia offline dell'area soci (`src/app/pwa/area-offline.ts`, `dati-soci.ts`) salva in IndexedDB le risposte
  chieste con `apiSocio` e le cancella al logout.
- Le persone che spariscono dal foglio soci diventano `attivo = 0` alla sincronizzazione; l'unione di due righe
  della stessa persona (`src/worker/persone.ts`) sceglie campo per campo cosa tenere.
- La pulizia giornaliera è in `src/worker/registro.ts` (solleciti e registro) e in `src/worker/index.ts`.
- La copia sui Fogli Google (`src/worker/copia-fogli.ts`) legge colonne scelte una per una, non `SELECT *`.

## Goals / Non-Goals

**Goals:**
- Storico e traguardi calcolati nel browser dalla risposta di `/api/mie`, così funzionano anche offline.
- Un'unica regola di "uscita fatta" per socio e direttivo.
- Dati nuovi del Profilo salvati solo in D1, mai nei Fogli Google, visibili solo al socio e al direttivo.
- Quattro PR piccole, una per idea, ognuna con test, anteprima e documentazione.

**Non-Goals:**
- Notifiche email, tessera digitale, ricevute, elenco "chi viene" per i soci, foto (vedi proposal).
- Cancellazione automatica di una persona su richiesta: resta un'operazione del direttivo.
- Cambiare il quiz: il sito riusa modello e disegno, il quiz resta com'è.

## Decisions

### 1. Uscite fatte: il server dice quali, il browser fa i conti
`GET /api/mie` aggiunge `e.tipo, e.difficolta, e.km, e.dislivello` e `fatta` calcolata in SQL con `uscitaFatta()`
(spostata in un modulo comune del Worker, per esempio `src/worker/uscite-fatte.ts`, e usata anche da elenco
iscritti e curriculum). I conti (totali, anni, traguardi) stanno in una funzione pura `src/shared/traguardi.ts`,
coperta da test unitari, chiamata da `MieUscite`.
- *Alternativa scartata*: un endpoint `/api/mie/statistiche` calcolato nel Worker. Servirebbe una seconda copia
  offline e duplicherebbe la logica; la lista è già piccola (decine di righe per socio).
- *Conseguenza accettata*: dato che la regola usa la conferma del direttivo, un socio non confermato in un'uscita
  dove altri lo sono non la vede tra le fatte. Riguarda solo la sua presenza, cioè un suo dato, e il socio non
  vede comunque la conferma in sé. Il numero coincide con quello del direttivo.
- Km e metri di salita sommano solo le uscite fatte di tipo `escursione` con il valore indicato; le cene contano
  come uscite ma non aggiungono km. Il paragone usa 8.849 m (Everest), mostrato solo da 1 volta in su.
- Stagioni per mese della data dell'uscita (dicembre-febbraio inverno, e così via), anche in anni diversi.

### 2. Avatar: stesso codice del quiz, editor nello stile del sito
- Colonna `utenti.avatar TEXT` (NULL = iniziali). `POST /api/profilo/avatar` con `{ avatar: string | null }`: il
  server salva `codificaAvatar(decodificaAvatar(valore))` oppure NULL, quindi solo valori ammessi e al massimo
  200 caratteri.
- `GET /api/me` restituisce `avatar` nell'utente, letto con una query a parte in `src/worker/avatar.ts` e non
  dalla sessione: login e sessioni restano come sono, e se la colonna non c'è ancora (anteprima di una PR prima
  della migrazione) `/api/me` risponde con `avatar: null`. Barra, testata e Profilo lo usano senza chiamate in più,
  ed è nella copia offline di `/api/me`.
- Disegno: `Busto` ed `Escursionista` in posa ferma importati da `src/quiz/` (già compilati in `tsconfig.app.json`).
  Editor: componente nuovo `src/app/componenti/EditorAvatar.tsx` con le opzioni di `src/shared/quiz/avatar.ts`,
  pulsanti a pillola del sito, niente animazioni (DESIGN.md), caricato con `React.lazy` dentro una `Modale` per
  non appesantire il pacchetto principale. Le iniziali sono un componente piccolo (cerchio bordeaux).
- *Alternative scartate*: foto su R2 (upload, ridimensionamento, controllo dei contenuti, dato personale più
  forte); Gravatar o servizi esterni (terze parti, CSP); riusare l'editor del quiz così com'è (colori e
  movimento del quiz, fuori dallo stile del sito).
- Il direttivo vede l'avatar solo accanto al nome nell'elenco iscritti (`u.avatar` nella query esistente).

### 3. Preferenze per le auto
- Colonne `utenti.auto_abituale INTEGER NOT NULL DEFAULT 0`, `utenti.posti_abituali INTEGER` (NULL = mai
  indicato, il modulo propone 3 come oggi), `utenti.zona_partenza TEXT` (al massimo 60 caratteri, `testo()`).
- `POST /api/profilo/preferenze`, salvataggio diretto anche con il foglio collegato.
- `auto_abituale` e `posti_abituali` vanno anche in `GET /api/me` (letti a parte con l'avatar, in
  `src/worker/profilo.ts`), perché il modulo di iscrizione (`UsciteSoci`) ha già l'utente; `zona_partenza` solo in
  `GET /api/profilo` e nell'elenco iscritti del direttivo.
- Nel Profilo la sezione "Per le uscite" raccoglie auto, posti, zona e anche l'interruttore dei compagni di viaggio.
- Nella scheda del socio il contatto di emergenza arriva con il curriculum (`/api/admin/soci/:id/curriculum`), così
  l'elenco completo dei soci non lo trasporta.
- Nessun cambio a `formaEquipaggi`: la zona è un'informazione per chi forma le auto, non una regola automatica.

### 4. Contatto di emergenza
- Colonne `utenti.emergenza_nome TEXT` (80) e `utenti.emergenza_telefono TEXT` (30): rapporto uno a uno, una
  tabella a parte non serve. `POST /api/profilo/emergenza`: entrambi vuoti = cancella; nome senza telefono =
  errore; solo telefono ammesso.
- Esposto solo da `GET /api/profilo` (al socio), `GET /api/admin/eventi/:id/iscritti` e dalla scheda del socio
  del direttivo. Pulsante Chiama con `tel:` e `normalizzaTelefono`. Colonne nuove nel CSV degli iscritti.
- Non entra in `copia-fogli.ts` (colonne esplicite) né in `soci-foglio.ts`; un test controlla che le righe
  `Sito_*` non lo contengano.
- Pulizia giornaliera: `UPDATE utenti SET emergenza_nome = NULL, emergenza_telefono = NULL WHERE attivo = 0 AND
  (emergenza_nome IS NOT NULL OR emergenza_telefono IS NOT NULL)`.
- Unione di due righe (`persone.ts`): per avatar, preferenze, zona e contatto di emergenza si tiene il valore
  della riga principale e, se vuoto, quello dell'altra.

### 5. I miei dati
- `GET /api/profilo/dati`: JSON costruito nel Worker con query per `utente_id` (o per le email della persona, per
  le richieste di adesione), `cache-control: no-store` e `content-disposition: attachment`. La ricevuta del
  bonifico compare come "caricata sì/no", il file resta su R2. Esclusi: hash e sale, sessioni, tentativi di
  login (registro di sicurezza), dati di gestione del direttivo (note, conferme, nota sugli iscritti, tessera
  cartacea, solleciti, registro). Il browser lo chiede con `api()` (non `apiSocio`, quindi niente copia offline)
  e lo salva con un link `download` su un URL `blob:`.
- Tabella `richieste_dati (id, utente_id → utenti ON DELETE CASCADE, tipo CHECK IN ('cancellazione','correzione',
  'copia','altro'), testo, stato 'aperta'|'gestita', creato, gestita, gestita_da → utenti ON DELETE SET NULL)`
  con indice su `(stato, creato)`. `POST /api/profilo/richiesta-dati` rifiuta un secondo tipo uguale aperto.
- Direttivo: `GET /api/admin/richieste-dati` (aperte, più le gestite degli ultimi 30 giorni),
  `POST /api/admin/richieste-dati/:id/gestita` nella stessa `batch` della voce di registro ("richiesta sui dati
  gestita", oggetto nome del socio e tipo, mai il testo). Sezione nella scheda Richieste tra adesioni e proposte.
- Campanella: `Novita` aggiunge `dati: number`; `righeNovita` aggiunge "N nuove richieste sui dati personali".
- Pulizia: richieste gestite da più di 24 mesi, come il registro.

### 6. Migrazioni
Una migrazione per PR, con il numero libero successivo al momento del lavoro (oggi l'ultimo è `0004`; altri lavori
in corso possono prenderne uno), più `schema.sql` aggiornato; `tests/unit/migrazioni.test.ts` controlla che
coincidano:
- avatar: `ALTER TABLE utenti ADD COLUMN avatar TEXT;`
- preferenze e contatto: `ALTER TABLE utenti ADD COLUMN auto_abituale INTEGER NOT NULL DEFAULT 0;`,
  `... posti_abituali INTEGER;`, `... zona_partenza TEXT;`, `... emergenza_nome TEXT;`, `... emergenza_telefono TEXT;`
- richieste: `CREATE TABLE IF NOT EXISTS richieste_dati (...)` e il suo indice.
Il workflow le applica da solo ad anteprima (al merge) e produzione (alla pubblicazione).

### 7. Anteprima
Il server finto `src/app/anteprima/server.ts` risponde alle rotte nuove con dati finti (uscite passate con km e
difficoltà varie per mostrare i traguardi, un avatar, una richiesta aperta).

### 8. Auto salvate e compagni di viaggio
Oggi le auto si ricalcolano a ogni apertura dell'elenco iscritti (`formaEquipaggi`, `src/shared/auto.ts`) e non
restano da nessuna parte. Matteo (14 dicembre) ha chiesto "con chi vai più spesso in auto" e di iniziare subito a
salvarle.
- Tabella `viaggi_auto (evento_id → eventi ON DELETE CASCADE, autista_id → utenti ON DELETE CASCADE,
  passeggero_id → utenti ON DELETE CASCADE, PRIMARY KEY (evento_id, passeggero_id))`: solo coppie di soci, così
  gli ospiti (cancellati dopo 12 mesi) non restano qui. Colonna `eventi.auto_salvate TEXT` (quando sono state
  salvate) per non ricalcolare mai un'uscita, anche se non ha coppie.
- Salvataggio nella pulizia notturna (`30 3 * * *`): uscite con `data < date('now')`, `stato = ''`,
  `auto_salvate IS NULL`; iscritti letti come nell'elenco del direttivo (non in coda né disdetti, ordine
  `creato, id`), con `passaggio_abituale` dell'utente, poi `formaEquipaggi` lato Worker. Tutte le righe e il segno
  dell'uscita nella stessa `batch`. La prima esecuzione ricostruisce anche le uscite vecchie con i passaggi
  abituali di quel momento: per quelle il risultato è indicativo, ed è accettato da Matteo.
- Compagni di un socio X: coppie (X autista, Y passeggero), (X passeggero, Y autista) e (X e Y passeggeri dello
  stesso autista nella stessa uscita), contate per uscita distinta e solo dove l'uscita è fatta per entrambi
  (`uscitaFatta`). `GET /api/mie/compagni` restituisce al massimo tre righe `{ nome: string | null, volte }`
  ordinate per volte e poi per uscita più recente, più `diversi` (soci diversi). `nome` è "Nome I." oppure null
  se la persona ha `nascondi_compagni = 1` o `attivo = 0`: il nome non lascia mai il server.
- Colonna `utenti.nascondi_compagni INTEGER NOT NULL DEFAULT 0`, impostata da `POST /api/profilo/compagni`,
  salvata subito (non sta nel foglio). Nel Profilo nasce la sezione "Per le uscite", che poi ospita anche le
  preferenze per le auto.
- *Alternativa scartata*: salvare l'esito dell'elenco quando il direttivo lo apre. Il direttivo non lo apre
  sempre, e il risultato dipenderebbe da quando lo apre.
- Migrazione: `CREATE TABLE IF NOT EXISTS viaggi_auto (...)`, indice su `autista_id`,
  `ALTER TABLE eventi ADD COLUMN auto_salvate TEXT;`, `ALTER TABLE utenti ADD COLUMN nascondi_compagni INTEGER NOT
  NULL DEFAULT 0;`.

## Risks / Trade-offs

- [Le pagine leggono colonne non ancora create, per esempio in un'anteprima di PR prima del merge] → le query che
  le usano gestiscono l'assenza della colonna come "niente dato" dove possibile, come per `doppioni_scartati`; il
  workflow applica comunque la migrazione al merge.
- [Il numero di uscite fatte del socio cambia rispetto a oggi (annullate e disdette non contano più)] → è
  allineato al direttivo; la nota nel README e nel registro dei cambiamenti lo dice.
- [Conflitti con i lavori in corso su elenco iscritti e scheda del socio] → modifiche piccole e circoscritte, e
  `main` unito nel branch prima di ogni merge.
- [Contatto di emergenza scaricato nel CSV su un telefono del direttivo] → è lo scopo (serve dove non c'è
  segnale); l'informativa lo dice; il CSV esiste già con telefoni ed email.
- [Pacchetto più pesante per l'editor] → caricamento pigro; il busto è un SVG piccolo.
- [Uscite vecchie ricostruite con i passaggi abituali di oggi] → è indicativo e dichiarato; da quando la PR è
  pubblicata il salvataggio è fatto la notte dopo l'uscita.
- [Piano gratuito Cloudflare] → nessun file su R2, poche letture in più, nessun Worker o servizio nuovo: si resta
  nei limiti gratuiti.

## Migration Plan

1. Ogni PR porta la sua migrazione; al merge il workflow la applica all'anteprima, alla pubblicazione alla
   produzione.
2. Ritorno indietro: le colonne nuove vuote non danno fastidio al codice precedente; la tabella `richieste_dati`
   può restare. Non si cancellano colonne con una migrazione.

## Open Questions

Nessuna che cambi specifiche o task. Testi esatti delle etichette e dell'informativa si rifiniscono in PR, con le
anteprime.
