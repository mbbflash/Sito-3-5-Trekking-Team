## ADDED Requirements

### Requirement: Email di ricevuta della richiesta di adesione
Quando arriva una richiesta di adesione nuova il sito SHALL mandare a chi l'ha compilata un'email con tessera
scelta, intestatario, IBAN e causale del bonifico, se la ricevuta è arrivata e cosa succede dopo. Una richiesta
ripetuta mentre la prima è in attesa SHALL NOT generare una seconda email.

#### Scenario: Richiesta con ricevuta
- **WHEN** una persona manda la richiesta di adesione con la ricevuta del bonifico
- **THEN** riceve un'email che conferma la richiesta, la tessera scelta e che la ricevuta è arrivata
