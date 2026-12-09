## MODIFIED Requirements

### Requirement: Organizzazione del pannello
Per un utente con ruolo `direttivo` l'area soci SHALL mostrare un interruttore "Area soci / Direttivo". In modalità Direttivo SHALL mostrare quattro schede: Richieste, Soci, Uscite e pagine, Bacheca e documenti; il nuovo frontend SHALL mostrare anche una quinta scheda, Consumi. La scheda Richieste SHALL mostrare le richieste di adesione e, sotto, le proposte di uscita dei soci. Il pannello SHALL NOT essere mostrato agli utenti con ruolo `socio`.

#### Scenario: Passaggio al pannello
- **WHEN** un membro del direttivo preme "Direttivo" nell'interruttore
- **THEN** compaiono le schede Richieste, Soci, Uscite e pagine, Bacheca e documenti, con Richieste selezionata

#### Scenario: Scheda Consumi nel nuovo frontend
- **WHEN** un membro del direttivo apre il pannello in `/nuovo/area/direttivo`
- **THEN** dopo Bacheca e documenti compare la scheda Consumi

#### Scenario: Proposte dei soci
- **WHEN** un membro del direttivo apre la scheda Richieste
- **THEN** sotto le richieste di adesione compare la sezione "Proposte di uscita dei soci"

#### Scenario: Socio semplice
- **WHEN** un utente con ruolo `socio` è nell'area soci
- **THEN** l'interruttore e le schede del direttivo non sono visibili

## ADDED Requirements

### Requirement: Consumi rispetto ai limiti gratuiti
`GET /api/admin/consumi` SHALL restituire, per l'intero account Cloudflare, uso, quota gratuita e percentuale di: richieste Workers e righe D1 lette e scritte di oggi (UTC), spazio D1 e R2, operazioni R2 di classe A e B del mese (UTC). I dati SHALL arrivare dalla GraphQL Analytics API con i secret `CF_ANALYTICS_TOKEN` e `CF_ACCOUNT_ID` e SHALL essere riusati per 15 minuti. Il token SHALL NOT arrivare al browser.

#### Scenario: Secret mancanti
- **WHEN** il direttivo apre la scheda Consumi e `CF_ANALYTICS_TOKEN` o `CF_ACCOUNT_ID` non sono impostati
- **THEN** la rotta risponde `{ "configurato": false }` e la scheda spiega dove impostarli, senza errori nel resto del pannello

#### Scenario: Consumi letti
- **WHEN** i secret sono impostati e Cloudflare risponde
- **THEN** la scheda mostra per ogni voce uso, quota gratuita e percentuale, con l'ora dell'ultimo aggiornamento

#### Scenario: Cloudflare non risponde
- **WHEN** la GraphQL Analytics API restituisce un errore
- **THEN** la rotta risponde con `configurato: true` e un messaggio d'errore leggibile, e la scheda lo mostra

#### Scenario: Socio semplice
- **WHEN** un socio con ruolo `socio` chiama `/api/admin/consumi`
- **THEN** la risposta è 403 "Riservato al direttivo."

### Requirement: Scheda Consumi
La scheda Consumi del direttivo SHALL mostrare ogni voce di `/api/admin/consumi` con una barra e la percentuale, SHALL evidenziare le voci oltre l'80% e SHALL indicare l'ora dell'ultimo aggiornamento.

#### Scenario: Voce oltre l'80%
- **WHEN** le righe D1 lette oggi sono 4,5 milioni su 5
- **THEN** la voce è evidenziata come vicina al limite
