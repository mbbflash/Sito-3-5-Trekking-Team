# import-dati Specification

## Purpose

Archivio delle escursioni e delle foto del vecchio sito su Google Sites, importato nel sito nuovo.

## Requirements

### Requirement: Dati personali fuori dalla repo
I file con dati dei soci usati o prodotti dagli import (foglio `.xlsx` di partenza e file delle credenziali) MUST stare in una cartella ignorata da git e la procedura MUST indicare di cancellarli dopo la consegna delle credenziali.

#### Scenario: Tentativo di commit del foglio soci
- **WHEN** il foglio `.xlsx` dei soci si trova nella cartella prevista per gli import
- **THEN** `git status` non lo mostra perché la cartella è in `.gitignore`

### Requirement: Archivio storico conservato
Le escursioni e le foto importate dal vecchio sito SHALL restare nel sito con la loro pagina e con gli stessi indirizzi delle foto (`/foto/vs-...`).

#### Scenario: Escursione del vecchio sito
- **WHEN** un visitatore apre dall'archivio un'escursione importata
- **THEN** vede la sua pagina con la foto
