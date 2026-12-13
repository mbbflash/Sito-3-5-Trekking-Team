## ADDED Requirements

### Requirement: Scelta del ritrovo
Nel modulo di iscrizione a un'escursione il socio e l'ospite SHALL poter scegliere tra "Al punto di ritrovo" (predefinito) e "Vado direttamente alla partenza". La scelta SHALL essere modificabile finché l'iscrizione è aperta e SHALL comparire nell'elenco iscritti del direttivo. Il socio SHALL NOT vedere conferme, note del direttivo o composizione delle auto decise dal direttivo.

#### Scenario: Direttamente alla partenza
- **WHEN** un socio si iscrive scegliendo "Vado direttamente alla partenza"
- **THEN** nell'elenco iscritti del direttivo compare nel gruppo di chi va alla partenza e non viene messo in nessuna auto dal ritrovo
