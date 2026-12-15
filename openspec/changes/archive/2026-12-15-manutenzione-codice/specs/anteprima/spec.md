## ADDED Requirements

### Requirement: Server finto allineato alle API
Ogni API `/api/...` del Worker SHALL avere una risposta nel server finto dell'anteprima, salvo quelle escluse con un
motivo scritto (oggi il quiz della serata). Un test SHALL fallire, con l'elenco delle API mancanti, quando una manca.

#### Scenario: API nuova dimenticata
- **WHEN** una PR aggiunge una rotta `/api/...` al Worker senza la risposta finta
- **THEN** `npm run check` fallisce e nomina la rotta da aggiungere a `src/app/anteprima/server.ts`
