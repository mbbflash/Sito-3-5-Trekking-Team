## MODIFIED Requirements

### Requirement: Gestione soci
Il direttivo SHALL poter elencare le persone (una riga per persona), aggiungerne una a mano (con password temporanea), generare una nuova password temporanea (chiudendo le sue sessioni), e modificare tessera, anno di quota, ruoli e stato attivo. Un membro del direttivo SHALL NOT poter togliere a se stesso la casella Direttivo o disattivarsi. La disattivazione SHALL chiudere tutte le sessioni della persona.

#### Scenario: Password dimenticata
- **WHEN** il direttivo preme "Nuova password" su un socio
- **THEN** viene mostrata una password temporanea e il socio dovrà cambiarla al prossimo accesso

### Requirement: Metodi di accesso dei soci
L'elenco soci del direttivo SHALL indicare per ogni persona i metodi di accesso attivi (password, Google) e le email di tutti i suoi account Google. Il direttivo SHALL poter rimuovere i collegamenti Google di una persona, chiudendone le sessioni; se la persona non ha una password, la rimozione SHALL generare una password temporanea da consegnare come per un nuovo socio. "Nuova password" SHALL funzionare anche per chi ha solo Google.

#### Scenario: Telefono perso
- **WHEN** un socio segnala che il suo account Google è compromesso e il direttivo rimuove il collegamento
- **THEN** le sessioni del socio vengono chiuse e, se serve, compare una password temporanea da consegnargli

#### Scenario: Password temporanea mai usata
- **WHEN** un socio ha ricevuto la password temporanea, non l'ha mai cambiata e non ha collegato Google
- **THEN** l'elenco lo mostra come "Mai entrato" e non come "Solo password"

#### Scenario: Google e password
- **WHEN** un socio ha collegato Google e ha anche una password scelta da lui
- **THEN** l'elenco lo mostra come "Google + password" con l'email Google

## ADDED Requirements

### Requirement: Ruoli combinabili
I ruoli SHALL essere tre caselle indipendenti e combinabili: Socio, Direttivo, Volontario; almeno una MUST restare spuntata. Solo Direttivo SHALL dare il permesso di usare il pannello. I conteggi dei soci attivi e in regola SHALL contare solo le persone con la casella Socio.

#### Scenario: Socio e direttivo insieme
- **WHEN** il direttivo spunta Socio e Direttivo sulla stessa persona
- **THEN** la persona compare su una sola riga, conta tra i soci e può usare il pannello

#### Scenario: Nessun ruolo
- **WHEN** il direttivo prova a togliere l'ultima casella rimasta spuntata
- **THEN** la modifica viene rifiutata con "Serve almeno un ruolo."

#### Scenario: Volontario dal foglio
- **WHEN** il direttivo prova a togliere la casella Volontario a una persona presente nella scheda dei volontari del foglio
- **THEN** la modifica viene rifiutata e il messaggio dice di toglierla dal foglio

### Requirement: Più email per persona
Una persona SHALL avere un'email principale e zero o più email secondarie. Il direttivo SHALL poter aggiungere un'email secondaria, toglierla e renderla principale (la vecchia principale diventa secondaria). Un indirizzo MUST appartenere al massimo a una persona, contando principali e secondarie. L'email principale SHALL essere quella a cui il sito scrive.

#### Scenario: Email già usata
- **WHEN** il direttivo aggiunge a una persona un'email che è già principale o secondaria di un'altra persona
- **THEN** l'aggiunta viene rifiutata con un messaggio che lo dice

#### Scenario: Cambio della principale
- **WHEN** il direttivo rende principale l'email personale di un socio che aveva come principale quella dell'associazione
- **THEN** le email di primo accesso partono verso l'email personale e quella dell'associazione resta valida per entrare

### Requirement: Unione di due persone
Il direttivo SHALL poter unire due righe della stessa persona scegliendo quale tenere come principale, dopo una conferma. L'unione SHALL portare sulla riga principale email, account Google, iscrizioni, proposte, inviti, sessioni e ruoli dell'altra riga, con la quota più recente, e SHALL poi cancellare l'altra riga. Se entrambe sono iscritte alla stessa uscita SHALL restare una sola iscrizione. Il direttivo SHALL NOT poter far sparire la riga con cui è collegato.

#### Scenario: Matteo su due righe
- **WHEN** il direttivo unisce la riga "direttivo" con l'email dell'associazione alla riga "socio" con l'email personale, tenendo quest'ultima
- **THEN** resta una riga con le due email, Socio e Direttivo spuntati, la quota 2026 e entrambi gli account Google

#### Scenario: Stessa uscita
- **WHEN** le due righe sono iscritte alla stessa uscita
- **THEN** dopo l'unione la persona ha una sola iscrizione a quell'uscita

#### Scenario: Propria riga
- **WHEN** un membro del direttivo prova a unire la riga con cui è collegato dentro un'altra
- **THEN** l'unione viene rifiutata e gli viene detto di tenere la propria riga come principale

### Requirement: Possibili doppioni
L'elenco soci SHALL segnalare sopra la tabella le righe che potrebbero essere la stessa persona (stesso nome e cognome, oppure stesso telefono) con un pulsante per unirle.

#### Scenario: Stesso nome
- **WHEN** due righe hanno nome e cognome uguali a meno di maiuscole e accenti
- **THEN** l'elenco le mostra tra i possibili doppioni con il pulsante "Unisci"
