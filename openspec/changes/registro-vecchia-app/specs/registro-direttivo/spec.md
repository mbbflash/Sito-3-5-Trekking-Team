## MODIFIED Requirements

### Requirement: Registro delle modifiche
Ogni modifica fatta dal direttivo a tessera cartacea, note, solleciti, conferme, note e disdette degli iscritti, stato delle uscite e righe scritte nel foglio statistiche SHALL essere registrata con chi, quando, azione e oggetto, nella stessa operazione della modifica. Il registro MUST NOT contenere il testo delle note. La scheda Registro SHALL mostrare le modifiche dalla più recente per data della modifica, 100 per pagina.

#### Scenario: Nota modificata
- **WHEN** un membro del direttivo modifica la nota di un socio
- **THEN** il registro mostra chi, quando e "nota modificata" con il nome del socio, senza il testo della nota

#### Scenario: Voce importata più vecchia
- **WHEN** dopo una modifica fatta oggi si importa dalla vecchia app una voce di un mese fa
- **THEN** la modifica di oggi resta in cima e la voce importata compare dopo, alla sua data

### Requirement: Importazione dalla vecchia app
Il direttivo SHALL poter importare spunte delle tessere, note e solleciti dalla vecchia app, abbinati per numero di tessera o per cognome e nome, e le righe della scheda Log come voci del registro, dopo un'anteprima con le righe senza abbinamento. L'importazione MUST NOT sovrascrivere dati già presenti nel sito e, ripetuta, MUST NOT creare doppioni.

#### Scenario: Nota già presente
- **WHEN** un socio ha già una nota nel sito e una diversa nella vecchia app
- **THEN** l'importazione lascia quella del sito e la segnala nell'anteprima

#### Scenario: Log della vecchia app
- **WHEN** la scheda Log contiene una riga di un mese fa scritta da un membro del direttivo che ha un account nel sito
- **THEN** il registro ha una voce "dalla vecchia app" con la data originale, quell'account come autore e tipo e chiave della riga

#### Scenario: Chi non trovato
- **WHEN** il "chi" di una riga del Log è "Nome (account condiviso)" e nessun account del sito ha quel nome
- **THEN** la voce viene importata senza autore e il Registro mostra quel nome nella colonna Chi

#### Scenario: Chiave con il numero di tessera
- **WHEN** una riga del Log ha chiave "tessera_7" e un solo socio del sito ha la tessera numero 7
- **THEN** la voce importata riguarda quel socio, con nome e cognome come le voci scritte dal sito

#### Scenario: Testo delle note
- **WHEN** una riga del Log ha un tipo che parla di note, o un valore più lungo di 60 caratteri
- **THEN** la voce importata ha tipo e chiave ma non il valore

#### Scenario: Righe troppo vecchie o senza data
- **WHEN** una riga del Log ha più di 24 mesi o una data che non si legge
- **THEN** l'anteprima la segnala e l'importazione la salta

#### Scenario: Importazione ripetuta
- **WHEN** il direttivo importa due volte lo stesso Log
- **THEN** la seconda volta le righe risultano già presenti e il registro non ha doppioni
