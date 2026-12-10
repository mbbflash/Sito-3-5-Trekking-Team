## MODIFIED Requirements

### Requirement: Limite tentativi
Il sistema SHALL bloccare il login per 15 minuti dopo 8 tentativi falliti per la stessa coppia IP + email, rispondendo 429. Un login riuscito SHALL azzerare il contatore. La pulizia notturna SHALL cancellare i contatori più vecchi di 15 minuti.

#### Scenario: Troppi tentativi
- **WHEN** la stessa coppia IP + email sbaglia la password 8 volte in 15 minuti
- **THEN** il tentativo successivo riceve 429 "Troppi tentativi"

#### Scenario: Contatori vecchi
- **WHEN** gira la pulizia notturna e un contatore è fermo da più di 15 minuti
- **THEN** la sua riga in `tentativi_login` viene cancellata

## ADDED Requirements

### Requirement: Token di sessione protetti
Il cookie `tq_sessione` SHALL contenere un token casuale di 32 byte e la tabella `sessioni` SHALL salvarne solo l'hash SHA-256, mai il token stesso. Ogni controllo della sessione SHALL confrontare l'hash del token ricevuto.

#### Scenario: Database letto da terzi
- **WHEN** qualcuno legge la tabella `sessioni` e usa un valore della colonna `token` come cookie
- **THEN** non risulta autenticato
