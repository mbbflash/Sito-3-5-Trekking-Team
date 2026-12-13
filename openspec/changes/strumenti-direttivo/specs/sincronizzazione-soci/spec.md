## ADDED Requirements

### Requirement: Scadenza della tessera dal foglio
La sincronizzazione SHALL leggere anche la colonna "Data scadenza" del foglio soci (gg/mm/aaaa o data del foglio) e salvarla come scadenza della tessera; il sito MUST NOT scriverla nel foglio. Senza la colonna o con la cella vuota la scadenza resta vuota.

#### Scenario: Scadenza dal Libro Soci
- **WHEN** nel foglio la colonna "Data scadenza" di un socio dice 15/03/2027
- **THEN** dopo la sincronizzazione il sito usa il 15 marzo 2027 come scadenza della tessera

#### Scenario: Foglio senza colonna di scadenza
- **WHEN** il foglio non ha la colonna "Data scadenza"
- **THEN** la scadenza resta vuota e il sito usa il 31 dicembre dell'anno di quota
