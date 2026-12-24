## ADDED Requirements

### Requirement: Avvisi della propria richiesta
L'invio delle email subito dopo una richiesta SHALL partire solo se quella richiesta ne ha accodate. Richieste servite nello stesso momento MUST NOT
scambiarsi il segnale.

#### Scenario: Due richieste insieme
- **WHEN** un socio si iscrive mentre un altro visitatore legge gli eventi
- **THEN** l'invio parte dalla richiesta del socio e non dall'altra
