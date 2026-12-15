## MODIFIED Requirements

### Requirement: Limite tentativi
Il sistema SHALL bloccare il login per 15 minuti dopo 8 tentativi falliti per la stessa coppia IP + email, rispondendo 429. Un login riuscito SHALL azzerare il contatore. La pulizia notturna SHALL cancellare i contatori fermi da più di un'ora, la finestra più lunga tra login e moduli pubblici.

#### Scenario: Troppi tentativi
- **WHEN** la stessa coppia IP + email sbaglia la password 8 volte in 15 minuti
- **THEN** il tentativo successivo riceve 429 "Troppi tentativi"

#### Scenario: Pulizia dei contatori
- **WHEN** gira la pulizia notturna e un contatore è fermo da più di un'ora
- **THEN** viene cancellato, mentre quelli più recenti restano
