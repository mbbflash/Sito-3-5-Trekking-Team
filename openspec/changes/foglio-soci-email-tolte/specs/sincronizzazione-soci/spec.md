## ADDED Requirements

### Requirement: Email tolte dal pannello
Una riga del foglio con un'email che il direttivo ha tolto dal pannello MUST NOT creare un account. Con lo stesso nome SHALL aggiornare la persona di prima, senza rimettere l'email; con un nome diverso SHALL NOT aggiornare né disattivare nessuno. In tutti e due i casi il riepilogo SHALL indicare la riga e il motivo.

#### Scenario: Email corretta solo nel pannello
- **WHEN** il direttivo cambia l'email di un socio nel pannello, toglie quella vecchia e il foglio ha ancora quella vecchia
- **THEN** dopo la sincronizzazione c'è un solo account, con i dati del foglio, e il riepilogo chiede di correggere la riga

#### Scenario: Stessa email, altro nome
- **WHEN** nel foglio l'email tolta è nella riga di una persona con un altro nome
- **THEN** nessun account viene creato e il riepilogo invita ad aggiungerla dal pannello

### Requirement: Stessa riga per leggere e scrivere
Il telefono approvato SHALL andare nella riga che la sincronizzazione legge per quella persona. Se in quella riga c'è un altro nome il sito MUST NOT scrivere e la modifica SHALL restare aperta con il motivo.

#### Scenario: Email in comune
- **WHEN** due persone hanno la stessa email nel foglio e il direttivo approva il telefono della prima
- **THEN** cambia solo la riga della prima

### Requirement: Riga della domanda approvata
Il numero di tessera di un socio nuovo SHALL andare nella riga delle risposte che corrisponde alla sua domanda per email, data e ora. Se la data è stata cambiata SHALL valere solo una riga senza numero, con la stessa email e lo stesso nome, che non sia di un'altra domanda. Con più righe possibili il sito MUST NOT scrivere e la modifica SHALL restare aperta con il motivo.

#### Scenario: Una domanda rifiutata e una approvata
- **WHEN** ci sono due domande con la stessa email, una rifiutata e una approvata
- **THEN** il numero di tessera va nella riga di quella approvata

#### Scenario: Due righe possibili
- **WHEN** due righe hanno la stessa email e lo stesso nome e nessuna ha la data della domanda
- **THEN** nel foglio non cambia niente e la modifica dice di scrivere il numero a mano
