## Why

La revisione del codice del 16 dicembre ha trovato 28 commenti che promettono qualcosa che il codice non fa, o lo fanno sembrare più sicuro di quanto sia. Molti sono stati corretti con le change dei singoli problemi; restano quelli che non appartengono a nessuna di esse.

## What Changes

- Commenti riscritti in `src/worker/index.ts` (protezione CSRF, commento del giro orario staccato), `src/worker/segreti.d.ts` (`SESSION_SECRET` firma tutti i valori, non solo i cookie di Google), `src/worker/lib/sessione.ts` (durata delle sessioni, limite dei tentativi non atomico), `src/worker/persone.ts` (voci doppie perse nell'unione), `src/shared/schemi.ts` (password senza limite nello schema), `src/worker/avvisi.ts` (email del giro orario), `src/worker/registro.ts` (voce del registro fuori dal batch negli import), `src/worker/presenze.ts` (promemoria al direttivo), `src/worker/wrapped.ts` (sottorichieste) e `.github/workflows/ci.yml` (squash senza aggiornare il branch).
- Nessun cambio di comportamento: solo commenti. Il file del workflow è in una zona sensibile e questa change lo prevede in modo esplicito, solo per il commento.
- I commenti legati alle altre change della revisione (quiz, interfaccia, calendario, schema) sono corretti nelle rispettive PR.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `flusso-contributi`: requisito nuovo sui commenti.

## Impact

- Solo commenti; nessun test o comportamento cambia.
