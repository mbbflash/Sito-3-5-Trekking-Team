## ADDED Requirements

### Requirement: Limite delle email regolabile dal pannello
In Gestione, Impostazioni il direttivo SHALL poter leggere e cambiare quante email il sito manda al massimo in 24 ore, vedendo quante ne sono partite nelle ultime 24 ore e quante sono in coda. Il valore MUST essere un numero intero da 200 a 1.800, senza valore salvato SHALL valere 1.000, e una modifica SHALL valere dall'invio seguente senza pubblicare il sito. Un valore non valido SHALL essere rifiutato con un messaggio, lasciando quello di prima.

#### Scenario: Limite abbassato
- **WHEN** nelle ultime 24 ore sono partite 300 email e il direttivo porta il limite a 250
- **THEN** le email in coda aspettano finché le partite nelle 24 ore scendono sotto 250

#### Scenario: Valore troppo alto
- **WHEN** il direttivo scrive 2.500
- **THEN** il pannello spiega che il massimo è 1.800 e il limite resta quello di prima

#### Scenario: Socio
- **WHEN** un socio che non è nel direttivo prova a leggere o cambiare il limite
- **THEN** la richiesta è rifiutata

### Requirement: Stima degli inviti in partenza oggi
Prima dell'invio a tutti i soci mai entrati, il numero di email che partono oggi SHALL tenere conto sia del limite delle 24 ore sia del ritmo del giro orario, 30 email per volta.

#### Scenario: Più inviti del ritmo orario
- **WHEN** ci sono 900 soci da invitare e il limite è 1.000
- **THEN** la conferma dice che oggi ne partono 720 e le altre nei prossimi giorni

## MODIFIED Requirements

### Requirement: Limite giornaliero delle email
Il sito MUST inviare in 24 ore al massimo le email del limite impostato dal direttivo, 1.000 di partenza, contando insieme inviti, avvisi e conferme. Le email oltre il limite SHALL restare in coda e partire da sole nelle ore e nei giorni seguenti, e il pannello SHALL mostrare quante sono in coda. Un'email rifiutata SHALL essere ritentata fino a 3 volte, poi segnata come errore. Con Gmail fermo o la configurazione sbagliata gli inviti SHALL invece restare in coda e partire da soli quando l'invio torna a funzionare.

#### Scenario: Più soci del limite
- **WHEN** il direttivo conferma l'invio a 500 soci con il limite a 400
- **THEN** partono 400 email nelle prime 24 ore, le altre 100 nel giorno seguente, e il pannello mostra la coda che scende

#### Scenario: Gmail fermo
- **WHEN** Gmail non risponde per più di 3 giri di invio
- **THEN** gli inviti restano in coda e partono quando Gmail torna a rispondere
