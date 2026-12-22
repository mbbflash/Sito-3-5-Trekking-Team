## ADDED Requirements

### Requirement: Nessuna soluzione prima del tempo
Il server MUST NOT mandare a un giocatore la risposta giusta di una domanda finché accetta ancora risposte per lui (tempo della domanda più la tolleranza di rete), e i punti e la posizione mandati al giocatore MUST contare solo le domande la cui soluzione gli è già stata mostrata.

#### Scenario: Libera nella tolleranza
- **WHEN** in modalità libera il tempo di una domanda è finito da mezzo secondo
- **THEN** la vista del giocatore non contiene la risposta giusta e la sua risposta è ancora accettata

#### Scenario: Diretta prima della rivelazione
- **WHEN** un giocatore ha risposto giusto a una domanda non ancora rivelata
- **THEN** i suoi punti nella vista non cambiano fino alla rivelazione

### Requirement: Limiti contro i giocatori finti
Ogni connessione SHALL creare al massimo un giocatore e dallo stesso telefono, riconosciuto da un identificativo casuale nel cookie del codice, SHALL entrare al massimo due giocatori. Un giocatore tolto dalla regia MUST NOT rientrare dallo stesso telefono, nemmeno con un altro nome. I messaggi oltre dieci al secondo da una connessione SHALL essere ignorati e una meta uguale alla precedente MUST NOT essere salvata.

#### Scenario: Terzo giocatore dallo stesso telefono
- **WHEN** dallo stesso telefono entra un terzo giocatore
- **THEN** riceve "Da questo telefono sono già in gara 2 giocatori."

### Requirement: Tentativi sul codice senza scorciatoie
I tentativi sul codice della serata MUST essere contati prima del confronto con un solo comando, così che richieste in parallelo non superino il limite di 300 errori in 15 minuti per rete; un codice giusto non consuma tentativi.

#### Scenario: Codici in parallelo
- **WHEN** da una rete con 270 errori arrivano insieme altri 40 codici sbagliati
- **THEN** al massimo 30 vengono confrontati e gli altri ricevono 429

### Requirement: Domande e risultati coerenti
Domande e tempo cambiati a partita iniziata SHALL valere dopo "Azzera" o "Svuota", e il salvataggio SHALL avvisarlo. "Lancia" MUST NOT riaprire una domanda già lanciata. Una lettera della risposta giusta non valida nel foglio e più di 100 domande SHALL essere rifiutate con un messaggio. "Salva i risultati" SHALL copiare le righe nel foglio una volta sola per partita.

#### Scenario: Doppio Prossima domanda
- **WHEN** la regia lancia due volte la stessa domanda
- **THEN** il secondo lancio è rifiutato e le risposte già date restano

### Requirement: Conservazione dei dati della partita
Nomi, avatar, mete e risposte tenuti dal server di gioco SHALL essere cancellati 30 giorni dopo la chiusura della partita e subito quando la partita viene cancellata; l'informativa del quiz SHALL dirlo. Un organizzatore tolto MUST perdere subito la regia aperta.

#### Scenario: Partita cancellata
- **WHEN** il direttivo cancella una partita chiusa
- **THEN** il server di gioco non ha più giocatori né risultati di quella partita
