## Why

Il pannello del direttivo ha dieci schede tutte sullo stesso piano, in un ordine nato per accumulo: le voci usate ogni giorno (richieste e uscite) stanno accanto a quelle tecniche (registro, consumi), e da telefono la fila va fatta scorrere di lato per trovarle. Il direttivo vuole un menu più ordinato e intuitivo.

## What Changes

- Il menu del direttivo passa a **due livelli**: in alto quattro gruppi, sotto le voci del gruppo aperto.
  - **Uscite**: Uscite e pagine, Prossima uscita.
  - **Soci**: Richieste, Soci, Foglio soci.
  - **Sito**: Pagine del sito, Bacheca e documenti.
  - **Gestione**: Statistiche, Registro, Consumi.
- Le voci più usate (richieste e uscite) sono le prime del loro gruppo; il gruppo **Soci** mostra un numerino con le richieste e le proposte in attesa.
- Gli indirizzi delle pagine non cambiano: link salvati e segnalibri continuano a funzionare. L'ingresso nel direttivo resta su Richieste.
- Nessuna API nuova: il numerino usa le stesse richieste già caricate dalla pagina Richieste.

## Capabilities

### New Capabilities
- `menu-direttivo`: organizzazione del menu del pannello del direttivo in gruppi e voci.

### Modified Capabilities

## Impact

- Frontend: `src/app/pagine/area/Area.tsx` (menu) e `src/app/stili.css`.
- Test e2e che navigano nel direttivo.
- Nessun cambiamento a database, API, permessi o configurazione.
