## ADDED Requirements

### Requirement: Contatori per rete
I limiti di invii e di tentativi per indirizzo SHALL contare per rete: l'indirizzo intero con IPv4, i primi 64 bit con IPv6. Il contatore della domanda di adesione SHALL aumentare prima di leggere il modulo.

#### Scenario: Indirizzi diversi della stessa connessione
- **WHEN** undici domande di adesione arrivano in un'ora da indirizzi IPv6 diversi della stessa rete /64
- **THEN** l'undicesima riceve 429

### Requirement: Dimensione delle richieste
Il Worker SHALL leggere al massimo 64 KB di JSON per richiesta, 2 MB dopo il controllo del direttivo o degli organizzatori del quiz e 6 MB per i moduli con una ricevuta, contando i byte letti anche quando la dimensione non è dichiarata. Oltre il limite la risposta SHALL essere 413 e nulla viene salvato.

#### Scenario: Modulo troppo grande
- **WHEN** arriva una domanda di adesione con un file di 7 MB
- **THEN** la risposta è 413 con "Quello che hai inviato è troppo grande."

## MODIFIED Requirements

### Requirement: Segnalazioni degli errori limitate
`POST /api/errori` SHALL rispondere 204 anche quando non registra nulla, tranne per una richiesta troppo grande (413). Il Worker SHALL registrare al massimo 30 segnalazioni all'ora dalla stessa rete e 200 righe nuove al giorno per ciascuna origine (browser e server), e SHALL NOT registrare nulla con l'interruttore spento.

#### Scenario: Troppe segnalazioni
- **WHEN** dalla stessa rete arrivano 31 segnalazioni nella stessa ora
- **THEN** la trentunesima riceve 204 e non viene registrata

#### Scenario: Interruttore spento
- **WHEN** il direttivo ha spento "Registro e avviso degli errori" e arriva una segnalazione
- **THEN** riceve 204 e il registro resta com'era

#### Scenario: Tetto del browser raggiunto
- **WHEN** oggi ci sono già 200 righe di origine `browser` e il Worker ha un errore nuovo
- **THEN** l'errore del Worker viene registrato

### Requirement: Avviso degli errori nuovi
Con l'interruttore acceso, il giro orario SHALL mandare un'email alla casella del riepilogo quando nell'ultima ora è comparso un errore il cui messaggio non era nel registro nei 7 giorni precedenti, al massimo un avviso ogni 6 ore per ciascuna origine e con al massimo 10 errori, prima quelli del server.

#### Scenario: Errore mai visto
- **WHEN** nell'ultima ora compare un errore del Worker mai visto nella settimana e l'ultimo avviso è di ieri
- **THEN** parte un'email "Errori nuovi sul sito" con il messaggio, l'origine e la pagina

#### Scenario: Errore già noto
- **WHEN** nell'ultima ora si ripete un errore già registrato tre giorni fa
- **THEN** non parte nessun avviso

#### Scenario: Errore del server dopo uno del browser
- **WHEN** un'ora fa è partito un avviso per un errore del browser e ora compare un errore nuovo del Worker
- **THEN** l'avviso parte lo stesso

### Requirement: Riepilogo settimanale
Con l'interruttore "Riepilogo settimanale per email" acceso, il lunedì alle 8 ora italiana il Worker SHALL mandare una volta sola un'email alla casella del riepilogo con lo stato tecnico del sito: errori, email non partite, fogli e sincronizzazioni non riusciti, richieste in attesa, copie del database, consumi e change OpenSpec aperte. Il riepilogo MUST NOT contenere nomi o contatti dei soci.

#### Scenario: Lunedì mattina
- **WHEN** il giro orario gira lunedì alle 8:00 ora italiana
- **THEN** parte un'email "Riepilogo settimanale del sito" e un secondo giro nella stessa giornata non ne manda un'altra

#### Scenario: Destinatario
- **WHEN** il secret `EMAIL_RIEPILOGO` non è impostato
- **THEN** il riepilogo va alla casella dell'associazione che riceve le risposte dei soci

#### Scenario: Errori del browser nelle email
- **WHEN** il registro ha un errore del browser con un testo qualsiasi
- **THEN** l'avviso e il riepilogo riportano solo il tipo di errore, la sezione del sito e quante volte
