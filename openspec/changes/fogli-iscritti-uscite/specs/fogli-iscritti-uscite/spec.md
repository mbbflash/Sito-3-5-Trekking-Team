## ADDED Requirements

### Requirement: Un foglio Google per ogni uscita
Per ogni uscita pubblicata con data da 7 giorni fa in poi (fuso Europe/Rome) il sistema SHALL creare con l'account di servizio un foglio Google nella cartella `FOGLI_USCITE_CARTELLA` (un Drive condiviso o una sua cartella), chiamato come i vecchi fogli delle risposte dei moduli Google: "Iscrizioni AAAA.MM.GG - Titolo (Risposte)". Senza `FOGLI_USCITE_CARTELLA` il sistema MUST NOT creare né scrivere fogli delle uscite.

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
Le colonne A–J SHALL avere le intestazioni e l'ordine del vecchio foglio delle risposte del modulo Google delle escursioni, le colonne K–O SHALL essere quelle aggiunte dal sito (posti offerti, lista d'attesa, note, stato, chiave). Il sistema MUST NOT leggere né scrivere dalla colonna P in poi e SHALL ritrovare ogni riga per chiave.

#### Scenario: Risposte come nel vecchio modulo
- **WHEN** un socio con tessera attiva e zona di partenza "Lucca" si iscrive con l'auto e 3 posti offerti
- **THEN** la sua riga ha "SI" come tesserato, "Lucca" come città, "SI" come automunito e come mezzo a disposizione, "Confermo" nell'ultima colonna del modulo e 3 nei posti offerti

#### Scenario: Annotazioni del direttivo
- **WHEN** il direttivo ha scritto nella colonna P e ha riordinato le righe
- **THEN** all'aggiornamento successivo le annotazioni restano intatte e ogni riga del sito viene ritrovata per chiave

### Requirement: Dati esclusi dai fogli delle uscite
I fogli delle uscite MUST NOT contenere contatto di emergenza, note del direttivo, conferme, passaggi o numeri di tessera.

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
Quando un iscritto non c'è più tra gli iscritti della sua uscita, il sistema SHALL barrare le colonne del sito (A–O) della sua riga e scrivere lo stato "Disiscritto" con la data, senza cancellare la riga. Un iscritto segnato disdetto dal direttivo SHALL essere barrato con stato "Disdetto".

#### Scenario: Socio che si disiscrive
- **WHEN** un socio annulla l'iscrizione dal sito
- **THEN** la sua riga resta nel foglio, barrata, con stato "Disiscritto"

#### Scenario: Uscita passata da più di 7 giorni
- **WHEN** l'uscita è di più di 7 giorni fa
- **THEN** il giro orario non tocca più il suo foglio, che si aggiorna solo se il direttivo cambia gli iscritti o lo crea a mano

### Requirement: Foglio iscritti nel pannello del direttivo
La finestra degli iscritti di un'uscita nel pannello del direttivo SHALL mostrare il pulsante "Apri foglio iscritti" quando il foglio esiste e il pulsante "Crea foglio iscritti" quando non esiste ancora, per qualsiasi uscita pubblicata anche fuori dalla finestra dei 7 giorni; se l'ultimo aggiornamento non è riuscito, SHALL mostrare il motivo con un pulsante per riprovare. Pulsanti e motivo MUST essere visibili solo al direttivo.

#### Scenario: Foglio già presente
- **WHEN** l'uscita ha già il suo foglio
- **THEN** la finestra degli iscritti mostra "Apri foglio iscritti", che apre il foglio in una nuova scheda

#### Scenario: Creazione a mano con iscritti già presenti
- **WHEN** il direttivo preme "Crea foglio iscritti" per un'uscita pubblicata senza foglio che ha già degli iscritti
- **THEN** il sistema crea il foglio, lo compila con tutti gli iscritti in ordine di arrivo, disiscritti compresi e barrati, e al posto del pulsante compare "Apri foglio iscritti"

#### Scenario: Bozza senza foglio
- **WHEN** il direttivo chiede di creare il foglio di un'uscita ancora in bozza
- **THEN** il sistema non lo crea e risponde che prima va pubblicata l'uscita

#### Scenario: Aggiornamento non riuscito
- **WHEN** l'ultimo aggiornamento del foglio di un'uscita è fallito
- **THEN** la scheda dell'uscita mostra il motivo e il pulsante "Riprova", che rifà l'aggiornamento

### Requirement: Aspetto come i vecchi fogli delle risposte
Il foglio SHALL avere l'intestazione in grassetto su fondo viola con testo bianco, la prima riga bloccata, righe a colori alterni e i filtri sulle colonne, come i vecchi fogli delle risposte dei moduli Google.

#### Scenario: Foglio appena creato
- **WHEN** il sistema crea il foglio di un'uscita
- **THEN** l'intestazione è viola con testo bianco, le righe hanno colori alterni e ogni colonna ha il filtro

### Requirement: Fogli nel formato precedente
Un foglio creato con il formato precedente (colonne A–L con "Chiave (sito)" in L) SHALL essere rinominato aggiungendo "(vecchio formato)" e non SHALL più essere aggiornato; al suo posto il sistema SHALL creare un foglio nuovo nel formato attuale con tutti gli iscritti.

#### Scenario: Foglio già creato prima del cambio di formato
- **WHEN** l'uscita ha un foglio nel formato precedente
- **THEN** all'aggiornamento successivo quel file ha "(vecchio formato)" nel nome e nella cartella compare il foglio nuovo con tutti gli iscritti
