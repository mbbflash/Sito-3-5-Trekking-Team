## ADDED Requirements

### Requirement: Comunicazioni del direttivo inviate dal sito
Delle comunicazioni ai partecipanti inviate dal sito il database SHALL conservare solo uscita, oggetto, testo, chi le
ha inviate e i riferimenti alle iscrizioni, mai gli indirizzi, e SHALL cancellarle dopo 30 giorni. L'informativa
SHALL dirlo insieme agli avvisi email delle iscrizioni.

#### Scenario: Pulizia
- **WHEN** la pulizia giornaliera trova una comunicazione inviata 31 giorni fa
- **THEN** la comunicazione e le sue righe nella coda degli avvisi vengono cancellate
