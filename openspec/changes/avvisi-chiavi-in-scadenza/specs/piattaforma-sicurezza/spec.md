## ADDED Requirements

### Requirement: Avvisi prima della scadenza delle chiavi
Con l'interruttore acceso, il giro orario SHALL mandare ai destinatari degli avvisi un'email quando a una chiave mancano 30 giorni o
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
