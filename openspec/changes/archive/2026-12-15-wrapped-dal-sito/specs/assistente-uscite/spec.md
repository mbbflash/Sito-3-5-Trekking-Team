## MODIFIED Requirements

### Requirement: Incrocio con presenze e uscite in programma
Il sistema SHALL usare le uscite del sito e le presenze salvate sul sito, comprese quelle importate dallo storico, per
date e partecipazione; un percorso con un'uscita del sito in programma SHALL risultare "già in programma".

#### Scenario: Uscita già in programma
- **WHEN** un percorso ha un'uscita del sito con data futura
- **THEN** l'assistente lo segna come già in programma

#### Scenario: Statistiche non disponibili
- **WHEN** il foglio statistiche non è configurato
- **THEN** l'assistente usa lo stesso le presenze del sito
