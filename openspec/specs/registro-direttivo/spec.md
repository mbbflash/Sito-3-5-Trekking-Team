# registro-direttivo Specification

## Purpose

Tenere traccia di chi nel direttivo ha cambiato cosa e quando, avvisare il direttivo delle novità con la campanella e conservare una copia dei dati di gestione sul foglio della vecchia app.

## Requirements

### Requirement: Registro delle modifiche
Ogni modifica fatta dal direttivo a tessera cartacea, note, solleciti, conferme, note e disdette degli iscritti, stato delle uscite e righe scritte nel foglio statistiche SHALL essere registrata con chi, quando, azione e oggetto, nella stessa operazione della modifica. Il registro MUST NOT contenere il testo delle note. La scheda Registro SHALL mostrare le modifiche dalla più recente per data della modifica, 100 per pagina.

#### Scenario: Nota modificata
- **WHEN** un membro del direttivo modifica la nota di un socio
- **THEN** il registro mostra chi, quando e "nota modificata" con il nome del socio, senza il testo della nota

#### Scenario: Voce importata più vecchia
- **WHEN** il registro ha una modifica di oggi e una voce di un mese fa importata a suo tempo dalla vecchia app
- **THEN** la modifica di oggi resta in cima e la voce importata compare dopo, alla sua data

### Requirement: Notifiche con la campanella
Il pannello direttivo SHALL avere una campanella che al primo clic chiede il permesso delle notifiche. Con le notifiche attive e il sito aperto, anche in background, il sistema SHALL controllare ogni 3 minuti e avvisare di ogni nuova iscrizione a un'uscita (titolo e totale iscritti), nuova richiesta di adesione e nuova proposta di uscita.

#### Scenario: Nuova iscrizione a un'escursione
- **WHEN** un socio si iscrive a un'uscita mentre un membro del direttivo ha il sito aperto con le notifiche attive
- **THEN** entro 3 minuti arriva una notifica con il titolo dell'uscita e il nuovo totale degli iscritti

#### Scenario: Notifiche bloccate
- **WHEN** il browser ha bloccato le notifiche per il sito
- **THEN** la campanella spiega come riattivarle dalle impostazioni del browser

#### Scenario: Socio semplice
- **WHEN** un socio con ruolo `socio` chiama `/api/admin/novita`
- **THEN** la risposta è 403 "Riservato al direttivo."

### Requirement: Novità alla riapertura
Alla riapertura del pannello con le notifiche attive il sistema SHALL avvisare di quanto è arrivato dall'ultimo controllo. Sul dispositivo SHALL restare solo l'istante dell'ultimo controllo, cancellato all'uscita dall'account.

#### Scenario: Iscrizioni arrivate a sito chiuso
- **WHEN** il direttivo riapre il sito dopo una notte in cui sono arrivate 3 iscrizioni
- **THEN** riceve un avviso con le 3 novità

### Requirement: Copia sui Fogli Google
Con `FOGLIO_DIRETTIVO_ID` impostato, il sistema SHALL copiare tessere cartacee, note, solleciti, conferme e disdette e registro nel foglio della vecchia app, in schede con prefisso `Sito_` e le colonne della vecchia app, entro pochi secondi da ogni modifica del direttivo. La copia MUST NOT toccare le altre schede né essere riletta dal sito. Un errore di Google MUST NOT annullare il salvataggio.

#### Scenario: Nota salvata
- **WHEN** il direttivo salva la nota di un socio e il foglio è raggiungibile
- **THEN** entro un minuto la scheda `Sito_Note` contiene la nota con chi e quando

#### Scenario: Google non risponde
- **WHEN** la copia fallisce
- **THEN** la nota resta salvata nel sito, la scheda Foglio soci mostra l'ora dell'ultima copia riuscita e la copia viene ritentata entro un'ora

### Requirement: Copia oraria solo se serve
Ogni ora il sistema SHALL controllare se i dati della copia sui Fogli sono cambiati dall'ultima copia riuscita e riscriverli solo in quel caso. Anche senza cambiamenti SHALL riscrivere tutto almeno una volta al giorno.

#### Scenario: Niente di nuovo
- **WHEN** passa il giro orario e i dati sono gli stessi dell'ultima copia, fatta due ore fa
- **THEN** il sito non chiama Google e l'ora dell'ultima copia resta quella

#### Scenario: Cella corretta a mano
- **WHEN** qualcuno cambia una cella in una scheda `Sito_` e nel sito non cambia niente
- **THEN** entro un giorno la cella torna come nel sito

### Requirement: Email di accesso e conto PayPal nel registro
Il registro SHALL avere una voce quando il direttivo aggiunge, toglie o rende principale un'email di un socio, senza
l'indirizzo, e quando cambia o toglie il conto PayPal.

#### Scenario: Conto PayPal cambiato
- **WHEN** un membro del direttivo cambia il nome paypal.me
- **THEN** il registro dice chi l'ha cambiato, quando e il nome nuovo

### Requirement: Autore conservato nell'unione
Unendo due righe della stessa persona, quello che la riga cancellata aveva fatto nel direttivo SHALL restare a nome della
persona unita.

#### Scenario: Unione di un membro del direttivo
- **WHEN** si unisce la riga di un membro del direttivo a un'altra
- **THEN** le sue voci del registro mostrano ancora il suo nome
