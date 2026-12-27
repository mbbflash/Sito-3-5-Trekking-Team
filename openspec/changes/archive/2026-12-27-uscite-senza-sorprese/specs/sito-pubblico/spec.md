## ADDED Requirements

### Requirement: Ordine del filtro per difficoltà
Il filtro per difficoltà SHALL elencare Facile, Medio-Facile, Medio, Medio+, Medio-Difficile e Difficile in quest'ordine, poi le
altre voci in ordine alfabetico.

#### Scenario: Voci del sito
- **WHEN** gli eventi hanno difficoltà "Difficile", "Medio" e "Facile"
- **THEN** il filtro le elenca come Facile, Medio, Difficile
