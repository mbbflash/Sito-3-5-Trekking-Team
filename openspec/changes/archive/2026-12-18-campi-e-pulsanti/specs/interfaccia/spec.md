## ADDED Requirements

### Requirement: Campi riconoscibili e comodi

Campi, menu a tendina e aree di testo SHALL avere un bordo con contrasto di almeno 3:1 sul loro fondo in tutti e due
i temi e SHALL essere alti almeno 44 px. Caselle e radio SHALL misurare almeno 22 px.

#### Scenario: Modulo nel tema chiaro

- **WHEN** un visitatore apre il modulo di adesione
- **THEN** il bordo di ogni campo si distingue dal fondo bianco (almeno 3:1)

### Requirement: Pulsanti piccoli comodi al tocco

Il pulsante piccolo SHALL essere alto almeno 44 px sui dispositivi a tocco. Nelle righe di filtri SHALL avere la
stessa altezza dei menu a tendina accanto. Profilo e menu ☰ SHALL essere bersagli di almeno 44 px al tocco.

#### Scenario: Filtri dei soci

- **WHEN** un membro del direttivo apre l'elenco dei soci
- **THEN** "Reset filtri" ed "Esporta CSV" sono alti come i menu a tendina dei filtri

### Requirement: Righe che si aprono con un segno

Ogni riga che si apre (`details`) SHALL mostrare un segno che indica che si apre: il triangolo di sistema o la
freccina disegnata del sito, che gira quando la riga è aperta.

#### Scenario: Zaino del giorno dell'uscita

- **WHEN** un socio guarda "Il tuo zaino" nella bacheca
- **THEN** a destra c'è la freccina che indica che la riga si apre
