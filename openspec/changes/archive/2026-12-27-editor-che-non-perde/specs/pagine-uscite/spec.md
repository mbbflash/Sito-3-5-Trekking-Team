# pagine-uscite

## ADDED Requirements

### Requirement: Link conservati dall'editor
Quando si modifica un testo nell'editor, i link già presenti SHALL mantenere parole e indirizzo, compresi quelli verso pagine del sito, email e telefoni.

#### Scenario: Una parola aggiunta
- **WHEN** il direttivo aggiunge una parola a un paragrafo con il link "regolamento"
- **THEN** la bozza salvata ha ancora il link sulla parola "regolamento"

### Requirement: Limiti dichiarati dall'editor
Se una parte della pagina supera i limiti o ha un link non valido, l'editor SHALL dirlo al salvataggio e MUST NOT permettere la pubblicazione finché non è sistemata.

#### Scenario: Didascalia troppo lunga
- **WHEN** il direttivo scrive una didascalia di 203 caratteri
- **THEN** legge che gli ultimi 3 non si salvano e "Pubblica ora" resta spento

### Requirement: Pannello e pagina allineati
Ciò che si scrive nel pannello delle impostazioni SHALL comparire subito anche sulla pagina dell'editor.

#### Scenario: Descrizione di una foto
- **WHEN** il direttivo scrive la descrizione di una foto nel pannello di destra
- **THEN** la stessa descrizione compare sotto la foto
