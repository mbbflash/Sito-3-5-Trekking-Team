# ricevute Specification

## Purpose

Le ricevute di donazione e di quota emesse dal direttivo, con il loro PDF.

## Requirements

### Requirement: Motivo dell'errore nelle ricevute
Quando il server rifiuta una ricevuta il pannello SHALL mostrare il suo motivo; "Serve la connessione" SHALL comparire solo se il server non risponde.

#### Scenario: Codice fiscale sbagliato
- **WHEN** il direttivo chiede l'anteprima con un codice fiscale sbagliato
- **THEN** sotto il campo legge che il codice fiscale non è valido

### Requirement: Nomi stranieri nei PDF
Una lettera con un segno che il carattere del PDF non ha SHALL essere scritta senza il segno, mai come punto interrogativo.

#### Scenario: Nome polacco
- **WHEN** si emette una ricevuta a nome "Łukasz"
- **THEN** nel PDF si legge "Lukasz"
