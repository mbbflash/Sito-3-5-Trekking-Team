## ADDED Requirements

### Requirement: Pagina di un'uscita modificata da due persone
Il salvataggio, la pubblicazione, lo scarto e il ripristino della bozza di un'uscita SHALL riuscire solo se la pagina è
ancora quella letta dall'editor. Altrimenti SHALL rispondere 409 senza cambiare nulla, e l'editor SHALL dire che
qualcun altro ha modificato la pagina.

#### Scenario: Due editor aperti insieme
- **WHEN** due persone aprono la stessa pagina, la prima salva e poi salva la seconda
- **THEN** resta il lavoro della prima e la seconda vede l'avviso con l'invito a ricaricare

#### Scenario: Risposta persa per strada
- **WHEN** il salvataggio riesce, ma la risposta non arriva e l'editor rimanda lo stesso contenuto
- **THEN** il salvataggio riesce senza avviso di conflitto

#### Scenario: Salvataggi nello stesso momento
- **WHEN** due salvataggi partiti dalla stessa versione arrivano insieme
- **THEN** ne riesce uno solo

#### Scenario: Box dell'uscita cambiate con l'editor aperto
- **WHEN** l'editor è aperto e un altro membro del direttivo cambia il ritrovo, che riscrive una parte della pagina
- **THEN** il salvataggio dell'editor non rimette il ritrovo vecchio e compare l'avviso
