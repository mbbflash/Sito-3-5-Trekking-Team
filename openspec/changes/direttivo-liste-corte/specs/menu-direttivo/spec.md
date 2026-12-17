## ADDED Requirements

### Requirement: Uscite senza doppioni
Nella pagina Uscite del direttivo ogni uscita SHALL comparire una volta sola: la prossima uscita solo nel riquadro in evidenza, le altre nell'elenco. Un'uscita dell'elenco o in evidenza con le presenze da segnare SHALL avere il pulsante "Segna le presenze" al posto di "Iscritti"; il riquadro "Presenze da segnare" SHALL elencare solo le uscite che non sono già nella pagina.

#### Scenario: Prossima uscita di oggi con presenze da segnare
- **WHEN** l'uscita di oggi ha le presenze ancora da segnare
- **THEN** compare solo nel riquadro della prossima uscita, con il pulsante "Segna le presenze"

### Requirement: Elenchi corti
Gli elenchi del direttivo con più di 10 righe (uscite, soci, tabelle delle statistiche, registro) SHALL mostrare le prime 10 righe e un pulsante "Mostra tutto" con il numero totale. Da telefono ogni socio SHALL essere una riga compatta con nome e tessera, con "Dettagli" che apre il resto.

#### Scenario: Molti soci
- **WHEN** l'elenco filtrato ha 25 soci
- **THEN** se ne vedono 10 e il pulsante "Mostra tutto (25 soci)"
