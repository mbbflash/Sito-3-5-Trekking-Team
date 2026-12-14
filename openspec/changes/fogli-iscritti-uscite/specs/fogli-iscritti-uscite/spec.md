## ADDED Requirements

### Requirement: Elenco degli iscritti per lo script dei fogli
Il sistema SHALL offrire `GET /api/fogli-uscite` che restituisce le uscite pubblicate con data da 7 giorni fa in poi (fuso Europe/Rome), ciascuna con titolo, data, stato e i suoi iscritti. Ogni iscritto SHALL avere chiave, data di iscrizione, partecipante, socio o ospite, telefono, email, ritrovo, auto, posti offerti, lista d'attesa, note e disdetto.

#### Scenario: Token giusto
- **WHEN** lo script chiama la rotta con il token giusto
- **THEN** riceve le uscite pubblicate da 7 giorni fa in poi con i loro iscritti, comprese le persone in lista d'attesa

#### Scenario: Bozze escluse
- **WHEN** un'uscita è ancora in bozza
- **THEN** non compare nella risposta

### Requirement: Token dello script dei fogli
La rotta `GET /api/fogli-uscite` MUST richiedere l'intestazione `Authorization: Bearer` con il valore del segreto `FOGLI_USCITE_TOKEN`, confrontato a tempo costante.

#### Scenario: Token sbagliato
- **WHEN** la rotta viene chiamata senza token o con un token diverso
- **THEN** la risposta è 401 e non contiene dati

#### Scenario: Funzione spenta
- **WHEN** il segreto `FOGLI_USCITE_TOKEN` non è impostato
- **THEN** la rotta risponde 404

### Requirement: Dati esclusi dall'elenco per i fogli
La risposta di `GET /api/fogli-uscite` MUST NOT contenere contatto di emergenza, note del direttivo, conferme, passaggi, numeri di tessera o zona di partenza.

#### Scenario: Contatto di emergenza escluso
- **WHEN** un socio iscritto ha un contatto di emergenza nel Profilo
- **THEN** la risposta non contiene né il nome né il telefono del contatto

### Requirement: Un foglio Google per ogni uscita
Lo script dei fogli, installato sull'account Google dell'associazione, SHALL creare per ogni uscita restituita dalla rotta un foglio Google di proprietà di quell'account, nella cartella configurata, chiamato "Iscritti - AAAA-MM-GG Titolo", e SHALL allinearlo almeno ogni 5 minuti. Le colonne A–L SHALL essere quelle del sito; lo script MUST NOT leggere né scrivere dalla colonna M in poi.

#### Scenario: Uscita appena pubblicata
- **WHEN** il direttivo pubblica una nuova uscita
- **THEN** entro 5 minuti nella cartella compare il suo foglio con la sola intestazione

#### Scenario: Nuovo iscritto
- **WHEN** un socio si iscrive dal sito
- **THEN** entro 5 minuti il foglio dell'uscita ha una riga nuova in coda con i suoi dati

#### Scenario: Colonne del direttivo
- **WHEN** il direttivo ha scritto annotazioni nella colonna M e ha riordinato le righe
- **THEN** al giro successivo le annotazioni restano intatte e ogni riga del sito viene ritrovata per chiave

### Requirement: Disiscrizioni e modifiche nel foglio
Quando un iscritto non compare più nell'elenco della sua uscita, lo script SHALL barrare le colonne A–L della sua riga e scrivere lo stato "Disiscritto" con la data in cui l'ha visto, senza cancellare la riga. Un iscritto segnato disdetto dal direttivo SHALL essere barrato con stato "Disdetto". Le modifiche di un iscritto SHALL aggiornare le colonne A–K della sua riga.

#### Scenario: Socio che si disiscrive
- **WHEN** un socio annulla l'iscrizione dal sito
- **THEN** al giro successivo la sua riga resta nel foglio, barrata, con stato "Disiscritto"

#### Scenario: Iscrizione cambiata
- **WHEN** un socio iscritto cambia i posti in auto da 0 a 3
- **THEN** al giro successivo la colonna "Posti offerti" della sua riga vale 3

#### Scenario: Uscita passata da più di 7 giorni
- **WHEN** l'uscita è di più di 7 giorni fa
- **THEN** lo script non tocca più il suo foglio
