## ADDED Requirements

### Requirement: Dati del bonifico sempre presenti
Dopo una richiesta di adesione accettata la conferma MUST mostrare intestatario, IBAN e causale anche se il contenuto della risposta del server non si legge.

#### Scenario: Risposta rovinata
- **WHEN** la richiesta è salvata ma la risposta arriva senza dati leggibili
- **THEN** la conferma mostra IBAN e causale con il nome del richiedente
