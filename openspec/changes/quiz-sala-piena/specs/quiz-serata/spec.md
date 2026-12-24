## ADDED Requirements

### Requirement: Sala piena
Il server di gioco SHALL mostrare subito a un giocatore l'effetto della sua mossa. Agli altri SHALL mandare i soli conteggi (ingressi,
risposte, mete) al massimo due volte al secondo. Un cambio di fase MUST arrivare subito a tutti. Il calcolo della classifica
MUST NOT ripetersi per ogni telefono che ha svelato le stesse domande.

#### Scenario: Molti rispondono insieme
- **WHEN** più giocatori rispondono nello stesso mezzo secondo e la domanda resta aperta
- **THEN** ognuno vede subito la sua risposta e gli altri ricevono un conteggio solo, aggiornato

#### Scenario: Risponde l'ultimo
- **WHEN** risponde l'ultimo giocatore che mancava
- **THEN** la rivelazione arriva subito a tutti

### Requirement: Apertura e chiusura senza stati a metà
Una partita SHALL risultare aperta solo dopo che il server di gioco è pronto. Se l'apertura si ferma a metà, la partita MUST restare chiusa con
la cancellazione dei dati in programma. Il server di gioco MUST salvare insieme lo stato e l'allarme che lo riguarda.

#### Scenario: Database che non risponde all'apertura
- **WHEN** un amministratore apre una partita chiusa e il database rifiuta la modifica
- **THEN** la partita resta chiusa, i dati di prima si cancellano comunque e "Apri" si può premere di nuovo

#### Scenario: Database che non risponde alla chiusura
- **WHEN** un amministratore chiude la partita e il database rifiuta la modifica
- **THEN** i giocatori sono già usciti, la partita risulta ancora aperta e "Chiudi" si può premere di nuovo
