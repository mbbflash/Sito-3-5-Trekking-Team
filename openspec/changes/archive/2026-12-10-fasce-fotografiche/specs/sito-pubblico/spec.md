## ADDED Requirements

### Requirement: Fasce fotografiche
La home SHALL avere due fasce fotografiche a tutta larghezza tra le sezioni, e le pagine Uscite, Convenzioni, FAQ
e Contatti SHALL avere in alto un'intestazione con foto e titolo, come nel vecchio sito. Se una foto manca, la
pagina SHALL mostrare la grafica di riserva senza errori visibili.

#### Scenario: Home da computer
- **WHEN** un visitatore apre la home su uno schermo largo
- **THEN** vede la foto grande in alto e, scorrendo, due fasce fotografiche tra le sezioni

#### Scenario: Intestazione di una pagina
- **WHEN** un visitatore apre Convenzioni
- **THEN** in alto vede il titolo della pagina sopra una foto con la velatura scura

#### Scenario: Foto mancante
- **WHEN** il file di una fascia non esiste in `public/img/`
- **THEN** la fascia o l'intestazione usa la grafica di riserva e la console non mostra errori dell'applicazione

### Requirement: Peso delle foto
Le foto delle fasce SHALL essere file statici in `public/img/` in due larghezze (800 e 1600 px), scelte dal browser
in base allo schermo; le fasce sotto la piega SHALL essere caricate solo quando servono.

#### Scenario: Home da telefono
- **WHEN** un visitatore apre la home su un telefono
- **THEN** il browser scarica le fasce nella versione a 800 px e solo quando ci si avvicina scorrendo
