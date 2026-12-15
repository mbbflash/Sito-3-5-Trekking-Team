# guida-prima-uscita Specification

## Purpose

Pagina pubblica "La tua prima uscita" per chi non ha mai camminato con l'associazione, modificabile dal direttivo.

## Requirements

### Requirement: Guida per la prima uscita
Il sito SHALL avere una pagina pubblica `/prima-uscita` con titolo "La tua prima uscita", pensata per chi non ha mai
camminato con l'associazione. Il contenuto SHALL essere una pagina a blocchi modificabile dal direttivo con l'editor
delle pagine del sito (bozza, anteprima, pubblicazione, storico) e SHALL avere un contenuto di partenza scritto nel
codice, mostrato finché il direttivo non pubblica una modifica.

#### Scenario: Visitatore apre la guida
- **WHEN** un visitatore apre `/prima-uscita`
- **THEN** vede la guida con il titolo "La tua prima uscita"

#### Scenario: Il direttivo modifica la guida
- **WHEN** un membro del direttivo modifica la versione generale dall'editor e la pubblica
- **THEN** i visitatori vedono la versione pubblicata, se la generale è quella scelta

### Requirement: Versioni della guida per stagione
La guida SHALL avere cinque versioni: generale, primavera, estate, autunno e inverno, ognuna una pagina a blocchi con
il proprio contenuto di partenza. Le versioni di stagione SHALL NOT avere un indirizzo pubblico proprio: i loro
indirizzi rispondono "pagina non trovata" e non compaiono nella mappa del sito.

#### Scenario: Indirizzo di una versione di stagione
- **WHEN** un visitatore apre `/prima-uscita-estate`
- **THEN** riceve "pagina non trovata"

### Requirement: Scelta della versione mostrata
Il direttivo SHALL poter scegliere, dalla scheda "Pagine del sito", tra il modo "con la stagione" e il modo "sempre la
stessa". Con la stagione il sito SHALL mostrare la prima stagione accesa (ordine primavera, estate, autunno, inverno)
il cui periodo giorno/mese comprende la data di oggi a Roma, anche a cavallo del capodanno, altrimenti la generale.
Sempre la stessa SHALL mostrare tutto l'anno la versione scelta.

#### Scenario: Stagione accesa nel suo periodo
- **WHEN** l'estate è accesa con periodo 21/06-22/09 e oggi è il 10 luglio
- **THEN** `/prima-uscita` mostra la versione estate

#### Scenario: Nessuna stagione accesa per oggi
- **WHEN** è accesa solo l'estate e oggi è il 10 novembre
- **THEN** `/prima-uscita` mostra la versione generale

#### Scenario: Inverno a cavallo del capodanno
- **WHEN** l'inverno è acceso con periodo 21/12-20/03 e oggi è il 5 gennaio
- **THEN** `/prima-uscita` mostra la versione inverno

#### Scenario: Versione fissa
- **WHEN** il direttivo sceglie "sempre la stessa" con la versione autunno
- **THEN** `/prima-uscita` mostra la versione autunno in qualsiasi giorno dell'anno

### Requirement: Impostazioni di partenza e versione online
Di partenza il modo SHALL essere "con la stagione" con tutte le stagioni spente, e il pannello SHALL mostrare quale
versione è online ora.

#### Scenario: Prima apertura del riquadro
- **WHEN** il direttivo apre il riquadro della guida senza averlo mai salvato
- **THEN** vede il modo "con la stagione", tutte le stagioni spente e la versione generale online

### Requirement: Salvataggio delle impostazioni della guida
Solo il ruolo `direttivo` SHALL poter cambiare le impostazioni della guida. Il server SHALL rifiutare periodi non
validi e ogni cambio SHALL finire nel registro del direttivo.

#### Scenario: Periodo non valido
- **WHEN** il direttivo salva un periodo con il giorno 31/02
- **THEN** il server rifiuta il salvataggio con un messaggio e le impostazioni restano quelle di prima

#### Scenario: Socio senza ruolo direttivo
- **WHEN** un socio senza ruolo `direttivo` prova a cambiare le impostazioni della guida
- **THEN** il server risponde con un errore di permessi

### Requirement: Link alla guida
Il sito SHALL portare alla guida dalla fascia "Cammina con noi tutto l'anno" in fondo alle pagine, mostrata a chi non
è socio in regola, finché la guida è accesa.

#### Scenario: Visitatore nuovo in fondo a una pagina
- **WHEN** un visitatore non socio arriva in fondo a una pagina
- **THEN** trova accanto a "Diventa socio" un link a "La tua prima uscita"

### Requirement: Interruttore della guida
Il direttivo SHALL poter spegnere e riaccendere la guida con un interruttore che vale subito, nel riquadro della guida
e tra le "Funzioni del sito". Di partenza la guida SHALL essere accesa. Spenta, `/prima-uscita` SHALL rispondere
"pagina non trovata", SHALL NOT comparire nella mappa del sito e il link nella fascia in fondo alle pagine SHALL
sparire; le versioni e i loro testi restano salvati.

#### Scenario: Guida spenta
- **WHEN** il direttivo spegne l'interruttore della guida
- **THEN** `/prima-uscita` risponde "pagina non trovata" e il link alla guida sparisce dalla fascia in fondo alle pagine

#### Scenario: Guida riaccesa
- **WHEN** il direttivo riaccende l'interruttore
- **THEN** `/prima-uscita` torna a mostrare la versione scelta, con i testi di prima
