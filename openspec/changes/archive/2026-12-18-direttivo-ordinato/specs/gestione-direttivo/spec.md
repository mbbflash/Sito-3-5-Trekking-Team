## ADDED Requirements

### Requirement: Conferma dei ruoli che cambiano l'accesso

Nell'elenco soci, dare o togliere il ruolo Direttivo e togliere il ruolo Socio SHALL chiedere conferma con la finestra
del sito, che dice cosa cambia per la persona; finché non si conferma il ruolo SHALL restare com'era. Il ruolo
Volontario SHALL salvarsi subito.

#### Scenario: Accesso al direttivo

- **WHEN** un membro del direttivo accende "Direttivo" sulla riga di un socio
- **THEN** compare la finestra "Dare a Nome Cognome l'accesso al direttivo?" e il ruolo si salva solo con "Dai l'accesso"

#### Scenario: Ripensamento

- **WHEN** nella finestra si preme "Annulla"
- **THEN** l'interruttore torna spento e nulla si salva

### Requirement: Funzioni del sito in gruppi

La card "Funzioni del sito" SHALL mostrare le funzioni divise in gruppi che si aprono, ognuno con quante funzioni sono
accese. Ogni funzione SHALL appartenere a un gruppo.

#### Scenario: Gruppo chiuso

- **WHEN** un membro del direttivo apre "Funzioni del sito"
- **THEN** vede i gruppi con "N accese su M" e apre solo quello che gli serve
