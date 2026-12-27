# adesione-soci

## ADDED Requirements

### Requirement: Codice fiscale controllato subito
Il modulo di adesione SHALL verificare formato e carattere di controllo del codice fiscale al passaggio dei dati personali, prima delle dichiarazioni e del pagamento.

#### Scenario: Una lettera sbagliata
- **WHEN** una persona scrive un codice fiscale con l'ultima lettera sbagliata e preme "Avanti"
- **THEN** resta sui dati personali e legge che il codice fiscale non è valido
