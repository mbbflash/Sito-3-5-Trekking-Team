## ADDED Requirements

### Requirement: Worker vicino al database
Il Worker SHALL eseguire le richieste nel centro dati più vicino alla regione del database, sia in produzione sia nell'anteprima. I
file statici SHALL continuare a partire dal punto più vicino a chi li chiede.

#### Scenario: Richiesta dall'Italia
- **WHEN** un socio apre l'area soci
- **THEN** le letture del database della stessa risposta non aspettano ognuna un viaggio tra due centri dati lontani

### Requirement: Letture insieme
`/api/me` e le pagine SHALL chiedere insieme le letture che non dipendono l'una dall'altra. Un errore nel testo o nei metadati MUST NOT
impedire alla pagina di aprirsi. Un interruttore "Funzioni del sito" cambiato dal direttivo SHALL valere dalla richiesta successiva.

#### Scenario: Database che non risponde
- **WHEN** qualcuno apre una pagina e le letture del database falliscono
- **THEN** la pagina si apre con titolo e descrizione di base

#### Scenario: Interruttore spento
- **WHEN** il direttivo spegne una funzione
- **THEN** la richiesta successiva la trova spenta

### Requirement: Connettore caricato a richiesta
Il catalogo e il server del connettore per assistenti AI SHALL caricarsi alla prima richiesta che li usa e MUST NOT far parte
dell'avvio del Worker.

#### Scenario: Visitatore su un'istanza nuova
- **WHEN** la prima richiesta di un'istanza è una pagina del sito
- **THEN** gli strumenti del connettore non vengono preparati
