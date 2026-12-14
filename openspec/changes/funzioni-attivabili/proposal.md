## Why

Matteo vuole che le funzioni non essenziali del sito si possano accendere e spegnere dal direttivo con un
interruttore, senza una nuova versione del sito. Oggi c'è un solo interruttore, quello del pulsante Quiz, scritto
apposta. Diversi lavori in corso (pagina dell'evento, email di conferma, guida alla prima uscita, ricevuta della
quota...) ne hanno bisogno: serve un meccanismo unico, così ognuno aggiunge solo una voce.

## What Changes

- Registro delle funzioni in `src/shared/funzioni.ts`: per ognuna chiave, nome, descrizione e valore predefinito.
- I valori si salvano nella tabella `impostazioni` già esistente, con chiave `funzione:<chiave>` e valore `1` o `0`;
  senza riga vale il predefinito. Nessuna modifica al database.
- `GET /api/impostazioni` restituisce anche `funzioni` (chiave: acceso sì/no).
- `PUT /api/admin/impostazioni/funzioni` con `{ chiave, acceso }`, solo direttivo; chiave sconosciuta: 400.
- Nella scheda "Pagine del sito" del pannello direttivo, sotto l'interruttore del Quiz, la card "Funzioni del sito"
  con un interruttore per ogni voce del registro e una frase su cosa cambia.
- Prima voce: `evento_strumenti` (calendario, Maps e Condividi nella pagina dell'evento, change
  `pagina-evento-strumenti`), accesa di default.

## Capabilities

### New Capabilities

### Modified Capabilities
- `gestione-direttivo`: interruttori delle funzioni non essenziali.

## Impact

- Nuovi `src/shared/funzioni.ts`, `src/worker/funzioni.ts`, `src/app/pagine/area/FunzioniSito.tsx`;
  `src/worker/quiz/rotte.ts` (`/api/impostazioni`), `src/worker/index.ts`, `src/app/query.ts` (`useFunzione`),
  `src/app/tipi.ts`, `src/app/anteprima/server.ts`, `src/app/stili-editor.css`.
- Nuova rotta del direttivo sotto `/api/admin/*`, protetta dal controllo di ruolo già esistente.
- Test: `tests/api/funzioni.test.ts`, `tests/api/quiz.test.ts`.
