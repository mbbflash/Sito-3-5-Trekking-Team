## ADDED Requirements

### Requirement: Workflow di produzione senza cache in comune
I workflow che usano i segreti di produzione MUST NOT leggere né scrivere la cache delle GitHub Actions.

#### Scenario: Pubblicazione
- **WHEN** parte Pubblica in produzione
- **THEN** le dipendenze si installano dal registro secondo il lockfile e non da una cache scritta da altri workflow

### Requirement: Strumenti della copia settimanale
La copia settimanale del database SHALL usare gli strumenti dell'ultima versione pubblicata e MUST fermarsi se quella
versione non viene da `main`.

#### Scenario: Codice nuovo su main non ancora pubblicato
- **WHEN** parte la copia e `main` contiene modifiche non pubblicate
- **THEN** la copia usa gli strumenti dell'ultima release
