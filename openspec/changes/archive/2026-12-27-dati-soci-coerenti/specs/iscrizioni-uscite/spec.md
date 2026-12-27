## ADDED Requirements

### Requirement: Disdetti fuori dalla lista d'attesa
Chi è in lista d'attesa e risulta disdetto MUST NOT contare nella lunghezza della coda e nella posizione degli altri.

#### Scenario: Primo in coda disdetto
- **WHEN** il primo in coda risulta disdetto
- **THEN** il secondo vede la posizione 1
