## MODIFIED Requirements

### Requirement: Contenuti informativi fissi
Le pagine Associazione, Convenzioni, FAQ, Contatti, Privacy e Statuto SHALL usare contenuti definiti come costanti nel codice (`DIRETTIVO`, `CONVENZIONI`, `FAQ`, testo dell'informativa e sintesi dello statuto) e SHALL richiedere un nuovo deploy per essere modificate. Ogni membro del direttivo SHALL avere nome, ruolo e, se disponibile, una foto in `public/img/direttivo/`; la pagina Associazione SHALL mostrare la foto e, se manca o non si carica, le iniziali del nome.

#### Scenario: Cambio del direttivo
- **WHEN** cambia la composizione del direttivo
- **THEN** si aggiorna la costante `DIRETTIVO` in `src/app/dati.ts`, si aggiunge l'eventuale foto in `public/img/direttivo/` e si ripubblica

#### Scenario: Membro senza foto
- **WHEN** un membro del direttivo non ha una foto, o il file non si carica
- **THEN** la sua card mostra le iniziali del nome, senza immagini rotte

#### Scenario: Link nel piè di pagina
- **WHEN** un visitatore scorre fino in fondo a qualsiasi pagina
- **THEN** trova i link "Privacy" e "Statuto" accanto ai dati legali dell'associazione
