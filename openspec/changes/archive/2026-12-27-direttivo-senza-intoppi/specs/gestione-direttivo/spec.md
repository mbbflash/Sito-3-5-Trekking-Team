## ADDED Requirements

### Requirement: Scelte personali nell'unione di due righe
Unendo due righe della stessa persona il sito SHALL conservare il "no" al promemoria della sera prima se c'è in una delle due, il
riepilogo dei nuovi eventi se chiesto in una delle due, ritrovo e passaggio abituali della riga principale o, se mancano,
dell'altra, e la scadenza più lontana con il suo numero di tessera. Il link del calendario personale della riga tolta MUST NOT
passare alla riga che resta.

#### Scenario: Promemoria già rifiutato
- **WHEN** il direttivo unisce due righe e in una la persona aveva spento il promemoria
- **THEN** la persona continua a non riceverlo

### Requirement: Conferma prima di disattivare un socio
"Disattiva" nell'elenco soci SHALL chiedere conferma dicendo che la persona esce da tutti i dispositivi. "Riattiva" SHALL agire subito.

#### Scenario: Tocco per sbaglio
- **WHEN** un membro del direttivo tocca "Disattiva" e poi "Annulla"
- **THEN** il socio resta attivo

### Requirement: Esito vero delle azioni del direttivo
Un errore SHALL avere l'aspetto di un errore, e un valore non salvato MUST NOT restare nella cella come se lo fosse. Il registro del
direttivo MUST NOT annotare un'azione che non è avvenuta.

#### Scenario: Tessera non salvata
- **WHEN** il cambio del tipo di tessera non riesce
- **THEN** la cella torna al tipo di prima

#### Scenario: Stessa azione in due
- **WHEN** due membri del direttivo annullano insieme la stessa ricevuta
- **THEN** il secondo legge che è già annullata e il registro ha una voce sola

### Requirement: Foglio degli iscritti nel cestino
Il giro di controllo SHALL rifare il foglio di un'uscita quando quello di prima è nel cestino di Google Drive.

#### Scenario: Foglio cestinato per errore
- **WHEN** qualcuno sposta nel cestino il foglio di un'uscita in programma
- **THEN** entro i giri di controllo successivi l'uscita ha un foglio nuovo con gli iscritti

### Requirement: Differenze del foglio Wrapped con Google fermo
Se Google non risponde mentre si applicano le differenze, il sito SHALL conservare quelle già salvate, annotarle nel registro e dire
quante sono da rifare.

#### Scenario: Metà applicate
- **WHEN** Google smette di rispondere dopo che una parte delle scelte è stata salvata
- **THEN** la pagina mostra quante sono applicate e quante da rifare
