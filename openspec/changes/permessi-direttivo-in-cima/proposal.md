## Why

L'analisi del codice del 18 dicembre ha trovato che il controllo "solo direttivo" delle API `/api/admin/*` dipende dall'ordine in cui le rotte sono registrate in `src/worker/index.ts`: vale solo per le rotte aggiunte dopo `rotteSoci`. Le rotte del direttivo registrate prima (richieste di adesione) fanno il controllo da sole. Una rotta nuova messa una riga troppo in alto sarebbe aperta ai soci o a chiunque, e nessun test lo noterebbe, perché i permessi si provano rotta per rotta e mai tutti insieme.

## What Changes

- Un solo controllo su `/api/admin/*`, registrato in cima al Worker prima di ogni rotta: senza sessione 401 "Accesso richiesto.", con la password temporanea 403, con un ruolo diverso da `direttivo` 403 "Riservato al direttivo.". Vale per ogni rotta del pannello, ovunque sia registrata, anche per le chiamate interne del connettore per assistenti AI.
- L'utente trovato dal controllo resta nella richiesta: il login obbligatorio non rilegge la sessione.
- Nuovo test `tests/api/permessi.test.ts` che fa il giro di tutte le rotte `/api/*` dell'app: senza sessione rispondono 401, salvo un elenco esplicito di rotte pubbliche; da socio ogni rotta `/api/admin/*` e `/api/quiz/admin/*` risponde 403.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `gestione-direttivo`: "Accesso riservato" vale per ogni rotta del pannello, indipendentemente da dove è registrata, e risponde 401 senza sessione.
- `flusso-contributi`: requisito nuovo sul test dei permessi di tutte le rotte.

## Impact

- `src/worker/index.ts`, `src/worker/rotte/autenticazione.ts` (zona sensibile: permessi, prevista da questa change), test nuovi. Nessuna modifica a schema, dipendenze o interfaccia.
- Le rotte del pannello chiamate senza sessione rispondono 401 invece di 403 dove prima facevano il controllo da sole.
