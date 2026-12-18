## MODIFIED Requirements

### Requirement: Accesso riservato
Tutte le API sotto `/api/admin/` SHALL richiedere un utente autenticato con ruolo `direttivo`: senza sessione valida SHALL rispondere 401 "Accesso richiesto.", con la password temporanea ancora da cambiare 403, agli altri soci 403 "Riservato al direttivo.". Il controllo MUST valere per ogni rotta sotto `/api/admin/`, indipendentemente dal punto del Worker in cui è registrata, e anche per le chiamate interne del connettore per assistenti AI.

#### Scenario: Socio semplice
- **WHEN** un socio con ruolo `socio` chiama `/api/admin/soci`
- **THEN** la risposta è 403 "Riservato al direttivo."

#### Scenario: Senza sessione
- **WHEN** qualcuno senza sessione chiama `/api/admin/richieste/1/ricevuta`
- **THEN** la risposta è 401 "Accesso richiesto."

#### Scenario: Rotta registrata prima del login
- **WHEN** una rotta del pannello è registrata nel Worker prima del login obbligatorio e un socio la chiama
- **THEN** la risposta è 403 "Riservato al direttivo." senza che la rotta faccia controlli propri
