## ADDED Requirements

### Requirement: Arrivi al ritrovo in diretta
Con le funzioni "Uscita senza rete" e "Presenze in diretta" accese, il giorno dell'uscita la card "Presenze al
ritrovo" del direttivo SHALL elencare gli iscritti con il posto come non arrivati finché un membro del direttivo non
li segna "arrivato", con il contatore "N su M arrivati". Ogni modifica SHALL comparire entro pochi secondi, senza
ricaricare, su tutte le card della stessa uscita aperte da altri membri del direttivo, con chi l'ha fatta e l'ora.

#### Scenario: Due telefoni al ritrovo
- **WHEN** due membri del direttivo hanno aperto la card della stessa uscita e il primo segna arrivato un iscritto
- **THEN** sul secondo telefono l'iscritto risulta arrivato, con il nome di chi l'ha segnato, e il contatore sale,
  senza ricaricare la pagina

#### Scenario: Collegamento caduto e ripreso
- **WHEN** il telefono perde il collegamento in diretta e poi lo ritrova
- **THEN** riceve lo stato completo degli arrivi e mostra anche le modifiche fatte dagli altri nel frattempo

### Requirement: Con te ora e stato del collegamento
La card in diretta SHALL mostrare i nomi dei membri del direttivo che la stanno guardando in quel momento ("Con te
ora") e, a parole, se il collegamento in diretta è attivo.

#### Scenario: Arriva un collega
- **WHEN** un secondo membro del direttivo apre la card della stessa uscita
- **THEN** sulla card del primo compare il suo nome in "Con te ora"

### Requirement: Card di sempre con la diretta spenta
Con "Presenze in diretta" spenta la card "Presenze al ritrovo" SHALL restare quella del registro, con l'interruttore
"Presente" e tutti presenti di partenza, e le rotte della diretta SHALL rispondere 404.

#### Scenario: Funzione spenta
- **WHEN** "Presenze in diretta" è spenta
- **THEN** la card mostra l'interruttore "Presente" con tutti presenti di partenza

### Requirement: Ci sono tutti
Quando tutti gli iscritti con il posto di un'uscita risultano arrivati, la card SHALL mostrare "Ci sono tutti" e,
alla prima volta che succede su quel telefono, SHALL far vibrare il telefono dove il browser lo consente.

#### Scenario: Arriva l'ultimo
- **WHEN** viene segnato arrivato l'ultimo iscritto mancante
- **THEN** su ogni card aperta compare "Ci sono tutti"

### Requirement: Partiamo scrive il registro
La card SHALL avere il pulsante "Partiamo" che, dopo la finestra di conferma del sito con i nomi dei non arrivati,
SHALL segnare nel registro presenze assenti i non arrivati e presenti gli arrivati, con una voce nel registro delle
attività. Senza "Partiamo" il registro SHALL NOT cambiare. "Presenze a posto" SHALL restare un passo separato.

#### Scenario: Uno non è venuto
- **WHEN** 15 iscritti su 16 sono arrivati e un membro del direttivo conferma "Partiamo"
- **THEN** nel registro l'iscritto mancante risulta assente e gli altri presenti

#### Scenario: Nessuno preme Partiamo
- **WHEN** a fine giornata nessuno ha premuto "Partiamo"
- **THEN** il registro resta con tutti presenti e gli arrivi della giornata vengono cancellati

### Requirement: Card dopo Partiamo
Dopo "Partiamo" tutte le card aperte della stessa uscita SHALL mostrare chi l'ha premuto, quando e il riepilogo degli
arrivati, con il link al registro completo per le correzioni; gli arrivi SHALL NOT essere più modificabili dalla card.

#### Scenario: Arrivo segnato dopo la partenza
- **WHEN** dopo "Partiamo" arriva al server un arrivo per quella uscita
- **THEN** il server lo rifiuta con il rimando al registro completo

### Requirement: Arrivi solo per il giorno
Gli arrivi SHALL essere conservati solo nel Durable Object dell'uscita, con l'id dell'iscrizione, lo stato, il nome
di chi ha segnato e l'ora, mai nomi o contatti degli iscritti, e SHALL essere cancellati da soli entro la notte dopo
l'uscita. Prima di "Partiamo" gli arrivi SHALL NOT essere scritti nel database né copiati sui fogli Google.

#### Scenario: Il giorno dopo
- **WHEN** il giorno dopo l'uscita il Durable Object viene interrogato
- **THEN** non ha più arrivi e i collegamenti in diretta sono chiusi
