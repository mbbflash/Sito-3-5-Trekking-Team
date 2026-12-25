## ADDED Requirements

### Requirement: Azioni esterne dei workflow fissate
Ogni azione esterna usata in `.github/workflows/` SHALL essere fissata all'impronta completa del commit, con accanto un
commento che dice la versione. Un aggiornamento SHALL usare versioni uscite da almeno 3 giorni e SHALL passare da una
change, perché i workflow sono una zona sensibile.

#### Scenario: Azione aggiornata
- **WHEN** una PR porta un'azione a una versione nuova
- **THEN** la riga `uses:` contiene l'impronta di 40 caratteri del commit e il commento con la versione, per esempio `# v7.0.1`

#### Scenario: Etichetta al posto dell'impronta
- **WHEN** una riga `uses:` di un'azione esterna indica un'etichetta o un branch, come `@v7` o `@main`
- **THEN** la PR va corretta prima del merge
