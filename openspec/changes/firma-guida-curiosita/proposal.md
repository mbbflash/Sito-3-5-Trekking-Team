## Why

Le curiosità social diventano una rubrica fissa curata dalla guida ambientale Mattia Simonetti, pubblicata in Collab con il suo profilo Instagram. Oggi la firma si scrive a mano a ogni post e non c'è il logo della guida: la rubrica non è riconoscibile.

## What Changes

- Nel generatore di post del direttivo, solo per il tipo "Curiosità", la firma è già compilata con "A cura di @simonettimattiaguida" e la seconda riga "Guida Ambientale Escursionistica" (modificabili o cancellabili). Gli altri tipi di post non mostrano i campi firma.
- Le schede delle curiosità firmate mostrano in basso il logo della guida (la volpe) su un cerchio bianco, accanto alla firma.
- La didascalia proposta delle curiosità termina con la riga della rubrica e la menzione del profilo.
- Nuova immagine `public/img/logo-guida.png` (logo della guida, materiale pubblico del suo profilo).

## Capabilities

### New Capabilities

### Modified Capabilities
- `post-social`: firma e logo predefiniti per la rubrica delle curiosità.

## Impact

- `src/app/componenti/testi-social.ts`, `src/app/componenti/post-social.ts`, `src/app/pagine/area/Social.tsx`, `public/img/logo-guida.png`, test unitari ed e2e.
- Nessun cambio a database, login, permessi, workflow o dipendenze. Peso del primo caricamento invariato (pagina già caricata a parte).
