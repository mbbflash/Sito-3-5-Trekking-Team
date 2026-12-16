## ADDED Requirements

### Requirement: Test che provano davvero
Un test che controlla un rifiuto (401, 400, 403) MUST prima dimostrare che senza il motivo del rifiuto l'azione riesce, o controllare il testo dell'errore atteso. I test SHALL applicare lo schema come fa wrangler, svuotare tutte le tabelle tra un test e l'altro e confrontare migrazioni e `schema.sql` anche su vincoli CHECK, indici e trigger. Ogni rotta del Worker SHALL essere chiamata da almeno un test.

#### Scenario: Indice parziale dimenticato in una migrazione
- **WHEN** `schema.sql` ha un indice con `WHERE` e la migrazione lo crea senza
- **THEN** il test delle migrazioni fallisce

#### Scenario: Punto e virgola in un testo dello schema
- **WHEN** `schema.sql` contiene un valore predefinito con un punto e virgola
- **THEN** i test applicano l'istruzione intera
