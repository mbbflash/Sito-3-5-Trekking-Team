## ADDED Requirements

### Requirement: Indici per le query frequenti
Il database SHALL avere un indice per ogni ricerca fatta a ogni accesso o a ogni giro orario (email in minuscolo, iscrizioni di un socio, ospiti per email, sessioni, avvisi email di un'iscrizione, richieste per email) e per le cancellazioni a cascata delle tabelle che crescono, e MUST NOT avere più di una partita del quiz aperta.

#### Scenario: Accesso con l'email
- **WHEN** il server cerca un utente con `lower(email)`
- **THEN** il piano della query usa l'indice `utenti_email_minuscola`

#### Scenario: Seconda partita aperta
- **WHEN** si prova a salvare una seconda partita del quiz con stato "aperta"
- **THEN** il database la rifiuta
