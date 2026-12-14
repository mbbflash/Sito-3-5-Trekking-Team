## ADDED Requirements

### Requirement: Un foglio Google per ogni uscita
Per ogni uscita pubblicata con data da 7 giorni fa in poi (fuso Europe/Rome) il sistema SHALL creare con l'account di servizio un foglio Google nella cartella `FOGLI_USCITE_CARTELLA` (un Drive condiviso o una sua cartella), chiamato "Iscritti - AAAA-MM-GG Titolo". Senza `FOGLI_USCITE_CARTELLA` il sistema MUST NOT creare né scrivere fogli delle uscite.

#### Scenario: Uscita appena pubblicata
- **WHEN** il direttivo pubblica una nuova uscita
- **THEN** nella cartella compare il suo foglio con la sola intestazione

#### Scenario: Bozza
- **WHEN** un'uscita è ancora in bozza
- **THEN** non ha un foglio

#### Scenario: Funzione spenta
- **WHEN** `FOGLI_USCITE_CARTELLA` non è impostata
- **THEN** iscrizioni e pannello funzionano come prima e non viene creato nessun foglio

### Requirement: Colonne del sito e colonne del direttivo
Le colonne A–L del foglio SHALL essere quelle del sito (iscritto il, partecipante, socio o ospite, telefono, email, ritrovo, auto, posti offerti, lista d'attesa, note, stato, chiave). Il sistema MUST NOT leggere né scrivere dalla colonna M in poi e SHALL ritrovare ogni riga per chiave.

#### Scenario: Annotazioni del direttivo
- **WHEN** il direttivo ha scritto nella colonna M e ha riordinato le righe
- **THEN** all'aggiornamento successivo le annotazioni restano intatte e ogni riga del sito viene ritrovata per chiave

### Requirement: Dati esclusi dai fogli delle uscite
I fogli delle uscite MUST NOT contenere contatto di emergenza, note del direttivo, conferme, passaggi, numeri di tessera o zona di partenza.

#### Scenario: Contatto di emergenza escluso
- **WHEN** un socio iscritto ha un contatto di emergenza nel Profilo
- **THEN** nel foglio dell'uscita non compaiono né il nome né il telefono del contatto

### Requirement: Aggiornamento immediato del foglio
Dopo ogni cambiamento degli iscritti di un'uscita il sistema SHALL aggiornare il suo foglio senza far aspettare la risposta, e SHALL riallineare ogni ora tutti i fogli delle uscite nella finestra. Un errore di Google MUST NOT far fallire l'iscrizione.

#### Scenario: Nuovo iscritto
- **WHEN** un socio si iscrive dal sito
- **THEN** il foglio dell'uscita ha una riga nuova in coda con i suoi dati

#### Scenario: Google non risponde
- **WHEN** un ospite si iscrive mentre le API di Google non rispondono
- **THEN** l'iscrizione riesce, il pannello mostra che il foglio non è aggiornato e il giro orario lo riallinea

#### Scenario: Iscrizione cambiata
- **WHEN** un socio iscritto cambia i posti in auto da 0 a 3
- **THEN** la colonna "Posti offerti" della sua riga vale 3

### Requirement: Disiscrizioni barrate
Quando un iscritto non c'è più tra gli iscritti della sua uscita, il sistema SHALL barrare le colonne A–L della sua riga e scrivere lo stato "Disiscritto" con la data, senza cancellare la riga. Un iscritto segnato disdetto dal direttivo SHALL essere barrato con stato "Disdetto".

#### Scenario: Socio che si disiscrive
- **WHEN** un socio annulla l'iscrizione dal sito
- **THEN** la sua riga resta nel foglio, barrata, con stato "Disiscritto"

#### Scenario: Uscita passata da più di 7 giorni
- **WHEN** l'uscita è di più di 7 giorni fa
- **THEN** il sistema non tocca più il suo foglio

### Requirement: Foglio iscritti nel pannello del direttivo
Il pannello del direttivo SHALL mostrare per ogni uscita con un foglio il link "Foglio iscritti" e, se l'ultimo aggiornamento non è riuscito, il motivo con un pulsante per riprovare. Il link e il pulsante MUST essere visibili solo al direttivo.

#### Scenario: Aggiornamento non riuscito
- **WHEN** l'ultimo aggiornamento del foglio di un'uscita è fallito
- **THEN** la scheda dell'uscita mostra il motivo e il pulsante "Riprova", che rifà l'aggiornamento
