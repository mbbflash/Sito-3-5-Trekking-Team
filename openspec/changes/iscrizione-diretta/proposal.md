## Why

Un membro del direttivo ha segnalato di non riuscire a iscriversi: premendo "Iscriviti" dalla pagina di un'uscita finiva sulla Bacheca dell'area soci, senza il modulo di iscrizione e senza capire dove andare. Lo stesso succedeva a tutti i soci. In più, chi era già entrato e apriva un'uscita aperta a tutti riceveva il modulo per gli ospiti: l'iscrizione finiva tra gli ospiti, senza auto né "Le mie uscite".

## What Changes

- I pulsanti "Iscriviti" e "Entra e iscriviti" delle pagine pubbliche (pagina dell'uscita, elenco e vista mese delle uscite) portano a `/area/uscite?iscrivi=ID`: la scheda Uscite dell'area soci apre subito il modulo di quell'uscita.
- Chi non è entrato vede prima l'accesso; con email e password resta sullo stesso indirizzo, con Google il sito ricorda la pagina e la riapre dopo il ritorno su `/area`.
- Chi è entrato (socio o direttivo) non riceve più il modulo per gli ospiti: anche per le uscite aperte a tutti va al modulo dei soci.
- Se l'uscita è chiusa o piena senza lista d'attesa, la scheda porta in vista l'uscita invece di aprire il modulo.
- Correzioni lato server, senza cambi di comportamento previsto: elenchi delle uscite future e passate calcolati sulla data italiana invece che UTC; l'iscrizione degli ospiti rifiuta le uscite già passate, come quella dei soci.

## Capabilities

### New Capabilities

### Modified Capabilities
- `iscrizioni-uscite`: pulsante "Iscriviti" che apre direttamente il modulo, anche dopo l'accesso.

## Impact

- Frontend: `src/app/pagine/Uscita.tsx`, `src/app/pagine/Uscite.tsx`, `src/app/pagine/area/Schede.tsx`, `src/app/pagine/area/Area.tsx`, `src/app/componenti/Google.tsx`, `src/app/componenti/Uscite.tsx`.
- Worker: `src/worker/rotte/pubbliche.ts`, `src/worker/rotte/direttivo.ts` (solo la data di oggi nelle query).
- Nessun cambiamento a database, login lato server, permessi, workflow o configurazione Cloudflare. Il ritorno dopo Google usa solo `sessionStorage` del browser.
