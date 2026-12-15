## ADDED Requirements

### Requirement: Contatto per il giorno dell'uscita
Nel percorso dell'uscita il direttivo SHALL poter scrivere e cancellare un contatto per il giorno dell'uscita (al
massimo 120 caratteri, per esempio nome e telefono). Il contatto SHALL arrivare solo agli iscritti, nella scheda del
giorno, e SHALL NOT comparire in elenco pubblico, calendari, pagine pubbliche o email. Un salvataggio senza il campo
SHALL lasciarlo com'era.

#### Scenario: Contatto salvato
- **WHEN** il direttivo scrive il contatto e salva l'uscita
- **THEN** riaprendo l'uscita il contatto c'è, e `GET /api/eventi` non lo contiene

#### Scenario: Salvataggio senza il campo
- **WHEN** arriva un salvataggio dell'uscita senza il campo contatto
- **THEN** il contatto resta quello di prima

### Requirement: Liste dello zaino
In "Pagine del sito" il direttivo SHALL trovare la card "Lista dello zaino" con quattro liste (inverno, primavera,
estate, autunno), una voce per riga, al massimo 40 voci da 80 caratteri per stagione. Finché il direttivo non le
salva SHALL valere una lista di partenza per ogni stagione. Il salvataggio SHALL finire nel registro del direttivo.

#### Scenario: Lista cambiata
- **WHEN** il direttivo aggiunge "Ciaspole" alla lista dell'inverno e salva
- **THEN** i soci iscritti a un'escursione di gennaio trovano "Ciaspole" nel loro zaino

#### Scenario: Liste di partenza
- **WHEN** il direttivo non ha mai salvato le liste
- **THEN** i soci vedono le liste di partenza e la card le mostra pronte da modificare
