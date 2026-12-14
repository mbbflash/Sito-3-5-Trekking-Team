## ADDED Requirements

### Requirement: App aperta o installata dalla beta
Su `beta.trequintitrekking.it` l'indirizzo `/sw.js` SHALL restituire, senza rimando, un service worker che si attiva
subito, svuota le cache del sito, si cancella e porta le schede aperte sulla stessa pagina del dominio principale.
Così chi aveva aperto o installato la beta non resta con una copia vecchia del sito.

#### Scenario: Aggiornamento del service worker della beta
- **WHEN** il browser controlla gli aggiornamenti di `https://beta.trequintitrekking.it/sw.js`
- **THEN** riceve con stato 200 uno script JavaScript che cancella le cache e la propria registrazione

#### Scenario: Service worker del dominio principale
- **WHEN** il browser chiede `https://trequintitrekking.it/sw.js`
- **THEN** riceve il service worker normale del sito
