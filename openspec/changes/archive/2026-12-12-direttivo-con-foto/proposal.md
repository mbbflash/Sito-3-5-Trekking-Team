# Proposal

## Why

Il direttivo è cambiato: Fabrizio Valentini non ne fa più parte e Veronica Iacopi, consigliera, fa ora anche da
tesoriera oltre a occuparsi di promozione ed eventi. La pagina Associazione mostra ancora la vecchia composizione e,
al posto delle foto che c'erano sul sito storico, solo le iniziali. Richiesta di Matteo del 12 dicembre 2026.

## What Changes

- La costante `DIRETTIVO` in `src/app/dati.ts` passa a quattro persone: Mattia Simonetti (Presidente), Lorenzo Del
  Prete (Vicepresidente), Matteo Busatti Bei (Segretario), Veronica Iacopi (Consigliera · Tesoriera · Promozione ed
  eventi).
- Ogni voce può avere una foto in `public/img/direttivo/`; la card mostra la foto rotonda al posto delle iniziali e
  torna alle iniziali se la foto manca o non si carica.
- Le quattro foto vengono dall'archivio del vecchio sito (commit `43c0dba`), ritagliate quadrate a 240 px.

## Capabilities

### Modified Capabilities
- `sito-pubblico`: il requisito "Contenuti informativi fissi" descrive le foto del direttivo.

## Impact

- `src/app/dati.ts`, `src/app/pagine/Statiche.tsx`, `src/app/stili-storici.css`, `public/img/direttivo/`,
  `public/img/LEGGIMI.txt`. Nessun cambio a database, API, login o configurazione.
