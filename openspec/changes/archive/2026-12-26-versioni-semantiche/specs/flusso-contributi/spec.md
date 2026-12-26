## ADDED Requirements

### Requirement: Changelog delle versioni
`CHANGELOG.md` SHALL elencare tutte le versioni pubblicate, dalla più recente, con data, una riga di riassunto e le modifiche
divise in Novità, Correzioni e miglioramenti e Dietro le quinte. Ogni modifica SHALL avere la PR, o il commit se è precedente
alle PR, e il nome GitHub di chi l'ha creata, ricavato dalla PR. Il changelog MUST NOT contenere nomi veri, email, dati dei
soci o dettagli sulle falle di sicurezza corrette.

#### Scenario: Chi ha fatto una funzione
- **WHEN** qualcuno cerca nel changelog una funzione del sito
- **THEN** legge in che versione è uscita, quando, il link alla PR e il nome GitHub di chi l'ha creata

### Requirement: Versioni nel README
Il README SHALL riportare una riga per ogni versione, uguale al changelog, con data, riassunto e autori: le ultime 5 in
vista e le altre in un riquadro chiuso.

#### Scenario: README non aggiornato
- **WHEN** le versioni nel README non coincidono con il changelog
- **THEN** `npm run check` fallisce

### Requirement: Preparazione di una versione
Il comando `npm run versione` SHALL raccogliere le PR con codice unite dall'ultima versione pubblicata e scriverle nel
changelog con titolo e autore. Quando ogni voce è in un gruppo e c'è il riassunto SHALL assegnare il numero: il secondo
sale se c'è almeno una novità, altrimenti sale il terzo. Il primo SHALL salire solo su richiesta esplicita. Le PR normali
MUST NOT toccare il changelog, così non vanno in conflitto tra loro.

#### Scenario: Solo correzioni
- **WHEN** l'ultima versione è la 1.18.3 e le PR nuove sono tutte correzioni
- **THEN** la versione preparata è la 1.18.4

#### Scenario: Almeno una novità
- **WHEN** l'ultima versione è la 1.18.3 e una delle PR nuove è una novità
- **THEN** la versione preparata è la 1.19.0

#### Scenario: PR arrivata nel frattempo
- **WHEN** il comando viene rilanciato dopo il merge di un'altra PR e la versione preparata non è ancora uscita
- **THEN** la PR si aggiunge alla stessa versione e il numero viene ricalcolato
