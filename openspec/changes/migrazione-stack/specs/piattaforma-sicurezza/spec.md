# Spec Delta

## MODIFIED Requirements

### Requirement: Infrastruttura
L'applicazione SHALL girare come un singolo Cloudflare Worker con database D1 (binding `DB`), bucket R2 (binding `FOTO`) e interfaccia servita come assets statici con fallback all'applicazione per ogni percorso che non sia `/api/*`, `/foto/*`, `/calendario.ics` o un file esistente. Il deploy SHALL avvenire con `wrangler deploy` solo dopo che controllo dei tipi, lint, test automatici e validazione delle spec sono passati.

#### Scenario: Bucket foto assente
- **WHEN** il binding `FOTO` non è configurato
- **THEN** il caricamento foto risponde con un errore esplicito e il resto del sito funziona

#### Scenario: Test falliti
- **WHEN** un test automatico fallisce su una PR
- **THEN** la PR risulta non pronta e il deploy non va fatto

#### Scenario: API inesistente
- **WHEN** si chiama `/api/qualcosa-che-non-esiste`
- **THEN** la risposta è un JSON 404 e non la pagina dell'applicazione
