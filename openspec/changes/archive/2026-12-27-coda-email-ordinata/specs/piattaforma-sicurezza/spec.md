## ADDED Requirements

### Requirement: Fogli delle uscite a turno nel giro orario
Il giro orario SHALL aggiornare al massimo 6 fogli delle uscite per volta: prima quelli con un cambiamento in coda, poi a
turno al massimo 3 senza cambiamenti, prima i mai creati e poi quelli aggiornati da più tempo.

#### Scenario: Molte uscite in calendario
- **WHEN** in calendario ci sono 20 uscite con il foglio
- **THEN** ogni giro aggiorna quelle cambiate e ne ricontrolla 3 a turno

### Requirement: Pulizia giornaliera con compiti indipendenti
Ogni compito della pulizia giornaliera SHALL finire per conto suo: l'errore di uno MUST NOT fermare né nascondere gli
altri, e SHALL essere scritto nel registro errori del sito.

#### Scenario: Copia del database non raggiungibile
- **WHEN** durante la pulizia Google non risponde per le copie del database
- **THEN** gli altri compiti finiscono, il log riporta i loro esiti e il registro errori segnala la copia
