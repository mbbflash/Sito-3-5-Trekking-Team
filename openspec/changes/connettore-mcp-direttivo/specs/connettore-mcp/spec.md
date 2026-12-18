## Purpose

Permette a chi è nel direttivo di usare il pannello del direttivo da un assistente AI compatibile con MCP (Claude,
ChatGPT e altri), con lo stesso account, gli stessi permessi e le stesse regole del sito.

## ADDED Requirements

### Requirement: Interruttore del connettore
Il sito SHALL avere la funzione "Connettore per assistenti AI" in "Funzioni del sito", spenta di partenza. Con la
funzione spenta l'indirizzo `/mcp` SHALL rispondere che la funzione non è attiva, la pagina di collegamento SHALL
dirlo e nessun nuovo collegamento SHALL essere creato; i collegamenti esistenti restano ma non funzionano finché la
funzione non torna accesa. L'interruttore SHALL potersi cambiare solo dal sito, mai dal connettore.

#### Scenario: Funzione spenta
- **WHEN** la funzione è spenta e un assistente collegato chiama uno strumento
- **THEN** riceve un errore che dice che il connettore non è attivo e nessun dato

#### Scenario: Funzione riaccesa
- **WHEN** il direttivo riaccende la funzione
- **THEN** i collegamenti ancora validi tornano a funzionare senza ricollegarsi

### Requirement: Collegamento con l'account del sito
Per collegarsi la persona SHALL entrare nel sito con il proprio account (Google o password, come per l'area soci) e
confermare il collegamento in una pagina del sito che mostra il nome dell'app, cosa potrà fare e il pulsante per
annullare. Solo un utente attivo con ruolo direttivo e senza cambio password in sospeso SHALL poter confermare.

#### Scenario: Collegamento dal direttivo con Google
- **WHEN** una persona del direttivo aggiunge l'indirizzo del connettore al suo assistente ed entra con Google
- **THEN** vede la pagina di conferma con il nome dell'app e, confermando, l'assistente risulta collegato

#### Scenario: Socio senza ruolo direttivo
- **WHEN** un socio che non è nel direttivo prova a collegarsi
- **THEN** la pagina dice che il connettore è riservato al direttivo e nessun collegamento viene creato

#### Scenario: Annulla
- **WHEN** la persona sceglie "Annulla" nella pagina di conferma
- **THEN** l'assistente riceve un rifiuto e nessun collegamento viene creato

### Requirement: Protocollo di autorizzazione
Il connettore SHALL usare OAuth 2.1 con codice di autorizzazione e PKCE, registrazione dinamica dei client e metadati
di scoperta negli indirizzi standard. Il sito SHALL salvare token e codici solo come hash.

#### Scenario: Scoperta automatica
- **WHEN** un assistente chiama `/mcp` senza token
- **THEN** riceve una risposta 401 che indica dove trovare il server di autorizzazione

### Requirement: Controllo a ogni chiamata
A ogni chiamata il sito SHALL verificare che il token sia valido, che la persona sia ancora attiva e nel direttivo e
che la funzione sia accesa. Un collegamento SHALL valere al massimo 30 giorni dalla conferma e SHALL scadere dopo 7
giorni senza uso; dopo serve un nuovo collegamento.

#### Scenario: Ruolo tolto
- **WHEN** a una persona collegata viene tolto il ruolo Direttivo
- **THEN** la sua chiamata successiva viene rifiutata, senza aspettare la scadenza del token

#### Scenario: Collegamento vecchio
- **WHEN** un collegamento è stato confermato 31 giorni fa
- **THEN** le chiamate vengono rifiutate e l'assistente chiede di ricollegarsi

### Requirement: Stesse regole del pannello
Ogni strumento del connettore SHALL produrre lo stesso risultato dell'azione fatta dal pannello dalla stessa persona:
stessi controlli sui dati, stessi errori, stesse voci nel registro delle modifiche, stesse email, stessi
aggiornamenti dei fogli Google.

#### Scenario: Modifica dal connettore
- **WHEN** una persona del direttivo segna dal connettore un iscritto come assente
- **THEN** il registro presenze, il registro delle modifiche e il foglio dell'uscita cambiano come se l'avesse fatto
  dal pannello, con il suo nome

#### Scenario: Dati non validi
- **WHEN** lo strumento riceve una data non valida per un evento
- **THEN** restituisce lo stesso messaggio d'errore che darebbe il pannello e non cambia nulla

### Requirement: Copertura del pannello
Ogni azione del pannello del direttivo SHALL essere disponibile come strumento del connettore oppure dichiarata
esclusa, nessuna esclusa per dimenticanza. Gli strumenti SHALL coprire eventi e pagine delle uscite, iscritti, presenze,
soci, tessere, quote, adesioni, solleciti, comunicazioni, statistiche, registro, idee, badge e pagine del sito.

#### Scenario: Nuova azione nel pannello
- **WHEN** viene aggiunta una rotta al pannello senza decidere come la vede il connettore
- **THEN** i controlli del progetto falliscono finché non viene classificata

### Requirement: Azioni escluse dal connettore
Il connettore SHALL NOT offrire strumenti per cambiare password, dare o togliere il ruolo Direttivo, disattivare un
account, collegare o scollegare Google, gestire i dispositivi collegati o cambiare l'interruttore del connettore.
Queste azioni restano solo nel sito.

#### Scenario: Richiesta di cambiare un ruolo
- **WHEN** dall'assistente si chiede di dare il ruolo Direttivo a un socio
- **THEN** nessuno strumento lo permette e la documentazione del connettore dice di farlo dal sito

### Requirement: Natura dichiarata di ogni strumento
Ogni strumento SHALL dichiarare all'assistente se legge soltanto, se modifica, se la modifica è irreversibile e se
ripetere la stessa chiamata dà lo stesso risultato, con le annotazioni standard di MCP.

#### Scenario: Strumento di sola lettura
- **WHEN** l'assistente chiede l'elenco degli strumenti
- **THEN** quelli che leggono soltanto risultano in sola lettura e quelli irreversibili risultano distruttivi

### Requirement: Conferma nel sito per le azioni irreversibili
Le azioni irreversibili (email e comunicazioni, cancellazioni, Partiamo, unione di due soci, annullamento di
un'uscita, rifiuto di un'adesione) SHALL NOT essere eseguite dall'assistente. Lo strumento SHALL salvare la richiesta
e restituire un riepilogo e un link al sito; l'azione SHALL partire solo quando la stessa persona apre il link con la
propria sessione del sito, rivede il riepilogo e preme "Conferma".

#### Scenario: Email agli iscritti
- **WHEN** l'assistente chiede di mandare una comunicazione agli iscritti di un'uscita
- **THEN** riceve il riepilogo con oggetto e numero di destinatari e il link "Conferma l'invio", e nessuna email parte

#### Scenario: Conferma nel sito
- **WHEN** la persona apre il link, già entrata nel sito, e preme "Conferma"
- **THEN** l'azione viene eseguita con i parametri salvati e la pagina mostra l'esito

#### Scenario: L'assistente prova a confermare da solo
- **WHEN** l'assistente chiama il link o un altro strumento per confermare senza la sessione del sito
- **THEN** l'azione non parte

### Requirement: Validità del link di conferma
Un link di conferma SHALL valere solo per la persona che ha fatto la richiesta, per 10 minuti e una volta sola. I
parametri dell'azione SHALL restare quelli salvati dallo strumento, senza modifiche dal link. La persona SHALL
poter annullare dalla stessa pagina, e l'assistente SHALL poter chiedere l'esito della richiesta.

#### Scenario: Link aperto da un'altra persona
- **WHEN** un altro membro del direttivo apre il link
- **THEN** la pagina dice che la conferma non è sua e l'azione non parte

#### Scenario: Link scaduto o già usato
- **WHEN** la persona apre il link dopo 10 minuti o dopo averlo già confermato
- **THEN** la pagina dice che il link non vale più e nessuna azione parte

### Requirement: Contatti solo su richiesta
Gli strumenti che elencano soci o iscritti SHALL NOT restituire email, telefoni, contatti di emergenza o indirizzi.
I contatti di una persona o degli iscritti di un'uscita SHALL arrivare solo da uno strumento dedicato, la cui chiamata
finisce nel registro come ogni altra.

#### Scenario: Elenco degli iscritti
- **WHEN** l'assistente chiede gli iscritti di un'uscita
- **THEN** riceve nomi, stato dell'iscrizione, auto e presenze, senza email né telefoni

#### Scenario: Telefono di un iscritto
- **WHEN** l'assistente usa lo strumento dei contatti per un iscritto
- **THEN** riceve il telefono e la chiamata compare nel registro del connettore

### Requirement: Documentazione nel connettore
Il connettore SHALL dare all'assistente istruzioni generali (cosa fa il sito, regole dell'associazione utili al
direttivo, come funziona la conferma nel sito), una guida in italiano per ogni area del pannello come risorsa leggibile e
alcuni prompt pronti per i lavori ricorrenti. La documentazione SHALL NOT contenere dati personali.

#### Scenario: Guida di un'area
- **WHEN** l'assistente legge la guida delle iscrizioni
- **THEN** trova come funzionano lista d'attesa, subentri e conferme, e quali strumenti usare

### Requirement: Registro delle chiamate
Il sito SHALL registrare ogni chiamata al connettore: persona, app collegata, strumento, parametri, esito e ora, mai i
dati restituiti. Il direttivo SHALL vedere le ultime chiamate nella card del connettore. Le voci SHALL essere
cancellate dopo 12 mesi.

#### Scenario: Chiamata registrata
- **WHEN** una persona del direttivo cerca un socio dal connettore
- **THEN** nella card compare la chiamata con il suo nome, l'app, lo strumento e il testo cercato

#### Scenario: Pulizia
- **WHEN** una voce del registro ha più di 12 mesi
- **THEN** la pulizia giornaliera la cancella

### Requirement: Scollegamento
La persona SHALL vedere i propri assistenti collegati in "Dispositivi collegati" del Profilo e poterli scollegare.
La card del connettore SHALL mostrare al direttivo i collegamenti attivi di tutti, con app, data di collegamento e
ultimo uso, e permettere di scollegarli. Uno scollegamento SHALL valere subito.

#### Scenario: Telefono perso
- **WHEN** un membro del direttivo scollega dalla card l'assistente di un collega
- **THEN** la chiamata successiva di quell'assistente viene rifiutata

### Requirement: Limiti contro gli abusi
Il connettore SHALL limitare le chiamate per persona (al massimo 120 ogni 10 minuti) e le registrazioni di nuovi
client per indirizzo IP (al massimo 10 all'ora), rispondendo con un errore chiaro oltre il limite.

#### Scenario: Troppe chiamate
- **WHEN** un assistente fa la 121esima chiamata in 10 minuti
- **THEN** riceve un errore che chiede di riprovare più tardi e la chiamata finisce nel registro come rifiutata
