# Risposte più veloci

## Why

Aprire una pagina o l'area soci fa partire più letture del database, una dopo l'altra, e ognuna aspetta un viaggio tra il punto dove
gira il Worker e quello dove sta il database. All'avvio il Worker prepara anche gli oltre cento strumenti del connettore per
assistenti AI, che quasi nessuna richiesta usa.

## What Changes

- Il Worker gira vicino al database.
- `/api/me` legge profilo, accessi ed email insieme, dopo la sessione: due attese invece di quattro.
- Le pagine chiedono insieme file, titolo e testo per chi non esegue JavaScript, invece di aspettarli in fila.
- Dove servono più interruttori "Funzioni del sito" nella stessa risposta si leggono una volta sola.
- Il catalogo del connettore si carica alla prima richiesta che lo usa.

## Capabilities

### Modified Capabilities

- `piattaforma-sicurezza`: dove gira il Worker e cosa carica all'avvio

## Impact

- `wrangler.jsonc` (zona sensibile): `placement`, valido anche per l'anteprima. Nessun costo e nessun limite del piano gratuito.
- `src/worker/index.ts`, `meta-pagine.ts`, `contenuti-pubblici.ts`, `sitemap.ts`, `presenze-diretta.ts`, `mcp/rotte.ts`,
  `rotte/autenticazione.ts`, `rotte/google.ts`. Le risposte non cambiano.
- Login, sessioni e permessi restano come sono: cambia solo l'ordine delle letture dopo la sessione.
- Nessuna modifica al database e nessuna dipendenza nuova.
