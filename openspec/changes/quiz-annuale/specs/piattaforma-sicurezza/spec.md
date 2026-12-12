## ADDED Requirements

### Requirement: Dominio del quiz senza basic auth
Sul dominio del quiz (host che inizia con `quiz.`) la protezione con password della beta MUST NOT chiedere la basic
auth, anche con `BETA_UTENTE` e `BETA_PASSWORD` impostati: il quiz ha la sua schermata di accesso (spec
`quiz-serata`). Gli altri indirizzi restano protetti come prima.

#### Scenario: Dominio del quiz
- **WHEN** la protezione è attiva e qualcuno apre `https://quiz.beta.trequintitrekking.it/`
- **THEN** non riceve la richiesta di basic auth ma la schermata di accesso del quiz

#### Scenario: Quiz su un altro indirizzo
- **WHEN** la protezione è attiva e qualcuno apre `/quiz` sull'indirizzo della beta senza credenziali
- **THEN** il Worker risponde 401 con `WWW-Authenticate: Basic`
