## ADDED Requirements

### Requirement: Anno della quota salvato a campo finito
Nell'elenco Soci l'anno della quota SHALL salvarsi quando si esce dal campo o si preme Invio, solo se è vuoto o di quattro cifre e se è cambiato; un valore diverso MUST essere segnalato senza salvarlo.

#### Scenario: Scrittura di un anno
- **WHEN** il direttivo scrive 2026 e passa al campo successivo
- **THEN** parte un solo salvataggio con 2026

### Requirement: Disattivazioni confermate dal direttivo
Quando la sincronizzazione del foglio soci si è fermata per la soglia di sicurezza, la scheda Foglio soci SHALL mostrare "Disattiva comunque" che, dopo una conferma, sincronizza con `{ forza: true }`.

#### Scenario: Soglia superata
- **WHEN** l'ultima sincronizzazione dice che il foglio farebbe disattivare troppi soci
- **THEN** compare "Disattiva comunque" e, confermato, i soci tolti dal foglio vengono disattivati

### Requirement: Esiti veri nel pannello
Le azioni del pannello SHALL mostrare l'esito reale: la finestra del passaggio di un iscritto MUST restare aperta con un messaggio se il salvataggio non riesce, "Approva" SHALL aggiornare anche l'elenco Soci e "Ricontrolla adesso" del foglio Wrapped SHALL leggere dal server e mostrare l'errore.

#### Scenario: Passaggio non salvato
- **WHEN** il salvataggio del passaggio fallisce
- **THEN** la finestra resta aperta con "Salvataggio non riuscito: riprova."
