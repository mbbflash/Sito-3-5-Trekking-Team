## ADDED Requirements

### Requirement: Memoria del dispositivo piena
Se la copia di una risposta non si può salvare, il sito SHALL mostrare comunque la risposta arrivata dalla rete e MUST NOT
dire che manca la connessione.

#### Scenario: Telefono senza spazio
- **WHEN** un socio con la memoria del telefono piena apre gli eventi con la rete
- **THEN** vede gli eventi aggiornati

### Requirement: Quiz fuori dalle pagine salvate
Le pagine del quiz MUST NOT essere sostituite dalle pagine del sito quando la rete manca o è lenta.

#### Scenario: Quiz senza rete
- **WHEN** una persona con il sito installato apre l'indirizzo del quiz senza rete
- **THEN** vede l'avviso del browser e non una pagina del sito
