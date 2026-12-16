## ADDED Requirements

### Requirement: File .ics valido
Ogni file .ics del sito SHALL seguire RFC 5545: righe piegate a 75 byte senza spezzare le lettere accentate, nessun a capo nei testi se non come `\n`, definizione del fuso Europe/Rome usato da `DTSTART` e `DTEND`, e `SEQUENCE` più alta nei file generati dopo, così che una modifica o un annullamento aggiornino l'evento già salvato. La fine di un evento con l'ora SHALL cadere nello stesso giorno e dopo l'inizio.

#### Scenario: Titolo con a capo e luogo lungo
- **WHEN** un'uscita ha un a capo nel titolo e un luogo di 180 caratteri
- **THEN** nessuna riga del file supera 75 byte e ricucendo le righe si ritrovano titolo e luogo interi

#### Scenario: Ritrovo a tarda sera
- **WHEN** il ritrovo è alle 23:30
- **THEN** la fine è alle 23:59 dello stesso giorno
