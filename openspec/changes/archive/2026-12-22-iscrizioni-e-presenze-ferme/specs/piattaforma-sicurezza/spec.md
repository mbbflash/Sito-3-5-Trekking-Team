## ADDED Requirements

### Requirement: Collegamento in diretta ricontrollato
Prima di mandare lo stato delle presenze, al massimo una volta al minuto, il sito SHALL ricontrollare che ogni collegamento abbia ancora una sessione valida di un membro attivo del direttivo. Chi non ce l'ha SHALL essere scollegato senza ricevere lo stato.

#### Scenario: Ruolo tolto durante il ritrovo
- **WHEN** a una persona collegata viene tolto il ruolo Direttivo e dopo un minuto qualcuno segna un arrivo
- **THEN** il suo collegamento si chiude e l'arrivo non le arriva
