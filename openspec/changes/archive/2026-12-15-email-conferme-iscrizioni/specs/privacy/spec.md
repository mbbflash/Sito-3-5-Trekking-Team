## ADDED Requirements

### Requirement: Email di conferma e promemoria
Per le email di disdetta e di ricevuta dell'adesione il sito SHALL conservare indirizzo e testo solo finché l'email
non è partita, e SHALL cancellare la riga dopo 30 giorni. L'informativa SHALL dire che il sito manda email di
conferma, di disdetta e il promemoria della sera prima.

#### Scenario: Email partita
- **WHEN** l'email di disdetta è stata spedita
- **THEN** nel database non restano né l'indirizzo né il testo
