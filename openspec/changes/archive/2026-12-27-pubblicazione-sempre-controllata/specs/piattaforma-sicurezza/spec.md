## REMOVED Requirements

### Requirement: Controlli prima della pubblicazione

**Reason**: prevedeva di saltare i controlli, cosa che non succede più da quando si pubblica dalla PR della versione.
**Migration**: nessuna, li sostituisce "Controlli a ogni pubblicazione".

## ADDED Requirements

### Requirement: Controlli a ogni pubblicazione
Prima di toccare database e Worker di produzione, il workflow **Pubblica in produzione** SHALL eseguire sempre
`npm run check` e MUST fermarsi se fallisce.

#### Scenario: Controlli verdi
- **WHEN** si pubblica un commit di `main` e `npm run check` passa
- **THEN** il workflow prosegue con build, migrazioni e pubblicazione

#### Scenario: Un controllo fallisce
- **WHEN** `npm run check` fallisce sul commit da pubblicare
- **THEN** il workflow si ferma e database e sito restano com'erano

### Requirement: Tipi controllati anche negli script
`npm run typecheck` SHALL controllare anche i file TypeScript di `scripts/`.

#### Scenario: Errore in uno script
- **WHEN** uno script di `scripts/` usa un valore del tipo sbagliato
- **THEN** `npm run check` fallisce
