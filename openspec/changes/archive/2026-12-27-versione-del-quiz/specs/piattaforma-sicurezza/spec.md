## ADDED Requirements

### Requirement: Numero del quiz controllato prima di pubblicare
Il workflow di pubblicazione SHALL fermarsi, prima di toccare database e Worker, se il numero del quiz nel changelog manca
o non segue le regole. Tag e release SHALL restare quelli del sito.

#### Scenario: Numero del quiz mancante
- **WHEN** la versione in cima al changelog ha voci "Quiz:" ma non dice quale quiz esce
- **THEN** il workflow si ferma e indica il numero atteso
