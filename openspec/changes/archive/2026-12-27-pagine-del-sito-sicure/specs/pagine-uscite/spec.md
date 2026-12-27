## ADDED Requirements

### Requirement: Stato della pagina nell'editor
L'editor SHALL mostrare lo stato vero della pagina anche dopo averla pubblicata o tolta dal sito, senza doverlo riaprire, e
SHALL offrire "Togli la pagina dal sito" solo se la pagina è online.

#### Scenario: Pagina tolta dal sito
- **WHEN** il direttivo toglie la pagina dal sito dall'editor
- **THEN** l'etichetta diventa "Bozza" e la voce per toglierla sparisce dal menu
