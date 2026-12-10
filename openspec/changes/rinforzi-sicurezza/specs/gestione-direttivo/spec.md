## ADDED Requirements

### Requirement: CSV senza formule
Nel CSV degli iscritti ogni cella che inizia con `=`, `+`, `-`, `@`, tabulazione o ritorno a capo SHALL ricevere un apostrofo davanti, così un foglio di calcolo non la interpreta come formula. Fanno eccezione le celle fatte solo di cifre, spazi, parentesi e punti con un segno iniziale, come un telefono `+39 333 1234567`.

#### Scenario: Nota che sembra una formula
- **WHEN** un ospite scrive nelle note `=HYPERLINK("http://esempio.it")` e il direttivo scarica il CSV
- **THEN** la cella contiene `'=HYPERLINK("http://esempio.it")` e Excel la mostra come testo

#### Scenario: Telefono internazionale
- **WHEN** un iscritto ha telefono `+39 333 1234567`
- **THEN** la cella resta `+39 333 1234567`
