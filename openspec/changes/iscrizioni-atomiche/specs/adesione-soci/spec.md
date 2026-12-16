## ADDED Requirements

### Requirement: Ricevuta inviata con una domanda già aperta
Se arriva una domanda di adesione con la stessa email di una domanda ancora da guardare, il sito SHALL salvare la ricevuta allegata su quella domanda solo se non ne ha già una, e la risposta MUST dire con `ricevuta_caricata` se il file è stato salvato. Un file non salvato MUST NOT restare nello spazio delle ricevute.

#### Scenario: Ricevuta aggiunta dopo
- **WHEN** chi ha mandato la domanda senza ricevuta la rimanda con la ricevuta
- **THEN** la ricevuta compare sulla prima domanda e la risposta ha `ricevuta_caricata: true`

#### Scenario: Ricevuta già presente
- **WHEN** la domanda aperta ha già una ricevuta e ne arriva un'altra
- **THEN** la prima resta, la seconda non si salva e la risposta ha `ricevuta_caricata: false`
