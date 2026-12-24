# Rifiniture del backend

## Why

Quattro punti piccoli trovati nella revisione del backend. Ogni lettura degli eventi cerca i subentri scaduti scorrendo tutte le
iscrizioni e prova a cancellarli. Il segnale "ci sono email da spedire" è in comune tra richieste diverse. Il calendario pubblico
e il testo per gli assistenti AI si rifanno da capo a ogni richiesta. Le differenze del foglio Wrapped si salvano una riga alla volta.

## What Changes

- Indice sui subentri da confermare; la cancellazione parte solo se ce n'è uno scaduto.
- Il segnale delle email sta nel contesto della singola richiesta.
- `/calendario.ics` e `/llms-full.txt` restano 5 minuti nella cache di Cloudflare; il secondo legge le pagine insieme.
- Le scelte sulle differenze del foglio Wrapped si scrivono tutte insieme, o tutte o nessuna.

## Capabilities

### Modified Capabilities

- `calendario-ics`, `sito-pubblico`: cache di 5 minuti
- `iscrizioni-uscite`: avvisi della propria richiesta
- `statistiche-uscite`: differenze salvate insieme
- `piattaforma-sicurezza`: indice sui subentri

## Impact

- **Schema del database (zona sensibile)**: nuovo indice `iscrizioni_conferma` in `schema.sql` e `migrations/0040_indice_conferme.sql`. Nessuna
  colonna o riga cambia.
- `src/worker/`: `lista-attesa.ts`, `avvisi.ts`, `index.ts`, `contenuti-pubblici.ts`, `rotte/pubbliche.ts`, `wrapped.ts`, `lib/cache.ts`
- `wrangler.jsonc` e dipendenze restano uguali.
