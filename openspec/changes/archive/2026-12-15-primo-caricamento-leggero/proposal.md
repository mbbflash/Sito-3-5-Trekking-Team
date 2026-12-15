## Why

Il primo caricamento del frontend pesa 199,2 KB gzip su un limite di 200 KB (`npm run bundle:check`, build del
14 dicembre 2026). `main.tsx` importa subito l'area soci e il pannello del direttivo (`Area`, `Direttivo`, `Schede`,
`SociDirettivo`, `IscrittiDirettivo`, `FoglioSoci`, `Consumi`, `PagineSito`) e il modulo "Diventa socio": chi apre la
home dal telefono scarica anche il codice del direttivo. Con il passaggio a `trequintitrekking.it` la home diventa la
porta d'ingresso del sito e deve essere veloce; inoltre la prossima funzione che aggiunge codice alla parte iniziale
farebbe fallire il controllo della CI.

Explore: proposta 4 del documento "Proposte di miglioramento e nuove funzioni del sito" (14 dicembre 2026), scelta
da Matteo come prima da implementare.

## What Changes

- L'area soci (`/area` e tutte le sue schede, direttivo compreso) e la pagina `/primo-accesso` si scaricano a parte,
  solo quando qualcuno le apre, come già succede per Statistiche, Registro, Nuova uscita ed editor.
- Il modulo "Diventa socio" del blocco `adesione` si scarica a parte quando la pagina che lo contiene viene aperta.
- Nessun cambiamento visibile: stesse pagine, stessi indirizzi, stessa app installabile; i pezzi scaricati a parte
  restano nella cache del service worker, quindi l'area soci continua a funzionare senza rete.

## Capabilities

### New Capabilities

### Modified Capabilities
- `sito-pubblico`: le pagine pubbliche non scaricano il codice dell'area soci.

## Impact

- Frontend: `src/app/main.tsx`, `src/app/componenti/BlocchiSito.tsx`; `stili.css` e `tema-scuro.css` per il riflesso dei
  segnaposto, che nel tema scuro era una banda chiara (emerso dalla revisione di design).
- Nessun cambiamento a Worker, database, login, permessi, workflow o configurazione (`vite.config.ts` resta com'è:
  i file a parte sono già compresi nella cache del service worker da `assets/*.{js,css}`).
- Nessuna dipendenza nuova, nessun costo.
