## ADDED Requirements

### Requirement: Avvisi email delle iscrizioni
L'informativa SHALL dire che chi si iscrive a un'uscita riceve email di servizio se subentra dalla lista d'attesa o
se l'uscita viene annullata, rimandata o cambiata. La coda degli avvisi SHALL contenere solo riferimenti
all'iscrizione, mai indirizzi o testi, e le sue righe SHALL essere cancellate dopo 30 giorni.

#### Scenario: Pulizia
- **WHEN** la pulizia giornaliera trova avvisi creati più di 30 giorni prima
- **THEN** li cancella
