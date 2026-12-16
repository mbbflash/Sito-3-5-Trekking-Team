## ADDED Requirements

### Requirement: Commenti fedeli al codice
Un commento MUST NOT promettere un controllo, un limite o una garanzia che il codice non dà; chi cambia il comportamento SHALL aggiornare nella stessa PR i commenti che lo descrivono.

#### Scenario: Limite non atomico
- **WHEN** un limite di tentativi legge e scrive con due comandi separati
- **THEN** il commento dice che richieste in parallelo possono superarlo
