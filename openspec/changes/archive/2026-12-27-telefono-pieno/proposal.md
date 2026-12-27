## Why

Con la memoria del telefono piena il browser rifiuta di salvare la copia dei dati e il service worker buttava via anche la
risposta appena arrivata: il sito diceva "Serve la connessione" con la rete che funzionava. Inoltre senza rete l'indirizzo
del quiz apriva le pagine del sito, dove il quiz non esiste.

## What Changes

- La copia che non si riesce a salvare si salta; la risposta della rete arriva sempre alla pagina.
- Le pagine del quiz non passano più dal service worker del sito.

## Capabilities

### Modified Capabilities

- `pwa`: copia non salvata e pagine del quiz.

## Impact

`src/app/pwa/sw.ts`, `tests/e2e/pwa.spec.ts`. Nessun dato nuovo, nessuna API.
