## ADDED Requirements

### Requirement: Importazione dello storico delle presenze
Il direttivo SHALL poter importare una volta, dalla scheda Foglio soci, le presenze passate da un foglio Google condiviso con l'account di servizio, con schede che hanno le colonne Socio, Data e NomeEscursione. Prima di salvare il sito SHALL mostrare un'anteprima senza scrivere nulla. Le presenze SHALL diventare iscrizioni confermate agli eventi passati e MUST NOT essere duplicate se l'import si ripete.

#### Scenario: Anteprima
- **WHEN** il direttivo incolla il link del foglio e preme Anteprima
- **THEN** vede per ogni escursione la data, l'evento abbinato o "nuovo in archivio" e quanti partecipanti sono abbinati, e il database non cambia

#### Scenario: Import ripetuto
- **WHEN** il direttivo importa due volte lo stesso foglio
- **THEN** ogni socio ha una sola presenza per escursione

### Requirement: Uscite di più giorni nello storico
Le uscite di più giorni del foglio (giorni consecutivi con lo stesso titolo) SHALL diventare una sola escursione con la data del primo giorno, km e dislivello sommati e ogni socio contato una volta.

#### Scenario: Uscita di due giorni
- **WHEN** il foglio ha "Alta Via (Day 1)" il 19 luglio 2025 con 10 km e "Alta Via (Day 2)" il 20 luglio con 12 km, e nessun evento in quei giorni
- **THEN** l'import crea un solo evento "Alta Via" del 19 luglio 2025 con 22 km, e chi c'era in entrambi i giorni ha una presenza

### Requirement: Abbinamento delle escursioni agli eventi
Ogni escursione SHALL essere abbinata all'evento passato in uno dei suoi giorni con almeno una parola significativa del titolo in comune, archivio del vecchio sito compreso. Se non c'è, l'import SHALL creare un evento passato con nome, data, km e dislivello del foglio, e l'anteprima SHALL segnalare un evento dello stesso giorno con titolo diverso. Se l'evento abbinato non ha km o dislivello, l'import SHALL completarli con i valori del foglio, senza cambiare quelli già scritti.

#### Scenario: Evento già in archivio
- **WHEN** il foglio ha "Monte Prova" il 16 marzo 2025 e l'archivio ha "Giro del Monte Prova" in quella data
- **THEN** le presenze vanno su quell'evento e non se ne crea uno nuovo

#### Scenario: Evento d'archivio senza km
- **WHEN** l'evento abbinato non ha km né dislivello e il foglio dice 9 km e 480 m
- **THEN** dopo l'import l'evento ha 9 km e 480 m, e un evento che aveva già 7 km resta a 7 km

#### Scenario: Stesso giorno, titolo diverso
- **WHEN** il foglio ha "Prado e Cusna" in un giorno in cui l'archivio ha "Monte Altro e Monte Lontano"
- **THEN** l'anteprima mostra l'escursione come nuova in archivio e cita l'evento dello stesso giorno con il titolo diverso

### Requirement: Abbinamento dei nomi ai soci
Ogni nome del foglio SHALL essere abbinato al socio con lo stesso nome e cognome, in qualunque ordine e senza badare a maiuscole, accenti e apostrofi, anche se oggi non è attivo. Un nome senza socio o con più soci possibili MUST NOT essere abbinato da solo: l'anteprima SHALL elencarlo per una scelta del direttivo (un socio oppure "salta"). Le persone saltate MUST NOT essere salvate e i nomi MUST NOT finire nei log né nel registro, che riporta solo i numeri.

#### Scenario: Omonimi
- **WHEN** due soci del sito hanno lo stesso nome e cognome di una riga del foglio
- **THEN** il nome compare tra quelli da scegliere e non viene abbinato a nessuno finché il direttivo non sceglie

#### Scenario: Ospite
- **WHEN** un nome del foglio non corrisponde a nessun socio e il direttivo lascia "salta"
- **THEN** l'import non salva nulla per quella persona

#### Scenario: Storico nel profilo
- **WHEN** l'import ha salvato 12 presenze di un socio
- **THEN** il socio in "I miei eventi" vede 12 eventi fatti e i traguardi aggiornati
