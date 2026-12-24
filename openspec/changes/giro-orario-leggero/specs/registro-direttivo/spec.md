## MODIFIED Requirements

### Requirement: Copia sui Fogli Google
Con `FOGLIO_DIRETTIVO_ID` impostato, il sistema SHALL copiare tessere cartacee, note, solleciti, conferme e disdette e registro nel foglio della vecchia app, in schede con prefisso `Sito_` e le colonne della vecchia app, entro pochi secondi da ogni modifica del direttivo. La copia MUST NOT toccare le altre schede né essere riletta dal sito. Un errore di Google MUST NOT annullare il salvataggio.

#### Scenario: Nota salvata
- **WHEN** il direttivo salva la nota di un socio e il foglio è raggiungibile
- **THEN** entro un minuto la scheda `Sito_Note` contiene la nota con chi e quando

#### Scenario: Google non risponde
- **WHEN** la copia fallisce
- **THEN** la nota resta salvata nel sito, la scheda Foglio soci mostra l'ora dell'ultima copia riuscita e la copia viene ritentata entro un'ora

## ADDED Requirements

### Requirement: Copia oraria solo se serve
Ogni ora il sistema SHALL controllare se i dati della copia sui Fogli sono cambiati dall'ultima copia riuscita e riscriverli solo in quel caso. Anche senza cambiamenti SHALL riscrivere tutto almeno una volta al giorno.

#### Scenario: Niente di nuovo
- **WHEN** passa il giro orario e i dati sono gli stessi dell'ultima copia, fatta due ore fa
- **THEN** il sito non chiama Google e l'ora dell'ultima copia resta quella

#### Scenario: Cella corretta a mano
- **WHEN** qualcuno cambia una cella in una scheda `Sito_` e nel sito non cambia niente
- **THEN** entro un giorno la cella torna come nel sito
