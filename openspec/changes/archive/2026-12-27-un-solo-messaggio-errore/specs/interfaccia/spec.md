# interfaccia

## ADDED Requirements

### Requirement: Errori sempre in italiano
Quando un'operazione non riesce il sito SHALL mostrare il messaggio del server o uno scritto dal sito, e MUST NOT mostrare il testo tecnico del browser.

#### Scenario: Richiesta interrotta
- **WHEN** il browser interrompe una richiesta con un suo errore, come "Failed to fetch"
- **THEN** la persona legge un messaggio in italiano
