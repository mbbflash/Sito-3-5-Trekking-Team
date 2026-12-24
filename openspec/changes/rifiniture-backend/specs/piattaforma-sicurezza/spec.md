## ADDED Requirements

### Requirement: Subentri scaduti cercati con un indice
La ricerca dei subentri non confermati in tempo, fatta a ogni lettura degli eventi, SHALL usare l'indice `iscrizioni_conferma` e MUST NOT scrivere nel
database quando non ce n'è nessuno.

#### Scenario: Nessun subentro scaduto
- **WHEN** un visitatore apre gli eventi e nessun subentro è scaduto
- **THEN** il server fa una sola lettura sull'indice e non cancella niente
