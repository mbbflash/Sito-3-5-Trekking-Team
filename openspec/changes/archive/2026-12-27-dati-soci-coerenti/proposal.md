## Why

Alcune operazioni in più passaggi possono fermarsi a metà o incrociarsi, e lasciano dati che non tornano:

- un telefono approvato dal direttivo torna quello vecchio finché il foglio soci non è aggiornato;
- un socio appena creato può restare senza la riga da scrivere nel foglio e venire disattivato;
- una richiesta di adesione già decisa si può decidere di nuovo da un'altra pagina aperta;
- una comunicazione può risultare inviata senza email in coda, o partire due volte;
- con un errore del database il Profilo e lo scarico dei dati appaiono vuoti o incompleti.

## What Changes

- Il telefono approvato vale finché non è scritto nel foglio.
- Account e riga per il foglio nascono insieme; lo stesso per testo e destinatari di una comunicazione.
- Una richiesta di adesione si decide una volta sola.
- Via le protezioni nate per le tabelle non ancora create: un errore del database si vede e finisce nel registro errori.
- Chi è in lista d'attesa e risulta disdetto non occupa più una posizione.
- Il connettore dice che la modifica è fatta anche se non riesce a salvare l'annulla.
- La sincronizzazione regge più di 100 volontari.

Fuori dal cambiamento: schema del database, permessi, interfaccia.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `sincronizzazione-soci`, `gestione-direttivo`, `iscrizioni-uscite`, `area-soci`, `connettore-mcp`.

## Impact

- `src/worker/`: `soci-foglio.ts`, `comunicazioni.ts`, `persone.ts`, `profilo.ts`, `dati-personali.ts`, `rinnovi.ts`,
  `avvisami.ts`, `lista-attesa.ts`, `mcp/esecuzione.ts`, `rotte/`.
- Dati personali: gli stessi di oggi, più corretti. Nessuna migrazione.
