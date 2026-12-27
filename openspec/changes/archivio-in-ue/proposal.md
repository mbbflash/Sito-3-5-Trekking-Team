# Proposal

## Why

Il database del sito è già vincolato alla giurisdizione europea di Cloudflare. L'archivio dei file (foto, tracce, ricevute,
firme e copie settimanali del database) non dichiara nessuna giurisdizione. Conviene che i due stiano nello stesso posto, con
la stessa regola scritta nella configurazione.

## What Changes

- Il binding `FOTO` di produzione usa il bucket con giurisdizione `eu`, già creato.
- Il bucket usato finora resta collegato come `FOTO_PRECEDENTE` per il tempo del passaggio. Un file non ancora copiato si legge
  da lì, i file nuovi vanno solo nel bucket europeo e una cancellazione vale per entrambi.
- Il giro orario copia i file mancanti, con il controllo dell'impronta, e si ferma quando ci sono tutti.
- Il workflow **Copia del database** e lo script di import scrivono nel bucket europeo.
- Finita e controllata la copia, con l'ok di chi cura la repo, si tolgono `FOTO_PRECEDENTE` e il codice del passaggio. Il bucket
  precedente si cancella dopo la pubblicazione.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `piattaforma-sicurezza`: giurisdizione dell'archivio dei file e passaggio senza interruzioni.

## Impact

`wrangler.jsonc` e `.github/workflows/copia-database.yml` (zone sensibili, previste da questa change), `src/worker/archivio.ts`,
`src/worker/index.ts`, `scripts/importa-archivio.ts`, `docs/database.md`, `LEGGIMI.md`, `README.md`. Nessuna dipendenza nuova,
nessun cambio di schema, nessun effetto visibile per chi usa il sito. Per qualche ora lo spazio usato raddoppia, restando molto
sotto la quota gratuita.
