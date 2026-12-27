## ADDED Requirements

### Requirement: Contatto di emergenza cancellato 30 giorni dopo la disattivazione
La pulizia giornaliera SHALL cancellare il contatto di emergenza di una persona non più attiva solo quando sono
passati almeno 30 giorni dalla sua disattivazione, così una disattivazione sbagliata si corregge senza perdere il
dato. Una persona disattivata senza data salvata SHALL essere pulita subito.

#### Scenario: Disattivato da poco
- **WHEN** una persona è stata disattivata 29 giorni fa
- **THEN** la pulizia giornaliera non tocca il suo contatto di emergenza

#### Scenario: Disattivato da più di 30 giorni
- **WHEN** una persona è stata disattivata 31 giorni fa
- **THEN** la pulizia giornaliera cancella nome e telefono del suo contatto di emergenza
