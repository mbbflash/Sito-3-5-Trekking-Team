## ADDED Requirements

### Requirement: Quiz nell'informativa
L'informativa privacy SHALL avere una sezione sul quiz della serata che indica i dati trattati (nome scelto per il gioco, avatar, risposte, punteggi e classifica), dove vengono salvati (database del sito e foglio Google del direttivo), la base giuridica, i dati tecnici che il quiz lascia sul dispositivo (cookie `tq_quiz`, gettone della partita, avatar, audio acceso o spento) e la conservazione dei risultati per 12 mesi.

#### Scenario: Lettura della sezione quiz
- **WHEN** un visitatore apre `/privacy`
- **THEN** trova la sezione "Quiz della serata" con dati, luoghi di conservazione e durata

### Requirement: Riferimenti legali nel quiz
Le schermate dei giocatori del quiz SHALL mostrare in fondo il nome dell'associazione, il codice fiscale e un pulsante "Privacy" che apre l'informativa completa dentro il quiz, con gli stessi testi della pagina `/privacy` del sito, senza richieste ad altri domini.

#### Scenario: Giocatore apre la privacy dal quiz
- **WHEN** un giocatore sulla schermata del codice preme "Privacy"
- **THEN** vede l'informativa completa e può chiuderla tornando al punto in cui era

### Requirement: Cancellazione dei risultati del quiz
Una volta al giorno il Worker SHALL cancellare i risultati del quiz salvati da più di 12 mesi. Partite e domande non vengono toccate.

#### Scenario: Risultati di una serata vecchia
- **WHEN** i risultati di una partita sono stati salvati 13 mesi fa
- **THEN** alla pulizia giornaliera vengono cancellati, mentre la partita e le sue domande restano
