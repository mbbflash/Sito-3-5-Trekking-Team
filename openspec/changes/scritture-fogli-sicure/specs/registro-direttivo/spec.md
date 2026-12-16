## ADDED Requirements

### Requirement: Copia sui Fogli senza schede vuote
La copia sulle schede `Sito_*` SHALL scrivere prima le righe nuove e svuotare dopo solo le righe e le colonne in più.
Se Google si ferma a metà, la scheda MUST NOT restare vuota.

#### Scenario: Errore dopo la scrittura
- **WHEN** Google scrive le righe nuove ma non risponde allo svuotamento
- **THEN** la scheda contiene la copia nuova, al massimo con qualche riga vecchia in fondo fino al giro successivo
