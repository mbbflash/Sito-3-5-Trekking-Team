## Why

L'archivio del vecchio sito è stato importato il 10 dicembre e l'importazione dalla vecchia app del direttivo è finita.
Gli strumenti che le facevano restano nel codice, nel pannello e tra i workflow con le chiavi di produzione: non servono
più e vanno comunque letti, provati e protetti. Insieme a loro ci sono doppioni e codice che nessuno usa.

## What Changes

- **Workflow**: via `importa-vecchio-sito.yml`, che girava con le chiavi della produzione, con il suo script e i suoi dati.
- Via l'importazione dalla vecchia app (pannello, API, connettore). La **copia** sui suoi fogli resta com'è, e le voci
  già importate restano nel registro.
- `/api/admin/eventi-tutti` era uguale a `/api/admin/eventi?passate=1`: resta la seconda.
- Una sola funzione per salvare un valore in `impostazioni`.
- Via export e tipi mai usati, e i controlli di permesso ripetuti dove quello in cima a `src/worker/index.ts` (change
  `permessi-direttivo-in-cima`) ha già deciso.

Restano le escursioni e le foto importate, e l'importazione dello storico delle presenze.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `import-dati`: resta l'archivio, vanno via i requisiti dello script.
- `registro-direttivo`: via l'importazione dalla vecchia app.

## Impact

- `.github/workflows/`, `scripts/`, `import/`, `src/worker/`, `src/app/`, `src/shared/`, test, README e documenti.
- Nessuna migrazione e nessun dato cancellato.
