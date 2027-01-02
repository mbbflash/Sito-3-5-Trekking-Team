# Proposal

## Why

Un avviso "Browser, home: errore (1 volta)" è arrivato per un visitatore rimasto senza connessione: il registro ha preso il
messaggio "Serve la connessione a internet per questa operazione." per un errore del sito. L'email inoltre non fa capire
di che errore si tratta.

## What Changes

- Il messaggio che il sito mostra quando manca la rete non finisce più nel registro degli errori, come già succede per
  "Failed to fetch" e simili, quindi non fa partire avvisi.
- Nelle email, per gli errori del browser riconosciuti, compare una spiegazione in italiano scelta da un elenco fisso. Gli
  altri sono indicati come "errore non riconosciuto".
- Il testo ricevuto dal browser resta fuori dalle email: `POST /api/errori` è pubblica e chiunque potrebbe scriverci un
  messaggio destinato al direttivo (change `limiti-moduli-pubblici`).

Dati personali: nessuno. Piano gratuito: nessun consumo in più.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `piattaforma-sicurezza`: messaggi di rete assente fuori dal registro, spiegazione degli errori del browser nelle email.

## Impact

`src/shared/errori.ts`, `src/worker/errori.ts`, test, `docs/email.md`. Nessuna modifica a database, rotte o schermate.
