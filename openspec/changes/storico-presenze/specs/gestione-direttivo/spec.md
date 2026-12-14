## ADDED Requirements

### Requirement: Importazione dello storico delle presenze
Il direttivo SHALL poter importare una volta, dalla scheda Foglio soci, le presenze passate da un foglio Google condiviso con l'account di servizio, con schede che hanno le colonne Socio, Data e NomeEscursione. Prima di salvare il sito SHALL mostrare un'anteprima senza scrivere nulla. Le presenze SHALL diventare iscrizioni confermate agli eventi passati e MUST NOT essere duplicate se l'import si ripete.

#### Scenario: Anteprima
- **WHEN** il direttivo incolla il link del foglio e preme Anteprima
- **THEN** vede per ogni escursione la data, l'evento abbinato o "nuovo in archivio" e quanti partecipanti sono abbinati, e il database non cambia

#### Scenario: Import ripetuto
- **WHEN** il direttivo importa due volte lo stesso foglio
- **THEN** ogni socio ha una sola presenza per escursione

### Requirement: Abbinamento delle escursioni agli eventi
Ogni escursione del foglio SHALL essere abbinata all'evento del sito con la stessa data, archivio del vecchio sito compreso. Se non c'è, l'import SHALL creare un evento passato con nome, data, km e dislivello del foglio. Ogni giorno di un'uscita di più giorni SHALL restare un evento a sé.

#### Scenario: Evento già in archivio
- **WHEN** il foglio ha un'escursione del 14 dicembre 2025 e l'archivio ha un evento in quella data
- **THEN** le presenze vanno su quell'evento e non se ne crea uno nuovo

#### Scenario: Secondo giorno
- **WHEN** il foglio ha un'escursione il 20 luglio 2025 e nessun evento ha quella data
- **THEN** l'import crea un evento passato del 20 luglio 2025 con il nome, i km e il dislivello del foglio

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
