## MODIFIED Requirements

### Requirement: Limite delle email regolabile dal pannello
In Gestione, Impostazioni il direttivo SHALL poter leggere e cambiare quante email il sito manda al massimo in 24 ore, vedendo quante ne sono partite nelle ultime 24 ore e quante sono in coda. Il valore MUST essere un numero intero da 200 a 450; senza un valore salvato valido SHALL valere 400, e una modifica SHALL valere dall'invio seguente senza pubblicare il sito. Un valore non valido SHALL essere rifiutato con un messaggio, lasciando quello di prima.

#### Scenario: Limite abbassato
- **WHEN** nelle ultime 24 ore sono partite 300 email e il direttivo porta il limite a 250
- **THEN** le email in coda aspettano finché le partite nelle 24 ore scendono sotto 250

#### Scenario: Valore troppo alto
- **WHEN** il direttivo scrive 2.500
- **THEN** il pannello spiega che il massimo è 450 e il limite resta quello di prima

#### Scenario: Socio
- **WHEN** un socio che non è nel direttivo prova a leggere o cambiare il limite
- **THEN** la richiesta è rifiutata

#### Scenario: Valore salvato oltre il massimo
- **WHEN** nel database c'è un limite salvato di 1.200
- **THEN** il sito usa 400 finché il direttivo non ne salva uno valido

## REMOVED Requirements

### Requirement: Stima degli inviti in partenza oggi

**Reason**: con un massimo di 450 email il ritmo del giro orario, 720 al giorno, non viene mai prima del limite.
**Migration**: nessuna; la stima segue il limite delle 24 ore.
