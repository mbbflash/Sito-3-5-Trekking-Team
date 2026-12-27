## ADDED Requirements

### Requirement: Modifica fatta senza annulla
Se una modifica riesce ma il connettore non può salvare come annullarla, la risposta SHALL dire che la modifica è fatta e che si corregge dal pannello.

#### Scenario: Annulla non salvato
- **WHEN** la modifica è riuscita e la rilettura per l'annulla fallisce
- **THEN** l'assistente non riceve un errore e non ripete la modifica
