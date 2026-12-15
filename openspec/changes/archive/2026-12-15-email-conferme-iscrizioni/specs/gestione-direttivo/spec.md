## ADDED Requirements

### Requirement: Interruttori delle email di conferma
Il direttivo SHALL poter accendere e spegnere separatamente le email di conferma (iscrizione, modifica, disdetta,
ricevuta dell'adesione), il promemoria della sera prima e il file per il calendario allegato. All'inizio SHALL essere
tutti accesi. Con un interruttore spento il sito SHALL NOT accodare nuove email di quel tipo.

#### Scenario: Promemoria spento
- **WHEN** il direttivo spegne "Promemoria la sera prima"
- **THEN** il giorno prima delle uscite nessun iscritto riceve il promemoria, e le conferme continuano a partire

#### Scenario: Calendario spento
- **WHEN** il direttivo spegne "File per il calendario"
- **THEN** le email di conferma partono senza allegato
