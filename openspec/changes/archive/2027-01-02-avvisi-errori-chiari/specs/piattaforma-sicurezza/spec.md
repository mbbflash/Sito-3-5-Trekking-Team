## ADDED Requirements

### Requirement: Connessione assente fuori dal registro
Il sito SHALL NOT registrare come errore i messaggi che dicono solo che manca la connessione, del browser o del sito.

#### Scenario: Manca la connessione
- **WHEN** arriva la segnalazione "Serve la connessione a internet per questa operazione."
- **THEN** la risposta è 204, il registro resta com'era e non parte nessun avviso

## MODIFIED Requirements

### Requirement: Riepilogo settimanale
Con l'interruttore "Riepilogo settimanale per email" acceso, il lunedì alle 8 ora italiana il Worker SHALL mandare una volta sola un'email ai destinatari degli avvisi tecnici con lo stato tecnico del sito: errori, email non partite, fogli e sincronizzazioni non riusciti, richieste in attesa, copie del database, consumi e change OpenSpec aperte. Il riepilogo MUST NOT contenere nomi o contatti dei soci.

#### Scenario: Lunedì mattina
- **WHEN** il giro orario gira lunedì alle 8:00 ora italiana
- **THEN** parte un'email "Riepilogo settimanale del sito" e un secondo giro nella stessa giornata non ne manda un'altra

#### Scenario: Destinatario
- **WHEN** l'elenco dei destinatari nel pannello è vuoto e il secret `EMAIL_RIEPILOGO` non è impostato
- **THEN** il riepilogo va alla casella dell'associazione che riceve le risposte dei soci

#### Scenario: Destinatari dal pannello
- **WHEN** nel pannello ci sono due indirizzi
- **THEN** il riepilogo e l'avviso degli errori arrivano a quei due e non agli indirizzi del secret

#### Scenario: Errori del browser nelle email
- **WHEN** il registro ha un errore del browser con un testo qualsiasi
- **THEN** l'avviso e il riepilogo riportano solo il tipo di errore, una spiegazione scelta da un elenco fisso, la sezione
  del sito e quante volte, mai il testo ricevuto

#### Scenario: Errore del browser non riconosciuto
- **WHEN** il registro ha un errore del browser senza un tipo conosciuto e fuori dall'elenco delle spiegazioni
- **THEN** le email lo riportano come "errore non riconosciuto"
