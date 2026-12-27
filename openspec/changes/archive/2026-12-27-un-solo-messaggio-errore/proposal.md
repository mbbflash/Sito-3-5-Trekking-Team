# Un solo messaggio di errore

## Why

La regola che trasforma un errore nel testo da mostrare era scritta in circa 26 punti, con due comportamenti diversi. In metà dei punti poteva comparire il testo in inglese del browser. Nei fogli di stile restavano proprietà mai applicate, perché ripetute più sotto, e variabili che nessuno usa.

## What Changes

- Una sola funzione `messaggioDi` accanto a `api()`, usata da tutte le schermate.
- Un errore del browser diventa sempre un testo in italiano.
- Tolte 27 proprietà CSS coperte da una regola identica più sotto e 4 variabili non usate. L'aspetto non cambia.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `interfaccia`: errori sempre in italiano.

## Impact

`src/app/api.ts`, le schermate che mostrano errori, `stili.css`, `tema-scuro.css`, `DESIGN.md`. Nessuna modifica a server, database o dipendenze.
