## ADDED Requirements

### Requirement: Copie del database nella scheda Consumi
`GET /api/admin/copie-database` SHALL restituire, solo al direttivo, l'elenco delle copie in R2 (nome, data, peso),
se la copia su Drive è configurata e l'esito dell'ultima copia su Drive (quando, file o errore). La scheda Consumi
SHALL mostrare un riquadro "Copie del database" con l'ultima copia su R2 e su Drive e SHALL avvisare quando l'ultima
copia su R2 ha più di 8 giorni o manca.

#### Scenario: Copie regolari
- **WHEN** il direttivo apre la scheda Consumi e l'ultima copia è di domenica scorsa
- **THEN** il riquadro mostra data e peso dell'ultima copia su R2 e su Drive, senza avvisi

#### Scenario: Workflow fermo
- **WHEN** l'ultima copia su R2 ha 10 giorni
- **THEN** il riquadro avvisa che le copie non arrivano più e rimanda al workflow Copia del database

#### Scenario: Socio semplice
- **WHEN** un socio con ruolo `socio` chiama `/api/admin/copie-database`
- **THEN** la risposta è 403 "Riservato al direttivo."
