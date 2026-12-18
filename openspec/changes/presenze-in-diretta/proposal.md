## Why

Al punto di ritrovo spesso ci sono due o tre persone del direttivo o guide con il telefono in mano, e ognuna oggi
vede solo i propri tocchi: per sapere se manca qualcuno bisogna chiederselo a voce o ricaricare la pagina. La card
"Presenze al ritrovo" (change uscita-senza-rete) funziona anche senza segnale ma non si aggiorna da sola, e parte da
"tutti presenti", che va bene per il registro dopo l'uscita ma non per contare chi è arrivato. Proposta scelta da
Matteo il 18 dicembre 2026 ("presenze in tempo reale"), solo per il direttivo: l'area dei soci non cambia.

## What Changes

- **Arrivi al ritrovo in diretta.** Con la nuova funzione "Presenze in diretta" accesa, il giorno dell'uscita la card
  "Presenze al ritrovo" del direttivo parte con tutti gli iscritti "in attesa" e si spunta chi arriva. Chi ha la
  stessa card aperta su un altro telefono vede ogni tocco comparire da solo in un attimo, con chi l'ha fatto e
  quando, senza ricaricare.
- **Contatore e "Con te ora".** In cima "14 su 16 arrivati" e i nomi delle persone del direttivo che hanno la card
  aperta in quel momento. Un pallino dice se il collegamento in diretta è attivo.
- **Ci sono tutti.** Quando l'ultimo arriva compare "Ci sono tutti" e il telefono vibra, dove il browser lo permette.
- **Partiamo.** Un pulsante, con la finestra di conferma del sito, scrive nel registro presenze come assenti gli
  iscritti non arrivati (e presenti gli altri); da lì la card mostra il riepilogo e per correggere si usa il registro
  completo, come oggi. "Presenze a posto" resta dov'è.
- **Senza segnale.** Gli arrivi e "Partiamo" passano dalla coda delle azioni senza rete; al ritorno del segnale
  partono da soli e compaiono in diretta sugli altri telefoni. Se due telefoni toccano la stessa persona vince il
  tocco fatto per ultimo, anche se arriva al server prima l'altro.
- **Come è fatta.** Un Durable Object nuovo, `PresenzeUscita`, uno per uscita, con WebSocket in ibernazione: il
  WebSocket serve solo a ricevere, ogni modifica passa da una normale chiamata del direttivo (sessione, ruolo,
  controllo dell'origine). Gli arrivi stanno solo nell'oggetto e si cancellano da soli a fine giornata.
- Interruttore "Presenze in diretta" in "Funzioni del sito" (acceso di partenza). Spento, la card torna quella di
  oggi.

Resta fuori: ritardi (interessa solo chi c'è e chi no), qualsiasi vista o messaggio per i soci, notifiche push,
posizione dei partecipanti, diretta nel registro completo della scheda Uscite.

## Capabilities

### New Capabilities

### Modified Capabilities
- `gestione-direttivo`: arrivi in diretta nella card "Presenze al ritrovo", ci sono tutti, Partiamo.
- `piattaforma-sicurezza`: collegamento in diretta solo per il direttivo, solo in ricezione, stessa origine.
- `pwa`: arrivi e Partiamo dalla coda senza rete, vince il tocco più recente.

## Impact

- Codice: `src/worker/presenze-diretta.ts` (Durable Object e rotte), `src/worker/index.ts` (export della classe,
  esclusione degli arrivi dalla copia sui fogli), `src/worker/fogli-uscite.ts` (gli arrivi non toccano i fogli),
  `src/shared/funzioni.ts`, `src/shared/schemi.ts`, `src/shared/tipi.ts`, `src/app/pagine/area/SenzaRete.tsx` e un
  componente nuovo caricato a parte per la card in diretta, `src/app/anteprima/server.ts`.
- Configurazione Cloudflare (zona sensibile, prevista da questa change): `wrangler.jsonc` con il binding
  `PRESENZE` e la migrazione `v2` (`new_sqlite_classes: ["PresenzeUscita"]`) in produzione, anteprima e Preview.
- Ogni anteprima di PR occupa due namespace di Durable Object invece di uno (limite 100 del piano gratuito, con la
  pulizia automatica delle Preview chiuse resta largo). Documentazione in `docs/contributi-e-segreti.md`.
- Piano gratuito: i Durable Object con SQLite sono inclusi; con l'ibernazione una connessione ferma non consuma
  tempo, e i messaggi WebSocket contano 1 richiesta ogni 20.
- Nessuna tabella nuova, nessuna migrazione del database, nessuna dipendenza nuova. Il peso del primo caricamento non
  cambia (la card è nell'area soci, caricata a parte).
