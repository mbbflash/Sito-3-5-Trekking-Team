## ADDED Requirements

### Requirement: Proposte mostrate ai soci
Nella card Proposte il direttivo SHALL vedere per ogni proposta lo stato e il numero di voti, con le proposte visibili
ai soci ordinate per voti, e SHALL poter mostrarla ai soci, toglierla dai soci, chiuderla o segnarla "Diventata un
evento". Ogni cambio di stato SHALL finire nel registro con il titolo della proposta e senza il nome dell'autore.
Archiviare una proposta SHALL cancellare anche i suoi voti.

#### Scenario: Mostrare una proposta
- **WHEN** il direttivo preme "Mostra ai soci" su una proposta nuova
- **THEN** la proposta diventa votabile nell'area soci e il registro annota il cambio

#### Scenario: Idea realizzata
- **WHEN** il direttivo preme "Diventata un evento"
- **THEN** la proposta non è più votabile e compare tra le idee diventate eventi
