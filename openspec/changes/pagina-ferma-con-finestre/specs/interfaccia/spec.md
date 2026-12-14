## ADDED Requirements

### Requirement: Pagina ferma con una finestra aperta
Finché una finestra copre la pagina la pagina sotto MUST NOT scorrere, né con la rotella né col dito, mentre il
contenuto della finestra SHALL restare scorrevole. Alla chiusura la pagina SHALL trovarsi dove era e, da computer, il
contenuto MUST NOT spostarsi di lato quando sparisce la barra di scorrimento. Menu a tendina e menu da telefono non
bloccano la pagina.

#### Scenario: Finestra aperta dopo aver scorso
- **WHEN** un socio scorre a metà pagina, apre una finestra e prova a scorrere la pagina
- **THEN** la pagina resta ferma e, chiusa la finestra, è ancora a metà

#### Scenario: Finestra più lunga dello schermo
- **WHEN** il contenuto di una finestra è più lungo dello schermo del telefono
- **THEN** il socio lo scorre fino in fondo senza che si muova la pagina dietro

#### Scenario: Finestre annidate
- **WHEN** sopra una finestra se ne apre un'altra e si chiude solo quella sopra
- **THEN** la pagina resta ferma finché non si chiude anche la prima

#### Scenario: Senza salto di lato
- **WHEN** da computer, con la barra di scorrimento visibile, il direttivo apre l'elenco iscritti di un'uscita
- **THEN** il contenuto della pagina dietro non si sposta di lato

#### Scenario: Menu del profilo
- **WHEN** un socio apre il menu del profilo
- **THEN** la pagina continua a scorrere
