## ADDED Requirements

### Requirement: Archivio storico conservato
Le escursioni e le foto importate dal vecchio sito SHALL restare nel sito con la loro pagina e con gli stessi indirizzi delle foto (`/foto/vs-...`).

#### Scenario: Escursione del vecchio sito
- **WHEN** un visitatore apre dall'archivio un'escursione importata
- **THEN** vede la sua pagina con la foto

## REMOVED Requirements

### Requirement: Import dell'archivio storico
**Reason**: importazione fatta il 10 dicembre 2026.
**Migration**: nessuna, i dati restano nel database.

### Requirement: Import ripetibile senza duplicati
**Reason**: gli script di importazione non ci sono più.
**Migration**: nessuna.

### Requirement: Nomi delle foto importate
**Reason**: non si importano altre foto; gli indirizzi di quelle presenti non cambiano.
**Migration**: nessuna.
