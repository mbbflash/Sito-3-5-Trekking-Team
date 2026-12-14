## MODIFIED Requirements

### Requirement: Iscritti a un'uscita
Il direttivo SHALL poter vedere gli iscritti di un'uscita (soci e ospiti, con contatti, auto, posti, note, uscite fatte e, per i soci, stato della tessera, avatar o iniziali, zona di partenza e contatto di emergenza quando il socio li ha indicati), eliminare singole iscrizioni e scaricare l'elenco in CSV (separatore `;`, BOM UTF-8) con le colonne Parto da, Contatto di emergenza, Telefono emergenza, Confermato, Nota direttivo e Stato.

#### Scenario: Esportazione
- **WHEN** il direttivo preme "Scarica CSV"
- **THEN** scarica `iscritti-<data>.csv` apribile in Excel, con conferme e note del direttivo

#### Scenario: Contatto di emergenza nell'elenco
- **WHEN** un socio iscritto ha indicato un contatto di emergenza
- **THEN** nell'elenco iscritti accanto al socio compaiono nome e telefono del contatto, con il pulsante per chiamarlo, e le stesse informazioni sono nel CSV

#### Scenario: Ospite
- **WHEN** nell'elenco c'è un ospite
- **THEN** le colonne Parto da e contatto di emergenza restano vuote

### Requirement: Scheda del socio per il direttivo
Al clic sul nome di un socio il pannello SHALL aprire una scheda con i dati del socio, lo stato e la scadenza della tessera, i pulsanti Chiama, WhatsApp, Telegram ed Email quando il contatto c'è, il contatto di emergenza con il pulsante Chiama quando il socio l'ha indicato, il curriculum delle uscite, le spunte della tessera cartacea, la nota interna, il pannello dei solleciti, il ritrovo abituale e il passaggio abituale. Esc SHALL chiudere la scheda.

#### Scenario: Numero di telefono italiano
- **WHEN** il socio ha un cellulare di 10 cifre che inizia con 3, senza prefisso internazionale
- **THEN** i collegamenti WhatsApp e Telegram usano il numero con prefisso 39

#### Scenario: Numero non utilizzabile
- **WHEN** il numero, tolti spazi e simboli, ha meno di 8 cifre
- **THEN** i pulsanti WhatsApp e Telegram non vengono mostrati

#### Scenario: Curriculum
- **WHEN** il direttivo apre la scheda di un socio che ha fatto 7 uscite sul sito, una delle quali poi annullata
- **THEN** il curriculum elenca 6 uscite con data e titolo

#### Scenario: Contatto di emergenza nella scheda
- **WHEN** il direttivo apre la scheda di un socio che ha indicato un contatto di emergenza
- **THEN** vede nome e telefono del contatto con il pulsante Chiama

## ADDED Requirements

### Requirement: Richieste sui dati personali nel pannello
La scheda Richieste del direttivo SHALL mostrare, sotto le richieste di adesione e sopra le proposte di uscita, la sezione "Richieste sui dati personali" con nome del socio, tipo, testo e data di ogni richiesta da gestire, e il pulsante "Segna come gestita". La cancellazione o la correzione dei dati restano operazioni del direttivo, che decide anche cosa va conservato per legge.

#### Scenario: Richiesta da gestire
- **WHEN** un socio ha inviato una richiesta di cancellazione
- **THEN** nella scheda Richieste compare la sezione "Richieste sui dati personali" con nome, tipo "Cancellazione", testo e data

#### Scenario: Richiesta gestita
- **WHEN** un membro del direttivo preme "Segna come gestita"
- **THEN** la richiesta sparisce da quelle da gestire, per il direttivo e nel Profilo del socio
