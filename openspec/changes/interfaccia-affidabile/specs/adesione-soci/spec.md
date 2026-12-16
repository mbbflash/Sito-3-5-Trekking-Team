## ADDED Requirements

### Requirement: Dati di Google nei campi vuoti
Quando arrivano i dati dell'account Google, il modulo di adesione SHALL riempire nome e cognome solo se sono ancora vuoti e SHALL impostare l'email di Google, senza perdere quello che si è già scritto negli altri campi.

#### Scenario: Campi già compilati
- **WHEN** i dati di Google arrivano dopo che il visitatore ha scritto il telefono
- **THEN** il telefono resta e l'email diventa quella di Google
