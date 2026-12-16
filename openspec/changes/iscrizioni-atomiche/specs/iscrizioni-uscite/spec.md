## MODIFIED Requirements

### Requirement: Annullamento
Un socio SHALL poter annullare la propria iscrizione con `DELETE /api/eventi/:id/iscrivi` fino al giorno dell'uscita compreso (ora di Roma). Dal giorno dopo l'annullamento MUST essere rifiutato con un messaggio che invita a scrivere al direttivo, e l'iscrizione resta.

#### Scenario: Annullo
- **WHEN** il socio annulla un'uscita di oggi o futura
- **THEN** la sua riga in `iscrizioni` viene eliminata

#### Scenario: Uscita già passata
- **WHEN** il socio annulla un'uscita di due giorni fa
- **THEN** riceve "L'uscita è già passata: per cambiare la tua presenza scrivi al direttivo." e la sua iscrizione resta

## ADDED Requirements

### Requirement: Posti rispettati con iscrizioni contemporanee
Il controllo dei posti liberi e la scrittura dell'iscrizione (del socio, del socio che si iscrive di nuovo dopo una disdetta e dell'ospite) MUST avvenire nella stessa istruzione SQL, così che più richieste arrivate insieme non superino i posti dell'uscita. Chi non trova posto SHALL ricevere "Posti esauriti." oppure entrare in lista d'attesa, secondo le regole della lista.

#### Scenario: Ultimo posto conteso
- **WHEN** quattro soci si iscrivono nello stesso momento a un'uscita con un posto e la lista d'attesa spenta
- **THEN** uno solo risulta iscritto e gli altri tre ricevono "Posti esauriti."

#### Scenario: Ultimo posto con la coda
- **WHEN** quattro soci si iscrivono nello stesso momento a un'uscita con un posto e la lista d'attesa aperta a tutti
- **THEN** uno solo ha il posto e gli altri tre sono in lista d'attesa

### Requirement: Ospite non iscritto due volte
L'iscrizione dell'ospite MUST controllare nella stessa istruzione SQL che la sua email (senza distinguere maiuscole e minuscole) non sia già iscritta all'uscita.

#### Scenario: Doppio invio
- **WHEN** lo stesso modulo ospite viene inviato due volte nello stesso momento
- **THEN** l'uscita ha una sola iscrizione con quell'email
