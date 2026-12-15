## Why

Dalla revisione dei bug su iscrizioni e accesso sono emersi quattro comportamenti che confondono soci e direttivo. Matteo ha chiesto di correggerli tutti.

## What Changes

- **Disdetta visibile al socio**: se il direttivo segna un iscritto come disdetto, il socio lo vede nella scheda Uscite ("il direttivo ha segnato la tua iscrizione come disdetta") e in "Le mie uscite". Con "Iscriviti di nuovo" torna iscritto come una nuova iscrizione: valgono posti e lista d'attesa, e in coda si mette in fondo.
- **Lista d'attesa spenta**: spegnere la lista ferma solo i nuovi ingressi; chi era già in coda subentra quando si libera un posto, come prima.
- **Niente "Diventa socio" a chi è entrato**: voce del menu, fascia in fondo e "Non sei ancora socio?" della pagina di un'uscita spariscono per chiunque abbia fatto l'accesso, anche senza quota dell'anno (per esempio il direttivo). La quota da rinnovare resta segnalata in area soci e nel menu del profilo.
- **Iscrizione visibile nelle pagine pubbliche**: a chi è entrato e già iscritto l'elenco delle uscite mostra "sei iscritto" (o la posizione in lista d'attesa) e "Modifica"; la pagina dell'uscita mostra "Modifica iscrizione".

## Capabilities

### New Capabilities

### Modified Capabilities
- `iscrizioni-uscite`: disdetta vista dal socio e nuova iscrizione, coda con lista spenta, iscrizione mostrata nelle pagine pubbliche.
- `sito-pubblico`: l'invito a diventare socio non compare a chi è entrato.

## Impact

- Worker: `src/worker/rotte/soci.ts` (iscrizione dopo una disdetta, campo `disdetto` in `/api/mie`), `src/worker/lista-attesa.ts` e `src/worker/rotte/pubbliche.ts` (subentro anche con la lista spenta).
- Frontend: `Layout.tsx`, `Uscita.tsx`, `Uscite.tsx`, `area/Schede.tsx`, `query.ts`, `tipi.ts`.
- Nessun cambiamento a schema del database, login, permessi, workflow o configurazione Cloudflare.
