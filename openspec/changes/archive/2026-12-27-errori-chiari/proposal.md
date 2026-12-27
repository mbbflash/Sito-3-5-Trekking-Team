# Errori chiari

## Why

In alcuni punti un errore racconta la cosa sbagliata o fa perdere un passaggio. Nelle ricevute ogni rifiuto diventa "Serve la connessione". Il modulo di adesione segnala un codice fiscale sbagliato solo dopo il pagamento. Se l'annullamento chiesto all'assistente non riesce, il secondo tentativo risponde che è già stato fatto. Le differenze del foglio Wrapped da rifare perdono la scelta. I nomi stranieri escono nei PDF con i punti interrogativi.

## What Changes

- Ricevute: si legge il motivo vero, anche sotto il campo da correggere.
- Adesione: il carattere di controllo del codice fiscale si verifica già al passaggio dei dati personali.
- Connettore: un annullamento che non ha rimesso niente si può ripetere.
- Statistiche: le scelte saltate restano selezionate.
- PDF: una lettera con un segno che il carattere non ha perde il segno e resta leggibile.

## Capabilities

### New Capabilities

- `ricevute`: motivo dell'errore e nomi stranieri nei PDF.

### Modified Capabilities

- `adesione-soci`: codice fiscale controllato subito.
- `connettore-mcp`: annullamento ripetibile.
- `statistiche-uscite`: scelte saltate conservate.

## Impact

`RicevuteDirettivo.tsx`, `ModuloAdesione.tsx`, `Statistiche.tsx`, `src/worker/pdf/pdf.ts`, `src/worker/mcp/esecuzione.ts`. Nessuna modifica a schema, permessi o dipendenze.
