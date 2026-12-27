## ADDED Requirements

### Requirement: Errore visibile al posto di dati vuoti
Se il database non risponde, il Profilo e lo scarico dei propri dati SHALL dare un errore, mai dati vuoti o incompleti presentati come veri.

#### Scenario: Scarico durante un guasto
- **WHEN** il socio scarica i propri dati e una lettura non riesce
- **THEN** riceve un errore e non un file incompleto
