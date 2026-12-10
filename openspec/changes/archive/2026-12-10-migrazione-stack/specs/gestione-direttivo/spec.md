# Spec Delta

## MODIFIED Requirements

### Requirement: Organizzazione del pannello
Per un utente con ruolo `direttivo` l'area soci SHALL mostrare un interruttore "Area soci / Direttivo". In modalità Direttivo SHALL mostrare le schede Richieste, Soci, Uscite e pagine, Bacheca e documenti e, dopo queste, la scheda Consumi. La scheda Richieste SHALL mostrare le richieste di adesione e, sotto, le proposte di uscita dei soci. Il pannello SHALL NOT essere mostrato agli utenti con ruolo `socio`.

#### Scenario: Passaggio al pannello
- **WHEN** un membro del direttivo preme "Direttivo" nell'interruttore
- **THEN** compaiono le schede Richieste, Soci, Uscite e pagine, Bacheca e documenti, con Richieste selezionata

#### Scenario: Scheda Consumi nel nuovo frontend
- **WHEN** un membro del direttivo apre il pannello in `/area/direttivo`
- **THEN** dopo Bacheca e documenti compare la scheda Consumi

#### Scenario: Proposte dei soci
- **WHEN** un membro del direttivo apre la scheda Richieste
- **THEN** sotto le richieste di adesione compare la sezione "Proposte di uscita dei soci"

#### Scenario: Socio semplice
- **WHEN** un utente con ruolo `socio` è nell'area soci
- **THEN** l'interruttore e le schede del direttivo non sono visibili
