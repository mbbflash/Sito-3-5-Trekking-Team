## ADDED Requirements

### Requirement: Registro degli errori del sito
Con l'interruttore "Registro e avviso degli errori" acceso, il Worker SHALL registrare gli errori JavaScript segnalati dal browser a `POST /api/errori` e le proprie risposte 500, una riga per giorno, origine, messaggio e pagina con il numero di volte. Messaggio e pagina MUST passare da un filtro che toglie indirizzi email, numeri di 6 o più cifre e la parte degli indirizzi dopo `?` o `#`. Le righe SHALL essere cancellate dopo 90 giorni.

#### Scenario: Errore nel browser
- **WHEN** nella pagina `/eventi` si verifica due volte lo stesso errore JavaScript
- **THEN** il registro ha una riga di origine `browser` con pagina `/eventi` e 2 volte

#### Scenario: Dati personali nel messaggio
- **WHEN** un messaggio d'errore contiene `mario@esempio.it` e il numero `3331234567`
- **THEN** la riga salvata contiene `<email>` e `<numero>` al loro posto

#### Scenario: Errore del Worker
- **WHEN** una rotta del Worker risponde 500 per un'eccezione
- **THEN** il registro ha una riga di origine `server` con il messaggio dell'eccezione e il percorso

### Requirement: Segnalazioni degli errori limitate
`POST /api/errori` SHALL rispondere sempre 204, anche quando non registra nulla. Il Worker SHALL registrare al massimo 30 segnalazioni all'ora dallo stesso indirizzo IP e 300 righe nuove al giorno, e SHALL NOT registrare nulla con l'interruttore spento.

#### Scenario: Troppe segnalazioni
- **WHEN** dallo stesso indirizzo arrivano 31 segnalazioni nella stessa ora
- **THEN** la trentunesima riceve 204 e non viene registrata

#### Scenario: Interruttore spento
- **WHEN** il direttivo ha spento "Registro e avviso degli errori" e arriva una segnalazione
- **THEN** riceve 204 e il registro resta com'era

### Requirement: Avviso degli errori nuovi
Con l'interruttore acceso, il giro orario SHALL mandare un'email alla casella del riepilogo quando nell'ultima ora è comparso un errore il cui messaggio non era nel registro nei 7 giorni precedenti, al massimo un avviso ogni 6 ore e con al massimo 10 errori elencati.

#### Scenario: Errore mai visto
- **WHEN** nell'ultima ora compare un errore del Worker mai visto nella settimana e l'ultimo avviso è di ieri
- **THEN** parte un'email "Errori nuovi sul sito" con il messaggio, l'origine e la pagina

#### Scenario: Errore già noto
- **WHEN** nell'ultima ora si ripete un errore già registrato tre giorni fa
- **THEN** non parte nessun avviso

### Requirement: Riepilogo settimanale
Con l'interruttore "Riepilogo settimanale per email" acceso, il lunedì alle 8 ora italiana il Worker SHALL mandare una volta sola un'email alla casella del riepilogo con lo stato tecnico del sito: errori, email non partite, fogli e sincronizzazioni non riusciti, richieste in attesa, copie del database, consumi e change OpenSpec aperte. Il riepilogo MUST NOT contenere nomi o contatti dei soci.

#### Scenario: Lunedì mattina
- **WHEN** il giro orario gira lunedì alle 8:00 ora italiana
- **THEN** parte un'email "Riepilogo settimanale del sito" e un secondo giro nella stessa giornata non ne manda un'altra

#### Scenario: Destinatario
- **WHEN** il secret `EMAIL_RIEPILOGO` non è impostato
- **THEN** il riepilogo va alla casella dell'associazione che riceve le risposte dei soci
