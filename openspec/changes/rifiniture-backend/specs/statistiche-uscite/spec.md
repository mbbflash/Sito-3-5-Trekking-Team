## ADDED Requirements

### Requirement: Differenze salvate insieme
Le scelte sulle differenze del foglio Wrapped che cambiano il sito SHALL valere tutte o nessuna, anche quando sono centinaia.

#### Scenario: Salvataggio che non riesce
- **WHEN** il database rifiuta una delle scelte
- **THEN** il direttivo vede un errore, sul sito non cambia niente e può ripetere le stesse scelte
