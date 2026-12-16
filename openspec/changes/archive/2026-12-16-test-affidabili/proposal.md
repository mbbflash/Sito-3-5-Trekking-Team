## Why

La revisione del codice del 16 dicembre ha trovato test che non proteggono quello che dicono: due test del quiz passavano anche con la funzione rotta, perché il 401 o il 400 arrivavano per un altro motivo (M30); il confronto tra migrazioni e `schema.sql` non vedeva vincoli CHECK, indici parziali o su espressioni e trigger (M31); lo schema dei test si applicava con `split(';')`, che spezza trigger e testi con il punto e virgola, e `svuota()` dimenticava tre tabelle (B34). Inoltre alcune rotte del direttivo e del quiz e diverse azioni del Durable Object non erano mai chiamate da un test.

## What Changes

- I due test del quiz controllano prima che l'accesso riesca e poi il testo dell'errore atteso.
- Il test delle migrazioni confronta anche il SQL degli indici scritti a mano, i vincoli CHECK e i trigger.
- Nuovo `tests/sql.ts` divide il SQL come wrangler (stringhe, commenti, trigger); lo usano la preparazione dei test e il test delle migrazioni. `svuota()` svuota tutte le tabelle che trova nel database.
- Test nuovi per: sincronizzazione del foglio soci, conferma di un subentro, continuazione delle comunicazioni, import dello storico e anteprima della vecchia app (permessi ed errori senza configurazione); nel quiz dettaglio e cancellazione di una partita, organizzatore tolto, salvataggio nel foglio, uscita, modalità libera, meta, rinomina, azzera, svuota e scadenza automatica della domanda.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `flusso-contributi`: requisito nuovo sull'affidabilità dei test.

## Impact

- Solo `tests/`. Nessuna modifica al codice del sito, allo schema o alle dipendenze.
