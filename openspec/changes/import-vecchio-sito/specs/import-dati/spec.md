## ADDED Requirements

### Requirement: Import dell'archivio storico
Lo script di import dell'archivio SHALL creare per ogni escursione del vecchio sito una riga in `eventi` con tipo `escursione`, titolo e data originali, e una pagina pubblicata che contiene almeno un blocco `foto` con la foto dell'escursione e un titolo.

#### Scenario: Escursione importata
- **WHEN** lo script importa "Cena di Natale" del 14/12/2024
- **THEN** in `eventi` esiste un'uscita del 2024-12-14 con quel titolo, `pagina_pubblicata = 1` e un blocco foto che punta a `/foto/vs-2024-12-14-cena-di-natale.jpg`

#### Scenario: Escursione di due giorni
- **WHEN** l'escursione originale ha date come "3-4/08/24"
- **THEN** la data salvata è il primo giorno (2024-08-03) e il titolo resta quello originale

### Requirement: Import ripetibile senza duplicati
Gli script di import MUST poter essere rilanciati senza creare duplicati: un'uscita già presente con stessa data e stesso titolo, una foto già presente in R2 con lo stesso nome o un socio con la stessa email MUST essere saltati e conteggiati nel riepilogo finale.

#### Scenario: Secondo lancio dell'import archivio
- **WHEN** lo script viene lanciato una seconda volta sugli stessi dati
- **THEN** non viene creata nessuna nuova uscita e il riepilogo indica tutte le uscite come già presenti

### Requirement: Nomi delle foto importate
Ogni foto importata SHALL avere in R2 un nome stabile nella forma `foto/vs-<AAAA-MM-GG>-<titolo-semplificato>.<estensione>`, composto solo da minuscole, cifre e trattini, così che passi il controllo `urlSicuro` delle pagine uscita.

#### Scenario: Titolo con accenti e apostrofi
- **WHEN** l'escursione è "L'osservatorio Astronomico del Monte Agliale" del 06/07/2024
- **THEN** la foto si chiama `foto/vs-2024-07-06-l-osservatorio-astronomico-del-monte-agliale.png`

### Requirement: Import dei soci dal foglio Google
Lo script di import soci SHALL leggere il foglio soci scaricato da Google Drive in formato `.xlsx`, con almeno le colonne nome, cognome ed email, SHALL creare ogni socio come utente attivo con ruolo `socio`, una password temporanea casuale di almeno 12 caratteri e `cambio_password = 1`, e SHALL scrivere le credenziali solo in un file locale riservato, mai a video né in git.

#### Scenario: Socio nuovo
- **WHEN** il foglio contiene un socio con email non presente
- **THEN** viene creato l'utente con password temporanea e la riga con email e password finisce nel file delle credenziali

#### Scenario: Riga non valida
- **WHEN** una riga ha un'email non valida o manca il cognome
- **THEN** la riga viene saltata, l'import continua e il riepilogo indica la riga scartata e il motivo

### Requirement: Dati personali fuori dalla repo
I file con dati dei soci usati o prodotti dagli import (foglio `.xlsx` di partenza e file delle credenziali) MUST stare in una cartella ignorata da git e la procedura MUST indicare di cancellarli dopo la consegna delle credenziali.

#### Scenario: Tentativo di commit del foglio soci
- **WHEN** il foglio `.xlsx` dei soci si trova nella cartella prevista per gli import
- **THEN** `git status` non lo mostra perché la cartella è in `.gitignore`
