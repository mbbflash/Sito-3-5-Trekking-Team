## ADDED Requirements

### Requirement: Titoli e righe con misure fisse

Nell'area soci e direttivo i titoli delle schede SHALL avere tutti la stessa misura. Il testo lungo (paragrafi delle
schede, domande frequenti, privacy e statuto) SHALL stare in una colonna di lettura e non superare circa 80 caratteri
per riga.

#### Scenario: Schede del direttivo

- **WHEN** un membro del direttivo apre Pagine del sito
- **THEN** "Pagine del sito" e "Menu del sito" hanno la stessa misura dei titoli delle altre schede dell'area

#### Scenario: Domande frequenti da computer

- **WHEN** un visitatore apre le domande frequenti su uno schermo largo
- **THEN** le risposte stanno in una colonna e non occupano tutta la larghezza

### Requirement: Indice della privacy

L'informativa privacy SHALL avere in testa un indice delle sezioni; ogni voce SHALL portare alla sua sezione.

#### Scenario: Salto a una sezione

- **WHEN** un visitatore tocca "I tuoi diritti" nell'indice
- **THEN** la pagina scorre fino alla sezione "I tuoi diritti"

### Requirement: Numeri con il punto delle migliaia

Metri e chilometri mostrati nel sito SHALL avere il punto delle migliaia anche sotto 10.000.

#### Scenario: Dislivello di un evento

- **WHEN** un evento ha 1250 metri di dislivello
- **THEN** la scheda mostra "1.250 m D+"
