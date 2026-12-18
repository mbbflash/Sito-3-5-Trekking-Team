## ADDED Requirements

### Requirement: Permessi provati su tutte le rotte
La CI SHALL avere un test che chiama ogni rotta `/api/*` del Worker: senza sessione ogni rotta che non sta nell'elenco esplicito delle rotte pubbliche MUST rispondere 401, e da socio ogni rotta `/api/admin/*` e `/api/quiz/admin/*` MUST rispondere 403. Una rotta pubblica nuova si aggiunge all'elenco nella stessa PR.

#### Scenario: Rotta nuova senza protezione
- **WHEN** una PR aggiunge una rotta `/api/...` che risponde senza sessione e non è nell'elenco delle pubbliche
- **THEN** il test dei permessi fallisce e la CI è rossa

#### Scenario: Rotta del direttivo aperta ai soci
- **WHEN** una rotta `/api/admin/...` risponde a un socio senza 403
- **THEN** il test dei permessi fallisce
