## ADDED Requirements

### Requirement: Archivio dei file nell'Unione Europea
In produzione foto, tracce, ricevute, firme e copie del database SHALL essere salvate in un bucket R2 con giurisdizione `eu`,
come il database. Durante il passaggio dal bucket precedente un file non ancora copiato SHALL restare leggibile, un file
cancellato SHALL sparire da entrambi i bucket e il giro orario SHALL copiare i file mancanti verificandone l'impronta. La copia
MUST NOT cancellare nulla dal bucket precedente e MUST NOT sovrascrivere un file già presente in quello nuovo.

#### Scenario: Foto non ancora copiata
- **WHEN** un visitatore chiede una foto che sta solo nel bucket precedente
- **THEN** la foto si vede

#### Scenario: Ricevuta cancellata durante il passaggio
- **WHEN** la pulizia cancella una ricevuta presente in entrambi i bucket
- **THEN** la ricevuta non è più in nessuno dei due e il giro orario non la ricrea

#### Scenario: Copia finita
- **WHEN** tutti i file del bucket precedente sono in quello europeo
- **THEN** il giro orario lo annota e non rilegge più gli elenchi
