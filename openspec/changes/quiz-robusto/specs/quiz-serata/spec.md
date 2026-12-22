## ADDED Requirements

### Requirement: Stesso telefono anche con un codice nuovo
Il cookie `tq_quiz` SHALL contenere un identificativo casuale del telefono, che MUST restare lo stesso quando dallo stesso telefono si rimette il codice, anche se nel frattempo è cambiato. Da una rete, con lo stesso codice, SHALL entrare al massimo 150 telefoni nuovi in un'ora.

#### Scenario: Codice rimesso
- **WHEN** un telefono con due giocatori in gara rimette il codice della serata e prova a farne entrare un terzo
- **THEN** riceve "Da questo telefono sono già in gara 2 giocatori."

#### Scenario: Giocatore tolto e codice cambiato
- **WHEN** un giocatore tolto dalla regia rientra dallo stesso telefono con il codice nuovo
- **THEN** riceve "Sei stato tolto da questa partita."

### Requirement: Errori sul codice con la sala sulla stessa rete
I codici sbagliati ammessi da una rete SHALL essere 300 in 15 minuti, contati prima del confronto; un codice giusto non ne consuma. Oltre il limite il Worker MUST rispondere 429 anche a un codice giusto. Con IPv6 la rete sono i primi 64 bit dell'indirizzo.

#### Scenario: Una persona sbaglia spesso
- **WHEN** dalla rete del locale sono arrivati 40 codici sbagliati e un altro telefono mette quello giusto
- **THEN** entra

#### Scenario: Limite raggiunto
- **WHEN** dalla stessa rete sono arrivati 300 codici sbagliati in 15 minuti
- **THEN** il tentativo successivo risponde 429

### Requirement: Regia solo a chi ne ha ancora diritto
Il server di gioco SHALL rileggere dal database sessione, account e ruolo di chi conduce, all'apertura della regia e poi al massimo ogni 30 secondi, prima di eseguire un comando e prima di mandare la vista. Chi non ne ha più diritto MUST perdere il collegamento senza che il comando abbia effetto. Se il database non risponde il comando MUST NOT avere effetto.

#### Scenario: Ruolo tolto durante la partita
- **WHEN** chi conduce non è più direttivo né organizzatore e dopo 30 secondi preme "Svuota"
- **THEN** la stanza resta com'è e la sua regia si chiude

#### Scenario: Uscita dal sito
- **WHEN** chi conduce ha chiuso la sessione da un'altra scheda e dopo 30 secondi arriva una risposta
- **THEN** la sua regia si chiude senza ricevere la nuova vista

### Requirement: Codice cambiato a partita aperta
Quando il codice della partita aperta cambia, il server di gioco MUST chiudere subito i collegamenti di giocatori e proiettori, compresi quelli in arrivo con il codice di prima, e le loro pagine SHALL dire che il codice è cambiato e chiedere quello nuovo. Con il codice nuovo un giocatore SHALL ritrovare nome e punti. Se cambiano solo maiuscole o spazi ai lati i collegamenti restano.

#### Scenario: Codice cambiato durante la serata
- **WHEN** un amministratore cambia il codice con dei giocatori collegati
- **THEN** i loro telefoni dicono che il codice è cambiato e con quello nuovo ognuno ritrova il suo giocatore

### Requirement: Partita chiusa senza ripensamenti
Dopo la chiusura il server di gioco MUST rifiutare collegamenti e messaggi, e nessun salvataggio MUST togliere o spostare la cancellazione programmata dei dati. Riaprire la partita SHALL annullare la cancellazione.

#### Scenario: Messaggio arrivato durante la chiusura
- **WHEN** un messaggio di un giocatore arriva mentre la partita si chiude
- **THEN** lo stato non cambia e la cancellazione dei dati resta alla data prevista

### Requirement: Tetti del server di gioco
Il server di gioco SHALL accettare al massimo 6 collegamenti per telefono e 250 tra giocatori e proiettori, di cui 20 proiettori; a tetto raggiunto SHALL lasciare il posto chi è collegato senza essere in gara. I messaggi SHALL essere al massimo 10 al secondo per telefono, contando insieme i suoi collegamenti, e quelli oltre 4.000 caratteri MUST chiudere il collegamento. Un giocatore SHALL poter cambiare la meta al massimo 20 volte. La regia MUST NOT rientrare nel tetto.

#### Scenario: Settimo collegamento
- **WHEN** lo stesso telefono apre il settimo collegamento
- **THEN** il più vecchio dei suoi si chiude

#### Scenario: Meta cambiata troppe volte
- **WHEN** un giocatore cambia la meta per la ventunesima volta
- **THEN** riceve un messaggio e resta quella di prima

### Requirement: Nomi che si leggono uguali
Due nomi che differiscono solo per maiuscole, spazi, varianti dello stesso carattere o caratteri invisibili MUST contare come lo stesso nome, all'ingresso e quando la regia rinomina. Un nome fatto solo di caratteri invisibili MUST essere rifiutato. La regia SHALL poter agire solo su giocatori presenti nella partita.

#### Scenario: Nome con un carattere invisibile
- **WHEN** è in gara "Camoscio" ed entra "Camoscio" con uno spazio a larghezza zero in mezzo
- **THEN** riceve "Questo nome è già in gara: aggiungi un soprannome."

### Requirement: Giocatori tolti anche dopo un salvataggio
Salvare una partita aperta e non ancora iniziata MUST conservare l'elenco dei giocatori tolti.

#### Scenario: Titolo corretto prima di iniziare
- **WHEN** la regia toglie un giocatore, poi un amministratore salva la partita non iniziata
- **THEN** quel telefono non rientra
