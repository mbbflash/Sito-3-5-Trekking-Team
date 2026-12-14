## ADDED Requirements

### Requirement: Link delle pagine verso il server
Nelle pagine del sito i link verso altre pagine dell'app SHALL aprirsi senza ricaricare il sito. I link verso
indirizzi serviti dal server (`/api/...`, `/foto/...`, `/quiz` e i file con estensione come `/calendario.ics`) SHALL
invece fare una navigazione completa, così il server risponde come se l'indirizzo fosse aperto direttamente.

#### Scenario: Compila con Google nel modulo di adesione
- **WHEN** un visitatore apre `/associazione#adesione` e tocca "Compila con Google"
- **THEN** il browser carica `/api/auth/google?scopo=adesione` dal server, che lo porta su Google
- **AND** non compare "Pagina non trovata"

#### Scenario: Link di testo verso un'altra pagina
- **WHEN** un visitatore tocca in una pagina un link di testo verso `/faq`
- **THEN** la pagina FAQ si apre senza ricaricare il sito
