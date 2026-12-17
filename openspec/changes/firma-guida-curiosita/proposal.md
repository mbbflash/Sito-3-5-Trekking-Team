## Why

Le curiosità social diventano una rubrica fissa curata dalla guida ambientale Mattia Simonetti, pubblicata in Collab con il suo profilo Instagram. Oggi la firma si scrive a mano a ogni post e non c'è il logo della guida: la rubrica non è riconoscibile.

## What Changes

- Nel generatore di post del direttivo, su curiosità, caroselli e consigli, una casella "Inserisci la firma della guida" (spuntata di partenza solo sulle curiosità) aggiunge la firma "A cura di @simonettimattiaguida" con la seconda riga "Guida Ambientale Escursionistica", modificabili.
- Le schede firmate mostrano in basso il logo della guida (la volpe) su un cerchio bianco; nel carosello non la scheda finale dell'associazione.
- La didascalia riceve o perde la riga della guida insieme alla casella.
- Annunci, calendario e copertine non richiamano mai la guida.
- Nuova immagine `public/img/logo-guida.png`.

## Capabilities

### New Capabilities

### Modified Capabilities
- `post-social`: firma e logo predefiniti per la rubrica delle curiosità.

## Impact

- `src/app/componenti/testi-social.ts`, `src/app/componenti/post-social.ts`, `src/app/pagine/area/Social.tsx`, `public/img/logo-guida.png`, test unitari ed e2e.
- Nessun cambio a database, login, permessi, workflow o dipendenze. Peso del primo caricamento invariato (pagina già caricata a parte).
