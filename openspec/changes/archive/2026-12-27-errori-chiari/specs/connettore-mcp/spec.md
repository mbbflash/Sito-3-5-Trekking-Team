# connettore-mcp

## ADDED Requirements

### Requirement: Annullamento ripetibile
Se un annullamento non riesce e non ha rimesso niente, la modifica MUST restare annullabile fino alla sua scadenza.

#### Scenario: Primo tentativo non riuscito
- **WHEN** il sito rifiuta l'annullamento di una modifica e poco dopo la persona lo chiede di nuovo
- **THEN** il secondo tentativo rimette lo stato di prima
