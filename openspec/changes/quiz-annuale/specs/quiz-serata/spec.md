## ADDED Requirements

### Requirement: Indirizzo del quiz
Il Worker SHALL servire il quiz su `quiz.beta.trequintitrekking.it` (giocatori su `/`, proiettore su `/schermo`) e,
su ogni altro indirizzo, sotto `/quiz`. Sul dominio del quiz MUST rispondere 404 a ogni indirizzo che non sia una
pagina del quiz, `/api/quiz/*`, i file del build, le immagini e i caratteri.

#### Scenario: Pagina del sito sul dominio del quiz
- **WHEN** qualcuno apre `https://quiz.beta.trequintitrekking.it/api/eventi`
- **THEN** la risposta è 404

### Requirement: Accesso con la password della serata
Giocatori e proiettore SHALL entrare con la password della serata chiesta da una schermata del sito, mai con la basic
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

### Requirement: Regia dal pannello del direttivo
La regia SHALL stare nell'area del direttivo del sito e MUST essere accessibile solo a un utente collegato con ruolo
direttivo. Da lì il direttivo SHALL creare, modificare e cancellare partite e domande, aprire e chiudere una partita
e condurla. Una sola partita SHALL essere aperta alla volta.

#### Scenario: Socio senza ruolo direttivo
- **WHEN** un socio collegato chiama un'API della regia del quiz o il suo WebSocket
- **THEN** la risposta è 403

#### Scenario: Apertura di una partita
- **WHEN** il direttivo apre una partita con almeno una domanda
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
`GOOGLE_SA_EMAIL` e `GOOGLE_SA_KEY` la regia SHALL poter caricare le domande dalla scheda `Domande` del foglio,
salvarle nella stessa scheda e aggiungere la classifica finale alla scheda `Risultati`, con le colonne del quiz
originale. Senza secret i pulsanti del foglio SHALL spiegare cosa manca.

#### Scenario: Carica dal foglio
- **WHEN** il direttivo preme "Carica dal foglio" su una partita
- **THEN** le domande della partita diventano quelle della scheda Domande

#### Scenario: Salva risultati
- **WHEN** la partita è al podio e il direttivo preme "Salva risultati"
- **THEN** la classifica con riconoscimenti e mete è in `quiz_risultati` e in fondo alla scheda Risultati

### Requirement: Vista da proiettore
La pagina `/schermo` SHALL mostrare, senza comandi, la fase della partita: QR e giocatori in attesa, domanda con
timer e numero di risposte arrivate, distribuzione delle risposte e risposta giusta alla rivelazione, classifica e
podio.

#### Scenario: Rivelazione sul proiettore
- **WHEN** la regia rivela una domanda
- **THEN** il proiettore mostra la risposta giusta e quante persone hanno scelto ogni risposta

### Requirement: Grafica del quiz
Il quiz SHALL usare caratteri, colori, icone e logo del sito (DESIGN.md) e MUST NOT caricare risorse da origini
esterne. Le pagine del quiz SHALL avere una Content-Security-Policy limitata al sito e `X-Frame-Options: DENY`.

#### Scenario: Nessuna origine esterna
- **WHEN** si apre il quiz dopo l'accesso
- **THEN** la Content-Security-Policy non contiene origini diverse dal sito
