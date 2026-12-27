## ADDED Requirements

### Requirement: Avvisi prima della scadenza delle chiavi
Con l'interruttore acceso, il giro orario SHALL mandare ai destinatari degli avvisi tecnici un'email quando a una chiave mancano 30 giorni o
meno e un'altra quando ne mancano 7 o meno, contando i giorni in ora italiana e solo dalle 8 in poi. Una data cambiata SHALL far
ripartire i due avvisi.

#### Scenario: Un mese prima
- **WHEN** a una chiave mancano 30 giorni e sono le 8 in Italia
- **THEN** parte un'email a ogni destinatario, e i giri successivi non ne mandano altre fino a 7 giorni dalla scadenza

#### Scenario: Una settimana prima
- **WHEN** alla stessa chiave mancano 7 giorni
- **THEN** parte il secondo avviso, una volta sola

#### Scenario: Chiave scritta quando manca poco
- **WHEN** il direttivo aggiunge una chiave che scade tra 5 giorni
- **THEN** parte solo l'avviso dei 7 giorni, non anche quello dei 30

#### Scenario: Chiave rinnovata
- **WHEN** dopo il primo avviso il direttivo scrive una scadenza tra un anno
- **THEN** il secondo avviso della vecchia data non parte e i due avvisi ripartono per la data nuova

### Requirement: Contenuto dell'avviso di scadenza
Le chiavi da avvisare nello stesso giro SHALL stare in una sola email per destinatario, con nome, data, giorni che mancano, link alla
guida di rinnovo e link alla pagina dove scrivere la data nuova. L'email MUST NOT contenere valori di chiavi né dati dei soci.

#### Scenario: Due chiavi con la stessa scadenza
- **WHEN** a due chiavi mancano 30 giorni
- **THEN** ogni destinatario riceve una sola email che le elenca tutte e due

### Requirement: Avviso di scadenza né perso né doppio
Per ogni chiave, scadenza e soglia l'avviso MUST partire una volta sola, anche con due giri insieme. Se l'email non parte per nessun
destinatario, il giro successivo SHALL riprovare.

#### Scenario: Due giri insieme
- **WHEN** due giri partono nello stesso momento con un avviso da mandare
- **THEN** ogni destinatario riceve una sola email

#### Scenario: Giro saltato
- **WHEN** il giorno dei 30 giorni nessun giro è riuscito
- **THEN** l'avviso parte con il primo giro utile dei giorni dopo

#### Scenario: Posta ferma
- **WHEN** l'invio non riesce per nessun destinatario
- **THEN** l'avviso non risulta mandato e il giro successivo riprova

## MODIFIED Requirements

### Requirement: Avviso degli errori nuovi
Con l'interruttore acceso, il giro orario SHALL mandare un'email ai destinatari degli avvisi tecnici quando nell'ultima ora è comparso un errore il cui messaggio non era nel registro nei 7 giorni precedenti, al massimo un avviso ogni 6 ore per ciascuna origine e con al massimo 10 errori, prima quelli del server.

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
- **THEN** l'avviso e il riepilogo riportano solo il tipo di errore, la sezione del sito e quante volte
