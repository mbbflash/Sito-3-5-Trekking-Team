## Purpose

Copie di sicurezza del foglio soci e delle risposte del modulo di iscrizione, fatte dal sito prima di ogni sua scrittura in quei fogli, per poter tornare indietro se una scrittura fa danni. Le copie hanno una durata limitata perché contengono i dati di tutti i soci.

## ADDED Requirements

### Requirement: Backup prima di ogni scrittura
Prima di scrivere nel foglio soci o nelle risposte del modulo una modifica approvata (socio nuovo o telefono), il sito SHALL fare una copia completa di ciascuno dei due file (una sola se sono lo stesso file), con formule e formattazione, nella sottocartella "Foglio soci" della cartella di backup del Drive condiviso. Basta una copia per giro di scritture. Il nome SHALL contenere data, ora e titolo del file e MUST NOT contenere dati dei soci.

#### Scenario: Socio nuovo approvato
- **WHEN** il direttivo approva una richiesta di adesione e il sito sta per scrivere il numero di tessera e la riga nel Libro Soci
- **THEN** nella cartella "Foglio soci" del Drive condiviso compare prima una copia del foglio soci e, se è un file diverso, una delle risposte del modulo

#### Scenario: Richiesta appena inviata dal modulo
- **WHEN** un visitatore invia il modulo "Diventa socio" e il sito aggiunge la sua riga in fondo alle risposte
- **THEN** non viene fatta nessuna copia

### Requirement: Nessuna scrittura senza backup
Se la cartella di backup non è configurata o la copia non riesce, il sito MUST NOT scrivere nulla nel foglio soci né nelle risposte del modulo. Le modifiche SHALL restare approvate con il motivo ("backup non configurato" o "backup non riuscito") ed essere ritentate alla sincronizzazione successiva.

#### Scenario: Copia non riuscita
- **WHEN** Google rifiuta la copia del foglio soci
- **THEN** né il foglio soci né le risposte del modulo cambiano, e nella scheda Foglio soci la modifica resta aperta con la nota "backup non riuscito"

### Requirement: Durata delle copie
Il sito SHALL tenere tutte le copie degli ultimi 60 giorni e, tra 60 giorni e 24 mesi, solo la più recente di ogni mese. La pulizia notturna SHALL spostare le altre nel cestino del Drive condiviso. Il sito MUST toccare solo le copie che ha creato lui nella sottocartella "Foglio soci".

#### Scenario: Copie di tre mesi fa
- **WHEN** la pulizia notturna trova cinque copie dello stesso mese di tre mesi prima
- **THEN** resta solo la più recente di quel mese e le altre quattro vanno nel cestino

#### Scenario: File messo a mano nella cartella
- **WHEN** nella sottocartella "Foglio soci" c'è un file caricato da una persona
- **THEN** la pulizia notturna non lo tocca
