## ADDED Requirements

### Requirement: Stato nel titolo del calendario
In ogni file `.ics` del sito (feed pubblico, singolo evento, calendario personale) il titolo di un'uscita annullata
SHALL iniziare con "Annullata: " e quello di una rimandata con "Rimandata: ". Un'uscita rimandata SHALL avere
`STATUS:TENTATIVE`.

#### Scenario: Uscita rimandata nel feed
- **WHEN** il direttivo rimanda un'uscita "Monte Forato"
- **THEN** alla lettura successiva del feed l'evento ha `SUMMARY:Rimandata: Monte Forato` e `STATUS:TENTATIVE`
