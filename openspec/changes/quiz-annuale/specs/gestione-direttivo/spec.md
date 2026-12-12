## ADDED Requirements

### Requirement: Interruttore del pulsante Quiz
Nella scheda Contenuti del pannello il direttivo SHALL poter accendere e spegnere il pulsante "Quiz" del sito. Solo
il direttivo MUST poter cambiare l'interruttore.

#### Scenario: Accensione
- **WHEN** il direttivo accende l'interruttore "Mostra il pulsante Quiz nel sito"
- **THEN** al caricamento successivo il sito mostra la voce "Quiz"

#### Scenario: Socio senza ruolo
- **WHEN** un socio senza ruolo direttivo prova a cambiare l'interruttore
- **THEN** la risposta è 403
