## ADDED Requirements

### Requirement: Pubblicazione in produzione
Il Worker di produzione SHALL essere pubblicato solo dal workflow manuale **Pubblica in produzione**, lanciato da chi
gestisce il sito scrivendo `PUBBLICA` come conferma, e SHALL rispondere sul custom domain `beta.trequintitrekking.it`.
Il workflow SHALL applicare `schema.sql` al database di produzione e SHALL NOT caricarvi `seed.sql` o altri dati finti.

#### Scenario: Conferma mancante
- **WHEN** qualcuno lancia il workflow senza scrivere `PUBBLICA`
- **THEN** il workflow si ferma prima di toccare database e Worker

#### Scenario: Primo avvio protetto
- **WHEN** il secret GitHub `SETUP_CODE_PRODUZIONE` è impostato e il sito viene pubblicato per la prima volta
- **THEN** il Worker ha già il secret `SETUP_CODE` e il primo account del direttivo si crea solo con quel codice

#### Scenario: Anteprima separata
- **WHEN** il workflow dell'anteprima pubblica il Worker `tre-quinti-trekking-anteprima`
- **THEN** l'anteprima resta solo sul suo indirizzo `workers.dev` e non prende `beta.trequintitrekking.it`
