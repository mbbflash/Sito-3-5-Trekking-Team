## ADDED Requirements

### Requirement: App separata dal sito
Il quiz SHALL essere un'app a sé su `quiz.trequintitrekking.it`, servita dal Worker `tre-quinti-quiz` e non dal
Worker del sito, con giocatori su `/`, proiettore su `/schermo` e area amministrativa su `/admin`. Il Worker del quiz
MUST rispondere 404 agli indirizzi che non sono del quiz. Il Worker del sito MUST NOT servire il quiz.

#### Scenario: Indirizzo del sito sul dominio del quiz
- **WHEN** qualcuno apre `https://quiz.trequintitrekking.it/api/eventi`
- **THEN** la risposta è 404

#### Scenario: Quiz sul sito
- **WHEN** qualcuno apre `https://beta.trequintitrekking.it/quiz`
- **THEN** riceve il sito, non il quiz

### Requirement: Pubblicazione e release del quiz
Il quiz SHALL pubblicarsi solo dal workflow manuale "Pubblica quiz" con conferma `PUBBLICA`, separato da quello del
sito. Ogni pubblicazione SHALL creare una release GitHub con tag `quiz-v<data>-<commit>` non segnata come ultima
release, e il piè di pagina del quiz SHALL mostrare versione e data. Le PR SHALL avere anche un'anteprima del quiz.

#### Scenario: Pubblicazione del quiz
- **WHEN** qualcuno lancia "Pubblica quiz" scrivendo `PUBBLICA`
- **THEN** si aggiorna solo `quiz.trequintitrekking.it` e compare la release `quiz-v...`, mentre la release più recente del sito resta "latest"

### Requirement: Identità dell'app
Il quiz SHALL avere nome ("Quiz Tre Quinti"), intestazione, icona e manifest propri, e SHALL usare caratteri,
colori, icone e componenti del sito. Il piè di pagina SHALL dire che è un'app di Tre Quinti Trekking con un link al
sito.

#### Scenario: Riconoscibile come app a sé
- **WHEN** un socio apre il quiz
- **THEN** vede il nome "Quiz Tre Quinti" nell'intestazione e il link al sito nel piè di pagina

### Requirement: Accesso con la password della serata
Giocatori e proiettore SHALL entrare con la password della serata chiesta da una schermata dell'app, mai con la basic
auth del browser. La password MUST stare solo nel secret `QUIZ_PASSWORD` e il confronto MUST avvenire in tempo
costante. Una password giusta SHALL dare un cookie firmato `tq_quiz` (HttpOnly, Secure, SameSite=Lax) di 24 ore.
Senza `QUIZ_PASSWORD` il quiz SHALL restare chiuso. Dopo 30 password sbagliate dallo stesso IP in 15 minuti il
Worker SHALL rispondere 429.

#### Scenario: Prima visita
- **WHEN** un telefono senza cookie apre il quiz
- **THEN** vede la schermata di accesso e il collegamento alla partita risponde 401

#### Scenario: Password giusta
- **WHEN** il socio scrive la password giusta
- **THEN** riceve il cookie `tq_quiz` e la pagina mostra il quiz

#### Scenario: Password sbagliata
- **WHEN** il socio scrive una password sbagliata
- **THEN** la risposta è 401 e resta sulla schermata di accesso

#### Scenario: Password cambiata
- **WHEN** Matteo cambia `QUIZ_PASSWORD`
- **THEN** i cookie già dati non valgono più

#### Scenario: Quiz non configurato
- **WHEN** `QUIZ_PASSWORD` non è impostato
- **THEN** ogni tentativo di accesso risponde 503

#### Scenario: Accesso dal QR
- **WHEN** il socio apre il link del QR con `#accesso=<password>`
- **THEN** entra senza scriverla e il frammento sparisce dalla barra degli indirizzi

### Requirement: Area amministrativa
L'area amministrativa del quiz SHALL avere un login proprio con email e password degli account del sito, con
sessione sul solo dominio del quiz e lo stesso limite di tentativi del sito. MUST entrare solo chi ha ruolo
direttivo o è organizzatore del quiz. Solo il direttivo SHALL nominare e togliere gli organizzatori. Da lì si SHALL
poter creare, modificare e cancellare partite e domande, aprire e chiudere una partita e condurla. Una sola partita
SHALL essere aperta alla volta.

#### Scenario: Socio non organizzatore
- **WHEN** un socio senza ruolo direttivo e non organizzatore prova a entrare nell'area amministrativa
- **THEN** il login risponde 403 "Non sei tra gli organizzatori del quiz"

#### Scenario: Organizzatore nominato
- **WHEN** il direttivo nomina organizzatore un socio
- **THEN** quel socio entra nell'area amministrativa ma non vede la scheda Organizzatori

#### Scenario: Apertura di una partita
- **WHEN** un amministratore apre una partita con almeno una domanda
- **THEN** la partita diventa quella dei giocatori e un'eventuale altra partita aperta passa a chiusa

### Requirement: Partita in diretta calcolata dal server
Lo stato della partita SHALL stare in un Durable Object di Cloudflare. Tempi e punti MUST essere calcolati dal
server: risposta giusta = 1000 + 500 × tempo rimasto / tempo della domanda, arrotondato; sbagliata = 0. Ogni giocatore
SHALL poter rispondere una sola volta per domanda e solo mentre è aperta (con 1 secondo di tolleranza). Giocatori e
proiettore MUST NOT ricevere la risposta giusta prima della rivelazione. Allo scadere del tempo la domanda SHALL
chiudersi da sola.

#### Scenario: Risposta giusta veloce
- **WHEN** una domanda da 20 secondi è aperta e un giocatore risponde giusto dopo 5 secondi
- **THEN** riceve 1375 punti

#### Scenario: Risposta fuori tempo
- **WHEN** un giocatore risponde quando la domanda è chiusa
- **THEN** la risposta non viene registrata e il giocatore riceve un messaggio d'errore

#### Scenario: Risposta giusta nascosta
- **WHEN** la domanda è aperta
- **THEN** i messaggi verso giocatori e proiettore non contengono l'indice della risposta giusta

#### Scenario: Tempo scaduto
- **WHEN** passa il tempo della domanda senza che la regia la chiuda
- **THEN** la partita passa alla rivelazione e tutti vedono la risposta giusta

### Requirement: Giocatori senza account
Un giocatore SHALL entrare con nome (massimo 40 caratteri) e avatar, senza account. Il server SHALL dargli un gettone
segreto che il telefono conserva; ricollegandosi con il gettone SHALL ritrovare lo stesso giocatore e i suoi punti.

#### Scenario: Pagina ricaricata
- **WHEN** un giocatore ricarica la pagina durante la partita
- **THEN** rientra con lo stesso nome e lo stesso punteggio senza scrivere nulla

### Requirement: Domande e risultati nel sito e nel foglio
Domande e risultati SHALL essere salvati nel database del sito, divisi per partita. Con i secret `QUIZ_FOGLIO_ID`,
`GOOGLE_SA_EMAIL` e `GOOGLE_SA_KEY` l'area amministrativa SHALL poter caricare le domande dalla scheda `Domande` del foglio,
salvarle nella stessa scheda e aggiungere la classifica finale alla scheda `Risultati`, con le colonne del quiz
originale. Senza secret i pulsanti del foglio SHALL spiegare cosa manca.

#### Scenario: Carica dal foglio
- **WHEN** un amministratore preme "Carica dal foglio" su una partita
- **THEN** le domande della partita diventano quelle della scheda Domande

#### Scenario: Salva risultati
- **WHEN** la partita è al podio e un amministratore preme "Salva risultati"
- **THEN** la classifica con riconoscimenti e mete è in `quiz_risultati` e in fondo alla scheda Risultati

### Requirement: Vista da proiettore
La pagina `/schermo` SHALL mostrare, senza comandi, la fase della partita: QR e giocatori in attesa, domanda con
timer e numero di risposte arrivate, distribuzione delle risposte e risposta giusta alla rivelazione, classifica e
podio.

#### Scenario: Rivelazione sul proiettore
- **WHEN** la regia rivela una domanda
- **THEN** il proiettore mostra la risposta giusta e quante persone hanno scelto ogni risposta

### Requirement: Grafica del quiz
Il quiz MUST NOT caricare risorse da origini
esterne. Le pagine del quiz SHALL avere una Content-Security-Policy limitata al sito e `X-Frame-Options: DENY`.

#### Scenario: Nessuna origine esterna
- **WHEN** si apre il quiz dopo l'accesso
- **THEN** la Content-Security-Policy non contiene origini diverse dal sito
