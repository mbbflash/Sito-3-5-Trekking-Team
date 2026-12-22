## ADDED Requirements

### Requirement: Contatti dentro i testi
Email e telefoni scritti dentro un testo SHALL arrivare all'assistente sostituiti da un segno, in ogni risposta e riepilogo tranne che dallo strumento dei contatti. Fanno eccezione i blocchi delle pagine del sito e i contatti che l'assistente ha mandato nella stessa chiamata. Una modifica che contiene quel segno MUST NOT essere salvata.

#### Scenario: Telefono in una nota
- **WHEN** l'assistente legge una nota che contiene un numero di telefono
- **THEN** riceve la nota con "[telefono nascosto]" al posto del numero

#### Scenario: Telefono cambiato da un socio
- **WHEN** l'assistente legge le modifiche in attesa del foglio soci
- **THEN** vede chi ha cambiato il telefono, senza il numero vecchio né quello nuovo

### Requirement: Tetti con chiamate insieme
Il posto nei tetti SHALL essere occupato prima di fare la modifica, nella stessa operazione che lo conta, e liberato se la modifica non riesce. I tetti e il limite di chiamate SHALL valere anche per annullare e per chiedere l'esito di una conferma. Un cambio di un evento che manda email a più persone SHALL contare come invio a un gruppo.

#### Scenario: Modifiche mandate insieme
- **WHEN** restano due posti nell'ora e l'assistente manda sei modifiche nello stesso momento
- **THEN** ne partono due

#### Scenario: Due eventi cambiati di seguito
- **WHEN** la persona conferma il cambio di ora di due uscite con iscritti entro 10 minuti
- **THEN** il secondo non parte e il sito dice di farlo dal pannello

### Requirement: Codice valido solo con gli stessi dati
Il codice di un'anteprima SHALL valere solo se il riepilogo rifatto in quel momento è uguale a quello mostrato.

#### Scenario: Evento cambiato dopo l'anteprima
- **WHEN** un collega cambia l'evento tra l'anteprima e il codice
- **THEN** la modifica non parte e serve un'anteprima nuova

### Requirement: Annullare una creazione
Annullare la creazione di un evento o di un badge SHALL essere rifiutato se intanto qualcuno ha scritto la pagina dell'evento o assegnato il badge. Un annullamento rifiutato SHALL restare nel registro.

#### Scenario: Badge già assegnato
- **WHEN** un collega assegna a un socio il badge appena creato dall'assistente
- **THEN** l'annullamento non parte e il badge resta

### Requirement: Inizio del collegamento
Iniziare un collegamento SHALL avere un limite di 20 all'ora per rete e fermarsi quando le scritture del giorno sono quasi finite. Una richiesta non valida SHALL mostrare una pagina del sito e MUST NOT rimandare a un altro indirizzo.

#### Scenario: Richiesta non valida
- **WHEN** un'app apre il collegamento con un parametro sbagliato
- **THEN** la persona vede la pagina "Collegamento non riuscito" del sito

### Requirement: Fogli da importare
Dall'assistente lo storico delle presenze SHALL leggersi solo dai fogli già collegati al sito. Il riepilogo SHALL dire quale foglio. Dal pannello SHALL restare possibile usare un altro foglio.

#### Scenario: Foglio non collegato
- **WHEN** l'assistente chiede l'anteprima di un foglio che il sito non conosce
- **THEN** riceve un rifiuto che invita a usare il pannello
