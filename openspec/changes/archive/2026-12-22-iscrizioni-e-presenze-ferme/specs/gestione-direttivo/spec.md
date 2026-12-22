## ADDED Requirements

### Requirement: Comunicazioni solo ai soci attivi
Le comunicazioni inviate dal sito SHALL NOT avere tra i destinatari i soci disattivati, né nella conferma né al momento dell'invio.

#### Scenario: Disattivato con l'email in coda
- **WHEN** un socio viene disattivato mentre la sua email è ancora in coda
- **THEN** l'email non parte

### Requirement: CSV con qualsiasi separatore
Nei CSV scaricati dal direttivo un segno da formula (`=`, `+`, `-`, `@`) dopo una virgola, un punto e virgola, una tabulazione o un a capo dentro una cella SHALL ricevere un apostrofo davanti. Fanno eccezione i numeri, come un telefono con il prefisso.

#### Scenario: File aperto con la virgola
- **WHEN** una nota contiene `ciao,=1+1` e il file si apre con la virgola come separatore
- **THEN** il foglio di calcolo mostra testo e non un risultato
