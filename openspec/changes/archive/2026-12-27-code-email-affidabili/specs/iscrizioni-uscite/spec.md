## ADDED Requirements

### Requirement: Email in coda con Gmail fermo
Conferme, avvisi, comunicazioni ed avvisi di apertura che non partono perché Gmail non risponde o la configurazione è sbagliata SHALL restare in coda, senza limite di tentativi, e partire da soli quando l'invio torna a funzionare. Un'email rifiutata SHALL andare in errore dopo 3 tentativi. Un'email che non riesce mai a partire MUST NOT fermare le altre.

#### Scenario: Gmail fermo durante un picco
- **WHEN** Gmail non risponde e le richieste di quei minuti fanno partire più di 3 tentativi
- **THEN** le email restano in coda con il loro destinatario e partono quando Gmail torna a rispondere

#### Scenario: Una sola email bloccata
- **WHEN** Gmail risponde con un errore interno sempre e solo per un'email
- **THEN** le altre email in coda partono lo stesso
