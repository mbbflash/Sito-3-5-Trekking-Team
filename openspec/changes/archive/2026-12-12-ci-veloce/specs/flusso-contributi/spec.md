## ADDED Requirements

### Requirement: CI veloce e in parallelo
La CI SHALL eseguire in job paralleli i controlli statici (tipi, lint, spec, build), i test API e i test end-to-end,
questi ultimi divisi in più parti su macchine separate. Nessun test SHALL essere saltato per accorciare i tempi. Un job
finale "Esito CI" SHALL risultare verde solo se tutti gli altri job lo sono, e SHALL essere l'unico controllo da
richiedere nella protezione di `main`.

#### Scenario: Tutto verde
- **WHEN** una PR passa i controlli statici, i test API e tutte le parti dei test end-to-end
- **THEN** il job "Esito CI" è verde e l'autore può fare il merge

#### Scenario: Una parte dei test end-to-end fallisce
- **WHEN** fallisce un test in una delle parti dei test end-to-end
- **THEN** le altre parti arrivano comunque in fondo e il job "Esito CI" è rosso
