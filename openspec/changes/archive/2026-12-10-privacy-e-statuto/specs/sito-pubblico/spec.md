## MODIFIED Requirements

### Requirement: Contenuti informativi fissi
Le pagine Associazione, Convenzioni, FAQ, Contatti, Privacy e Statuto SHALL usare contenuti definiti come costanti nel codice (`DIRETTIVO`, `CONVENZIONI`, `FAQ`, testo dell'informativa e sintesi dello statuto) e SHALL richiedere un nuovo deploy per essere modificate.

#### Scenario: Cambio del direttivo
- **WHEN** cambia la composizione del direttivo
- **THEN** si aggiorna la costante `DIRETTIVO` in `src/pagina.html` e si ripubblica

#### Scenario: Link nel piè di pagina
- **WHEN** un visitatore scorre fino in fondo a qualsiasi pagina
- **THEN** trova i link "Privacy" e "Statuto" accanto ai dati legali dell'associazione
