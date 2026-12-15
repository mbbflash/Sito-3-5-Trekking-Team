## ADDED Requirements

### Requirement: Decorazioni di stagione
La testata bordeaux delle pagine SHALL mostrare la decorazione della ricorrenza del giorno (ora di Roma), se l'interruttore "Decorazioni di stagione" è acceso e chi visita non le ha spente. `GET /api/impostazioni` SHALL restituire `stagione` con la chiave della decorazione del giorno oppure `null`. L'indirizzo con `?stagione=<chiave>` SHALL mostrare quella decorazione per la visita, per l'anteprima.

#### Scenario: Natale
- **WHEN** qualcuno apre il sito il 20 dicembre con le impostazioni predefinite
- **THEN** la testata mostra le lucine lungo il crinale e la stella sulla vetta, e `/api/impostazioni` riporta `stagione: "natale"`

#### Scenario: Ricorrenza più specifica
- **WHEN** è il 31 dicembre
- **THEN** si vede Capodanno e non Natale

#### Scenario: Interruttore spento
- **WHEN** il direttivo spegne "Decorazioni di stagione"
- **THEN** `/api/impostazioni` riporta `stagione: null` e nessuna decorazione si scarica

### Requirement: Decorazioni leggere e discrete
La decorazione SHALL stare attorno al profilo delle montagne senza coprire testi, foto o pulsanti, SHALL essere ignorata dai lettori di schermo e SHALL scaricarsi a parte, solo quando serve. Le animazioni SHALL fermarsi dopo 30 secondi e non SHALL partire con "riduci movimento".

#### Scenario: Riduci movimento
- **WHEN** il dispositivo chiede di ridurre il movimento
- **THEN** la decorazione si vede ferma

#### Scenario: Fuori dal periodo
- **WHEN** nessuna ricorrenza è attiva
- **THEN** non si scarica nessuna decorazione

### Requirement: Aspetto del sito per ognuno
Il menu utente SHALL offrire, accanto al tema chiaro e scuro, tre scelte salvate sul dispositivo e valide anche senza accesso: decorazioni di stagione sì o no, animazioni sì o no, testo più grande. Con animazioni spente il sito SHALL non animare nulla; con il testo grande la dimensione di base SHALL crescere.

#### Scenario: Spegnere le decorazioni
- **WHEN** un visitatore sceglie "Decorazioni di stagione: no"
- **THEN** non vede più decorazioni su quel dispositivo, anche dopo aver ricaricato

#### Scenario: Testo grande
- **WHEN** un visitatore sceglie "Testo grande"
- **THEN** i testi del sito diventano più grandi su quel dispositivo
