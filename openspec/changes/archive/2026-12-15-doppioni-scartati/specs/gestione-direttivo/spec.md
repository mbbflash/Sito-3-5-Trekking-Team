## ADDED Requirements

### Requirement: Doppioni scartati
Ogni gruppo dell'avviso Possibili doppioni SHALL avere un pulsante per segnarlo come "non doppione", salvato nel database per ogni coppia di persone del gruppo. Un gruppo in cui tutte le coppie sono scartate MUST NOT comparire. Il direttivo SHALL poter rimettere tutte le coppie scartate.

#### Scenario: Telefono di famiglia
- **WHEN** due persone diverse hanno lo stesso telefono e il direttivo preme "Non è un doppione"
- **THEN** il gruppo sparisce dall'avviso, anche ricaricando la pagina o da un altro dispositivo

#### Scenario: Persona nuova con lo stesso telefono
- **WHEN** un gruppo è stato scartato e arriva una terza persona con lo stesso telefono
- **THEN** l'avviso mostra di nuovo il gruppo con tutte e tre le righe

#### Scenario: Ripensamento
- **WHEN** il direttivo preme "Mostrale di nuovo"
- **THEN** tutte le coppie scartate tornano a comparire tra i possibili doppioni

#### Scenario: Socio semplice
- **WHEN** un socio con ruolo `socio` chiama `POST /api/admin/doppioni-scartati`
- **THEN** la risposta è 403 "Riservato al direttivo."

### Requirement: Motivo dei possibili doppioni
Ogni gruppo dell'avviso Possibili doppioni SHALL dire cosa hanno in comune le righe: stesso nome e cognome, oppure stesso telefono con il numero. Le email MUST essere confrontate così come sono.

#### Scenario: Stesso telefono
- **WHEN** due righe sono segnalate perché hanno lo stesso telefono
- **THEN** il gruppo dice "Stesso telefono" con il numero

#### Scenario: Email con il più
- **WHEN** una persona ha l'email `nome@esempio.it` e un'altra `nome+altro@esempio.it`
- **THEN** le due email sono considerate diverse e non bastano a segnalarle come doppioni
