## MODIFIED Requirements

### Requirement: Celle calcolate del foglio
Il sito MUST NOT scrivere in una colonna del foglio soci che nella prima riga di dati contiene una formula. Un
telefono approvato SHALL essere scritto nelle risposte del modulo di iscrizione, nella riga con lo stesso numero di
tessera. Un socio aggiunto a mano dal pannello SHALL restare in attesa con la nota "da completare nel foglio" finché
non compare nel foglio; un socio nato da una richiesta di adesione approvata viene scritto dal sito.

#### Scenario: Telefono calcolato da formula
- **WHEN** il direttivo approva un nuovo telefono e la colonna del telefono del foglio soci è una formula
- **THEN** il sito scrive il numero nelle risposte del modulo, nella riga con lo stesso numero di tessera, e non tocca la formula

#### Scenario: Socio nuovo con foglio a formule
- **WHEN** il direttivo aggiunge un socio a mano dal pannello e la colonna email del foglio soci è una formula
- **THEN** il sito non aggiunge righe, la modifica resta aperta con la nota "da completare nel foglio" e si chiude quando il socio compare nel foglio

## ADDED Requirements

### Requirement: Numero di tessera ai soci nuovi
Con la colonna email del foglio soci a formula, per una richiesta di adesione approvata il sito SHALL trovare la sua
riga nelle risposte del modulo e, se la colonna A è vuota, scriverci come numero di tessera il numero intero più alto
del foglio soci e della colonna A delle risposte, più uno. Un numero già presente SHALL essere usato così com'è. Nello
stesso giro i numeri SHALL seguire l'ordine di invio delle richieste; due scritture contemporanee MUST NOT dare lo
stesso numero.

#### Scenario: Primo socio approvato
- **WHEN** l'ultimo numero di tessera è 214 e il direttivo approva una richiesta
- **THEN** nelle risposte del modulo la riga della richiesta ha 215 nella colonna A

#### Scenario: Due richieste approvate insieme
- **WHEN** il direttivo approva prima la richiesta inviata il 10 gennaio e poi quella inviata il 3 gennaio, e il sito le scrive nello stesso giro
- **THEN** la richiesta del 3 gennaio riceve il numero più basso

#### Scenario: Numero già messo dal direttivo
- **WHEN** la riga della richiesta nelle risposte ha già 220 nella colonna A
- **THEN** il sito usa 220 e non assegna un altro numero

### Requirement: Riga nuova nel Libro Soci a formule
Dopo il numero di tessera il sito SHALL scrivere nella prima riga sotto l'ultimo socio numerato il numero, la data di
tesseramento uguale al giorno dell'approvazione (gg/mm/aaaa) se la colonna non è una formula, e le formule della riga
sopra dove mancano. MUST NOT scrivere la scadenza, sopra formule o celle piene, né cancellare righe. La modifica SHALL
chiudersi solo se la riga mostra l'email del socio; altrimenti resta aperta con il motivo.

#### Scenario: Riga scritta
- **WHEN** il direttivo approva il 15/01/2027 la richiesta che riceve il numero 215
- **THEN** il foglio soci ha una riga nuova con 215, data di tesseramento 15/01/2027, le formule della riga sopra e la data di scadenza vuota

#### Scenario: Formule che non trovano il socio
- **WHEN** dopo la scrittura la colonna email della riga nuova del foglio soci è vuota
- **THEN** la modifica resta aperta con la nota "controlla la riga nel Libro Soci" e il sito non riprova a scrivere la stessa riga

#### Scenario: Riga sotto l'ultimo socio occupata
- **WHEN** la prima riga sotto l'ultimo numero di tessera ha già un valore scritto a mano
- **THEN** il sito non scrive nulla nel foglio soci e la modifica resta aperta con il motivo

#### Scenario: Socio già nel foglio
- **WHEN** il foglio soci ha già una riga con l'email del socio approvato
- **THEN** la modifica si chiude senza aggiungere righe

### Requirement: Scrittura subito dopo l'approvazione
Dopo l'approvazione di una richiesta di adesione il sito SHALL avviare in sottofondo la scrittura delle modifiche
approvate nel foglio, senza far aspettare la risposta al direttivo. La sincronizzazione oraria SHALL continuare a
ritentare le modifiche rimaste aperte per un errore temporaneo.

#### Scenario: Approvazione e foglio aggiornato
- **WHEN** il direttivo approva una richiesta e Google risponde senza errori
- **THEN** entro pochi secondi il socio è nel Libro Soci, senza aspettare la sincronizzazione oraria né premere "Sincronizza ora"
