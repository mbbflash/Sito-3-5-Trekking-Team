## ADDED Requirements

### Requirement: Impaginazione sorvegliata dai test
I test end-to-end SHALL fare il giro di tutte le schermate dell'anteprima con dati finti (pagine pubbliche, una pagina
evento, area soci, ogni voce del direttivo, editor di una pagina e di un'uscita) a 390 e 1440 px, con le sezioni
chiuse aperte, e MUST fallire se trovano testo a capo lettera per lettera, una griglia con una cella bassa e larga
accanto a una cella alta e stretta, o una pagina più larga dello schermo. Una schermata nuova SHALL essere aggiunta
all'elenco del test nella stessa PR.

#### Scenario: Colonna schiacciata
- **WHEN** una PR mette un elemento in una griglia a due colonne e l'elenco delle pagine finisce nella colonna stretta
- **THEN** il test dell'impaginazione fallisce indicando schermata, larghezza ed elemento, e la CI è rossa

#### Scenario: Impaginazione corretta
- **WHEN** tutte le schermate si impaginano come previsto
- **THEN** il test passa senza segnalazioni

#### Scenario: Schermata nuova
- **WHEN** una PR aggiunge una rotta in `src/app/main.tsx`
- **THEN** la stessa PR aggiunge la schermata all'elenco del test dell'impaginazione

### Requirement: Schermate toccate dalla revisione di design
Le schermate toccate su cui si fa la revisione di design SHALL essere tutte quelle che mostrano un file cambiato dalla
PR (componente o foglio di stile), anche quando la modifica sembra solo testo; per un foglio di stile comune, quelle
che usano le classi cambiate.

#### Scenario: Modifica che sembra solo testo
- **WHEN** una PR aggiunge una riga di testo a un componente che compare in una schermata del direttivo
- **THEN** quella schermata è tra le schermate toccate e si guarda a 390 e 1440 px, in tema chiaro e scuro, come le altre
