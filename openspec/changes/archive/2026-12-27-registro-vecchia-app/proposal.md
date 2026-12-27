## Why

Il Registro delle modifiche del direttivo parte vuoto: contiene solo quello che si cambia dal sito. Lo storico di chi
ha fatto cosa negli ultimi mesi sta nella scheda **Log** del foglio della vecchia app direttivo ("NON TOCCARE -
DATABASE APP DI GESTIONE"), che l'importazione una tantum di oggi non legge (prende solo Tessere, Note e Solleciti).
Matteo (13 dicembre 2026) ha chiesto di portare quello storico nel Registro e ha confermato che la fonte è la scheda
Log di quel foglio.

## What Changes

- L'importazione dalla vecchia app (scheda Foglio soci, "Importa dalla vecchia app…") legge anche la scheda **Log**
  (colonne quando, chi, tipo, chiave, valore) e mostra le sue righe nell'anteprima prima di salvare.
- Ogni riga del Log diventa una voce del Registro con la **data originale**, l'azione "dalla vecchia app", la chiave
  come oggetto e tipo e valore come dettaglio. "chi" viene abbinato a un account del sito per email o per nome; se
  non si trova, la voce entra lo stesso con il nome scritto nel dettaglio.
- **Mai il testo delle note**: per i tipi che parlano di note, e per ogni valore lungo più di 60 caratteri, il valore
  non viene copiato. Resta la regola del registro.
- Le righe più vecchie di **24 mesi** o con data illeggibile non si importano (la pulizia giornaliera le
  cancellerebbe comunque). Rilanciare l'importazione **non crea doppioni**.
- Il Registro si ordina per **data della modifica** (prima era per ordine di inserimento), così le voci importate
  stanno al loro posto nel tempo e non in cima. Lo stesso ordine vale per la scheda `Sito_Log` della copia.

Nessuna modifica allo schema del database: la tabella `registro_direttivo` basta così.

## Capabilities

### Modified Capabilities
- `registro-direttivo`: ordine del registro per data; l'importazione dalla vecchia app comprende la scheda Log.

## Impact

- `src/worker/copia-fogli.ts` (lettura del Log, abbinamento, salvataggio), `src/worker/rotte/strumenti.ts` (ordine
  del registro), `src/app/pagine/area/CopiaFogli.tsx` e `Registro.tsx`, server finto dell'anteprima, test in
  `tests/api/copia-fogli.test.ts`, `docs/api.md`.
- Piano gratuito: la data del Log si converte con un calcolo dell'ora legale fatto a mano, senza `Intl` per riga,
  per restare nei limiti di CPU del Worker anche con qualche migliaio di righe; il salvataggio resta una sola
  `batch` di D1.
