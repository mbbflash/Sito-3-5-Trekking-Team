## MODIFIED Requirements

### Requirement: Pubblicazione in produzione
Il Worker di produzione SHALL essere pubblicato solo dal workflow manuale **Pubblica in produzione**, lanciato da chi
gestisce il sito scrivendo `PUBBLICA` come conferma, e SHALL rispondere sui custom domain `trequintitrekking.it`
(dominio principale), `www.trequintitrekking.it`, `beta.trequintitrekking.it` e `quiz.trequintitrekking.it`.
Il workflow SHALL applicare `schema.sql` al database di produzione e SHALL NOT caricarvi `seed.sql` o altri dati finti.

#### Scenario: Conferma mancante
- **WHEN** qualcuno lancia il workflow senza scrivere `PUBBLICA`
- **THEN** il workflow si ferma prima di toccare database e Worker

#### Scenario: Primo avvio protetto
- **WHEN** il secret GitHub `SETUP_CODE_PRODUZIONE` è impostato e il sito viene pubblicato per la prima volta
- **THEN** il Worker ha già il secret `SETUP_CODE` e il primo account del direttivo si crea solo con quel codice

#### Scenario: Anteprima separata
- **WHEN** il workflow dell'anteprima pubblica il Worker `tre-quinti-trekking-anteprima`
- **THEN** l'anteprima resta solo sul suo indirizzo `workers.dev` e non prende nessun dominio di `trequintitrekking.it`

## ADDED Requirements

### Requirement: Rimando al dominio principale
Le richieste su `www.trequintitrekking.it` o `beta.trequintitrekking.it` SHALL essere rimandate a
`https://trequintitrekking.it` con lo stesso percorso e la stessa query, prima dell'avviso "sito in costruzione" e di
ogni altra rotta: 301 per GET e HEAD, 308 per gli altri metodi, con `cache-control: max-age=86400`. La destinazione
MUST essere il dominio principale fisso, mai un host preso dalla richiesta. Gli altri host SHALL NOT essere rimandati.

#### Scenario: Pagina aperta dalla beta
- **WHEN** qualcuno apre `https://beta.trequintitrekking.it/uscite/12?vista=mese`
- **THEN** riceve 301 verso `https://trequintitrekking.it/uscite/12?vista=mese`

#### Scenario: Indirizzo con www
- **WHEN** qualcuno apre `https://www.trequintitrekking.it/`
- **THEN** riceve 301 verso `https://trequintitrekking.it/`

#### Scenario: Modulo inviato dalla beta
- **WHEN** una pagina rimasta aperta sulla beta invia un POST a `/api/login`
- **THEN** riceve 308 verso lo stesso percorso sul dominio principale, senza che il POST diventi un GET

#### Scenario: Dominio principale e quiz
- **WHEN** qualcuno apre `https://trequintitrekking.it/` o `https://quiz.trequintitrekking.it/`
- **THEN** il Worker risponde senza rimando
