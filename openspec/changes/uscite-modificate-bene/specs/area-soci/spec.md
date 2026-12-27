## ADDED Requirements

### Requirement: Un solo telefono dal contatto del giorno
Se il contatto del giorno contiene più numeri, la chiamata e l'SMS della posizione SHALL usare il primo.

#### Scenario: Due telefoni
- **WHEN** il contatto del giorno è "Mario 333 1234567 / 338 7654321"
- **THEN** la chiamata e l'SMS vanno al 3331234567
