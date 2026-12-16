## ADDED Requirements

### Requirement: Copia della richiesta nel foglio senza doppioni
La copia di una richiesta di adesione nel foglio delle risposte MUST NOT partire mentre un'altra copia della stessa
richiesta è in corso. Dopo un tentativo non riuscito, il sistema SHALL controllare se la riga con la stessa data e
email è già nel foglio e in quel caso MUST NOT scriverla di nuovo.

#### Scenario: Riprova premuto durante la sincronizzazione
- **WHEN** il direttivo preme "Riprova" mentre la stessa richiesta si sta copiando
- **THEN** il foglio riceve una sola riga

#### Scenario: Risposta di Google persa
- **WHEN** Google ha scritto la riga ma la risposta non è arrivata e la copia viene ritentata
- **THEN** il foglio non riceve una seconda riga e la richiesta risulta copiata
