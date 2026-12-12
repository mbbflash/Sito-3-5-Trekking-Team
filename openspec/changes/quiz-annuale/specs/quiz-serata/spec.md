## ADDED Requirements

### Requirement: Indirizzo del quiz
Il Worker SHALL servire il quiz della serata sul dominio `quiz.beta.trequintitrekking.it` e, su ogni altro
indirizzo, su `/quiz`. Sul dominio del quiz MUST rispondere 404 a ogni indirizzo che non sia la pagina del quiz,
`/api/quiz/*`, i file del build, i file del quiz, le immagini e i caratteri.

#### Scenario: Pagina del sito sul dominio del quiz
- **WHEN** qualcuno apre `https://quiz.beta.trequintitrekking.it/api/eventi`
- **THEN** la risposta è 404

### Requirement: Accesso con la password della serata
Il quiz SHALL chiedere la password della serata con una schermata del sito, mai con la basic auth del browser. La
password MUST stare solo nel secret `QUIZ_PASSWORD` del Worker e il confronto MUST avvenire in tempo costante. Una
password giusta SHALL dare un cookie firmato `tq_quiz` (HttpOnly, Secure, SameSite=Lax) valido 24 ore. Senza
`QUIZ_PASSWORD` il quiz SHALL restare chiuso. Dopo 30 password sbagliate dallo stesso IP in 15 minuti il Worker
SHALL rispondere 429.

#### Scenario: Prima visita
- **WHEN** un telefono senza cookie apre il quiz
- **THEN** vede la schermata di accesso e i file del gioco rispondono 401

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
- **THEN** ogni tentativo di accesso risponde 503 e il quiz non si apre

#### Scenario: Accesso dal QR
- **WHEN** il socio apre il link del QR con `#accesso=<password>`
- **THEN** entra senza scrivere la password e il frammento sparisce dalla barra degli indirizzi

### Requirement: Grafica del quiz
Il quiz SHALL usare i caratteri, i colori e il logo del sito (DESIGN.md) e MUST NOT caricare script, stili o
caratteri da CDN esterni. La pagina SHALL avere una Content-Security-Policy che permette solo il sito, Firebase
Realtime Database e Authentication e Google Apps Script, e `X-Frame-Options: DENY`.

#### Scenario: Stili del sito
- **WHEN** si apre il quiz dopo l'accesso
- **THEN** la pagina carica i caratteri da `/fonts/` e nessuno script da domini diversi dal sito

### Requirement: Tempi uguali per tutti
Tempo rimasto e punti SHALL essere calcolati con l'ora del server Firebase, non con l'orologio del telefono. Una
risposta SHALL essere accettata solo per la domanda aperta ed entro il suo tempo più 3 secondi di tolleranza,
tranne nella modalità libera.

#### Scenario: Telefono con l'orologio avanti
- **WHEN** l'orologio di un telefono è avanti di 30 secondi e la regia apre una domanda da 25 secondi
- **THEN** il telefono mostra il tempo giusto e può rispondere

#### Scenario: Risposta fuori tempo
- **WHEN** un telefono manda una risposta a una domanda già chiusa
- **THEN** Firebase la rifiuta
