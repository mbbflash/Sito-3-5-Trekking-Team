## ADDED Requirements

### Requirement: Mittente e nota delle email automatiche
Tutte le email del sito SHALL avere come nome visibile del mittente "3/5 Trekking Team" e SHALL terminare, nel testo e nella versione HTML, con una nota che dice che l'email è automatica, dice che non serve rispondere e indica l'indirizzo della casella dell'associazione per le domande. Le risposte date comunque SHALL arrivare alla casella dell'associazione.

#### Scenario: Email di primo accesso
- **WHEN** un socio riceve l'email di primo accesso
- **THEN** il mittente si chiama "3/5 Trekking Team" e in fondo c'è la nota "Questa è un'email automatica, non serve rispondere. Per qualsiasi domanda scrivi a trequintitrekking@gmail.com."

#### Scenario: Email di prova
- **WHEN** il direttivo manda un'email di prova
- **THEN** anche questa ha il mittente "3/5 Trekking Team" e la stessa nota in fondo

#### Scenario: Risposta data lo stesso
- **WHEN** un socio risponde all'email
- **THEN** la risposta arriva alla casella dell'associazione e non a `noreply@`
