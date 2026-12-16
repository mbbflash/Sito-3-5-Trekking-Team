## ADDED Requirements

### Requirement: Box del percorso nella nuova uscita
Il percorso "Nuova uscita" SHALL avere, per le escursioni, le box Località di partenza, Partenza a piedi, Rientro previsto e Link della traccia, e la pagina SHALL nascere con "Descrizione del percorso", "Auto e punti di ritrovo" e il pulsante della traccia già compilati, senza segnaposto «…». Il link della traccia MUST essere http o https.

#### Scenario: Pagina completa
- **WHEN** si crea un'escursione con ritrovo, ora, località di partenza, partenza a piedi e rientro
- **THEN** la pagina non ha testi da completare e "Auto e punti di ritrovo" riporta ritrovo con link alla mappa, partenza e rientro

### Requirement: Pagina allineata alle box
Salvando le modifiche ai dati di un'uscita, le parti della pagina che nascono dalle box SHALL aggiornarsi e il resto della pagina MUST restare invariato.

#### Scenario: Modifica dei dati
- **WHEN** si cambia il rientro previsto da Modifica dati
- **THEN** la sezione "Auto e punti di ritrovo" della pagina riporta il nuovo orario e le altre sezioni non cambiano
