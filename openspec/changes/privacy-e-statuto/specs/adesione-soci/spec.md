## ADDED Requirements

### Requirement: Informativa e statuto dal modulo di adesione
Nel modulo di adesione le parole "informativa privacy" e "statuto" SHALL essere link alle pagine `#privacy` e `#statuto`, che si aprono senza perdere i dati già scritti nel modulo.

#### Scenario: Lettura dell'informativa dal modulo
- **WHEN** chi compila il modulo di adesione tocca "informativa privacy"
- **THEN** l'informativa si apre senza perdere i dati già scritti nel modulo

### Requirement: Scadenza dei dati anagrafici sul sito
I dati anagrafici di una richiesta di adesione SHALL restare sul sito al massimo 12 mesi dopo l'approvazione o il rifiuto, secondo la cancellazione automatica descritta nella capability `privacy`.

#### Scenario: Richiesta rifiutata da 13 mesi
- **WHEN** una richiesta è stata rifiutata 13 mesi fa
- **THEN** alla pulizia giornaliera la richiesta e la sua ricevuta vengono cancellate
