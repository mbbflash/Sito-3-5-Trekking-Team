## Why

In home i numeri della comunità dicono "escursioni nel nostro archivio" e "presenze alle uscite" senza dire da quando
contano. Chi legge può pensare che le escursioni siano solo degli ultimi anni o che le presenze coprano tutta la vita
dell'associazione. Nei dati veri le escursioni in archivio partono dal 2023 (importate dal vecchio sito), mentre le
presenze partono dal 2025 (registro importato dal foglio Wrapped). Il direttivo ha chiesto di scriverlo.

## What Changes

- `GET /api/numeri` restituisce anche `uscite_dal` e `presenze_dal`: l'anno della prima escursione passata contata e
  quello della prima uscita passata con almeno una presenza contata (`null` se non ce ne sono).
- In home le etichette diventano "escursioni in archivio dal 2023" e "presenze alle uscite dal 2025", con l'anno
  calcolato dai dati; senza anno restano senza "dal".
- Le etichette dei numeri vanno a capo bilanciate (`text-wrap: balance`).
- Il server finto dell'anteprima restituisce gli stessi due campi.

Resta fuori: i conteggi non cambiano, nessun numero nuovo, nessuna modifica a soci e anni sui sentieri.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `sito-pubblico`: il requisito "Numeri della comunità" indica da che anno contano escursioni e presenze.

## Impact

- `src/worker/rotte/pubbliche.ts`, `src/app/componenti/BlocchiSito.tsx`, `src/app/tipi.ts`, `src/app/stili.css`,
  `src/app/anteprima/server.ts`, `tests/api/pubbliche.test.ts`.
- Nessuna migrazione, nessuna dipendenza, peso invariato.
