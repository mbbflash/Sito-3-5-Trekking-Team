## ADDED Requirements

### Requirement: Conteggi scritti al singolare e al plurale

I conteggi mostrati nel sito SHALL usare il singolare quando il numero è 1 ("1 posto libero", "1 riga del foglio non
letta") e il plurale negli altri casi.

#### Scenario: Un solo posto

- **WHEN** a un evento resta un posto
- **THEN** la scheda mostra "1 posto libero"

### Requirement: Storia del tuo anno con frecce

Nella storia animata del tuo anno le zone che portano alla schermata precedente e successiva SHALL mostrare una freccia
visibile; sulla prima schermata la freccia indietro SHALL NOT comparire.

#### Scenario: Prima schermata

- **WHEN** un socio apre la storia del suo anno
- **THEN** a destra vede la freccia per andare avanti e a sinistra nessuna freccia

### Requirement: Animazioni che si fermano

Le animazioni che segnalano qualcosa "in diretta" SHALL fermarsi dopo pochi secondi e SHALL NOT partire con "riduci
movimento" attivo.

#### Scenario: Presenze in diretta

- **WHEN** la card delle presenze è in diretta da più di quindici secondi
- **THEN** il pallino è fermo
