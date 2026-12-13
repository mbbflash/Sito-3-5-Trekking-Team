## ADDED Requirements

### Requirement: Informativa del quiz
Il quiz della serata SHALL avere una sua informativa privacy, separata da quella del sito, con titolare, dati trattati, base giuridica, luoghi di conservazione, durata di 2 anni, dati tecnici sul dispositivo, fornitori e diritti. L'informativa del sito SHALL rimandare a quella del quiz.

#### Scenario: Visitatore del sito cerca il quiz nell'informativa
- **WHEN** un visitatore apre `/privacy`
- **THEN** trova la voce "Quiz della serata" che rimanda all'informativa del quiz

#### Scenario: Contenuto dell'informativa del quiz
- **WHEN** un giocatore legge l'informativa del quiz
- **THEN** trova nome in gioco (anche un soprannome), avatar, risposte, punteggi e classifica come dati trattati, il database del sito e il foglio Google del quiz come luoghi, il cookie `tq_quiz` e i dati salvati sul telefono

### Requirement: Riferimenti legali nel quiz
Le schermate dei giocatori del quiz SHALL mostrare in fondo il nome dell'associazione, il codice fiscale e un pulsante "Privacy" che apre l'informativa del quiz dentro il quiz, senza richieste ad altri domini.

#### Scenario: Giocatore apre la privacy dal quiz
- **WHEN** un giocatore sulla schermata del codice preme "Privacy"
- **THEN** vede l'informativa del quiz e può chiuderla tornando al punto in cui era

### Requirement: Cancellazione dei risultati del quiz
Una volta al giorno il Worker SHALL cancellare dal database i risultati del quiz salvati da più di 2 anni. Partite e domande non vengono toccate. Il foglio Google del quiz non viene modificato dalla pulizia: lo gestiscono gli organizzatori.

#### Scenario: Risultati di una cena di tre anni fa
- **WHEN** i risultati di una partita sono stati salvati 25 mesi fa
- **THEN** alla pulizia giornaliera vengono cancellati dal database, mentre la partita e le sue domande restano

#### Scenario: Risultati della cena dell'anno scorso
- **WHEN** i risultati sono stati salvati 12 mesi fa
- **THEN** restano nel database
