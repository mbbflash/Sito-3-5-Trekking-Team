## Why

Il registro presenze si accende dal giorno dell'uscita, ma la card "Presenze da segnare" mostrava le uscite solo dal giorno dopo. Il direttivo vuole segnare i presenti la mattina stessa, al punto di ritrovo, dal telefono, con un tocco solo; il promemoria del giorno dopo deve restare solo come richiamo se non è stato fatto.

## What Changes

- La card "Presenze da segnare" della scheda Uscite mostra anche le uscite di oggi, dalla mattina, in cima con l'etichetta "Oggi" e la riga "Al punto di ritrovo".
- Il promemoria email resta com'è: parte dal giorno dopo, alle 9, solo se nessuno ha premuto "Presenze a posto".
- Server finto dell'anteprima, test e `docs/api.md` allineati.

## Capabilities

### New Capabilities

### Modified Capabilities
- `gestione-direttivo`: la card "Presenze da segnare" comprende le uscite del giorno.

## Impact

`src/worker/presenze.ts` (rotta `GET /api/admin/presenze-da-segnare`), `src/app/pagine/area/Direttivo.tsx`, `src/app/stili.css`, `src/app/anteprima/server.ts`, test API ed e2e. Nessuna migrazione, nessuna dipendenza, piano gratuito invariato.
