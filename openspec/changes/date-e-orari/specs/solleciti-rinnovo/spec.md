## ADDED Requirements

### Requirement: Giorni dei solleciti a Roma
I giorni trascorsi dall'ultimo sollecito e il confronto con i solleciti importati dalla vecchia app SHALL usare il giorno di Roma, anche per un sollecito registrato tra mezzanotte e le 2.

#### Scenario: Sollecito dopo mezzanotte
- **WHEN** un socio è stato sollecitato alle 00:30 del 2 dicembre (ora di Roma)
- **THEN** il 15 dicembre sono passati 13 giorni e non è ancora da sollecitare di nuovo
