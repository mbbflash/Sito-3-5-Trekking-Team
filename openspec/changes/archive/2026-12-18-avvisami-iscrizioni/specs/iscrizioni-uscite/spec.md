## ADDED Requirements

### Requirement: Ora di apertura delle iscrizioni
Un'uscita con l'ora di apertura delle iscrizioni nel futuro SHALL rifiutare le iscrizioni di soci e ospiti con un
messaggio che dice giorno e ora dell'apertura (ora italiana). Al posto del pulsante per iscriversi il sito SHALL
mostrare "Iscrizioni dal" con giorno e ora. Un'uscita senza ora di apertura SHALL restare aperta come prima.

#### Scenario: Prima dell'apertura
- **WHEN** un socio prova a iscriversi alle 19:30 a un'uscita che apre alle 20:00
- **THEN** il sito rifiuta e dice che le iscrizioni aprono alle 20:00

#### Scenario: Dopo l'apertura
- **WHEN** alle 20:01 lo stesso socio si iscrive
- **THEN** l'iscrizione va a buon fine

#### Scenario: Ospite
- **WHEN** un ospite prova a iscriversi prima dell'apertura a un'uscita aperta ai non soci
- **THEN** il sito rifiuta l'iscrizione

### Requirement: Avvisami all'apertura delle iscrizioni
Su un'uscita con l'apertura nel futuro il socio entrato SHALL poter chiedere "Avvisami" e toglierlo. Il sito SHALL
mandargli una sola email nell'ora prima dell'apertura, con l'ora e il link per iscriversi, oppure appena possibile
dopo l'apertura se il giro orario non è passato. Le email SHALL rispettare i limiti del giro orario e delle 24 ore.
Con la funzione "Avvisami all'apertura delle iscrizioni" spenta il pulsante SHALL NOT comparire e nessuna email SHALL
partire.

#### Scenario: Email l'ora prima
- **WHEN** l'apertura è alle 20:00 e il giro delle 19:00 trova la richiesta
- **THEN** parte l'email "aprono oggi alle 20:00" e la richiesta non riceve altre email

#### Scenario: Troppo presto
- **WHEN** il giro gira tre ore prima dell'apertura
- **THEN** l'email non parte

#### Scenario: Apertura spostata
- **WHEN** dopo l'email il direttivo sposta l'apertura al giorno dopo
- **THEN** il socio riceve una nuova email l'ora prima della nuova apertura

#### Scenario: Uscita già aperta
- **WHEN** un socio chiede "Avvisami" per un'uscita già aperta alle iscrizioni
- **THEN** il sito rifiuta la richiesta

#### Scenario: Funzione spenta
- **WHEN** il direttivo spegne la funzione
- **THEN** il pulsante sparisce, la richiesta viene rifiutata e il giro orario non manda email
