## ADDED Requirements

### Requirement: Giri orari separati
Il Worker SHALL fare ogni ora due esecuzioni distinte, una per scadenze ed email e una per i fogli Google. L'errore di un passo MUST NOT fermare i passi successivi. In un'esecuzione l'accesso a Google per gli stessi permessi SHALL essere chiesto una volta sola.

#### Scenario: Foglio soci non raggiungibile
- **WHEN** nel giro dei fogli la lettura del foglio soci fallisce
- **THEN** i fogli delle uscite, la copia per la vecchia app e il Wrapped vengono aggiornati lo stesso

#### Scenario: Tanti fogli da aggiornare
- **WHEN** nella stessa ora ci sono sei uscite da aggiornare e trenta email in coda
- **THEN** partono tutte e trenta le email

### Requirement: Log e tracce del Worker
Log e tracce di Cloudflare SHALL essere accesi. Ogni giro programmato SHALL scrivere una riga con i suoi passi, la durata e l'esito di ognuno. I log MUST NOT contenere nomi, contatti o altri dati dei soci.

#### Scenario: Capire cosa rallenta
- **WHEN** chi cura il sito apre i log del giro dei fogli
- **THEN** vede quanto è durato ogni passo e quale non è riuscito
