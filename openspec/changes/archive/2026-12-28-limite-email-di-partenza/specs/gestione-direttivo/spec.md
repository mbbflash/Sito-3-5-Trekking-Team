## MODIFIED Requirements

### Requirement: Limite delle email regolabile dal pannello
In Gestione, Impostazioni il direttivo SHALL poter leggere e cambiare quante email il sito manda al massimo in 24 ore, vedendo quante ne sono partite nelle ultime 24 ore e quante sono in coda. Il valore MUST essere un numero intero da 200 a 1.800, senza valore salvato SHALL valere 400, e una modifica SHALL valere dall'invio seguente senza pubblicare il sito. Un valore non valido SHALL essere rifiutato con un messaggio, lasciando quello di prima.

#### Scenario: Limite abbassato
- **WHEN** nelle ultime 24 ore sono partite 300 email e il direttivo porta il limite a 250
- **THEN** le email in coda aspettano finché le partite nelle 24 ore scendono sotto 250

#### Scenario: Valore troppo alto
- **WHEN** il direttivo scrive 2.500
- **THEN** il pannello spiega che il massimo è 1.800 e il limite resta quello di prima

#### Scenario: Socio
- **WHEN** un socio che non è nel direttivo prova a leggere o cambiare il limite
- **THEN** la richiesta è rifiutata
