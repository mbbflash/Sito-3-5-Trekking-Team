## ADDED Requirements

### Requirement: Numero di versione del quiz
Il quiz SHALL avere un numero `x.y.z` suo, scritto in `CHANGELOG.md` nella versione del sito che lo porta online e ricavato dalle
sole voci che iniziano con "Quiz:": il secondo sale con almeno una novità del quiz, altrimenti sale il terzo, il primo solo su
richiesta esplicita. Una versione senza voci del quiz MUST NOT cambiarne il numero.

#### Scenario: Cambia solo il sito
- **WHEN** il quiz è alla 1.0.8 e la versione nuova del sito non ha voci "Quiz:"
- **THEN** il quiz resta alla 1.0.8 con la sua data

#### Scenario: Novità nel quiz
- **WHEN** il quiz è alla 1.0.8 e una voce "Quiz:" è tra le novità
- **THEN** la versione preparata porta il quiz 1.1.0

#### Scenario: Novità solo del sito
- **WHEN** la versione ha una novità del sito e una correzione del quiz
- **THEN** sale il secondo numero del sito e il terzo del quiz

### Requirement: Voci del quiz nel changelog e nel README
`npm run versione` SHALL mettere il prefisso "Quiz:" alle PR nuove che toccano i file del quiz. Il README SHALL riportare la
versione attuale del quiz e l'elenco di quelle precedenti, uguale al changelog.

#### Scenario: PR sul quiz
- **WHEN** una PR nuova cambia un file in `src/quiz/`
- **THEN** la sua voce nel changelog preparato inizia con "Quiz:"
