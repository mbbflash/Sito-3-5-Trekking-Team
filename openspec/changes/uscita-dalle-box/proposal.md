## Why

Creando un'uscita da zero la pagina nasce con testi da completare a mano nell'editor («…» per località e ora di partenza, rientro, link della traccia). Il direttivo vuole inserire tutto dalle box di crea/modifica escursione e non dall'editor.

## What Changes

- Nel passo "Quando e dove", per le escursioni, nuove box: **Località di partenza**, **Partenza a piedi**, **Rientro previsto**, **Link della traccia** (facoltativo).
- La pagina nasce completa: "Descrizione del percorso" usa la località e la descrizione già scritta nelle box; "Auto e punti di ritrovo" usa ritrovo (con link a Google Maps), ora, partenza e rientro; il pulsante della traccia prende il link. Le righe senza dato si saltano, niente più «…».
- Modificando i dati di un'uscita, le stesse tre parti della pagina si aggiornano da sole; il resto della pagina non si tocca.
- Nuova colonna `percorso_dati` (JSON) in `eventi`, con migrazione.

## Capabilities

### New Capabilities

### Modified Capabilities
- `pagine-uscite`: la pagina nasce e resta allineata alle box del percorso.

## Impact

- `schema.sql`, `migrations/0028_percorso_dati.sql`, `src/shared/schemi.ts`, `src/shared/percorso.ts` (nuovo), `src/worker/rotte/direttivo.ts`, `NuovaUscita.tsx`, `editor-util.ts`, server finto dell'anteprima, test API e unitari.
