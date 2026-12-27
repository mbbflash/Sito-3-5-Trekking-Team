## ADDED Requirements

### Requirement: Telefono approvato in attesa del foglio
Un numero di telefono approvato dal direttivo SHALL restare quello del sito finché non è scritto nel foglio soci, anche se nel frattempo la sincronizzazione legge dal foglio il numero vecchio.

#### Scenario: Scrittura nel foglio non riuscita
- **WHEN** il direttivo approva un numero e la scrittura nel foglio non riesce
- **THEN** il sito mostra il numero approvato e lo scrive nel foglio appena possibile

### Requirement: Socio nuovo insieme alla sua riga
La creazione di un socio dal pannello e la riga da scrivere nel foglio soci SHALL avvenire insieme: se una non riesce non avviene nemmeno l'altra.

#### Scenario: Errore durante la creazione
- **WHEN** la riga per il foglio non si salva
- **THEN** il socio non viene creato e il direttivo può riprovare
