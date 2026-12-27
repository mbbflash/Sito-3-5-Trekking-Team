## ADDED Requirements

### Requirement: Archivio dei file nell'Unione Europea
In produzione foto, tracce, ricevute, firme e copie del database SHALL essere salvate in un solo bucket R2 con giurisdizione
`eu`, come il database.

#### Scenario: Foto caricata dal direttivo
- **WHEN** il direttivo carica la foto di un'uscita
- **THEN** il file finisce nel bucket con giurisdizione `eu` e il sito lo legge da lì

#### Scenario: Copia settimanale
- **WHEN** il workflow Copia del database salva una copia
- **THEN** la copia finisce nello stesso bucket
