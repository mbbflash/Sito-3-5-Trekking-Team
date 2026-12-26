## ADDED Requirements

### Requirement: Indirizzo del quiz
Il Worker del sito SHALL servire il quiz anche su `quiz.trequintitrekking.it`, con giocatori su `/`, proiettore su
`/schermo` e area amministrativa su `/admin`; sugli altri indirizzi il quiz SHALL essere sotto `/quiz`. Sul dominio
del quiz il Worker MUST rispondere 404 a ogni indirizzo che non sia del quiz, tranne le rotte di accesso del sito
usate dall'area amministrativa, i file del build, le immagini e i caratteri.

#### Scenario: Pagina del sito sul dominio del quiz
- **WHEN** qualcuno apre `https://quiz.trequintitrekking.it/api/eventi`
- **THEN** la risposta è 404

#### Scenario: Quiz nell'anteprima di una PR
- **WHEN** qualcuno apre `/quiz` sull'anteprima di una PR
- **THEN** vede il quiz

### Requirement: Versione del quiz nelle release
Il quiz SHALL pubblicarsi con il sito, dal workflow "Pubblica in produzione". Quando una pubblicazione contiene
modifiche al quiz, la release GitHub SHALL indicare la versione del quiz ed elencarle con il prefisso "Quiz:". Il piè di
pagina del quiz SHALL mostrare il numero del quiz e la data del suo ultimo cambiamento, per esempio
"Quiz 0.2.0, aggiornato il 9 gennaio 2027"; fuori dalla produzione SHALL mostrare "Quiz, versione di sviluppo".

#### Scenario: Pubblicazione con modifiche al quiz
- **WHEN** si pubblica una versione che contiene una PR sul quiz
- **THEN** la release indica la versione del quiz e quella PR tra le voci "Quiz:"

#### Scenario: Pubblicazione senza modifiche al quiz
- **WHEN** si pubblica una versione che non tocca il quiz
- **THEN** la release non parla del quiz e il quiz tiene numero e data di prima

### Requirement: Mondo del quiz
Il quiz SHALL avere un tono grafico proprio, più giocoso del sito, a tema escursione: paesaggio di montagna animato,
domande come tappe con segnavia, timer a tema, classifica come salita verso la vetta, podio a tre cime, coriandoli e
suoni a tema. SHALL usare i caratteri e le icone del sito e il nome "Quiz Tre Quinti", con nel piè di pagina il link
al sito. Con la preferenza di sistema "riduci movimento" le animazioni MUST essere spente. Il testo MUST avere un
contrasto di almeno 4,5:1.

#### Scenario: Classifica come salita
- **WHEN** la regia mostra la classifica
- **THEN** gli avatar dei giocatori compaiono sul sentiero, più in alto chi ha più punti

#### Scenario: Riduci movimento
- **WHEN** il telefono ha attivo "riduci movimento"
- **THEN** il quiz funziona uguale ma senza animazioni

### Requirement: Codice della serata
Giocatori e proiettore SHALL entrare con il codice della partita aperta, deciso dall'area amministrativa e dato di
persona alla serata; la schermata del codice SHALL dirlo. Il codice MUST NOT comparire nelle API dei giocatori e il
confronto MUST avvenire in tempo costante, senza differenza tra maiuscole e minuscole.

#### Scenario: Prima visita
#### Scenario: Prima visita
- **WHEN** un telefono senza cookie apre il quiz con una partita aperta
- **THEN** vede la schermata del codice con il messaggio sulla serata e il collegamento alla partita risponde 401

#### Scenario: Codice giusto
- **WHEN** il socio scrive il codice della partita aperta, anche in minuscolo
- **THEN** riceve il cookie `tq_quiz` e la pagina mostra il quiz

#### Scenario: Codice sbagliato
- **WHEN** il socio scrive un codice sbagliato
- **THEN** la risposta è 401 e resta sulla schermata del codice

#### Scenario: Codice cambiato
- **WHEN** un amministratore cambia il codice della partita aperta
- **THEN** i cookie già dati non valgono più

#### Scenario: Nessun quiz in corso
- **WHEN** nessuna partita è aperta
- **THEN** la schermata dice che non c'è nessun quiz in corso e l'accesso risponde 503

#### Scenario: Accesso dal QR
- **WHEN** il socio apre il link del QR con `#accesso=<codice>`
- **THEN** entra senza scriverlo e il frammento sparisce dalla barra degli indirizzi

### Requirement: Accesso dei giocatori
Un codice giusto SHALL dare un cookie firmato `tq_quiz` (HttpOnly, Secure, SameSite=Lax) di 24 ore, che decade se
la partita si chiude o il codice cambia. Dopo 300 codici sbagliati dalla stessa rete in 15 minuti il Worker SHALL
rispondere 429 (erano 30 prima della change quiz-robusto).

#### Scenario: Troppi tentativi
- **WHEN** dalla stessa rete arrivano 300 codici sbagliati in 15 minuti
- **THEN** il tentativo successivo risponde 429

### Requirement: Area amministrativa
L'area amministrativa del quiz SHALL avere il login del sito (email e password, stesso limite di tentativi, oppure
"Continua con Google") con la sessione valida solo sul dominio del quiz. MUST entrare solo chi ha ruolo direttivo o
è organizzatore del quiz; solo il direttivo SHALL nominare e togliere gli organizzatori. Da lì si SHALL gestire e
condurre le partite, con una sola partita aperta alla volta.

#### Scenario: Socio non organizzatore
- **WHEN** un socio senza ruolo direttivo e non organizzatore entra nell'area amministrativa
- **THEN** vede "Non sei tra gli organizzatori del quiz" e le API dell'area rispondono 403

#### Scenario: Accesso con Google
- **WHEN** un organizzatore con account Google collegato preme "Continua con Google" nell'area amministrativa
- **THEN** Google lo riporta su `/admin` del dominio del quiz già dentro

#### Scenario: Organizzatore nominato
- **WHEN** il direttivo nomina organizzatore un socio
- **THEN** quel socio entra nell'area amministrativa ma non vede la scheda Organizzatori

#### Scenario: Apertura di una partita
- **WHEN** un amministratore apre una partita con almeno una domanda
- **THEN** la partita diventa quella dei giocatori e un'eventuale altra partita aperta passa a chiusa

### Requirement: Gestione della stanza
L'area amministrativa SHALL mostrare durante la partita l'elenco dei giocatori con chi è collegato e chi ha risposto
alla domanda aperta. Da lì SHALL poter togliere un singolo giocatore, cambiargli il nome, azzerare i punteggi
tenendo i giocatori e svuotare la stanza. Togliere, azzerare e svuotare MUST chiedere conferma.

#### Scenario: Giocatore tolto
- **WHEN** un amministratore toglie un giocatore
- **THEN** il giocatore sparisce da classifica e proiettore, il suo telefono vede "L'organizzazione ti ha tolto dalla partita" e con lo stesso telefono non rientra in quella partita

#### Scenario: Nome cambiato
- **WHEN** un amministratore cambia il nome di un giocatore
- **THEN** il nuovo nome compare subito su telefono, classifica e proiettore e i punti restano

#### Scenario: Punteggi azzerati
- **WHEN** un amministratore azzera i punteggi
- **THEN** la partita torna in attesa con gli stessi giocatori collegati e nessuna risposta

#### Scenario: Stanza svuotata
- **WHEN** un amministratore svuota la stanza
- **THEN** tutti i giocatori escono e chi vuole giocare deve rientrare con nome e avatar

### Requirement: Avatar personalizzabile
Il giocatore SHALL comporre il suo escursionista, un personaggio a figura intera, con un editor a schede e anteprima,
scegliendo genere, carnagione, capelli e colore, barba, occhiali, cappello e colore, espressione, maglia, pantaloni e
colore, scarponi e colore, zaino e colore, bastoncini, un accessorio da escursione e uno sfondo a paesaggio, oppure con
un pulsante "a caso". Il server MUST accettare solo valori dell'elenco e SHALL leggere anche gli avatar dei formati
precedenti.

#### Scenario: Valore non previsto
- **WHEN** arriva un avatar con un valore fuori elenco
- **THEN** il server usa il valore di base per quella parte e tiene le altre

#### Scenario: Avatar dei formati precedenti
- **WHEN** arriva un avatar nel formato `custom:...` del quiz originale o nel formato `v2:`
- **THEN** viene letto tenendo le parti che ha e con le parti nuove al valore di base

### Requirement: Escursionista che cammina
L'escursionista SHALL comparire al posto dell'avatar tondo in tutte le schermate, con pose che seguono il gioco;
negli elenchi piccoli (stanza, classifica) SHALL comparire il suo busto. Con "riduci movimento" MUST restare fermo.

#### Scenario: Escursionista in cammino
- **WHEN** una domanda è aperta
- **THEN** sulla barra del tempo l'escursionista del giocatore cammina verso la fine del tempo, più veloce negli
  ultimi 5 secondi, e dopo la risposta si siede e beve dalla borraccia

#### Scenario: Rivelazione
- **WHEN** la risposta viene rivelata
- **THEN** se è giusta l'escursionista salta alzando i bastoncini, se è sbagliata si gratta la testa e scivola
  indietro di un passo

#### Scenario: Podio
- **WHEN** compare il podio
- **THEN** il primo salta con una bandierina, il secondo applaude, il terzo saluta e gli altri sono seduti sul prato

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
`GOOGLE_SA_EMAIL` e `GOOGLE_SA_KEY` l'area amministrativa SHALL poter caricare le domande dalla scheda `Domandev2` del foglio,
salvarle nella stessa scheda e aggiungere la classifica finale alla scheda `Risultativ2`, con le colonne del quiz
originale. Senza secret i pulsanti del foglio SHALL spiegare cosa manca.

#### Scenario: Carica dal foglio
- **WHEN** un amministratore preme "Carica dal foglio" su una partita
- **THEN** le domande della partita diventano quelle della scheda Domandev2

#### Scenario: Salva risultati
- **WHEN** la partita è al podio e un amministratore preme "Salva risultati"
- **THEN** la classifica con riconoscimenti e mete è in `quiz_risultati` e in fondo alla scheda Risultativ2

### Requirement: Tutto sul dispositivo di ciascuno
Il quiz MUST funzionare senza uno schermo comune: ogni giocatore SHALL vedere sul proprio telefono o pc, in
sincronia con gli altri, domanda e tempo, risposta giusta e quante persone hanno scelto ogni risposta alla
rivelazione, "Lo sapevi?", classifica e podio. L'impaginazione SHALL adattarsi sia al telefono sia allo schermo di
un pc. L'area amministrativa SHALL essere usabile da telefono per condurre la partita.

#### Scenario: Rivelazione sul telefono
- **WHEN** la regia rivela una domanda
- **THEN** ogni giocatore vede sul suo dispositivo la risposta giusta e quante persone hanno scelto ogni risposta

### Requirement: Vista da proiettore facoltativa
La pagina `/schermo` SHALL restare disponibile, senza comandi, per le serate con un televisore o un proiettore:
giocatori in attesa, domanda con timer e numero di risposte arrivate, distribuzione e risposta giusta alla
rivelazione, classifica e podio. Il gioco MUST NOT dipendere da questa pagina.

#### Scenario: Rivelazione sul proiettore
- **WHEN** la regia rivela una domanda e la pagina `/schermo` è aperta
- **THEN** il proiettore mostra la risposta giusta e quante persone hanno scelto ogni risposta

### Requirement: Nessuna risorsa esterna
Le pagine del quiz MUST NOT caricare risorse da origini esterne e SHALL avere una Content-Security-Policy limitata
al sito e `X-Frame-Options: DENY`.

#### Scenario: Nessuna origine esterna
- **WHEN** si apre il quiz dopo l'accesso
- **THEN** la Content-Security-Policy non contiene origini diverse dal sito
