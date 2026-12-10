## ADDED Requirements

### Requirement: Protezione con password durante la beta
Quando i secret `BETA_UTENTE` e `BETA_PASSWORD` del Worker sono entrambi impostati, il Worker SHALL chiedere
nome utente e password con HTTP Basic su ogni indirizzo, API e calendario compresi, tranne `/img/`, `/fonts/` e
`/manifest.webmanifest`. Il confronto delle credenziali MUST avvenire in tempo costante. Senza i secret il sito
SHALL comportarsi come prima. I valori MUST NOT comparire nel codice o nella repo.

#### Scenario: Protezione spenta
- **WHEN** i secret non sono impostati
- **THEN** le pagine e le API rispondono come prima, senza chiedere credenziali

#### Scenario: Visita senza credenziali
- **WHEN** la protezione è attiva e qualcuno apre una pagina o chiama un'API senza credenziali
- **THEN** il Worker risponde 401 con `WWW-Authenticate: Basic` e non mostra contenuti

#### Scenario: Credenziali sbagliate
- **WHEN** la protezione è attiva e nome o password non coincidono
- **THEN** il Worker risponde 401

#### Scenario: Credenziali giuste
- **WHEN** la protezione è attiva e nome e password coincidono
- **THEN** la richiesta prosegue normalmente e la risposta ha `x-robots-tag: noindex`

#### Scenario: Risorse libere
- **WHEN** la protezione è attiva e il browser chiede `/manifest.webmanifest`, un file in `/img/` o in `/fonts/`
- **THEN** il file viene servito senza credenziali
