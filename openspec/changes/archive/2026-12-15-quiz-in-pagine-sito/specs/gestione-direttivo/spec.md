## ADDED Requirements

### Requirement: Interruttore del pulsante Quiz nella scheda Pagine del sito
L'interruttore "Mostra il pulsante Quiz nel sito" SHALL stare in cima alla scheda "Pagine del sito" del pannello del direttivo, perché decide cosa compare nel menu e nella home del sito, e SHALL NOT comparire nella scheda "Bacheca e documenti".

#### Scenario: Spegnere il pulsante Quiz
- **WHEN** un membro del direttivo apre "Pagine del sito" e spegne l'interruttore del pulsante Quiz
- **THEN** l'interruttore resta spento, anche ricaricando la pagina, e il pulsante Quiz sparisce dal sito
