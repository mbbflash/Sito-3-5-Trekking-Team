## MODIFIED Requirements

### Requirement: Contenuti informativi fissi
Le pagine Privacy e Statuto SHALL usare contenuti costanti nel codice e SHALL richiedere un nuovo deploy per
essere modificate. Home, Associazione, Convenzioni, FAQ e Contatti SHALL essere pagine a blocchi modificabili dal
direttivo (spec `pagine-sito`), che partono dal contenuto oggi nel codice. La pagina Associazione SHALL mostrare
nome, ruolo e foto di ogni membro del direttivo e, se la foto manca o non si carica, le iniziali del nome.

#### Scenario: Cambio del direttivo
- **WHEN** cambia la composizione del direttivo
- **THEN** un membro del direttivo aggiorna il blocco "Persone" della pagina Associazione, carica l'eventuale foto e
  pubblica, senza nuovo deploy

#### Scenario: Membro senza foto
- **WHEN** un membro del direttivo non ha una foto, o il file non si carica
- **THEN** la sua card mostra le iniziali del nome, senza immagini rotte

#### Scenario: Link nel piè di pagina
- **WHEN** un visitatore scorre fino in fondo a qualsiasi pagina
- **THEN** trova i link "Privacy" e "Statuto" accanto ai dati legali dell'associazione

## ADDED Requirements

### Requirement: Pagine nuove nel sito
Il sito SHALL mostrare su `/<indirizzo>` le pagine nuove pubblicate dal direttivo e SHALL aggiungere al menu
principale, dopo le voci fisse, quelle con "Mostra nel menu", nell'ordine scelto. Un indirizzo che non è una pagina
nota né una pagina nuova pubblicata SHALL mostrare "Pagina non trovata".

#### Scenario: Pagina nuova pubblicata
- **WHEN** un visitatore apre `/corso-base` dopo la pubblicazione della pagina
- **THEN** vede la pagina con menu e piè di pagina del sito

#### Scenario: Pagina nuova in bozza
- **WHEN** un visitatore apre l'indirizzo di una pagina mai pubblicata
- **THEN** vede "Pagina non trovata"
