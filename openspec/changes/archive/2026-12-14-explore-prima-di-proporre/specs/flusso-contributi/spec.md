## MODIFIED Requirements

### Requirement: Proposta OpenSpec auto-approvata
Ogni nuova feature o modifica di comportamento SHALL avere una change OpenSpec prima del codice, creata con
`/openspec-propose` dopo la fase di explore. La change SHALL essere considerata approvata dal suo autore e SHALL NOT
richiedere l'approvazione del direttivo o di altri.

#### Scenario: Nuova funzione proposta da un contributor
- **WHEN** un contributor vuole aggiungere una funzione
- **THEN** parte da explore, poi crea la change, la valida con `npm run spec:validate` e procede con il codice senza attendere approvazioni

## ADDED Requirements

### Requirement: Explore prima di ogni change
Ogni change OpenSpec SHALL partire da una fase di explore (`/openspec-explore`), in cui si ragiona sull'idea, si
leggono il codice e le spec coinvolte e si confrontano le alternative senza creare file né scrivere codice.
README.md, AGENTS.md e CONTRIBUTING.md SHALL descrivere explore come primo passo del flusso.

#### Scenario: Assistente AI che riceve una richiesta nuova
- **WHEN** una persona chiede a un assistente AI una nuova funzione
- **THEN** l'assistente avvia prima `/openspec-explore`, chiarisce l'idea con la persona e solo dopo scrive la change con `/openspec-propose`

#### Scenario: Richiesta già chiara
- **WHEN** la persona descrive una modifica piccola e già precisa
- **THEN** l'explore può essere breve ma non si salta, e la change si crea solo dopo
