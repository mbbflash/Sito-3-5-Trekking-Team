## ADDED Requirements

### Requirement: Agenti dell'audit in sola lettura
Gli agenti che leggono il codice in un audit completo SHALL avere solo gli strumenti per leggere e cercare nei file. Prima
di avviarli si MUST provare che shell e scrittura non siano disponibili, e l'audit MUST NOT partire se la prova fallisce.

#### Scenario: Prova dei limiti riuscita
- **WHEN** l'agente `lettore-audit` prova un comando di shell e la scrittura di un file
- **THEN** non ha gli strumenti per farlo e l'audit può partire

#### Scenario: Limite che non regge
- **WHEN** durante la prova l'agente riesce a eseguire un comando o a scrivere
- **THEN** l'audit non parte e la persona viene avvisata
