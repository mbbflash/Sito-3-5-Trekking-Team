## ADDED Requirements

### Requirement: Testi sicuri e aggiunta in fondo nel foglio Wrapped
Il sistema SHALL scrivere nel foglio Wrapped nome del socio e titolo dell'uscita come testo, così che un valore che
inizia con `=`, `+` o `-` non diventi una formula. Le righe nuove SHALL essere aggiunte in fondo dal foglio stesso, in
modo che due scritture vicine non si sovrascrivano.

#### Scenario: Nome che sembra una formula
- **WHEN** un socio presente ha un nome che inizia con `=`
- **THEN** il foglio riceve quel nome come testo e non come formula

#### Scenario: Due uscite messe a posto insieme
- **WHEN** il direttivo mette a posto le presenze di due uscite nello stesso momento
- **THEN** il foglio riceve le righe di entrambe, senza che una copra l'altra

### Requirement: Escursioni nuove dal Wrapped per data e titolo
Applicando le differenze del foglio Wrapped, le escursioni che sul sito non esistono SHALL essere create una per ogni
coppia di data e titolo.

#### Scenario: Due escursioni nello stesso giorno
- **WHEN** il foglio ha due escursioni diverse nello stesso giorno che il sito non conosce e il direttivo le porta sul sito
- **THEN** il sito crea due eventi, ognuno con i suoi presenti e i suoi numeri
