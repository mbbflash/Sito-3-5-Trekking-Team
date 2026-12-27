## MODIFIED Requirements

### Requirement: Pagina Impostazioni
Gestione SHALL avere una pagina Impostazioni con Funzioni del sito, Quiz della serata, Decorazioni di stagione, Guida per la prima uscita, Lista dello zaino, Connettore per assistenti AI e Chiavi in scadenza, ognuna in una riga chiusa che si apre al tocco. Queste sezioni MUST NOT comparire più in Pagine del sito.

#### Scenario: Aprire un'impostazione
- **WHEN** si tocca "Quiz della serata" in Impostazioni
- **THEN** si apre l'interruttore del quiz, con lo stesso comportamento di prima

#### Scenario: Aprire Chiavi in scadenza
- **WHEN** si tocca "Chiavi in scadenza" in Impostazioni
- **THEN** si aprono l'elenco delle chiavi con le date e quello degli indirizzi che ricevono gli avvisi

## ADDED Requirements

### Requirement: Chiavi in scadenza nel menu
Il gruppo Gestione e la voce Impostazioni SHALL mostrare il numero di chiavi del sito scadute o che scadono entro 30 giorni, se
maggiore di zero.

#### Scenario: Chiavi in scadenza
- **WHEN** una chiave dell'elenco scade tra 12 giorni e un'altra è scaduta ieri
- **THEN** il gruppo "Gestione" e la voce "Impostazioni" mostrano 2
