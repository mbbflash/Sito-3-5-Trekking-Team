## MODIFIED Requirements

### Requirement: Pubblicazione in produzione
Il Worker di produzione SHALL essere pubblicato solo dal workflow manuale **Pubblica in produzione**, lanciato da chi
gestisce il sito scrivendo `PUBBLICA` come conferma, e SHALL rispondere sul custom domain `beta.trequintitrekking.it`.
Il workflow SHALL aggiornare il database con le migrazioni e SHALL NOT caricarvi `seed.sql` o altri dati finti.

#### Scenario: Conferma mancante
- **WHEN** qualcuno lancia il workflow senza scrivere `PUBBLICA`
- **THEN** il workflow si ferma prima di toccare database e Worker

#### Scenario: Primo avvio protetto
- **WHEN** il secret GitHub `SETUP_CODE_PRODUZIONE` è impostato e il sito viene pubblicato per la prima volta
- **THEN** il Worker ha già il secret `SETUP_CODE` e il primo account del direttivo si crea solo con quel codice

#### Scenario: Anteprima separata
- **WHEN** il workflow dell'anteprima pubblica il Worker `tre-quinti-trekking-anteprima`
- **THEN** l'anteprima resta solo sul suo indirizzo `workers.dev` e non prende `beta.trequintitrekking.it`

## ADDED Requirements

### Requirement: Migrazioni alla pubblicazione
Prima del deploy il workflow **Pubblica in produzione** SHALL applicare le migrazioni di `migrations/` non ancora
applicate, prima al database di anteprima e poi a quello di produzione, e SHALL fermarsi senza pubblicare se una
migrazione fallisce.

#### Scenario: Migrazione nuova
- **WHEN** su `main` c'è una migrazione mai applicata e qualcuno lancia la pubblicazione
- **THEN** il workflow la applica una volta al database di anteprima, poi a quello di produzione, e solo dopo pubblica il Worker

#### Scenario: Migrazione che fallisce
- **WHEN** una migrazione dà errore sul database di anteprima o di produzione
- **THEN** il workflow si ferma, la migrazione non risulta applicata e il Worker di produzione resta quello di prima

#### Scenario: Nessuna migrazione nuova
- **WHEN** tutte le migrazioni sono già state applicate
- **THEN** il workflow non esegue SQL sui database e prosegue con il deploy
