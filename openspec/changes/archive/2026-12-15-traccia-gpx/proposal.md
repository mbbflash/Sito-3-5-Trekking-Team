## Why

Chi si iscrive a un'escursione vuole capire quanto è dura: distanza, salita, dove sono le salite. Oggi la pagina
può solo avere un pulsante che porta a un sito esterno con la traccia. Con il file GPX caricato dal direttivo la
pagina mostra da sola numeri e profilo altimetrico, e il file si scarica per il proprio GPS o app.

## What Changes

- Nuovo blocco **Traccia GPX** per le pagine delle uscite (categoria "Sentiero e uscite" dell'editor): il direttivo
  sceglie un file `.gpx`; il browser lo legge, calcola distanza, salita, discesa, quota massima e minima e un profilo
  di al massimo 300 punti, e carica il file nell'archivio R2.
- Nella pagina dell'uscita il blocco mostra "Il percorso": i numeri, il grafico del profilo altimetrico (si passa o
  si tocca per leggere la quota in ogni punto) e "Scarica la traccia GPX".
- `POST /api/admin/tracce` (direttivo, file fino a 5 MB che deve essere un GPX) e `GET /tracce/<nome>.gpx` (sempre
  come file da scaricare).
- Prima di pubblicare, un blocco Traccia GPX senza file è un errore da sistemare.
- Interruttore `traccia_gpx` nelle Funzioni del sito, acceso di default: spento, il blocco non si vede e non si può
  aggiungere.

## Capabilities

### New Capabilities

### Modified Capabilities
- `pagine-uscite`: blocco Traccia GPX.

## Impact

- `src/shared/blocchi.ts`, nuovo `src/shared/traccia.ts`, `src/shared/controlli-pagina.ts`, `src/shared/funzioni.ts`,
  `src/worker/rotte/direttivo.ts`, `src/worker/rotte/pubbliche.ts`, nuovi `src/app/gpx.ts` e
  `src/app/componenti/Traccia.tsx`, `src/app/componenti/Blocchi.tsx`, editor (`catalogo.ts`, `pannelli.tsx`,
  `editor-util.ts`), server finto dell'anteprima, `src/app/stili.css`.
- Nessuna dipendenza: il GPX si legge con `DOMParser` del browser, il grafico è un SVG. Nessuna modifica al
  database: numeri e profilo stanno nel blocco (circa 5 KB). R2: un file per traccia, dentro il piano gratuito.
- Test: `tests/unit/traccia.test.ts`, `tests/api/tracce.test.ts`, e2e dell'editor.
