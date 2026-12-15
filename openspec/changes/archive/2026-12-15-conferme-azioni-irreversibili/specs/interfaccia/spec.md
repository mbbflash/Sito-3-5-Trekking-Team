## ADDED Requirements

### Requirement: Conferma delle azioni irreversibili
Ogni azione che non si può annullare (invio di email, cancellazioni, unioni, perdita di scelte salvate) SHALL
chiedere conferma con una finestra del sito, mai con `confirm()` del browser. La finestra SHALL dire cosa succede,
SHALL avere un pulsante con il verbo dell'azione e SHALL aprirsi con il focus su "Annulla"; Esc e il clic fuori
SHALL valere come Annulla.

#### Scenario: Invio per sbaglio
- **WHEN** il direttivo preme "Togli" su un'iscrizione e poi Invio
- **THEN** la finestra si chiude con Annulla e l'iscrizione resta

### Requirement: Conferma rafforzata per le azioni più pesanti
Per le email a un gruppo di persone, l'eliminazione di un'uscita con iscritti o di una pagina del sito e l'unione di
due persone il pulsante della conferma SHALL restare spento finché non si spunta "Ho controllato e so che non si può
annullare".

#### Scenario: Livello forte
- **WHEN** il direttivo vuole eliminare un'uscita con 8 iscritti
- **THEN** la finestra dice che si cancellano anche le 8 iscrizioni e "Elimina l'uscita" si accende solo dopo la spunta

#### Scenario: Modifica che manda email
- **WHEN** il direttivo salva un'uscita pubblicata con 12 iscritti dopo averne cambiato l'ora
- **THEN** prima di salvare una finestra dice che 12 persone riceveranno un'email e chiede la spunta

#### Scenario: Primo invio dell'email di accesso
- **WHEN** il direttivo preme "Invia email primo accesso" per un socio appena creato
- **THEN** una finestra chiede conferma indicando a chi parte l'email

#### Scenario: Rimettere i doppioni scartati
- **WHEN** il direttivo preme "Rimetti" sulle coppie segnate come "Non è un doppione"
- **THEN** una finestra avvisa che tutte quelle scelte si perdono

### Requirement: Esc con finestre una sopra l'altra
Con più finestre aperte una sopra l'altra Esc SHALL chiudere solo quella in cima.

#### Scenario: Conferma sopra gli iscritti
- **WHEN** il direttivo apre la conferma per togliere un'iscrizione dalla finestra Iscritti e preme Esc
- **THEN** si chiude solo la conferma e la finestra Iscritti resta aperta
