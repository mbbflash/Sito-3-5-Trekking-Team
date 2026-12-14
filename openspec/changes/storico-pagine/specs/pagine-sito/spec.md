## ADDED Requirements

### Requirement: Storico delle versioni
Ogni pubblicazione di una pagina del sito o della pagina di un'uscita SHALL salvare una versione con titolo, blocchi,
autore, data e nota facoltativa, nella stessa operazione della pubblicazione. Alla prima pubblicazione di una pagina
di base SHALL essere salvato prima il contenuto predefinito come versione "Contenuto originale del sito". Lo storico
SHALL essere visibile solo al direttivo, dalla più recente.

#### Scenario: Pubblicazione con nota
- **WHEN** un membro del direttivo pubblica la pagina Associazione con la nota "Nuovo direttivo"
- **THEN** lo storico mostra in cima la versione con il suo nome, la data e la nota "Nuovo direttivo"

#### Scenario: Socio semplice
- **WHEN** un socio con ruolo `socio` chiama `GET /api/admin/pagine-sito/associazione/versioni`
- **THEN** la risposta è 403 "Riservato al direttivo."

### Requirement: Confronto e ripristino
Il direttivo SHALL poter vedere l'anteprima di una versione e il confronto con la versione pubblicata, con i blocchi
aggiunti, tolti, spostati e cambiati evidenziati. "Ripristina" SHALL copiare i blocchi della versione nella bozza
senza pubblicarli e senza cancellare le versioni successive, e SHALL essere scritto nel registro del direttivo.

#### Scenario: Ripristino dopo un errore
- **WHEN** un membro del direttivo ripristina la versione di ieri della pagina FAQ
- **THEN** la bozza contiene le FAQ di ieri, i visitatori vedono ancora la versione pubblicata e il registro mostra
  "versione ripristinata"

#### Scenario: Confronto
- **WHEN** il direttivo confronta una versione in cui una domanda era diversa
- **THEN** quella domanda è segnata come cambiata con il testo prima e dopo

### Requirement: Avviso di modifica in corso
Aprendo una pagina che un altro membro del direttivo ha salvato negli ultimi 5 minuti, l'editor SHALL mostrare chi
la sta modificando e da quanto, senza impedire di continuare.

#### Scenario: Due persone sulla stessa pagina
- **WHEN** Mattia ha salvato la bozza della home 2 minuti fa e Matteo apre la home nell'editor
- **THEN** Matteo vede "Mattia sta modificando questa pagina (2 minuti fa)"

### Requirement: Conservazione delle versioni
La pulizia giornaliera SHALL cancellare le versioni più vecchie di 24 mesi tenendo sempre le ultime 10 di ogni
pagina. Le versioni di un'uscita o di una pagina eliminata SHALL essere cancellate con lei.

#### Scenario: Pagina modificata di rado
- **WHEN** una pagina ha solo 4 versioni, tutte più vecchie di 24 mesi
- **THEN** la pulizia non le cancella
