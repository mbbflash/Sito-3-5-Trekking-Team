## ADDED Requirements

### Requirement: Eliminazione di un'uscita senza avvisi
La finestra che conferma l'eliminazione di un'uscita con iscritti SHALL dire che nessuno riceve un'email e SHALL
suggerire di segnarla prima come annullata.

#### Scenario: Uscita con iscritti
- **WHEN** il direttivo preme "Elimina" su un'uscita con 8 iscritti
- **THEN** la finestra dice che nessuno riceve un'email e che, se l'uscita salta, va prima segnata come annullata

### Requirement: Prossima uscita nel giorno di Roma
La prossima uscita in evidenza e i giorni che mancano SHALL essere calcolati con la data di Roma, qualunque sia il fuso
del dispositivo.

#### Scenario: Dispositivo in un altro fuso
- **WHEN** a Roma è già il 2 luglio e il dispositivo segna ancora il 1º luglio
- **THEN** un'uscita del 2 luglio risulta di oggi
